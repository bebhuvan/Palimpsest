import { addYears, type Qid, QidSchema, type Year } from "@palimpsest/contracts";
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
  const lo = sparqlYearLiteral(addYears(year, -1));
  const hi = sparqlYearLiteral(addYears(year, 2));
  const found = new Map<Qid, { sitelinks: number; via: DiscoveryVia[] }>();

  // Serial: the query service asks clients not to parallelize, and a failed property must
  // abort the whole year rather than leave a silently partial candidate set.
  for (const [property, via] of Object.entries(DISCOVERY_PROPERTIES)) {
    const bindings = await query(deps.http, property, lo, hi);
    for (const binding of bindings) {
      const entry = found.get(binding.item);
      if (entry === undefined) {
        found.set(binding.item, { sitelinks: binding.sitelinks, via: [via] });
      } else {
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

/**
 * The wide window deliberately over-reaches: the RDF literal's BCE numbering is off by one
 * against the entity JSON, and the harvest filters by the entity's own resolved date, so a
 * too-narrow window would silently drop candidates.
 */
function sparqlQuery(property: string, lo: string, hi: string): string {
  // hint:rangeSafe is what makes the FILTER fast: without it the same queries took ~20 s and
  // several hit the 60 s gateway timeout; with it, 1543 births returned 400 rows in 1.9 s and
  // 1950 births 38,245 rows in 9.6 s (measured live 2026-09-28). Keep the hint.
  return `SELECT ?item ?sitelinks WHERE {
  ?item p:${property}/psv:${property} ?value .
  ?value wikibase:timeValue ?time . hint:Prior hint:rangeSafe true .
  ?value wikibase:timePrecision ?precision .
  FILTER(?time >= "${lo}"^^xsd:dateTime && ?time < "${hi}"^^xsd:dateTime && ?precision >= 9)
  ?item wikibase:sitelinks ?sitelinks .
}`;
}

/** SPARQL dateTime literals carry a sign and at least four digits, so 301 BCE is `-0301`. */
function sparqlYearLiteral(year: number): string {
  const sign = year < 0 ? "-" : "+";
  return `${sign}${String(Math.abs(year)).padStart(4, "0")}-01-01T00:00:00Z`;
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
  return SparqlResponseSchema.parse(json).results.bindings;
}
