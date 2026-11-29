import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Coords, CultureDatePrecision, CultureWork, Qid, Year } from "@palimpsest/schema";
import { QidSchema } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import { cellAt, findColumn, parseCsv } from "./csv.ts";
import { buildStandardEbooksYearLookup } from "./culture-standard-ebooks.ts";
import {
  computeLifespanWorkYear,
  fetchJsonWithRetry,
  fetchWithRetry,
  formatCultureDateLabel,
  inferCultureRegion,
  inferTextMedium,
  mapHistoricalDatePrecision,
  normalizeCultureKey,
  parseDateYearWithPrecision,
  parseSparqlPoint,
  pinCultureCatalog,
  readCultureCatalog,
  toValidYear,
} from "./culture-wikisource.ts";
import { trimCleanSentences } from "./html-clean.ts";
import { isBannedTierDWork } from "./internet-archive.ts";
import { extractSitelinksFast, parseWikidataEntity, summarizeWikidataEntity } from "./wikidata.ts";

const PG_CATALOG_URLS = [
  "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv",
  "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz",
] as const;

const DECODER = new TextDecoder();
const WIKI_SITES = [
  "enwiki",
  "enwikisource",
  "frwiki",
  "dewiki",
  "eswiki",
  "itwiki",
  "ruwiki",
  "zhwiki",
  "jawiki",
  "arwiki",
] as const;

interface WikidataWorkAnchor {
  qid?: Qid;
  year: Year;
  precision: CultureDatePrecision;
  coords?: Coords;
}

interface WikidataAuthorAnchor {
  qid: Qid;
  birthYear?: number;
  deathYear?: number;
}

interface WikidataJoinIndex {
  byEbookId: Map<number, WikidataWorkAnchor>;
  byTitleCreator: Map<string, WikidataWorkAnchor>;
  byPgAuthorId: Map<string, WikidataAuthorAnchor>;
  byAuthorName: Map<string, WikidataAuthorAnchor>;
}

function readRawStringClaims(bytes: Uint8Array, pid: string): string[] {
  try {
    const raw = JSON.parse(DECODER.decode(bytes)) as {
      claims?: Record<
        string,
        Array<{ mainsnak?: { datavalue?: { type?: string; value?: unknown } } }>
      >;
    };
    const out: string[] = [];
    for (const stmt of raw.claims?.[pid] ?? []) {
      const dv = stmt.mainsnak?.datavalue;
      if (dv?.type === "string" && typeof dv.value === "string" && dv.value.trim() !== "") {
        out.push(dv.value.trim());
      }
    }
    return out;
  } catch {
    return [];
  }
}

function indexAuthorClaims(
  qid: Qid,
  bytes: Uint8Array,
  summary: ReturnType<typeof summarizeWikidataEntity>,
  index: WikidataJoinIndex,
): void {
  for (const pgAuthorId of readRawStringClaims(bytes, "P1938")) {
    const anchor: WikidataAuthorAnchor = {
      qid,
      ...(summary.birthOrStart ? { birthYear: summary.birthOrStart.year } : {}),
      ...(summary.deathOrEnd ? { deathYear: summary.deathOrEnd.year } : {}),
    };
    index.byPgAuthorId.set(pgAuthorId, anchor);
    if (summary.label) index.byAuthorName.set(normalizeCultureKey(summary.label, ""), anchor);
  }
}

function indexWorkClaims(
  qid: Qid,
  bytes: Uint8Array,
  summary: ReturnType<typeof summarizeWikidataEntity>,
  index: WikidataJoinIndex,
  labelCache: Map<Qid, string>,
): void {
  const workDate = summary.pointInTime ?? summary.birthOrStart;
  if (summary.kind === "person" || !workDate) return;
  const workAnchor: WikidataWorkAnchor = {
    qid,
    year: workDate.year,
    precision: mapHistoricalDatePrecision(workDate),
    ...(summary.coords ? { coords: summary.coords } : {}),
  };
  for (const p2034 of readRawStringClaims(bytes, "P2034")) {
    const ebookId = Number(p2034);
    if (Number.isInteger(ebookId) && ebookId > 0) index.byEbookId.set(ebookId, workAnchor);
  }
  if (!summary.label) return;
  index.byTitleCreator.set(normalizeCultureKey(summary.label, ""), workAnchor);
  for (const aQid of summary.authorQids ?? summary.creatorQids ?? []) {
    const aLabel = labelCache.get(aQid);
    if (aLabel) index.byTitleCreator.set(normalizeCultureKey(summary.label, aLabel), workAnchor);
  }
}

function indexVaultWikidataEntity(
  qid: Qid,
  bytes: Uint8Array,
  index: WikidataJoinIndex,
  labelCache: Map<Qid, string>,
): void {
  let summary: ReturnType<typeof summarizeWikidataEntity>;
  try {
    summary = summarizeWikidataEntity(parseWikidataEntity(bytes));
  } catch {
    return;
  }
  if (summary.label) labelCache.set(qid, summary.label);
  indexAuthorClaims(qid, bytes, summary, index);
  indexWorkClaims(qid, bytes, summary, index, labelCache);
}

async function loadVaultWikidataJoinIndex(
  vault: Vault,
  extraQids: readonly Qid[],
): Promise<WikidataJoinIndex> {
  await vault.ensureSitelinkIndex(extractSitelinksFast);
  const qids = new Set<Qid>(extraQids);
  for (const site of WIKI_SITES) {
    for (const row of vault.listSitelinks(site)) qids.add(row.qid);
  }
  const index: WikidataJoinIndex = {
    byEbookId: new Map(),
    byTitleCreator: new Map(),
    byPgAuthorId: new Map(),
    byAuthorName: new Map(),
  };
  const labelCache = new Map<Qid, string>();
  for (const qid of qids) {
    const hit = await vault.get("wikidata", qid);
    if (hit.status === "hit") indexVaultWikidataEntity(qid, hit.bytes, index, labelCache);
  }
  return index;
}

interface GutenbergSparqlRow {
  item?: { value?: string };
  ebookId?: { value?: string };
  itemLabel?: { value?: string };
  authorLabel?: { value?: string };
  date?: { value?: string };
  coord?: { value?: string };
}

function applySparqlAnchor(index: WikidataJoinIndex, row: GutenbergSparqlRow): void {
  const ebookId = Number(row.ebookId?.value);
  const parsedDate = parseDateYearWithPrecision(row.date?.value);
  if (!Number.isInteger(ebookId) || ebookId <= 0 || !parsedDate) return;
  const qidMatch = /\/(Q[1-9]\d*)$/.exec(row.item?.value ?? "");
  const qidParsed = QidSchema.safeParse(qidMatch?.[1]);
  const coords = parseSparqlPoint(row.coord?.value);
  const anchor: WikidataWorkAnchor = {
    ...(qidParsed.success ? { qid: qidParsed.data } : {}),
    year: parsedDate.year,
    precision: parsedDate.precision,
    ...(coords ? { coords } : {}),
  };
  if (!index.byEbookId.has(ebookId)) index.byEbookId.set(ebookId, anchor);
  if (row.itemLabel?.value) {
    index.byTitleCreator.set(
      normalizeCultureKey(row.itemLabel.value, row.authorLabel?.value ?? ""),
      anchor,
    );
  }
}

async function mergeGutenbergSparql(
  index: WikidataJoinIndex,
  fetchImpl: typeof fetch,
  limit = 1500,
): Promise<void> {
  const sparql = `SELECT ?item ?ebookId ?itemLabel ?authorLabel ?date ?coord WHERE {
  ?item wdt:P2034 ?ebookId .
  { ?item wdt:P577 ?date . } UNION { ?item wdt:P571 ?date . }
  FILTER(YEAR(?date) <= 1930)
  OPTIONAL { ?item wdt:P50 ?author . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT ${limit}`;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  try {
    const data = await fetchJsonWithRetry<{ results?: { bindings?: GutenbergSparqlRow[] } }>(
      url,
      { headers: { Accept: "application/sparql-results+json" } },
      fetchImpl,
    );
    for (const row of data.results?.bindings ?? []) {
      applySparqlAnchor(index, row);
    }
  } catch {
    // offline or rate-limited SPARQL: rely cleanly on Vault + Standard Ebooks + lifespan anchors
  }
}

function isGzipBuffer(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

async function loadOrDownloadPgCatalogCsv(
  rawDir: string,
  fetchImpl: typeof fetch,
): Promise<string> {
  const csvPath = join(rawDir, "pg_catalog.csv");
  if (existsSync(csvPath)) {
    return readFileSync(csvPath, "utf8");
  }
  mkdirSync(rawDir, { recursive: true });
  for (const url of PG_CATALOG_URLS) {
    const res = await fetchWithRetry(url, {}, fetchImpl, 2).catch(() => undefined);
    if (!res?.ok) continue;
    const rawBytes = new Uint8Array(await res.arrayBuffer());
    const textBytes = isGzipBuffer(rawBytes) ? gunzipSync(rawBytes) : rawBytes;
    const csvText = DECODER.decode(textBytes);
    writeFileSync(csvPath, csvText, "utf8");
    return csvText;
  }
  throw new Error("Failed to download pg_catalog.csv from Project Gutenberg");
}

function parseGutenbergAuthorField(rawAuthors: string): {
  creator: string;
  birthYear?: number;
  deathYear?: number;
} {
  const entries = rawAuthors
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  const primary =
    entries.find((e) => !/\[(?:translator|editor|illustrator|compiler)\]/i.test(e)) ??
    entries[0] ??
    "";
  if (!primary) return { creator: "Anonymous" };

  const lifespanMatch =
    /,\s*(-?\d{1,4}\??\s*(?:BCE|BC)?)\s*-\s*(-?\d{1,4}\??\s*(?:BCE|BC)?)?$/i.exec(primary);
  const nameRaw = (lifespanMatch ? primary.slice(0, lifespanMatch.index) : primary)
    .replace(/\[[^\]]+\]/g, "")
    .trim();
  const commaParts = nameRaw.split(",").map((s) => s.trim());
  const creator =
    commaParts.length >= 2 && commaParts[0] && commaParts[1]
      ? `${commaParts[1]} ${commaParts[0]}`
      : nameRaw || "Anonymous";

  const parseEndpoint = (s: string | undefined): number | undefined => {
    if (!s) return undefined;
    const bce = /BCE|BC/i.test(s);
    const numMatch = /\d{1,4}/.exec(s);
    if (!numMatch) return undefined;
    const val = Number(numMatch[0]);
    return bce ? -val : val;
  };
  const birthYear = parseEndpoint(lifespanMatch?.[1]);
  const deathYear = parseEndpoint(lifespanMatch?.[2]);
  return {
    creator,
    ...(birthYear !== undefined ? { birthYear } : {}),
    ...(deathYear !== undefined ? { deathYear } : {}),
  };
}

function resolveGutenbergWorkYear(
  ebookId: number,
  title: string,
  creator: string,
  authorMeta: { birthYear?: number; deathYear?: number },
  wdIndex: WikidataJoinIndex,
  seLookup: ReturnType<typeof buildStandardEbooksYearLookup>,
): { year: Year; precision: CultureDatePrecision; qid?: Qid; coords?: Coords } | null {
  const directWd = wdIndex.byEbookId.get(ebookId);
  if (directWd) return directWd;

  const seYear =
    seLookup.byGutenbergId.get(ebookId) ??
    seLookup.byTitleCreator.get(normalizeCultureKey(title, creator));
  if (seYear !== undefined) {
    const valid = toValidYear(seYear);
    if (valid) return { year: valid, precision: "exact" };
  }

  const wdTitleMatch =
    wdIndex.byTitleCreator.get(normalizeCultureKey(title, creator)) ??
    wdIndex.byTitleCreator.get(normalizeCultureKey(title, ""));
  if (wdTitleMatch) return wdTitleMatch;

  const wdAuthor = wdIndex.byAuthorName.get(normalizeCultureKey(creator, ""));
  const birthYear = authorMeta.birthYear ?? wdAuthor?.birthYear;
  const deathYear = authorMeta.deathYear ?? wdAuthor?.deathYear;
  const lifespan = computeLifespanWorkYear(birthYear, deathYear);
  if (lifespan) return lifespan;
  return null;
}

function passesGutenbergPdCheck(
  ebookId: number,
  year: Year,
  deathYear: number | undefined,
): boolean {
  if (year > 1930) return false;
  try {
    verifyArchiveClearance({
      id: `pg-${ebookId}`,
      pubYear: year,
      ...(deathYear !== undefined ? { authorDeathYear: deathYear } : {}),
      pdBasis: "pd-us",
    });
    return true;
  } catch {
    return false;
  }
}

async function readPinnedGutenbergExcerpt(
  vault: Vault,
  ebookId: number,
): Promise<string | undefined> {
  const hit = await vault.get("gutenberg", `pg:${ebookId}`);
  if (hit.status !== "hit") return undefined;
  try {
    const parsed = JSON.parse(DECODER.decode(hit.bytes)) as { excerpt?: string };
    return typeof parsed.excerpt === "string" && parsed.excerpt.trim().length > 0
      ? trimCleanSentences(parsed.excerpt, 1180)
      : undefined;
  } catch {
    return undefined;
  }
}

export interface HarvestCultureGutenbergOptions {
  fetchImpl?: typeof fetch;
  extraQids?: readonly Qid[];
  skipSparql?: boolean;
  maxWorks?: number;
}

interface PgCsvColumns {
  colId: number;
  colType: number;
  colTitle: number;
  colLang: number;
  colAuthors: number;
  colSubjects: number;
}

async function processGutenbergCsvRow(
  vault: Vault,
  row: string[],
  cols: PgCsvColumns,
  wdIndex: WikidataJoinIndex,
  seLookup: ReturnType<typeof buildStandardEbooksYearLookup>,
): Promise<{ kind: "work"; work: CultureWork } | { kind: "no-year" } | { kind: "skip" }> {
  const type = cellAt(row, cols.colType);
  if (type !== "" && type !== "Text") return { kind: "skip" };
  const ebookId = Number(cellAt(row, cols.colId));
  const title = cellAt(row, cols.colTitle).replace(/\s+/g, " ").trim();
  if (!Number.isInteger(ebookId) || ebookId <= 0 || !title) return { kind: "skip" };

  const authorMeta = parseGutenbergAuthorField(cellAt(row, cols.colAuthors));
  if (isBannedTierDWork(title, authorMeta.creator)) return { kind: "skip" };

  const resolved = resolveGutenbergWorkYear(
    ebookId,
    title,
    authorMeta.creator,
    authorMeta,
    wdIndex,
    seLookup,
  );
  if (!resolved) return { kind: "no-year" };
  if (!passesGutenbergPdCheck(ebookId, resolved.year, authorMeta.deathYear))
    return { kind: "skip" };

  const lang = (cellAt(row, cols.colLang).split(/[;,]/)[0] ?? "en").trim() || "en";
  const subjects = cellAt(row, cols.colSubjects);
  const medium = inferTextMedium(`${subjects} ${title}`);
  const excerpt = await readPinnedGutenbergExcerpt(vault, ebookId);
  return {
    kind: "work",
    work: {
      id: `pg:${ebookId}`,
      title,
      creator: authorMeta.creator,
      year: resolved.year,
      dateLabel: formatCultureDateLabel(resolved.year, resolved.precision),
      datePrecision: resolved.precision,
      medium,
      form: medium === "poem-essay-speech" ? "Verse / Essay" : "Book",
      region: inferCultureRegion(
        `${title} ${authorMeta.creator} ${subjects}`,
        lang,
        resolved.coords,
      ),
      lang: lang.slice(0, 16),
      repository: "gutenberg",
      pdBasis: "pd-us",
      license: "Public Domain (Project Gutenberg)",
      sourceUrl: `https://www.gutenberg.org/ebooks/${ebookId}`,
      ...(excerpt ? { excerpt } : {}),
      ...(subjects ? { description: trimCleanSentences(subjects, 390) } : {}),
      ...(resolved.coords ? { coords: resolved.coords } : {}),
      ...(resolved.qid ? { qid: resolved.qid } : {}),
      gutenbergId: ebookId,
      importance: excerpt ? 74 : 62,
      citationId: "gutenberg",
    },
  };
}

/**
 * Download/cache `pg_catalog.csv` to `rawDir`, parse multiline CSV cleanly, join ebook IDs
 * (`P2034`) & author IDs (`P1938`) against Wikidata + Standard Ebooks original years (NEVER
 * Gutenberg's `Issued` upload date!), enforce PD + Tier D ban, and pin at
 * `("gutenberg", "culture:gutenberg-catalog")`.
 */
export async function harvestCultureGutenbergIntoVault(
  vault: Vault,
  rawDir: string,
  options?: HarvestCultureGutenbergOptions,
): Promise<{ total: number; skippedNoHistoricalYear: number }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const maxWorks = options?.maxWorks ?? 5000;
  const csvText = await loadOrDownloadPgCatalogCsv(rawDir, fetchImpl);
  const rows = parseCsv(csvText);
  if (rows.length < 2) return { total: 0, skippedNoHistoricalYear: 0 };

  const header = rows[0] ?? [];
  const cols: PgCsvColumns = {
    colId: findColumn(header, ["text", "textid", "ebookno"]),
    colType: findColumn(header, ["type"]),
    colTitle: findColumn(header, ["title"]),
    colLang: findColumn(header, ["language"]),
    colAuthors: findColumn(header, ["authors"]),
    colSubjects: findColumn(header, ["subjects", "bookshelves"]),
  };

  const wdIndex = await loadVaultWikidataJoinIndex(vault, options?.extraQids ?? []);
  if (!options?.skipSparql) await mergeGutenbergSparql(wdIndex, fetchImpl);
  const seWorks = await readCultureCatalog(
    vault,
    "standard-ebooks",
    "culture:standard-ebooks-catalog",
  );
  const seLookup = buildStandardEbooksYearLookup(seWorks);

  const works: CultureWork[] = [];
  let skippedNoHistoricalYear = 0;

  for (const row of rows.slice(1)) {
    if (works.length >= maxWorks) break;
    const outcome = await processGutenbergCsvRow(vault, row, cols, wdIndex, seLookup);
    if (outcome.kind === "work") works.push(outcome.work);
    else if (outcome.kind === "no-year") skippedNoHistoricalYear += 1;
  }

  const pinned = await pinCultureCatalog(
    vault,
    "gutenberg",
    "culture:gutenberg-catalog",
    works,
    "PD-US",
  );
  return { total: pinned.length, skippedNoHistoricalYear };
}

/** Build a `gutenbergId -> { year, precision, qid }` lookup map for LibriVox joins. */
export function buildGutenbergYearLookup(
  works: readonly CultureWork[],
): Map<number, { year: Year; precision: CultureDatePrecision; qid?: Qid }> {
  const map = new Map<number, { year: Year; precision: CultureDatePrecision; qid?: Qid }>();
  for (const w of works) {
    if (w.gutenbergId !== undefined) {
      map.set(w.gutenbergId, {
        year: w.year,
        precision: w.datePrecision,
        ...(w.qid ? { qid: w.qid } : {}),
      });
    }
  }
  return map;
}
