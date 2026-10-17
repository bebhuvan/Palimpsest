import { addYears, type DateRole, type Qid, QidSchema, type Year } from "@palimpsest/contracts";
import { z } from "zod";
import type { HttpClient } from "./http";

const ENDPOINT = "https://query.wikidata.org/sparql";
const ENTITY_PREFIX = "http://www.wikidata.org/entity/";

/** The dated properties a year dossier draws candidates from, keyed by Wikidata property id. */
export const DISCOVERY_PROPERTIES = {
  P569: "born",
  P570: "died",
  P585: "happened",
  P580: "began",
  P582: "ended",
  P571: "founded",
  P577: "published",
} as const satisfies Record<string, DateRole>;

const VIA_ORDER = Object.values(DISCOVERY_PROPERTIES);

export type DiscoveryVia = (typeof DISCOVERY_PROPERTIES)[keyof typeof DISCOVERY_PROPERTIES];

/**
 * The place-side properties a place-era draws candidates from, keyed by Wikidata property id.
 * Each names how the item is tied to the unit place: where it is, where it was made, or a
 * person's birth/death place.
 */
export const PLACE_PROPERTIES = {
  P276: "location",
  P131: "territory",
  P19: "birthplace",
  P20: "deathplace",
  P1071: "creation",
} as const;

type PlaceWhere = (typeof PLACE_PROPERTIES)[keyof typeof PLACE_PROPERTIES];

export interface Discovered {
  qid: Qid;
  sitelinks: number;
  via: DiscoveryVia[];
  /** How the item's own date was found: a year-or-finer window, or a decade's window. */
  precision: "year" | "decade";
}

/** A discovered item tied to a place, and how it is tied. Never a date: the harvest re-reads it. */
export interface DiscoveredPlace {
  qid: Qid;
  sitelinks: number;
  via: DiscoveryVia[];
  where: PlaceWhere;
}

const ItemValueSchema = z.object({ value: z.string() }).transform((entry) => {
  if (!entry.value.startsWith(ENTITY_PREFIX)) {
    throw new Error(`SPARQL binding item is not a Wikidata entity URI: ${entry.value}`);
  }
  const qid = QidSchema.safeParse(entry.value.slice(ENTITY_PREFIX.length));
  if (!qid.success) {
    throw new Error(`SPARQL binding item is not a Wikidata item id: ${entry.value}`);
  }
  return qid.data;
});

const SitelinksValueSchema = z
  .object({ value: z.string().regex(/^\d+$/, "sitelinks must be a non-negative integer") })
  .transform((entry) => Number(entry.value));

const VIA_LABELS: readonly DiscoveryVia[] = Object.values(DISCOVERY_PROPERTIES);

const ViaValueSchema = z.object({ value: z.string() }).transform((entry) => {
  const via = VIA_LABELS.find((label) => label === entry.value);
  if (via === undefined) {
    throw new Error(`SPARQL binding via is not a discovery via: ${entry.value}`);
  }
  return via;
});

// Only the shape read below is asserted; the rest of the SPARQL envelope is ignored.
const SparqlResponseSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({
        item: ItemValueSchema,
        sitelinks: SitelinksValueSchema,
        via: ViaValueSchema.optional(),
      }),
    ),
  }),
});

type Binding = z.infer<typeof SparqlResponseSchema>["results"]["bindings"][number];

interface FoundEntry {
  sitelinks: number;
  via: DiscoveryVia[];
  precision: "year" | "decade";
}

/**
 * Discover the Wikidata items whose own dates fall near `year`, as QIDs with a prominence
 * count only. Dates are never read here: the query service and the entity JSON number BCE
 * years differently, and precision, calendar and qualifiers live in the JSON, so the
 * harvest re-reads every date from the pinned entity.
 * A second query per property finds decade-precision items in the decade containing the year
 * (their value sits on the decade's first day, so no Julian padding); an item found both ways is
 * kept as year precision.
 */
export async function discoverYear(deps: { http: HttpClient }, year: Year): Promise<Discovered[]> {
  const yearWindow = sparqlWindow(year);
  const decadeWindow = sparqlDecadeWindow(year);
  const found = new Map<Qid, FoundEntry>();

  // Serial: the query service asks clients not to parallelize, and a failed property must
  // abort the whole year rather than leave a silently partial candidate set.
  for (const [property, via] of Object.entries(DISCOVERY_PROPERTIES)) {
    const yearBindings = await query(deps.http, property, sparqlQuery(property, yearWindow));
    merge(found, yearBindings, via, "year");
    const decadeBindings = await query(
      deps.http,
      property,
      sparqlDecadeQuery(property, decadeWindow),
    );
    merge(found, decadeBindings, via, "decade");
  }

  return [...found.entries()]
    .map(([qid, entry]) => ({
      qid,
      sitelinks: entry.sitelinks,
      via: entry.via,
      precision: entry.precision,
    }))
    .sort(compareDiscovery);
}

/**
 * Discover the Wikidata items tied to `place` by one of PLACE_PROPERTIES whose own date falls in
 * `span`, as QIDs with a prominence count and the tie. Dates are never read here: the query
 * service and the entity JSON number BCE years differently, and precision and calendar live in
 * the JSON, so the harvest re-reads every date from the pinned entity. One query per place
 * property unions the date properties inside it, so an item's tie and its date agree.
 */
export async function discoverPlace(
  deps: { http: HttpClient },
  place: Qid,
  span: { start: Year; end: Year },
): Promise<DiscoveredPlace[]> {
  const window = sparqlSpanWindow(span);
  const found = new Map<Qid, FoundPlaceEntry>();

  // Serial: the query service asks clients not to parallelize, and a failed property must
  // abort the whole place-era rather than leave a silently partial candidate set.
  for (const [property, where] of Object.entries(PLACE_PROPERTIES)) {
    const bindings = await query(deps.http, property, placeSparql(property, place, window));
    mergePlace(found, bindings, where);
  }

  return [...found.entries()]
    .map(([qid, entry]) => ({
      qid,
      sitelinks: entry.sitelinks,
      // Union-query rows arrive in no fixed order; a fixed via order keeps builds identical.
      via: VIA_ORDER.filter((via) => entry.via.includes(via)),
      where: entry.where,
    }))
    .sort(compareDiscovery);
}

interface FoundPlaceEntry {
  sitelinks: number;
  via: DiscoveryVia[];
  where: PlaceWhere;
}

function mergePlace(
  found: Map<Qid, FoundPlaceEntry>,
  bindings: Binding[],
  where: PlaceWhere,
): void {
  for (const binding of bindings) {
    const via = binding.via;
    if (via === undefined) throw new Error("a place SPARQL binding carried no via");
    const entry = found.get(binding.item);
    if (entry === undefined) {
      found.set(binding.item, { sitelinks: binding.sitelinks, via: [via], where });
      continue;
    }
    if (!entry.via.includes(via)) entry.via.push(via);
    // The first place property that found the item names its tie; a later one does not overwrite.
  }
}

function compareDiscovery(
  a: { qid: Qid; sitelinks: number },
  b: { qid: Qid; sitelinks: number },
): number {
  return b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid);
}

/**
 * The span's window in the query service's numbering: the start end uses the year window's low
 * bound and the end end its high bound, so the Julian padding that catches day and month dates
 * at each edge still applies. Precision 8 is a decade: the query keeps decades, so a decade
 * whose first day falls in the window and whose span overlaps the band is found, and the
 * harvest re-checks every date anyway.
 */
function sparqlSpanWindow(span: { start: Year; end: Year }): SparqlWindow {
  // Reach back ten years: a decade value sits on its decade's first day (1401–1450 overlaps the
  // 1400s, stored at 1400-01-01, before the band starts). The harvest re-checks every date, so
  // the few year-precision items this admits from the decade before are dropped there.
  const start = sparqlWindow(addYears(span.start, -10) as Year);
  const end = sparqlWindow(span.end);
  return { lo: start.lo, hi: end.hi, yearEnd: end.yearEnd };
}

function placeSparql(property: string, place: Qid, window: SparqlWindow): string {
  const branches = Object.entries(DISCOVERY_PROPERTIES)
    .map(([dateProperty, via]) => dateBranch(dateProperty, via, window))
    .join(" UNION ");
  // hint:rangeSafe is what makes the FILTER fast (measured live 2026-09-28, see sparqlQuery); the
  // sitelinks filter drops items with no article in any language, whose dates are all the evidence
  // they carry. The time pattern and its filters repeat inside every union branch on purpose: one
  // shared time filter outside the union made the service scan every time value (the P19 branch
  // took 51 s and timed out; each branch filtered separately returns in under a second).
  return `SELECT ?item ?sitelinks ?via WHERE {
  ?item wdt:${property} wd:${place} .
  ${branches}
  ?item wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks > 0)
}`;
}

function dateBranch(dateProperty: string, via: DiscoveryVia, window: SparqlWindow): string {
  // The second FILTER keeps a year-precision date of the year after the span's end out of the
  // padded window, exactly as the year query does.
  return `{
    ?item p:${dateProperty}/psv:${dateProperty} ?value .
    ?value wikibase:timeValue ?time . hint:Prior hint:rangeSafe true .
    ?value wikibase:timePrecision ?precision .
    FILTER(?precision >= 8 && ?time >= "${window.lo}"^^xsd:dateTime && ?time < "${window.hi}"^^xsd:dateTime)
    FILTER(?precision >= 10 || ?time < "${window.yearEnd}"^^xsd:dateTime)
    BIND("${via}" AS ?via)
  }`;
}

function merge(
  found: Map<Qid, FoundEntry>,
  bindings: Binding[],
  via: DiscoveryVia,
  precision: "year" | "decade",
): void {
  for (const binding of bindings) {
    const entry = found.get(binding.item);
    if (entry === undefined) {
      found.set(binding.item, { sitelinks: binding.sitelinks, via: [via], precision });
      continue;
    }
    // An item with two statements of one property in the window comes back once per statement.
    if (!entry.via.includes(via)) entry.via.push(via);
    // A decade window never downgrades an item the year window already seated exactly.
    if (precision === "year") entry.precision = "year";
  }
}

function qidNumber(qid: Qid): number {
  return Number(qid.slice(1));
}

function sparqlQuery(property: string, window: SparqlWindow): string {
  // hint:rangeSafe is what makes the FILTER fast: without it the same queries took ~20 s and
  // several hit the 60 s gateway timeout; with it, 1543 births returned 400 rows in 1.9 s and
  // 1950 births 38,245 rows in 9.6 s (measured live 2026-09-28). Keep the hint.
  // An item with no article in any language has no prose evidence and no cross-language
  // prominence; without the sitelinks filter 1950 returned 316,088 items instead of 87,931.
  return `SELECT ?item ?sitelinks WHERE {
  ?item p:${property}/psv:${property} ?value .
  ?value wikibase:timeValue ?time . hint:Prior hint:rangeSafe true .
  ?value wikibase:timePrecision ?precision .
  FILTER(?precision >= 9 && ?time >= "${window.lo}"^^xsd:dateTime && ?time < "${window.hi}"^^xsd:dateTime)
  FILTER(?precision >= 10 || ?time < "${window.yearEnd}"^^xsd:dateTime)
  ?item wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks > 0)
}`;
}

function sparqlDecadeQuery(property: string, window: SparqlDecadeWindow): string {
  // No year-end filter here: precision = 8 already excludes the next decade's year-precision
  // dates, and a decade value sits on the decade's first day with no calendar shift.
  return `SELECT ?item ?sitelinks WHERE {
  ?item p:${property}/psv:${property} ?value .
  ?value wikibase:timeValue ?time . hint:Prior hint:rangeSafe true .
  ?value wikibase:timePrecision ?precision .
  FILTER(?precision = 8 && ?time >= "${window.lo}"^^xsd:dateTime && ?time < "${window.hi}"^^xsd:dateTime)
  ?item wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks > 0)
}`;
}

interface SparqlWindow {
  lo: string;
  hi: string;
  yearEnd: string;
}

interface SparqlDecadeWindow {
  lo: string;
  hi: string;
}

/**
 * The query service's window for a year as the entity JSON numbers it (measured live
 * 2026-09-28 on Q47353, Q619 and the 1543 harvest):
 * - BCE: the service counts astronomically (it has a year 0), so JSON -0300 is -0299 there.
 * - Julian dates are stored converted to Gregorian (Copernicus's death, 24 May 1543 Julian,
 *   is 3 June there), so a day or month date near the year's edge can shift across it by the
 *   calendars' gap for that century. The window is padded by exactly that gap, and only for
 *   day and month dates: a year-precision date sits on 1 January, and a month of padding once
 *   let every year-precision item of the next year in (1543 dropped 498 of them).
 */
function sparqlWindow(year: Year): SparqlWindow {
  const astronomical = astronomicalYear(year);
  const padDays = julianGregorianGapDays(astronomical) + 1;
  const start = utcStartOf(astronomical);
  const end = utcStartOf(astronomical + 1);
  return {
    lo: sparqlLiteral(start - padDays * DAY_MS),
    hi: sparqlLiteral(end + padDays * DAY_MS),
    yearEnd: sparqlLiteral(end),
  };
}

/**
 * The query service's window for the decade containing `year`, in its astronomical numbering.
 * The decade is the entity JSON's (the 300s BCE runs -309…-300, not -300…-291), so its bounds
 * are converted the same way the year window converts a year: the service has a year zero,
 * so a BCE bound shifts by one. No Julian padding: a decade value sits on the decade's first day.
 */
function sparqlDecadeWindow(year: Year): SparqlDecadeWindow {
  const decade = Math.floor(Math.abs(year) / 10) * 10;
  const start = year < 0 ? -(decade + 9) : decade;
  const end = year < 0 ? -(decade - 1) : decade + 10;
  return {
    lo: sparqlLiteral(utcStartOf(astronomicalYear(start))),
    hi: sparqlLiteral(utcStartOf(astronomicalYear(end))),
  };
}

/** The query service counts astronomically (it has a year zero); the entity JSON does not. */
function astronomicalYear(year: number): number {
  return year < 0 ? year + 1 : year;
}

const DAY_MS = 86_400_000;

/** Days between the Julian and proleptic Gregorian calendars in a year: 10 in 1543, 28 near 3500 BCE. */
function julianGregorianGapDays(astronomicalYear: number): number {
  const century = Math.floor(astronomicalYear / 100);
  return Math.abs(century - Math.floor(astronomicalYear / 400) - 2);
}

function utcStartOf(astronomicalYear: number): number {
  const date = new Date(0);
  date.setUTCFullYear(astronomicalYear, 0, 1);
  return date.getTime();
}

/** SPARQL dateTime literals carry a sign and at least four digits: `-0299-12-22T00:00:00Z`. */
function sparqlLiteral(ms: number): string {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const sign = year < 0 ? "-" : "+";
  const digits = String(Math.abs(year)).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${sign}${digits}-${month}-${day}T00:00:00Z`;
}

async function query(http: HttpClient, property: string, sparql: string): Promise<Binding[]> {
  const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(sparql)}`;
  const bytes = await http.getBytes(url);
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    throw new Error(
      `SPARQL response from ${url} is not JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const parsed = SparqlResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(
      `SPARQL response for ${property} from ${url} failed validation: ${parsed.error.message}`,
    );
  }
  return parsed.data.results.bindings;
}
