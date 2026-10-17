import {
  type DateSpan,
  type HistoricalDate,
  type Qid,
  QidSchema,
  REGIONS,
  type Region,
  type Year,
} from "@palimpsest/contracts";
import { z } from "zod";
import {
  type CliopatriaRow,
  fetchEntities,
  type HttpClient,
  type Position,
  parseEntity,
  rankedStatements,
  type Statement,
  type StatementValue,
  toHistoricalDate,
  type WikidataEntity,
} from "../sources";
import type { Vault } from "../vault";
import { distanceToPartKm, type PreparedPart, partContains, prepareGeometry } from "./geometry";
import type { RegionLocator } from "./regions";

/**
 * How far a place may sit outside every border and still be held by the nearest polity.
 * Polity outlines are simplified, and a port on a strait falls into the water between them
 * (Constantinople is 8 km from the Byzantine outline, 13 km from the Ottoman one).
 */
const HOLDER_TOLERANCE_KM = 25;

/**
 * The polities that held a point during a span: every one whose border contains it, or, when
 * none does, the single nearest within the tolerance. Only the nearest, because a city between
 * two outlines belongs to one of them, and the second is usually the neighbour besieging it.
 */
export function politiesHolding(
  polities: readonly CliopatriaRow[],
  point: { latitude: number; longitude: number },
  span: { start: Year; end: Year },
): CliopatriaRow[] {
  const alive = polities.filter((polity) => polity.from <= span.end && polity.to >= span.start);
  const parts = alive.map((polity) => prepareGeometry(polity.geometry));
  const containing = alive.filter((_, index) =>
    (parts[index] ?? []).some((part) => partContains(part, point.latitude, point.longitude)),
  );
  if (containing.length > 0) return containing;
  const distances = alive.map((_, index) =>
    Math.min(
      ...(parts[index] ?? []).map((part) =>
        distanceToPartKm(part, point.latitude, point.longitude),
      ),
    ),
  );
  const nearest = Math.min(Infinity, ...distances);
  if (nearest > HOLDER_TOLERANCE_KM) return [];
  const polity = alive[distances.indexOf(nearest)];
  // Every time slice of the nearest polity holds the point, not only its closest outline.
  return alive.filter((row) => row.name === polity?.name && row.wikidata === polity?.wikidata);
}

/** A polity or person the panel names, always keyed by the QID its evidence is pinned under. */
interface RulerRef {
  qid: Qid;
  name: string;
}

/**
 * The polity the panel names. Its QID is absent when Wikidata's item for it proved not to be a
 * polity (cliopatria-identity refused it): the row still shows the ground, under Cliopatria's
 * own name and unruled, and there is no QID to pin it to.
 */
interface PolityRef {
  qid?: Qid;
  name: string;
}

export interface RulerRow {
  polity: PolityRef;
  region?: Region;
  /** Absent when no route finds an office holder whose span covers the year. */
  ruler?: RulerRef;
  /** The office's English label, the title the ruler held. */
  title?: string;
  reign?: DateSpan;
  /** True when the chosen office changed hands inside the year (a holder's span starts in it). */
  changedHands: boolean;
  /** The other holders of the chosen office alive in the year, ruler excluded, in the same ranking. */
  alsoHeld: RulerRef[];
  /** Every pinned key the row reads: the polity QID, its office QIDs and the covering holder QIDs. */
  evidence: string[];
  /** Which lookup found the ruler: 1 = the polity's P1906 office, 2 = an office pointing at it. */
  route: 1 | 2;
}

interface RulerDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

const SPARQL_ENDPOINT = "https://query.wikidata.org/sparql";
const ENTITY_PREFIX = "http://www.wikidata.org/entity/";
const DECODER = new TextDecoder();

// Both queries are deliberately QIDs-only: the query service numbers dates differently from
// the entity JSON, and precision, calendar and qualifiers only exist in the JSON, so every
// span is re-read from the pinned entity afterwards.
const QidValueSchema = z.object({ value: z.string() }).transform((entry) => {
  if (!entry.value.startsWith(ENTITY_PREFIX)) {
    throw new Error(`SPARQL binding is not a Wikidata entity URI: ${entry.value}`);
  }
  return QidSchema.parse(entry.value.slice(ENTITY_PREFIX.length));
});

const HolderResponseSchema = z.object({
  results: z.object({ bindings: z.array(z.object({ holder: QidValueSchema })) }),
});

// Route 2 returns the polity, the office and the holder together; every column is bound.
const Route2ResponseSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({ polity: QidValueSchema, office: QidValueSchema, holder: QidValueSchema }),
    ),
  }),
});

/**
 * P31 classes that can be a head-of-state office. P17/P1001 point at the polity from
 * governors, viziers and generals too, so route 2 will only consider an office that carries
 * one of these classes (labels verified live 2026-09-28).
 */
const HEAD_OFFICE_CLASSES = new Set<Qid>([
  "Q116", // monarch
  "Q355567", // noble title
  "Q42045197", // hereditary position
  "Q83230308", // hereditary office
  "Q114962596", // historical position
  "Q48352", // head of state
  "Q4164871", // position
  "Q30461", // president
]);

// The class alone is too loose (a "position" can be a governorship), so route 2 also requires
// the office's label to name a ruler title. Both conditions must hold.
const HEAD_TITLE_WORDS = [
  "emperor",
  "king",
  "sultan",
  "shah",
  "monarch",
  "caliph",
  "khan",
  "raja",
  "maharaja",
  "negus",
  "padishah",
  "tsar",
  "doge",
  "pope",
  "shogun",
  "mansa",
  "askia",
  "oba",
  "manikongo",
] as const;

// A title word can still name a servant of the crown ("mayordomo mayor of the King of
// Spain"), so an office whose label names a subordinate role never counts, however it is
// classed.
const SUBORDINATE_WORDS = [
  "mayordomo",
  "steward",
  "chancellor",
  "governor",
  "viceroy",
  "vice",
  "deputy",
  "lieutenant",
  "regent",
  "vizier",
  "minister",
  "secretary",
  "chamberlain",
  "admiral",
  "general",
  "legate",
  "marshal",
  "treasurer",
  "councillor",
  "ambassador",
  "consort",
  "heir",
] as const;

/** One holder whose reign covers the target year, with the office that made them a candidate. */
interface CandidateHolder {
  office: Qid;
  qid: Qid;
  name: string;
  span: DateSpan;
}

/**
 * The polities alive in `year`, each placed on the fairness grid and given the ruler whose
 * reign covers it (BUILD_PLAN §4.3 "Who held the ground"). Route 1 reads the polity's own
 * P1906 "office held by head of state"; route 2, run only for a polity route 1 leaves
 * unruled, looks for an office that points back at the polity. Polities without either still
 * appear, ruler undefined: the panel shows the ground, and an honest gap is better than a
 * guessed name.
 */
export async function rulersInYear(
  deps: RulerDeps,
  polities: CliopatriaRow[],
  locator: RegionLocator,
  year: Year,
): Promise<RulerRow[]> {
  const alive = alivePolities(polities, year, locator);
  alive.sort(compareAlive);
  const identified = alive.filter((entry): entry is IdentifiedPolity => entry.qid !== undefined);

  const polityEntities = await loadEntities(
    deps,
    identified.map((entry) => entry.qid),
  );
  const officesByPolity = new Map<Qid, Qid[]>();
  for (const entry of identified) {
    officesByPolity.set(entry.qid, officesOf(polityEntities.entities.get(entry.qid)));
  }

  const officeBatch = await loadEntities(deps, [...new Set([...officesByPolity.values()].flat())]);
  // A merged office is queried and matched under the QID its pinned object is stored under.
  const resolveOffice = (qid: Qid): Qid => officeBatch.resolved.get(qid) ?? qid;
  for (const [polity, offices] of officesByPolity) {
    officesByPolity.set(polity, [...new Set(offices.map(resolveOffice))]);
  }

  const holdersByOffice = new Map<Qid, Qid[]>();
  for (const office of new Set([...officesByPolity.values()].flat())) {
    holdersByOffice.set(office, await holdersOf(deps.http, office));
  }
  const holderEntities = await loadEntities(deps, [
    ...new Set([...holdersByOffice.values()].flat()),
  ]);

  const route1: RulerRow[] = [];
  const unruled: IdentifiedPolity[] = [];
  for (const entry of alive) {
    if (entry.qid === undefined) {
      route1.push(unruledRow(entry));
      continue;
    }
    const polity: IdentifiedPolity = { ...entry, qid: entry.qid };
    const offices = officesByPolity.get(polity.qid) ?? [];
    const candidates = coveringHolders(offices, holdersByOffice, holderEntities.entities, year);
    const row = buildRow(
      polity,
      polityEntities.entities.get(polity.qid),
      offices,
      candidates,
      officeBatch.byResolved,
      1,
      year,
    );
    route1.push(row);
    if (row.ruler === undefined) unruled.push(polity);
  }

  if (unruled.length === 0) return route1;

  const route2 = await rulerRoute2(deps, unruled, polityEntities.entities, year);
  const recovered = new Map<Qid | undefined, RulerRow>(
    route2.filter((row) => row.ruler !== undefined).map((row) => [row.polity.qid, row]),
  );
  return route1.map((row) =>
    row.ruler === undefined ? (recovered.get(row.polity.qid) ?? row) : row,
  );
}

/**
 * Route 2 for the polities route 1 left unruled: one batched query returns offices that
 * point at the polity through P1001/P17 or holders whose P39 statement carries P642 "of" the
 * polity. Offices are then filtered to head-of-state titles before any holder is picked.
 */
async function rulerRoute2(
  deps: RulerDeps,
  entries: readonly IdentifiedPolity[],
  polityEntities: Map<Qid, WikidataEntity>,
  year: Year,
): Promise<RulerRow[]> {
  const pairs = await route2Pairs(
    deps.http,
    entries.map((entry) => entry.qid),
  );
  if (pairs.length === 0) return [];

  const officeBatch = await loadEntities(deps, [...new Set(pairs.map((pair) => pair.office))]);
  const resolveOffice = (qid: Qid): Qid => officeBatch.resolved.get(qid) ?? qid;
  const resolved = pairs.map((pair) => ({
    polity: pair.polity,
    office: resolveOffice(pair.office),
    holder: pair.holder,
  }));
  const qualified = new Set(
    [...new Set(resolved.map((pair) => pair.office))].filter((office) =>
      qualifiesAsHeadOffice(officeBatch.byResolved.get(office)),
    ),
  );
  const filtered = resolved.filter((pair) => qualified.has(pair.office));
  if (filtered.length === 0) return [];

  const holderEntities = await loadEntities(deps, [
    ...new Set(filtered.map((pair) => pair.holder)),
  ]);

  const rows: RulerRow[] = [];
  for (const entry of entries) {
    // Candidate holders come only from this polity's own pairs. Two polities can share an
    // office QID, and a holder tied to one of them must never become the other's ruler.
    const own = filtered.filter((pair) => pair.polity === entry.qid);
    if (own.length === 0) continue;
    const offices = [...new Set(own.map((pair) => pair.office))];
    const holdersByOffice = new Map<Qid, Qid[]>();
    for (const pair of own) {
      const holders = holdersByOffice.get(pair.office);
      if (holders === undefined) holdersByOffice.set(pair.office, [pair.holder]);
      else if (!holders.includes(pair.holder)) holders.push(pair.holder);
    }
    const candidates = coveringHolders(offices, holdersByOffice, holderEntities.entities, year);
    rows.push(
      buildRow(
        entry,
        polityEntities.get(entry.qid),
        offices,
        candidates,
        officeBatch.byResolved,
        2,
        year,
      ),
    );
  }
  return rows;
}

/**
 * The polities alive in `year`, one per QID. Cliopatria can carry several shapes for the same
 * polity ("Kingdom of England" and "(Kingdom of England)"), so rows sharing a QID merge under
 * the largest shape's name with their areas summed, and that shape places the region. A row
 * whose item was refused as not a polity carries no QID: it merges by name instead and is shown
 * unruled, because the ground it covers is real even when the item behind it is not.
 */
function alivePolities(
  polities: CliopatriaRow[],
  year: Year,
  locator: RegionLocator,
): AlivePolity[] {
  const alive = polities.filter((row) => row.from <= year && row.to >= year);
  // Group first, then choose: the largest single shape names and places the polity, and the
  // areas sum (comparing against a running sum would let a middle shape win).
  const groups = new Map<string, { qid: Qid | undefined; rows: CliopatriaRow[] }>();
  for (const row of alive) {
    const key = row.wikidata ?? `name:${row.name}`;
    const group = groups.get(key);
    if (group === undefined) groups.set(key, { qid: row.wikidata, rows: [row] });
    else group.rows.push(row);
  }
  return [...groups.values()].map(({ qid, rows }) => {
    const largest = rows.reduce((best, row) => (row.areaKm2 > best.areaKm2 ? row : best));
    const areaKm2 = rows.reduce((total, row) => total + row.areaKm2, 0);
    return { row: { ...largest, areaKm2 }, qid, region: regionOf(largest, locator) };
  });
}

/**
 * A polity whose Wikidata item was refused: the ground still shows under Cliopatria's own name,
 * with no ruler and no QID. Evidence names the Cliopatria row, since no Wikidata key pins it.
 */
function unruledRow(entry: AlivePolity): RulerRow {
  return {
    polity: { name: entry.row.name },
    ...(entry.region === undefined ? {} : { region: entry.region }),
    changedHands: false,
    alsoHeld: [],
    evidence: [`cliopatria:${entry.row.name}`],
    route: 1,
  };
}

function regionOf(row: CliopatriaRow, locator: RegionLocator): Region | undefined {
  const point = representativePoint(row);
  return point === undefined ? undefined : locator.regionOf(point.lat, point.lon);
}

/**
 * The point used to place a polity: the centre of its largest part's bounding box when that
 * centre lies on the polity, otherwise the part's first vertex. A representative point must
 * lie on the polity, and a concave part's box centre can fall in its notch.
 */
function representativePoint(row: CliopatriaRow): { lat: number; lon: number } | undefined {
  const parts = prepareGeometry(row.geometry);
  const largest = largestPart(parts);
  if (largest === undefined) return undefined;
  const lat = (largest.minLat + largest.maxLat) / 2;
  const lon = (largest.minLon + largest.maxLon) / 2;
  if (parts.some((part) => partContains(part, lat, lon))) return { lat, lon };
  const first = largest.exterior[0];
  return first === undefined ? undefined : { lat: first[1], lon: first[0] };
}

/** Shoelace area of a ring in degrees²; the sign depends on winding and is discarded. */
function ringArea(ring: readonly Position[]): number {
  const first = ring[0];
  if (first === undefined) return 0;
  let twiceArea = 0;
  let previousLon = first[0];
  let previousLat = first[1];
  for (const [lon, lat] of ring) {
    twiceArea += previousLon * lat - lon * previousLat;
    previousLon = lon;
    previousLat = lat;
  }
  return Math.abs(twiceArea) / 2;
}

/** A part's ground is its exterior minus its holes; degrees² is enough to compare parts. */
function partArea(part: PreparedPart): number {
  let area = ringArea(part.exterior);
  for (const hole of part.holes) area -= ringArea(hole);
  return area;
}

/**
 * The part that represents the polity is the one with the largest area, not the largest
 * bounding box: a long thin strip or a ring around a hole has a big box but little ground.
 */
function largestPart(parts: readonly PreparedPart[]): PreparedPart | undefined {
  let best: PreparedPart | undefined;
  for (const part of parts) {
    if (best === undefined || partArea(part) > partArea(best)) best = part;
  }
  return best;
}

/** A fetched batch with each QID's entity and the pinned key a redirect sent it to. */
interface EntityBatch {
  /** Requested QID to entity, so a polity or holder keeps the key it was asked under. */
  entities: Map<Qid, WikidataEntity>;
  /** Pinned key to entity, for lookups where the QID was resolved through a redirect. */
  byResolved: Map<Qid, WikidataEntity>;
  /** Requested QID to the key its pinned object is stored under. */
  resolved: Map<Qid, Qid>;
}

/**
 * Fetch a batch of items and read each pinned object back from the vault. A deleted item is
 * skipped (it names nothing any more); a merged item is read under the QID it redirects to.
 * Every stage is one batch, never one request per polity, office or holder.
 */
async function loadEntities(deps: RulerDeps, qids: Qid[]): Promise<EntityBatch> {
  const entities = new Map<Qid, WikidataEntity>();
  const byResolved = new Map<Qid, WikidataEntity>();
  const resolved = new Map<Qid, Qid>();
  const unique = [...new Set(qids)];
  if (unique.length === 0) return { entities, byResolved, resolved };
  const { missing, redirects } = await fetchEntities(deps, unique);
  const absent = new Set(missing);
  for (const qid of unique) {
    if (absent.has(qid)) continue;
    const target = redirects[qid] ?? qid;
    resolved.set(qid, target);
    const stored = await deps.vault.get("wikidata", target);
    if (stored.status !== "hit") {
      throw new Error(`vault holds no pinned Wikidata entity ${qid} after fetch`);
    }
    const entity = parseEntity(JSON.parse(DECODER.decode(stored.bytes)));
    entities.set(qid, entity);
    byResolved.set(target, entity);
  }
  return { entities, byResolved, resolved };
}

/** P1906 at its best rank, deduplicated in statement order. */
function officesOf(entity: WikidataEntity | undefined): Qid[] {
  if (entity === undefined) return [];
  const offices: Qid[] = [];
  const seen = new Set<Qid>();
  for (const statement of rankedStatements(entity.claims.P1906)) {
    if (statement.value.kind !== "item" || seen.has(statement.value.qid)) continue;
    seen.add(statement.value.qid);
    offices.push(statement.value.qid);
  }
  return offices;
}

async function holdersOf(http: HttpClient, office: Qid): Promise<Qid[]> {
  const query = `SELECT DISTINCT ?holder WHERE { ?holder p:P39/ps:P39 wd:${office} . }`;
  const response = await sparqlQuery(http, query, HolderResponseSchema, office);
  return response.results.bindings.map((binding) => binding.holder);
}

/** One (polity, office, holder) row the route-2 query returns. */
interface Route2Pair {
  polity: Qid;
  office: Qid;
  holder: Qid;
}

async function route2Pairs(http: HttpClient, polities: readonly Qid[]): Promise<Route2Pair[]> {
  const values = polities.map((qid) => `wd:${qid}`).join(" ");
  const query = `SELECT DISTINCT ?polity ?office ?holder WHERE {
  VALUES ?polity { ${values} }
  {
    { ?office wdt:P1001 ?polity } UNION { ?office wdt:P17 ?polity }
    ?holder wdt:P39 ?office .
  } UNION {
    ?holder p:P39 ?statement .
    ?statement ps:P39 ?office .
    { ?statement pq:P642 ?polity } UNION { ?statement pq:P1001 ?polity }
  }
}`;
  const response = await sparqlQuery(http, query, Route2ResponseSchema, "route 2");
  return response.results.bindings;
}

async function sparqlQuery<T>(
  http: HttpClient,
  query: string,
  schema: z.ZodType<T>,
  subject: string,
): Promise<T> {
  const url = `${SPARQL_ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  const bytes = await http.getBytes(url);
  let json: unknown;
  try {
    json = JSON.parse(DECODER.decode(bytes));
  } catch (error) {
    throw new Error(
      `SPARQL response for ${subject} is not JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`SPARQL response for ${subject} failed validation: ${parsed.error.message}`);
  }
  return parsed.data;
}

/** One row, choosing the office and then its holder; the same code serves both routes. */
function buildRow(
  entry: IdentifiedPolity,
  polityEntity: WikidataEntity | undefined,
  offices: readonly Qid[],
  candidates: readonly CandidateHolder[],
  officeEntities: Map<Qid, WikidataEntity>,
  route: 1 | 2,
  year: Year,
): RulerRow {
  const chosen = pickOfficeCandidates(candidates, officeEntities, year);
  const first = chosen[0];
  const base: RulerRow = {
    polity: { qid: entry.qid, name: polityEntity?.label ?? entry.row.name },
    ...(entry.region === undefined ? {} : { region: entry.region }),
    // A change of hands is a succession inside the unit: a holder whose span starts in the year
    // replaced the one before, however many co-holders the office also has.
    changedHands: chosen.some((candidate) => candidate.span.start?.year === year),
    alsoHeld: chosen.slice(1).map((candidate) => ({ qid: candidate.qid, name: candidate.name })),
    evidence: evidenceOf(entry.qid, offices, candidates),
    route,
  };
  if (first === undefined) return base;
  const title = officeEntities.get(first.office)?.label;
  return {
    ...base,
    ruler: { qid: first.qid, name: first.name },
    ...(title === undefined ? {} : { title }),
    reign: first.span,
  };
}

/**
 * The holder ranking page and route 2 share. Two offices each with a covering holder is not a
 * change of hands, so the office is chosen first: a head-of-state office outranks any other,
 * then the lower QID. Within the office the holder ranks in two tiers: a span that starts in
 * the year is a succession and outranks one that began earlier (latest start, then latest end,
 * then lowest QID); when neither began in the year the two co-hold, and the longer tenure wins
 * (then the earlier start, then the lowest QID).
 */
function pickOfficeCandidates(
  candidates: readonly CandidateHolder[],
  officeEntities: Map<Qid, WikidataEntity>,
  year: Year,
): CandidateHolder[] {
  const byOffice = new Map<Qid, CandidateHolder[]>();
  for (const candidate of candidates) {
    const holders = byOffice.get(candidate.office);
    if (holders === undefined) byOffice.set(candidate.office, [candidate]);
    else holders.push(candidate);
  }
  const chosen = [...byOffice.keys()].sort((a, b) => officePreference(a, b, officeEntities))[0];
  if (chosen === undefined) return [];
  return (byOffice.get(chosen) ?? []).slice().sort((a, b) => compareCandidates(a, b, year));
}

function officePreference(a: Qid, b: Qid, officeEntities: Map<Qid, WikidataEntity>): number {
  return (
    Number(qualifiesAsHeadOffice(officeEntities.get(b))) -
      Number(qualifiesAsHeadOffice(officeEntities.get(a))) || qidNumber(a) - qidNumber(b)
  );
}

/**
 * An office is a head-of-state title only with a head class, a ruler word in its label and no
 * subordinate word. Every non-deprecated P31 statement is read: a preferred non-head class must
 * not hide a normal head class on the same office.
 */
function qualifiesAsHeadOffice(entity: WikidataEntity | undefined): boolean {
  if (entity === undefined) return false;
  const classes = (entity.claims.P31 ?? []).flatMap((statement) =>
    statement.rank !== "deprecated" && statement.value.kind === "item" ? [statement.value.qid] : [],
  );
  if (!classes.some((qid) => HEAD_OFFICE_CLASSES.has(qid))) return false;
  const label = entity.label?.toLowerCase();
  if (label === undefined) return false;
  if (SUBORDINATE_WORDS.some((word) => label.includes(word))) return false;
  return HEAD_TITLE_WORDS.some((word) => label.includes(word));
}

/** Holders whose best-ranked P39 statement for one of the offices spans the year. */
function coveringHolders(
  offices: readonly Qid[],
  holdersByOffice: Map<Qid, Qid[]>,
  holderEntities: Map<Qid, WikidataEntity>,
  year: Year,
): CandidateHolder[] {
  const candidates: CandidateHolder[] = [];
  for (const office of offices) {
    for (const qid of holdersByOffice.get(office) ?? []) {
      const holder = holderEntities.get(qid);
      if (holder === undefined) continue;
      const span = coveringSpan(holder, office, year);
      if (span === undefined) continue;
      candidates.push({ office, qid, name: holder.label ?? qid, span });
    }
  }
  return candidates;
}

function coveringSpan(holder: WikidataEntity, office: Qid, year: Year): DateSpan | undefined {
  // Rank the office's own statements, not all of the holder's: a preferred statement for a
  // different office must not hide the normal one that actually names this office. Rank only
  // the statements that carry a date, mirroring `resolveDate`: a preferred statement without
  // P580/P582 must not hide a dated normal one.
  const matching = (holder.claims.P39 ?? []).filter(
    (statement) =>
      statement.rank !== "deprecated" &&
      statement.value.kind === "item" &&
      statement.value.qid === office,
  );
  const datedPreferred = matching.filter(
    (statement) => statement.rank === "preferred" && spanOf(statement) !== undefined,
  );
  const datedNormal = matching.filter(
    (statement) => statement.rank === "normal" && spanOf(statement) !== undefined,
  );
  for (const statement of datedPreferred.length > 0 ? datedPreferred : datedNormal) {
    const span = spanOf(statement);
    if (span !== undefined && containsYear(span, year)) return span;
  }
  return undefined;
}

function spanOf(statement: Statement): DateSpan | undefined {
  // Build each end with the statement's own qualifiers, as `resolveDate` does, so P1480
  // circa/disputed and P1319/P1326 earliest/latest survive into the span.
  const start = qualifierDate(statement.qualifiers.P580, statement.qualifiers);
  const end = qualifierDate(statement.qualifiers.P582, statement.qualifiers);
  if (start === undefined && end === undefined) return undefined;
  return {
    ...(start === undefined ? {} : { start }),
    ...(end === undefined ? {} : { end }),
  };
}

function qualifierDate(
  values: StatementValue[] | undefined,
  qualifiers: Record<string, StatementValue[]>,
): HistoricalDate | undefined {
  for (const value of values ?? []) {
    if (value.kind !== "time") continue;
    const result = toHistoricalDate(value, qualifiers);
    if (result.ok) return result.date;
  }
  return undefined;
}

/** A missing end means the reign is open; a missing start means it reaches back without a bound. */
function containsYear(span: DateSpan, year: Year): boolean {
  if (span.start !== undefined && span.start.year > year) return false;
  return span.end === undefined || year <= span.end.year;
}

/**
 * One total order (a set of pairwise preferences was cyclic for three holders). A holder whose
 * span starts in the year outranks one that began earlier: the year is showing a change of
 * hands, and against the predecessor the later start is the newer holder. Among such holders
 * the latest start wins, then the latest end, then the lowest QID. When neither began in the
 * year the two are co-holders, and the longer tenure wins (an unknown end runs to the year,
 * an unknown start begins at it), then the earlier start, then the lowest QID. Ranking a
 * co-holder by latest start alone would hand the office to a junior co-holder.
 */
function compareCandidates(a: CandidateHolder, b: CandidateHolder, year: Year): number {
  const aStartsInYear = a.span.start?.year === year;
  const bStartsInYear = b.span.start?.year === year;
  if (aStartsInYear !== bStartsInYear) return aStartsInYear ? -1 : 1;
  if (aStartsInYear) {
    return (
      compareStarts(a.span.start, b.span.start) ||
      compareEnds(a.span.end, b.span.end) ||
      qidNumber(a.qid) - qidNumber(b.qid)
    );
  }
  return (
    tenure(b.span, year) - tenure(a.span, year) ||
    compareStarts(b.span.start, a.span.start) ||
    qidNumber(a.qid) - qidNumber(b.qid)
  );
}

/** A span's length up to the year: a missing end runs to the year, a missing start begins at it. */
function tenure(span: DateSpan, year: Year): number {
  return (span.end?.year ?? year) - (span.start?.year ?? year);
}

function compareEnds(a: HistoricalDate | undefined, b: HistoricalDate | undefined): number {
  const left = a?.year ?? Number.POSITIVE_INFINITY;
  const right = b?.year ?? Number.POSITIVE_INFINITY;
  return left === right ? 0 : right - left;
}

function compareStarts(a: HistoricalDate | undefined, b: HistoricalDate | undefined): number {
  const left = a?.year ?? Number.NEGATIVE_INFINITY;
  const right = b?.year ?? Number.NEGATIVE_INFINITY;
  return left === right ? 0 : right - left;
}

function evidenceOf(
  polity: Qid,
  offices: readonly Qid[],
  candidates: readonly CandidateHolder[],
): string[] {
  return [...new Set<string>([polity, ...offices, ...candidates.map((entry) => entry.qid)])];
}

/** One alive polity with the region the row needs; the QID is absent when its item was refused. */
interface AlivePolity {
  row: CliopatriaRow;
  qid: Qid | undefined;
  region: Region | undefined;
}

/** An alive polity whose Wikidata item is known; only these can be looked up or ruled. */
type IdentifiedPolity = AlivePolity & { qid: Qid };

function compareAlive(a: AlivePolity, b: AlivePolity): number {
  return (
    regionOrder(a.region) - regionOrder(b.region) ||
    b.row.areaKm2 - a.row.areaKm2 ||
    compareQids(a.qid, b.qid)
  );
}

/** Identified polities order by QID number; refused ones come after all of them. */
function compareQids(a: Qid | undefined, b: Qid | undefined): number {
  if (a === undefined || b === undefined) return a === b ? 0 : a === undefined ? 1 : -1;
  return qidNumber(a) - qidNumber(b);
}

function regionOrder(region: Region | undefined): number {
  return region === undefined ? REGIONS.length : REGIONS.indexOf(region);
}

function qidNumber(qid: string): number {
  return Number(qid.slice(1));
}
