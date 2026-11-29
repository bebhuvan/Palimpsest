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
  "https://gutenberg.pglaf.org/cache/epub/feeds/pg_catalog.csv.gz",
  "https://aleph.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz",
  "http://aleph.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz",
  "https://gutenberg.pglaf.org/cache/epub/feeds/pg_catalog.csv",
  "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz",
  "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv",
] as const;

const GUTINDEX_ALL_URL = "https://mirrors.xmission.com/gutenberg/GUTINDEX.ALL";
const GUTINDEX_LANG_MAP: Readonly<Record<string, string>> = {
  english: "en",
  french: "fr",
  german: "de",
  spanish: "es",
  italian: "it",
  portuguese: "pt",
  latin: "la",
  greek: "el",
  russian: "ru",
  dutch: "nl",
  chinese: "zh",
  japanese: "ja",
  arabic: "ar",
  sanskrit: "sa",
  finnish: "fi",
  swedish: "sv",
  danish: "da",
  polish: "pl",
  esperanto: "eo",
  tagalog: "tl",
  hungarian: "hu",
  catalan: "ca",
};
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
  const anchor: WikidataAuthorAnchor = {
    qid,
    ...(summary.birthOrStart ? { birthYear: summary.birthOrStart.year } : {}),
    ...(summary.deathOrEnd ? { deathYear: summary.deathOrEnd.year } : {}),
  };
  const pgAuthorIds = readRawStringClaims(bytes, "P1938");
  for (const pgAuthorId of pgAuthorIds) {
    index.byPgAuthorId.set(pgAuthorId, anchor);
  }
  const hasDates = anchor.birthYear !== undefined || anchor.deathYear !== undefined;
  if ((pgAuthorIds.length > 0 || summary.kind === "person") && summary.label && hasDates) {
    index.byAuthorName.set(normalizeCultureKey(summary.label, ""), anchor);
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
  lbl?: { value?: string };
  albl?: { value?: string };
  date?: { value?: string };
  coord?: { value?: string };
}

interface GutenbergAuthorSparqlRow {
  author?: { value?: string };
  pgAuthorId?: { value?: string };
  authorLabel?: { value?: string };
  birth?: { value?: string };
  death?: { value?: string };
}

function applySparqlAnchor(index: WikidataJoinIndex, row: GutenbergSparqlRow): void {
  const ebookId = Number(row.ebookId?.value);
  const parsedDate = parseDateYearWithPrecision(row.date?.value);
  if (!Number.isInteger(ebookId) || ebookId <= 0 || !parsedDate || parsedDate.year > 1930) {
    return;
  }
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
  if (row.lbl?.value) {
    index.byTitleCreator.set(normalizeCultureKey(row.lbl.value, row.albl?.value ?? ""), anchor);
  }
}

function applySparqlAuthorAnchor(index: WikidataJoinIndex, row: GutenbergAuthorSparqlRow): void {
  const qidMatch = /\/(Q[1-9]\d*)$/.exec(row.author?.value ?? "");
  const qidParsed = QidSchema.safeParse(qidMatch?.[1]);
  if (!qidParsed.success) return;
  const birthYear = parseDateYearWithPrecision(row.birth?.value)?.year;
  const deathYear = parseDateYearWithPrecision(row.death?.value)?.year;
  if (birthYear === undefined && deathYear === undefined) return;
  const anchor: WikidataAuthorAnchor = {
    qid: qidParsed.data,
    ...(birthYear !== undefined ? { birthYear } : {}),
    ...(deathYear !== undefined ? { deathYear } : {}),
  };
  const pgAuthorId = row.pgAuthorId?.value?.trim();
  if (pgAuthorId && !index.byPgAuthorId.has(pgAuthorId)) {
    index.byPgAuthorId.set(pgAuthorId, anchor);
  }
  const label = row.authorLabel?.value?.trim();
  if (label) {
    const key = normalizeCultureKey(label, "");
    if (!index.byAuthorName.has(key)) index.byAuthorName.set(key, anchor);
  }
}

async function fetchPaginatedSparql<TRow>(
  buildQuery: (limit: number, offset: number) => string,
  onRow: (row: TRow) => void,
  fetchImpl: typeof fetch,
  pageSize: number,
  maxPages: number,
): Promise<void> {
  for (let page = 0; page < maxPages; page += 1) {
    const sparql = buildQuery(pageSize, page * pageSize);
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    try {
      const data = await fetchJsonWithRetry<{ results?: { bindings?: TRow[] } }>(
        url,
        { headers: { Accept: "application/sparql-results+json" } },
        fetchImpl,
      );
      const rows = data.results?.bindings ?? [];
      for (const row of rows) onRow(row);
      if (rows.length < pageSize) break;
    } catch {
      // offline or rate-limited SPARQL: rely cleanly on Vault + Standard Ebooks + lifespan anchors
      break;
    }
  }
}

async function mergeGutenbergSparql(
  index: WikidataJoinIndex,
  fetchImpl: typeof fetch,
  pageSize = 4000,
): Promise<void> {
  await fetchPaginatedSparql<GutenbergSparqlRow>(
    (limit, offset) => `SELECT ?item ?ebookId ?lbl ?albl ?date WHERE {
  ?item wdt:P2034 ?ebookId ;
        rdfs:label ?lbl .
  FILTER(LANG(?lbl) = "en")
  { ?item wdt:P577 ?date . } UNION { ?item wdt:P571 ?date . }
  OPTIONAL { ?item wdt:P50 ?a . ?a rdfs:label ?albl . FILTER(LANG(?albl) = "en") }
} LIMIT ${limit} OFFSET ${offset}`,
    (row) => applySparqlAnchor(index, row),
    fetchImpl,
    pageSize,
    4,
  );
  await fetchPaginatedSparql<GutenbergAuthorSparqlRow>(
    (limit, offset) => `SELECT ?author ?pgAuthorId ?authorLabel ?birth ?death WHERE {
  ?author wdt:P1938 ?pgAuthorId .
  OPTIONAL { ?author rdfs:label ?authorLabel . FILTER(LANG(?authorLabel) = "en") }
  OPTIONAL { ?author wdt:P569 ?birth . }
  OPTIONAL { ?author wdt:P570 ?death . }
} LIMIT ${limit} OFFSET ${offset}`,
    (row) => applySparqlAuthorAnchor(index, row),
    fetchImpl,
    3000,
    5,
  );
}

function isGzipBuffer(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

async function loadOrDownloadPgCatalogCsv(
  rawDir: string,
  fetchImpl: typeof fetch,
): Promise<string | null> {
  const csvPath = join(rawDir, "pg_catalog.csv");
  if (existsSync(csvPath)) {
    return readFileSync(csvPath, "utf8");
  }
  mkdirSync(rawDir, { recursive: true });
  for (const url of PG_CATALOG_URLS) {
    const res = await fetchImpl(url, {
      headers: { "User-Agent": "Palimpsest/3.0 (https://palimpsest-beta.workers.dev)" },
      signal: AbortSignal.timeout(45_000),
    }).catch(() => undefined);
    if (!res?.ok) continue;
    try {
      const rawBytes = new Uint8Array(await res.arrayBuffer());
      const textBytes = isGzipBuffer(rawBytes) ? gunzipSync(rawBytes) : rawBytes;
      const csvText = DECODER.decode(textBytes);
      if (csvText.includes("Text#") && csvText.length > 500) {
        writeFileSync(csvPath, csvText, "utf8");
        return csvText;
      }
    } catch {
      // truncated mirror stream; try next URL or Gutendex fallback
    }
  }
  return null;
}

interface GutendexApiBook {
  id?: number;
  title?: string;
  authors?: Array<{ name?: string; birth_year?: number | null; death_year?: number | null }>;
  languages?: string[];
  subjects?: string[];
  copyright?: boolean | null;
}

function gutendexAuthorToCsvField(authors: GutendexApiBook["authors"] | undefined): string {
  return (authors ?? [])
    .map((a) => {
      const name = a.name?.trim();
      if (!name) return "";
      const b = a.birth_year ?? "";
      const d = a.death_year ?? "";
      return b !== "" || d !== "" ? `${name}, ${b}-${d}` : name;
    })
    .filter(Boolean)
    .join("; ");
}

function toGutendexAuthorAnchor(
  author: NonNullable<GutendexApiBook["authors"]>[number],
): { key: string; anchor: WikidataAuthorAnchor } | null {
  const name = author.name?.trim();
  const birth = author.birth_year ?? undefined;
  const death = author.death_year ?? undefined;
  if (!name || (birth === undefined && death === undefined)) return null;
  const parsed = parseGutenbergAuthorField(name);
  return {
    key: normalizeCultureKey(parsed.creator, ""),
    anchor: {
      qid: "Q1",
      ...(birth !== undefined && birth !== 0 ? { birthYear: birth } : {}),
      ...(death !== undefined && death !== 0 ? { deathYear: death } : {}),
    },
  };
}

function indexGutendexAuthorAnchors(
  authors: GutendexApiBook["authors"] | undefined,
  wdIndex: WikidataJoinIndex,
): void {
  for (const author of authors ?? []) {
    const entry = toGutendexAuthorAnchor(author);
    if (entry && !wdIndex.byAuthorName.has(entry.key)) {
      wdIndex.byAuthorName.set(entry.key, entry.anchor);
    }
  }
}

function appendGutendexBooks(
  payloads: ReadonlyArray<{ results?: GutendexApiBook[] } | undefined>,
  rows: string[][],
  wdIndex?: WikidataJoinIndex,
): boolean {
  let added = false;
  for (const data of payloads) {
    for (const b of data?.results ?? []) {
      if (!b.id || !b.title || b.copyright === true) continue;
      added = true;
      if (wdIndex) indexGutendexAuthorAnchors(b.authors, wdIndex);
      rows.push([
        String(b.id),
        "Text",
        b.title,
        b.languages?.[0] ?? "en",
        gutendexAuthorToCsvField(b.authors),
        (b.subjects ?? []).join("; "),
      ]);
    }
  }
  return added;
}

async function fetchGutendexFallbackCsvRows(
  fetchImpl: typeof fetch,
  maxPages = 45,
  wdIndex?: WikidataJoinIndex,
): Promise<string[][]> {
  const header = ["Text#", "Type", "Title", "Language", "Authors", "Subjects"];
  const rows: string[][] = [header];
  const BATCH = 8;
  for (let start = 1; start <= maxPages; start += BATCH) {
    const pages = Array.from(
      { length: Math.min(BATCH, maxPages - start + 1) },
      (_, i) => start + i,
    );
    const payloads = await Promise.all(
      pages.map((p) =>
        fetchJsonWithRetry<{ results?: GutendexApiBook[] }>(
          `https://gutendex.com/books/?page=${p}`,
          {},
          fetchImpl,
        ).catch(() => undefined),
      ),
    );
    if (!appendGutendexBooks(payloads, rows, wdIndex)) break;
  }
  return rows;
}

async function loadOrDownloadGutindexAll(
  rawDir: string,
  fetchImpl: typeof fetch,
): Promise<string | null> {
  const idxPath = join(rawDir, "GUTINDEX.ALL");
  if (existsSync(idxPath)) return readFileSync(idxPath, "utf8");
  const res = await fetchImpl(GUTINDEX_ALL_URL, {
    headers: { "User-Agent": "Palimpsest/3.0 (https://palimpsest-beta.workers.dev)" },
    signal: AbortSignal.timeout(45_000),
  }).catch(() => undefined);
  if (!res?.ok) return null;
  const text = await res.text();
  if (!text.includes("<===LISTINGS===>")) return null;
  mkdirSync(rawDir, { recursive: true });
  writeFileSync(idxPath, text, "utf8");
  return text;
}

function splitGutindexTitleAndAuthor(
  head: string,
  authorTag: string | undefined,
): {
  title: string;
  author: string;
} {
  if (authorTag) return { title: head.trim(), author: authorTag.trim() };
  const idx = head.lastIndexOf(", by ");
  if (idx > 0) return { title: head.slice(0, idx).trim(), author: head.slice(idx + 5).trim() };
  return { title: head.trim(), author: "" };
}

function finalizeGutindexEntry(
  ebookId: string,
  headParts: readonly string[],
  metaLines: readonly string[],
  seenIds: Set<string>,
  rows: string[][],
): void {
  if (seenIds.has(ebookId)) return;
  const metaJoined = metaLines.join(" ");
  if (/\[Audio:/i.test(metaJoined)) return;
  seenIds.add(ebookId);
  const langMatch = /\[Language:\s*([^\]]+)\]/i.exec(metaJoined)?.[1]?.trim().toLowerCase();
  const lang = (langMatch ? GUTINDEX_LANG_MAP[langMatch] : undefined) ?? "en";
  const authorTag = /\[Author:\s*([^\]]+)\]/i.exec(metaJoined)?.[1];
  const subtitle = /\[Subtitle:\s*([^\]]+)\]/i.exec(metaJoined)?.[1]?.trim() ?? "";
  const { title, author } = splitGutindexTitleAndAuthor(headParts.join(" "), authorTag);
  if (!title || /^Audio:/i.test(title)) return;
  rows.push([ebookId, "Text", title, lang, author, subtitle]);
}

interface GutindexEntryBuffer {
  id: string;
  head: string[];
  meta: string[];
}

function sliceGutindexListingsLines(text: string): string[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const startIdx = lines.findIndex((line) => line.includes("<===LISTINGS===>"));
  if (startIdx < 0) return [];
  const afterStart = lines.slice(startIdx + 1);
  const endIdx = afterStart.findIndex((line) => {
    const t = line.trim();
    return t.startsWith("<==End") || t.startsWith("<===End");
  });
  return endIdx >= 0 ? afterStart.slice(0, endIdx) : afterStart;
}

function isGutindexHeaderLine(trimmed: string): boolean {
  return (
    !trimmed ||
    /^TITLE and AUTHOR\s+EBOOK NO\./.test(trimmed) ||
    /^[=~]{4}/.test(trimmed) ||
    /^\*{3,}/.test(trimmed) ||
    /^~ ~ ~/.test(trimmed) ||
    /^GUTINDEX\./.test(trimmed)
  );
}

function feedGutindexLine(
  line: string,
  active: GutindexEntryBuffer | null,
  flush: () => void,
): GutindexEntryBuffer | null {
  if (isGutindexHeaderLine(line.trim())) {
    flush();
    return null;
  }
  const start = /^(\S.*?)\s{2,}(\d{1,6})(C)?\s*$/.exec(line);
  if (start?.[1] && start[2]) {
    flush();
    return start[3] === "C" ? null : { id: start[2], head: [start[1].trim()], meta: [] };
  }
  if (!active) return null;
  if (line.startsWith(" ")) active.meta.push(line.trim());
  else active.head.push(line.trim());
  return active;
}

function parseGutindexAllToRows(text: string): string[][] {
  const rows: string[][] = [["Text#", "Type", "Title", "Language", "Authors", "Subjects"]];
  const seenIds = new Set<string>();
  let active: GutindexEntryBuffer | null = null;
  const flush = () => {
    if (active) finalizeGutindexEntry(active.id, active.head, active.meta, seenIds, rows);
    active = null;
  };
  for (const line of sliceGutindexListingsLines(text)) {
    active = feedGutindexLine(line, active, flush);
  }
  flush();
  return rows;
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
    if (!s || /\?/.test(s)) return undefined;
    const bce = /BCE|BC/i.test(s);
    const numMatch = /-?\d{1,4}/.exec(s);
    if (!numMatch) return undefined;
    const val = Number(numMatch[0]);
    if (!Number.isInteger(val) || val === 0) return undefined;
    if (!bce && val > 0 && val < 100) return undefined;
    return bce || val < 0 ? -Math.abs(val) : val;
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
  if (deathYear !== undefined && deathYear > 1955) return null;
  const lifespan = computeLifespanWorkYear(birthYear, deathYear);
  if (lifespan && lifespan.year <= 1930) return lifespan;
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

function cleanMarcSubfields(raw: string): string {
  return raw
    .replace(/\s*:\s*\$[a-z](?:\s+|$)/gi, ": ")
    .replace(/\s*\$[a-z](?:\s+|$)/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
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
  const title = cleanMarcSubfields(cellAt(row, cols.colTitle));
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
  const subjects = cleanMarcSubfields(cellAt(row, cols.colSubjects));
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
async function loadGutenbergCatalogRows(
  rawDir: string,
  fetchImpl: typeof fetch,
  skipSparql: boolean,
  wdIndex: WikidataJoinIndex,
): Promise<string[][]> {
  const csvText = await loadOrDownloadPgCatalogCsv(rawDir, fetchImpl);
  const csvRows = csvText ? parseCsv(csvText) : null;
  if (csvRows && csvRows.length >= 2) return csvRows;

  const gutindex = await loadOrDownloadGutindexAll(rawDir, fetchImpl);
  if (gutindex) {
    const gutindexRows = parseGutindexAllToRows(gutindex);
    if (gutindexRows.length >= 2) {
      if (!skipSparql) await fetchGutendexFallbackCsvRows(fetchImpl, 45, wdIndex);
      return gutindexRows;
    }
  }
  return fetchGutendexFallbackCsvRows(fetchImpl, 45, wdIndex);
}

export async function harvestCultureGutenbergIntoVault(
  vault: Vault,
  rawDir: string,
  options?: HarvestCultureGutenbergOptions,
): Promise<{ total: number; skippedNoHistoricalYear: number }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const maxWorks = options?.maxWorks ?? 40_000;
  const wdIndex = await loadVaultWikidataJoinIndex(vault, options?.extraQids ?? []);
  if (!options?.skipSparql) await mergeGutenbergSparql(wdIndex, fetchImpl);

  const rows = await loadGutenbergCatalogRows(
    rawDir,
    fetchImpl,
    options?.skipSparql ?? false,
    wdIndex,
  );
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
