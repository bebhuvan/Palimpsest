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
import { type PreparedPart, partContains, prepareGeometry } from "./geometry";
import type { RegionLocator } from "./regions";

/** A polity or person the panel names, always keyed by the QID its evidence is pinned under. */
interface RulerRef {
  qid: Qid;
  name: string;
}

export interface RulerRow {
  polity: RulerRef;
  region?: Region;
  /** Absent when the polity has no office, or no holder's span covers the year. */
  ruler?: RulerRef;
  /** The office's English label, the title the ruler held. */
  title?: string;
  reign?: DateSpan;
  /** True when another holder also reigned inside the year. */
  changedHands: boolean;
  /** The other holders alive in the year, ruler excluded, latest end first. */
  alsoHeld: RulerRef[];
  /** Every pinned key the row reads: the polity QID, its office QIDs and the covering holder QIDs. */
  evidence: string[];
}

interface RulerDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

const SPARQL_ENDPOINT = "https://query.wikidata.org/sparql";
const ENTITY_PREFIX = "http://www.wikidata.org/entity/";
const DECODER = new TextDecoder();

// The office holder query is deliberately QIDs-only: the query service numbers dates
// differently from the entity JSON, and precision, calendar and qualifiers only exist in
// the JSON, so every span is re-read from the pinned holder afterwards.
const HolderValueSchema = z.object({ value: z.string() }).transform((entry) => {
  if (!entry.value.startsWith(ENTITY_PREFIX)) {
    throw new Error(`SPARQL holder binding is not a Wikidata entity URI: ${entry.value}`);
  }
  return QidSchema.parse(entry.value.slice(ENTITY_PREFIX.length));
});

const HolderResponseSchema = z.object({
  results: z.object({ bindings: z.array(z.object({ holder: HolderValueSchema })) }),
});

/** One holder whose reign covers the target year, with the office that made them a candidate. */
interface CandidateHolder {
  office: Qid;
  qid: Qid;
  name: string;
  span: DateSpan;
}

/**
 * The polities alive in `year`, each placed on the fairness grid and given the ruler whose
 * reign covers it (BUILD_PLAN §4.3 "Who held the ground"). Polities without an office or
 * without a dated holder still appear, ruler undefined: the panel shows the ground, and an
 * honest gap is better than a guessed name.
 */
export async function rulersInYear(
  deps: RulerDeps,
  polities: CliopatriaRow[],
  locator: RegionLocator,
  year: Year,
): Promise<RulerRow[]> {
  const alive = alivePolities(polities, year).map((row) => ({
    row,
    qid: row.wikidata,
    region: regionOf(row, locator),
  }));
  alive.sort(compareAlive);

  const polityEntities = await loadEntities(
    deps,
    alive.map((entry) => entry.qid),
  );
  const officesByPolity = new Map<Qid, Qid[]>();
  const offices = new Set<Qid>();
  for (const entry of alive) {
    const held = officesOf(polityEntities.get(entry.qid));
    officesByPolity.set(entry.qid, held);
    for (const office of held) offices.add(office);
  }

  const officeEntities = await loadEntities(deps, [...offices]);
  const holdersByOffice = new Map<Qid, Qid[]>();
  for (const office of offices) {
    holdersByOffice.set(office, await holdersOf(deps.http, office));
  }
  const holderQids = [...new Set([...holdersByOffice.values()].flat())];
  const holderEntities = await loadEntities(deps, holderQids);

  return alive.map((entry) =>
    toRow(
      entry,
      polityEntities,
      officesByPolity,
      officeEntities,
      holdersByOffice,
      holderEntities,
      year,
    ),
  );
}

/** The alive window is inclusive and a polity without a Wikidata item has no ruler to look up. */
function alivePolities(
  polities: CliopatriaRow[],
  year: Year,
): (CliopatriaRow & { wikidata: Qid })[] {
  return polities.filter(
    (row): row is CliopatriaRow & { wikidata: Qid } =>
      row.wikidata !== undefined && row.from <= year && year <= row.to,
  );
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

/**
 * Fetch a batch of items and read each pinned object back from the vault. A deleted item is
 * skipped (it names nothing any more); a merged item is read under the QID it redirects to.
 * Every stage is one batch, never one request per polity, office or holder.
 */
async function loadEntities(deps: RulerDeps, qids: Qid[]): Promise<Map<Qid, WikidataEntity>> {
  const entities = new Map<Qid, WikidataEntity>();
  const unique = [...new Set(qids)];
  if (unique.length === 0) return entities;
  const { missing, redirects } = await fetchEntities(deps, unique);
  const absent = new Set(missing);
  for (const qid of unique) {
    if (absent.has(qid)) continue;
    const stored = await deps.vault.get("wikidata", redirects[qid] ?? qid);
    if (stored.status !== "hit") {
      throw new Error(`vault holds no pinned Wikidata entity ${qid} after fetch`);
    }
    entities.set(qid, parseEntity(JSON.parse(DECODER.decode(stored.bytes))));
  }
  return entities;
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
  const url = `${SPARQL_ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  const bytes = await http.getBytes(url);
  let json: unknown;
  try {
    json = JSON.parse(DECODER.decode(bytes));
  } catch (error) {
    throw new Error(
      `SPARQL response for ${office} is not JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const parsed = HolderResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(
      `SPARQL holder response for ${office} failed validation: ${parsed.error.message}`,
    );
  }
  return parsed.data.results.bindings.map((binding) => binding.holder);
}

function toRow(
  entry: { row: CliopatriaRow; qid: Qid; region: Region | undefined },
  polityEntities: Map<Qid, WikidataEntity>,
  officesByPolity: Map<Qid, Qid[]>,
  officeEntities: Map<Qid, WikidataEntity>,
  holdersByOffice: Map<Qid, Qid[]>,
  holderEntities: Map<Qid, WikidataEntity>,
  year: Year,
): RulerRow {
  const entity = polityEntities.get(entry.qid);
  const offices = officesByPolity.get(entry.qid) ?? [];
  const candidates = coveringHolders(offices, holdersByOffice, holderEntities, year);
  const base: RulerRow = {
    polity: { qid: entry.qid, name: entity?.label ?? entry.row.name },
    ...(entry.region === undefined ? {} : { region: entry.region }),
    changedHands: candidates.length > 1,
    alsoHeld: [],
    evidence: evidenceOf(entry.qid, offices, candidates),
  };
  const chosen = candidates[0];
  if (chosen === undefined) return base;
  const others = candidates.slice(1).map((candidate) => ({
    qid: candidate.qid,
    name: candidate.name,
  }));
  const title = officeEntities.get(chosen.office)?.label;
  return {
    ...base,
    ruler: { qid: chosen.qid, name: chosen.name },
    ...(title === undefined ? {} : { title }),
    reign: chosen.span,
    alsoHeld: others,
  };
}

/** Holders whose best-ranked P39 statement for an office spans the year, latest end first. */
function coveringHolders(
  offices: readonly Qid[],
  holdersByOffice: Map<Qid, Qid[]>,
  holderEntities: Map<Qid, WikidataEntity>,
  year: Year,
): CandidateHolder[] {
  const byHolder = new Map<Qid, CandidateHolder>();
  for (const office of offices) {
    for (const qid of holdersByOffice.get(office) ?? []) {
      if (byHolder.has(qid)) continue;
      const holder = holderEntities.get(qid);
      if (holder === undefined) continue;
      const span = coveringSpan(holder, office, year);
      if (span === undefined) continue;
      byHolder.set(qid, { office, qid, name: holder.label ?? qid, span });
    }
  }
  return [...byHolder.values()].sort(compareCandidates);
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
  const start = qualifierDate(statement.qualifiers.P580);
  const end = qualifierDate(statement.qualifiers.P582);
  if (start === undefined && end === undefined) return undefined;
  return {
    ...(start === undefined ? {} : { start }),
    ...(end === undefined ? {} : { end }),
  };
}

function qualifierDate(values: StatementValue[] | undefined): HistoricalDate | undefined {
  for (const value of values ?? []) {
    if (value.kind !== "time") continue;
    const result = toHistoricalDate(value, {});
    if (result.ok) return result.date;
  }
  return undefined;
}

/** A holder lacking a start date says nothing about when they reigned; a missing end means still holding. */
function containsYear(span: DateSpan, year: Year): boolean {
  if (span.start === undefined || span.start.year > year) return false;
  return span.end === undefined || year <= span.end.year;
}

/** The holder still reigning at the year's end wins; the latest start breaks a same-end tie. */
function compareCandidates(a: CandidateHolder, b: CandidateHolder): number {
  return (
    compareEnds(a.span.end, b.span.end) ||
    compareStarts(a.span.start, b.span.start) ||
    qidNumber(a.qid) - qidNumber(b.qid)
  );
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

/** One alive polity with the QID and region the row needs; the input rows' optional QID is narrowed here. */
interface AlivePolity {
  row: CliopatriaRow & { wikidata: Qid };
  qid: Qid;
  region: Region | undefined;
}

function compareAlive(a: AlivePolity, b: AlivePolity): number {
  return (
    regionOrder(a.region) - regionOrder(b.region) ||
    b.row.areaKm2 - a.row.areaKm2 ||
    qidNumber(a.qid) - qidNumber(b.qid)
  );
}

function regionOrder(region: Region | undefined): number {
  return region === undefined ? REGIONS.length : REGIONS.indexOf(region);
}

function qidNumber(qid: string): number {
  return Number(qid.slice(1));
}
