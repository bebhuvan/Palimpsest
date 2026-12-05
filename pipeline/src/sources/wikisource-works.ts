import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { z } from "zod";
import { fetchWithRetry, sleepMs } from "./culture-wikisource.ts";

/**
 * Every work on a Wikisource that Wikidata describes, read from Wikidata (through the QLever
 * mirror, which answers whole-Wikisource questions the official endpoint times out on). One row per
 * work: its type, labels, date, author with life dates, fame (number of Wikipedia articles), and the
 * coordinates that place it: the work's own, its country of origin, or its author's birthplace or
 * country. No page text is read here.
 */

export const WIKISOURCE_WORK_LANGS = [
  "en",
  "zh",
  "ar",
  "de",
  "fr",
  "bn",
  "la",
  "he",
  "fa",
  "ru",
  "it",
  "es",
  "pt",
  "pl",
  "el",
  "ja",
  "ko",
  "hi",
  "sa",
  "ta",
  "te",
  "kn",
  "ml",
  "mr",
  "gu",
  "pa",
  "or",
  "vi",
  "tr",
  "uk",
] as const;
export type WikisourceWorkLang = (typeof WIKISOURCE_WORK_LANGS)[number];

/** Wikidata classes that count as a work worth a shelf, with the medium and label each gets. */
export const WORK_TYPES = {
  Q7725634: { form: "literary work", medium: "book" },
  Q571: { form: "book", medium: "book" },
  Q7366: { form: "song", medium: "poem-essay-speech" },
  Q5185279: { form: "poem", medium: "poem-essay-speech" },
  Q484692: { form: "hymn", medium: "poem-essay-speech" },
  Q861911: { form: "speech", medium: "poem-essay-speech" },
  Q35760: { form: "essay", medium: "poem-essay-speech" },
  Q133492: { form: "letter", medium: "letter" },
  Q25379: { form: "play", medium: "book" },
  Q1221280: { form: "folk tale", medium: "book" },
  Q49848: { form: "document", medium: "document" },
  Q131569: { form: "treaty", medium: "document" },
  Q820655: { form: "law", medium: "document" },
  Q1371849: { form: "charter", medium: "document" },
  Q179461: { form: "religious text", medium: "book" },
  Q47461344: { form: "written work", medium: "book" },
} as const;
type WorkTypeQid = keyof typeof WORK_TYPES;

const QLEVER_URL = "https://qlever.dev/api/wikidata";
const PAGE_SIZE = 5000;

const Cell = z.object({ value: z.string() }).optional();
const BindingSchema = z.object({
  work: z.object({ value: z.string() }),
  pageUrl: Cell,
  workType: Cell,
  labelEn: Cell,
  labelNative: Cell,
  authorEn: Cell,
  authorNative: Cell,
  date: Cell,
  authorBorn: Cell,
  authorDied: Cell,
  sitelinks: Cell,
  coord: Cell,
  originCoord: Cell,
  birthCoord: Cell,
  citizenCoord: Cell,
});
const ResultsSchema = z.object({ results: z.object({ bindings: z.array(BindingSchema) }) });

/** One work as Wikidata describes it, flattened from the SPARQL row. */
export interface WikisourceWorkRow {
  qid: string;
  lang: WikisourceWorkLang;
  pageUrl: string;
  type: WorkTypeQid;
  labelEn?: string;
  labelNative?: string;
  authorEn?: string;
  authorNative?: string;
  date?: string;
  authorBorn?: string;
  authorDied?: string;
  sitelinks: number;
  /** Precise points: the work's own location, then the author's birthplace. */
  coords: string[];
  /** Country centre points (country of origin, author's citizenship): coarse for large states. */
  countryCoords: string[];
}

function workQuery(lang: string, offset: number): string {
  const types = Object.keys(WORK_TYPES)
    .map((q) => `wd:${q}`)
    .join(" ");
  return `PREFIX schema: <http://schema.org/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX wikibase: <http://wikiba.se/ontology#>
SELECT ?work (SAMPLE(?page) AS ?pageUrl) (SAMPLE(?type) AS ?workType) (SAMPLE(?enL) AS ?labelEn) (SAMPLE(?natL) AS ?labelNative) (SAMPLE(?auEn) AS ?authorEn) (SAMPLE(?auNat) AS ?authorNative) (MIN(?d) AS ?date) (SAMPLE(?born) AS ?authorBorn) (SAMPLE(?died) AS ?authorDied) (MAX(?sl) AS ?sitelinks) (SAMPLE(?c) AS ?coord) (SAMPLE(?cc) AS ?originCoord) (SAMPLE(?bc) AS ?birthCoord) (SAMPLE(?zc) AS ?citizenCoord) WHERE {
 ?page schema:about ?item ; schema:isPartOf <https://${lang}.wikisource.org/> .
 OPTIONAL { ?item wdt:P629 ?orig }
 BIND(COALESCE(?orig, ?item) AS ?work)
 ?work wdt:P31 ?type . VALUES ?type { ${types} }
 OPTIONAL { ?work rdfs:label ?enL FILTER(LANG(?enL)="en") }
 OPTIONAL { ?work rdfs:label ?natL FILTER(LANG(?natL)="${lang}") }
 OPTIONAL { ?work wdt:P577|wdt:P571 ?d }
 OPTIONAL { ?work wikibase:sitelinks ?sl }
 OPTIONAL { ?work wdt:P625 ?c }
 OPTIONAL { ?work wdt:P495/wdt:P625 ?cc }
 OPTIONAL { ?work wdt:P50 ?au .
   OPTIONAL { ?au rdfs:label ?auEn FILTER(LANG(?auEn)="en") }
   OPTIONAL { ?au rdfs:label ?auNat FILTER(LANG(?auNat)="${lang}") }
   OPTIONAL { ?au wdt:P569 ?born } OPTIONAL { ?au wdt:P570 ?died }
   OPTIONAL { ?au wdt:P19/wdt:P625 ?bc } OPTIONAL { ?au wdt:P27/wdt:P625 ?zc } }
} GROUP BY ?work ORDER BY ?work LIMIT ${PAGE_SIZE} OFFSET ${offset}`;
}

function rawDir(rawRoot: string, lang: string): string {
  return join(rawRoot, "wikisource-works", lang);
}

/**
 * Fetch every page of one Wikisource's works and keep the responses exactly as received (one JSON
 * body per line, gzipped) beside a manifest naming the endpoint, date and hash. Pages are spaced
 * out: QLever is a shared university service.
 */
export async function harvestWikisourceWorks(
  rawRoot: string,
  lang: WikisourceWorkLang,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<{ lang: string; rows: number; pages: number }> {
  const bodies: string[] = [];
  let rows = 0;
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = `${QLEVER_URL}?${new URLSearchParams({ query: workQuery(lang, offset) })}`;
    const res = await fetchWithRetry(
      url,
      {
        headers: { Accept: "application/sparql-results+json" },
        signal: AbortSignal.timeout(600_000),
      },
      fetchImpl,
      6,
    );
    if (!res.ok)
      throw new Error(`QLever HTTP ${res.status} for ${lang}wikisource at offset ${offset}`);
    const body = await res.text();
    const count = ResultsSchema.parse(JSON.parse(body)).results.bindings.length;
    bodies.push(body);
    rows += count;
    console.log(`  ${lang}: ${rows} works so far`);
    if (count < PAGE_SIZE) break;
    await sleepMs(15_000);
  }
  const dir = rawDir(rawRoot, lang);
  mkdirSync(dir, { recursive: true });
  const gz = gzipSync(bodies.join("\n"));
  writeFileSync(join(dir, "works.jsonl.gz"), gz);
  const manifest = {
    lang,
    endpoint: QLEVER_URL,
    retrieved: new Date().toISOString(),
    rows,
    pages: bodies.length,
    sha256: createHash("sha256").update(gz).digest("hex"),
  };
  writeFileSync(join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return { lang, rows, pages: bodies.length };
}

function entityId(uri: string): string | undefined {
  return /\/entity\/(Q[1-9]\d*)$/.exec(uri)?.[1];
}

type Binding = z.infer<typeof BindingSchema>;
const OPTIONAL_FIELDS = [
  "labelEn",
  "labelNative",
  "authorEn",
  "authorNative",
  "date",
  "authorBorn",
  "authorDied",
] as const;

function toRow(b: Binding, lang: WikisourceWorkLang): WikisourceWorkRow | undefined {
  const qid = entityId(b.work.value);
  const type = entityId(b.workType?.value ?? "");
  if (qid === undefined || type === undefined || !(type in WORK_TYPES) || !b.pageUrl)
    return undefined;
  const row: WikisourceWorkRow = {
    qid,
    lang,
    pageUrl: b.pageUrl.value,
    type: type as WorkTypeQid,
    sitelinks: Number(b.sitelinks?.value ?? 0) || 0,
    coords: [b.coord, b.birthCoord].flatMap((c) => (c ? [c.value] : [])),
    countryCoords: [b.originCoord, b.citizenCoord].flatMap((c) => (c ? [c.value] : [])),
  };
  for (const field of OPTIONAL_FIELDS) {
    const cell = b[field];
    if (cell !== undefined) row[field] = cell.value;
  }
  return row;
}

/** Read one harvested Wikisource back, checking its hash and every row's shape. */
export function readWikisourceWorks(
  rawRoot: string,
  lang: WikisourceWorkLang,
): { retrieved: string; rows: WikisourceWorkRow[] } | undefined {
  const dir = rawDir(rawRoot, lang);
  if (!existsSync(join(dir, "manifest.json"))) return undefined;
  const manifest = z
    .object({ retrieved: z.string(), sha256: z.string() })
    .parse(JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")));
  const gz = readFileSync(join(dir, "works.jsonl.gz"));
  if (createHash("sha256").update(gz).digest("hex") !== manifest.sha256) {
    throw new Error(`wikisource-works/${lang}: file hash does not match its manifest`);
  }
  const rows: WikisourceWorkRow[] = [];
  for (const line of gunzipSync(gz).toString("utf8").split("\n")) {
    if (line.trim() === "") continue;
    for (const b of ResultsSchema.parse(JSON.parse(line)).results.bindings) {
      const row = toRow(b, lang);
      if (row !== undefined) rows.push(row);
    }
  }
  return { retrieved: manifest.retrieved, rows };
}
