import { type Qid, QidSchema, type Year } from "@palimpsest/contracts";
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
} as const;

export type DiscoveryVia = (typeof DISCOVERY_PROPERTIES)[keyof typeof DISCOVERY_PROPERTIES];

export interface Discovered {
  qid: Qid;
  sitelinks: number;
  via: DiscoveryVia[];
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

// Only the shape read below is asserted; the rest of the SPARQL envelope is ignored.
const SparqlResponseSchema = z.object({
  results: z.object({
    bindings: z.array(z.object({ item: ItemValueSchema, sitelinks: SitelinksValueSchema })),
  }),
});

type Binding = z.infer<typeof SparqlResponseSchema>["results"]["bindings"][number];

/**
 * Discover the Wikidata items whose own dates fall near `year`, as QIDs with a prominence
 * count only. Dates are never read here: the query service and the entity JSON number BCE
 * years differently, and precision, calendar and qualifiers live in the JSON, so the
 * harvest re-reads every date from the pinned entity.
 */
export async function discoverYear(deps: { http: HttpClient }, year: Year): Promise<Discovered[]> {
  const { lo, hi } = sparqlWindow(year);
  const found = new Map<Qid, { sitelinks: number; via: DiscoveryVia[] }>();

  // Serial: the query service asks clients not to parallelize, and a failed property must
  // abort the whole year rather than leave a silently partial candidate set.
  for (const [property, via] of Object.entries(DISCOVERY_PROPERTIES)) {
    const bindings = await query(deps.http, property, lo, hi);
    for (const binding of bindings) {
      const entry = found.get(binding.item);
      if (entry === undefined) {
        found.set(binding.item, { sitelinks: binding.sitelinks, via: [via] });
      } else if (!entry.via.includes(via)) {
        // An item with two statements of one property in the window comes back once per statement.
        entry.via.push(via);
      }
    }
  }

  return [...found.entries()]
    .map(([qid, entry]) => ({ qid, sitelinks: entry.sitelinks, via: entry.via }))
    .sort((a, b) => b.sitelinks - a.sitelinks || qidNumber(a.qid) - qidNumber(b.qid));
}

function qidNumber(qid: Qid): number {
  return Number(qid.slice(1));
}

function sparqlQuery(property: string, lo: string, hi: string): string {
  // hint:rangeSafe is what makes the FILTER fast: without it the same queries took ~20 s and
  // several hit the 60 s gateway timeout; with it, 1543 births returned 400 rows in 1.9 s and
  // 1950 births 38,245 rows in 9.6 s (measured live 2026-09-28). Keep the hint.
  // An item with no article in any language has no prose evidence and no cross-language
  // prominence; without the sitelinks filter 1950 returned 316,088 items instead of 87,931.
  return `SELECT ?item ?sitelinks WHERE {
  ?item p:${property}/psv:${property} ?value .
  ?value wikibase:timeValue ?time . hint:Prior hint:rangeSafe true .
  ?value wikibase:timePrecision ?precision .
  FILTER(?time >= "${lo}"^^xsd:dateTime && ?time < "${hi}"^^xsd:dateTime && ?precision >= 9)
  ?item wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks > 0)
}`;
}

/**
 * The query service's window for a year as the entity JSON numbers it (measured live
 * 2026-09-28 on Q47353 and Q619):
 * - BCE: the service counts astronomically (it has a year 0), so JSON -0300 is -0299 there.
 * - Julian dates are stored converted to Gregorian (Copernicus's death, 24 May 1543 Julian,
 *   is 3 June there), so a date near a year's edge can shift across it. A month of padding on
 *   each side covers the whole calendar drift in the history span; the harvest drops the
 *   neighbours it lets in by re-reading each date from the entity.
 */
function sparqlWindow(year: Year): { lo: string; hi: string } {
  const astronomical = year < 0 ? year + 1 : year;
  return {
    lo: sparqlLiteral(astronomical - 1, 12),
    hi: sparqlLiteral(astronomical + 1, 2),
  };
}

/** SPARQL dateTime literals carry a sign and at least four digits: `-0299-12-01T00:00:00Z`. */
function sparqlLiteral(astronomicalYear: number, month: number): string {
  const sign = astronomicalYear < 0 ? "-" : "+";
  const digits = String(Math.abs(astronomicalYear)).padStart(4, "0");
  return `${sign}${digits}-${String(month).padStart(2, "0")}-01T00:00:00Z`;
}

async function query(
  http: HttpClient,
  property: string,
  lo: string,
  hi: string,
): Promise<Binding[]> {
  const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(sparqlQuery(property, lo, hi))}`;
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
