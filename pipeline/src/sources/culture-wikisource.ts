import {
  type Coords,
  CULTURE_SHARD_ERAS,
  type CultureDatePrecision,
  type CultureMedium,
  type CultureWork,
  CultureWorkSchema,
  classifyRegionFromCoords,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  type HistoricalDate,
  type Qid,
  QidSchema,
  type SourceKind,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { stripWikimediaBoilerplate, trimCleanSentences } from "./html-clean.ts";
import { isBannedTierDWork } from "./internet-archive.ts";
import { extractSitelinksFast, parseWikidataEntity, summarizeWikidataEntity } from "./wikidata.ts";
import {
  collectPoemStanzas,
  isSubstantivePrimaryParagraph,
  parseWikisourceBundle,
} from "./wikisource.ts";

const CULTURE_USER_AGENT = "Palimpsest/3.0 (https://palimpsest.world)";
const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

const WIKISOURCE_LANGS = [
  "en",
  "fr",
  "de",
  "es",
  "it",
  "ru",
  "zh",
  "ja",
  "ar",
  "fa",
  "hi",
  "sa",
  "ta",
] as const;

const WS_NOEXPORT_DIV_RE =
  /\bclass="[^"]*\b(?:ws-noexport|wst-header|wst-footer|headertemplate|gen_header_backlink|licenseContainer|sister-projects|noprint|ws-summary|toc|mw-editsection)\b/i;
const WS_NOISE_SPAN_RE = /\bclass="[^"]*\b(?:mw-editsection|pagenum|ws-pagenum|wst-sidenote)\b/i;

const SKIP_WS_NAMESPACE_RE =
  /^(?:author|auteur|autor|autore|portal|index|category|catégorie|categoría|kategorie|wikisource|template|help|file|module|mediawiki|special|talk|user|作者|分类|分類|تصنيف|ملف):/i;

const DEFAULT_WS_CATEGORIES = [
  "Category:1605 works",
  "Category:1776 works",
  "Category:1789 works",
  "Category:1818 works",
  "Category:1859 works",
  "Category:1905 works",
  "Category:1919 works",
  "Category:Poems",
  "Category:Essays",
  "Category:Speeches",
  "Category:Letters",
] as const;

export function sleepMs(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  fetchImpl: typeof fetch = globalThis.fetch,
  retries = 3,
): Promise<Response> {
  const headers = {
    "User-Agent": CULTURE_USER_AGENT,
    ...(init.headers as Record<string, string> | undefined),
  };
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const res = await fetchImpl(url, {
      ...init,
      headers,
      signal: init.signal ?? AbortSignal.timeout(20_000),
    });
    if (res.status !== 429 && res.status < 500) return res;
    if (attempt < retries) {
      const retryAfterHeader = res.headers.get("retry-after");
      const retryAfter = retryAfterHeader !== null ? Number(retryAfterHeader) : Number.NaN;
      const delay =
        Number.isFinite(retryAfter) && retryAfter >= 0
          ? Math.min(retryAfter * 1000, 15_000)
          : 500 * 2 ** attempt;
      await sleepMs(delay);
    } else {
      return res;
    }
  }
  throw new Error(`Exhausted retries fetching ${url}`);
}

export async function fetchJsonWithRetry<T>(
  url: string,
  init: RequestInit = {},
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<T> {
  const res = await fetchWithRetry(url, init, fetchImpl);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const text = await res.text();
  if (!text.trimStart().startsWith("{") && !text.trimStart().startsWith("[")) {
    throw new Error(`Non-JSON response from ${url}`);
  }
  return JSON.parse(text) as T;
}

export function toValidYear(raw: number): Year | undefined {
  const y = Math.trunc(raw);
  if (!Number.isInteger(y) || y === 0 || y < HISTORY_START || y > HISTORY_END) return undefined;
  return YearSchema.parse(y);
}

function clampNonZeroYear(raw: number): Year | undefined {
  let y = Math.round(raw);
  if (y === 0) y = -1;
  return toValidYear(y);
}

export function formatCultureDateLabel(
  year: Year,
  precision: CultureDatePrecision,
  yearEnd?: Year,
): string {
  if (yearEnd !== undefined && yearEnd > year) {
    return precision === "circa"
      ? `c. ${formatYearSpan(year, yearEnd)}`
      : formatYearSpan(year, yearEnd);
  }
  if (precision === "circa") return `c. ${formatYear(year)}`;
  if (precision === "decade") {
    const mag = Math.abs(year);
    const dec = Math.floor(mag / 10) * 10;
    return year < 0 ? `${dec}s BCE` : `${dec}s CE`;
  }
  if (precision === "century") {
    const c = Math.ceil(Math.abs(year) / 100);
    return `${c}th c. ${year < 0 ? "BCE" : "CE"}`;
  }
  return formatYear(year);
}

const REGION_RULES: ReadonlyArray<[WorldRegion, RegExp]> = [
  [
    "south-asia",
    /\b(?:india|indian|mughal|bengal|sanskrit|tamil|hindi|urdu|deccan|maratha|chola|gupta|maurya|sri lanka|nepal|delhi|kolkata|calcutta|mumbai|bombay|madras|chennai|lahore|varanasi|pali|vedic)\b/i,
  ],
  [
    "east-asia",
    /\b(?:china|chinese|japan|japanese|korea|korean|song|tang|ming|qing|edo|meiji|ukiyo-e|kyoto|tokyo|beijing|peking|nanjing|shanghai|canton|hokusai|hiroshige|basho|confucius|mencius|dao|tao)\b/i,
  ],
  [
    "southeast-asia-oceania",
    /\b(?:java|javanese|bali|indonesia|vietnam|siam|thai|thailand|cambodia|angkor|khmer|burma|myanmar|malay|philippines|manila|australia|zealand|maori|polynesia|melanesia|oceania|sydney|melbourne)\b/i,
  ],
  [
    "west-asia-north-africa",
    /\b(?:arab|arabic|persia|persian|iran|iranian|ottoman|turk|turkey|egypt|egyptian|cairo|baghdad|damascus|istanbul|constantinople|jerusalem|morocco|algiers|tunis|mesopotamia|babylon|assyria|syria|levant|islamic|quran|hafez|rumi|saadi|ferdowsi)\b/i,
  ],
  [
    "africa",
    /\b(?:benin|yoruba|ethiopia|ethiopian|abyssinia|mali|timbuktu|ghana|kongo|congo|zimbabwe|zulu|swahili|ashanti|nigeria|kenya|senegal|nubia|kush|axum|aksum|sub-saharan|african)\b/i,
  ],
  [
    "central-asia-steppe",
    /\b(?:samarkand|bukhara|tashkent|kazakh|uzbek|mongol|mongolia|tibetan|tibet|silk road|timurid|sogdian|bactria|steppe|scythian|kabul|afghan|afghanistan|uyghur)\b/i,
  ],
  [
    "americas",
    /\b(?:america|american|united states|usa|boston|new york|philadelphia|virginia|massachusetts|canada|canadian|mexico|mexican|aztec|maya|inca|peru|brazil|argentina|chile|colombia|cuba|haiti|caribbean|washington|lincoln|jefferson|twain|whitman|emerson|thoreau|melville|poe|dickinson|borges)\b/i,
  ],
  [
    "europe",
    /\b(?:england|english|britain|british|london|scotland|ireland|france|french|paris|germany|german|berlin|vienna|austria|italy|italian|rome|florence|venice|spain|spanish|madrid|portugal|russia|russian|moscow|petersburg|greece|greek|athens|latin|roman|dutch|netherlands|poland|sweden|norway|denmark|prague|bohemia)\b/i,
  ],
];

const LANG_REGION_HINTS: Record<string, WorldRegion> = {
  zh: "east-asia",
  ja: "east-asia",
  ko: "east-asia",
  sa: "south-asia",
  hi: "south-asia",
  ta: "south-asia",
  bn: "south-asia",
  ur: "south-asia",
  ar: "west-asia-north-africa",
  fa: "west-asia-north-africa",
  he: "west-asia-north-africa",
  tr: "west-asia-north-africa",
  sw: "africa",
  am: "africa",
  vi: "southeast-asia-oceania",
  id: "southeast-asia-oceania",
  ms: "southeast-asia-oceania",
  th: "southeast-asia-oceania",
  fr: "europe",
  de: "europe",
  it: "europe",
  ru: "europe",
  nl: "europe",
  pl: "europe",
  el: "europe",
  la: "europe",
  pt: "europe",
  es: "europe",
};

/** The world region a place or people named in `text` belongs to, or undefined if none is named. */
export function matchRegionByName(text: string): WorldRegion | undefined {
  for (const [region, re] of REGION_RULES) {
    if (re.test(text)) return region;
  }
  return undefined;
}

export function inferCultureRegion(text: string, lang = "en", coords?: Coords): WorldRegion {
  if (coords) return classifyRegionFromCoords(coords);
  if (/\b(?:west indies|indian drinke|american indian|chocolate|cacao)\b/i.test(text)) {
    return "americas";
  }
  const matched = matchRegionByName(text);
  if (matched !== undefined) return matched;
  const baseLang = lang.toLowerCase().split("-")[0] ?? "en";
  return LANG_REGION_HINTS[baseLang] ?? "europe";
}

export function normalizeCultureKey(title: string, creator = ""): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\p{L}\p{N}]+/gu, " ")
      .trim();
  return `${norm(title)}|${norm(creator)}`;
}

function parseIsoOrBceDate(
  trimmed: string,
): { year: Year; precision: CultureDatePrecision } | undefined {
  const isoMatch = /^([+-]?\d{1,5})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch?.[1]) {
    const year = toValidYear(Number(isoMatch[1]));
    if (!year) return undefined;
    const approx = isoMatch[2] === "00" && isoMatch[3] === "00";
    return { year, precision: approx ? "circa" : "exact" };
  }
  const bceMatch = /\b(\d{1,4})\s*(?:BCE|BC)\b/i.exec(trimmed);
  if (bceMatch?.[1]) {
    const year = toValidYear(-Number(bceMatch[1]));
    if (!year) return undefined;
    return {
      year,
      precision: /\b(?:c\.?|ca\.?|circa|approx)\b/i.test(trimmed) ? "circa" : "exact",
    };
  }
  return undefined;
}

export function parseDateYearWithPrecision(
  raw: string | undefined,
): { year: Year; precision: CultureDatePrecision } | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const isoOrBce = parseIsoOrBceDate(trimmed);
  if (isoOrBce) return isoOrBce;

  const decadeMatch = /\b(1\d{2}0|20[0-2]0)s\b/.exec(trimmed);
  if (decadeMatch?.[1]) {
    const year = toValidYear(Number(decadeMatch[1]));
    if (year) return { year, precision: "decade" };
  }
  const plainMatch = /\b(-?\d{1,4})\b/.exec(trimmed);
  if (!plainMatch?.[1]) return undefined;
  const num = Number(plainMatch[1]);
  if (Math.abs(num) < 100 && !plainMatch[1].startsWith("-")) return undefined;
  const year = toValidYear(num);
  if (!year) return undefined;
  return { year, precision: /\b(?:c\.?|ca\.?|circa|about)\b/i.test(trimmed) ? "circa" : "exact" };
}

export function parseSparqlPoint(wkt: string | undefined): Coords | undefined {
  if (!wkt) return undefined;
  const m = /Point\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)/i.exec(wkt);
  if (!m?.[1] || !m[2]) return undefined;
  const lon = Number(m[1]);
  const lat = Number(m[2]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return undefined;
  if (Math.abs(lon) > 180 || Math.abs(lat) > 90) return undefined;
  return [Math.round(lon * 1000) / 1000, Math.round(lat * 1000) / 1000];
}

export function mapHistoricalDatePrecision(date: HistoricalDate): CultureDatePrecision {
  if (date.qualifier === "circa" || date.qualifier === "disputed") return "circa";
  if (date.precision === "century" || date.precision === "millennium") return "century";
  if (date.precision === "decade") return "decade";
  return "exact";
}

export function computeLifespanWorkYear(
  birthYear: number | undefined,
  deathYear: number | undefined,
): { year: Year; precision: CultureDatePrecision } | undefined {
  let raw: number | undefined;
  if (birthYear !== undefined && deathYear !== undefined && deathYear >= birthYear + 12) {
    raw = Math.round(birthYear + (deathYear - birthYear) * 0.65);
  } else if (deathYear !== undefined) {
    raw = deathYear - 10;
  } else if (birthYear !== undefined) {
    raw = birthYear + 35;
  }
  if (raw === undefined) return undefined;
  const year = clampNonZeroYear(raw);
  return year !== undefined ? { year, precision: "circa" } : undefined;
}

function validateCultureWorks(candidates: readonly unknown[]): CultureWork[] {
  const valid: CultureWork[] = [];
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  for (const item of candidates) {
    const parsed = CultureWorkSchema.safeParse(item);
    if (!parsed.success) continue;
    const w = parsed.data;
    if (seenIds.has(w.id)) continue;
    const dedup = normalizeCultureKey(w.title, w.creator);
    if (seenKeys.has(`${dedup}|${w.year}|${w.medium}`)) continue;
    seenIds.add(w.id);
    seenKeys.add(`${dedup}|${w.year}|${w.medium}`);
    valid.push(w);
  }
  return valid;
}

export async function pinCultureCatalog(
  vault: Vault,
  source: SourceKind,
  key: string,
  works: readonly CultureWork[],
  licence: string,
): Promise<CultureWork[]> {
  const validated = validateCultureWorks(works);
  const today = new Date().toISOString().slice(0, 10);
  const eraCount = CULTURE_SHARD_ERAS.length;
  await vault.put(
    {
      source,
      key,
      revision: `${today}-n${validated.length}-e${eraCount}`,
      retrieved: today,
      licence,
    },
    ENCODER.encode(JSON.stringify({ works: validated })),
  );
  return validated;
}

export async function readCultureCatalog(
  vault: Vault,
  source: SourceKind,
  key: string,
): Promise<CultureWork[]> {
  const hit = await vault.get(source, key);
  if (hit.status !== "hit") return [];
  try {
    const raw = JSON.parse(DECODER.decode(hit.bytes)) as { works?: unknown[] };
    return Array.isArray(raw.works) ? validateCultureWorks(raw.works) : [];
  } catch {
    return [];
  }
}

export function inferTextMedium(formHint: string, hasStanzas = false): CultureMedium {
  if (/\b(?:letter|epistle|diary|correspondence|journal)\b/i.test(formHint)) return "letter";
  if (
    hasStanzas ||
    /\b(?:poem|poetry|sonnet|ode|ghazal|haiku|hymn|verse|essay|speech|address|manifesto|pamphlet|sermon|oratory|fable)\b/i.test(
      formHint,
    )
  ) {
    return "poem-essay-speech";
  }
  if (
    /\b(?:treatise|astronomy|physics|mathematics|geometry|optics|botany|medicine|geography|map|cartography|science|principia)\b/i.test(
      formHint,
    )
  ) {
    return "map-science";
  }
  return "book";
}

const STATUTE_OR_TREATY_TITLE_RE =
  /\b(?:act|acts|statute|treaty|agreement|constitution|charter|code of|bill of rights|edict|ordinance|proclamation|convention|covenant|declaration)\b/i;

function extractCleanStanzas(rawHtml: string, lang: string, title = ""): string[] {
  if (STATUTE_OR_TREATY_TITLE_RE.test(title)) return [];
  const cleaned = stripWikimediaBoilerplate(rawHtml, WS_NOEXPORT_DIV_RE, WS_NOISE_SPAN_RE);
  const rawStanzas = collectPoemStanzas(cleaned, 12);
  const allowNonLatin = lang !== "en";
  const result: string[] = [];
  for (const s of rawStanzas) {
    const clean = s.replace(/\s+/g, " ").trim();
    if (clean.length < 18) continue;
    if (!isSubstantivePrimaryParagraph(clean, allowNonLatin) && clean.length < 30) continue;
    result.push(clean.length > 480 ? trimCleanSentences(clean, 480) : clean);
    if (result.length >= 6) break;
  }
  return result;
}

async function resolveVaultAuthorName(
  vault: Vault,
  authorQids: readonly Qid[] | undefined,
): Promise<string> {
  for (const qid of authorQids ?? []) {
    const hit = await vault.get("wikidata", qid);
    if (hit.status !== "hit") continue;
    try {
      const entity = parseWikidataEntity(hit.bytes);
      if (entity.label) return entity.label;
    } catch {
      // ignore malformed entity
    }
  }
  return "Anonymous";
}

async function enrichWorkFromPinnedBundle(
  vault: Vault,
  lang: string,
  title: string,
): Promise<{ excerpt?: string; stanzas?: string[]; url?: string }> {
  const key = lang === "en" ? title : `${lang}:${title}`;
  const hit = await vault.get("wikisource", key);
  if (hit.status !== "hit") return {};
  try {
    const parsed = parseWikisourceBundle(hit.bytes, { lang, maxChars: 1150 });
    const raw = JSON.parse(DECODER.decode(hit.bytes)) as { html?: string };
    const stanzas =
      typeof raw.html === "string" ? extractCleanStanzas(raw.html, lang, parsed.title) : [];
    const excerpt =
      parsed.excerpt.length > 0 ? trimCleanSentences(parsed.excerpt, 1180) : undefined;
    return {
      ...(excerpt ? { excerpt } : {}),
      ...(stanzas.length > 0 ? { stanzas } : {}),
      url: parsed.url,
    };
  } catch {
    return {};
  }
}

function assembleVaultWikisourceWork(
  lang: string,
  qid: Qid,
  title: string,
  creator: string,
  summary: ReturnType<typeof summarizeWikidataEntity>,
  dateObj: HistoricalDate,
  bundle: { excerpt?: string; stanzas?: string[]; url?: string },
): CultureWork {
  const workTitle = summary.label ?? title.replace(/_/g, " ");
  const stanzas = bundle.stanzas;
  const medium = inferTextMedium(
    `${summary.description ?? ""} ${workTitle}`,
    (stanzas?.length ?? 0) > 0,
  );
  const precision = mapHistoricalDatePrecision(dateObj);
  return {
    id: `ws:${lang}:${qid}`,
    title: workTitle,
    creator,
    year: dateObj.year,
    dateLabel: formatCultureDateLabel(dateObj.year, precision),
    datePrecision: precision,
    medium,
    form: medium === "poem-essay-speech" ? "Verse / Essay" : "Text",
    region: inferCultureRegion(`${workTitle} ${summary.description ?? ""}`, lang, summary.coords),
    lang,
    repository: "wikisource",
    pdBasis: "cc-by-sa",
    license: "CC-BY-SA-4.0",
    sourceUrl:
      bundle.url ??
      `https://${lang}.wikisource.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
    ...(bundle.excerpt ? { excerpt: bundle.excerpt } : {}),
    ...(stanzas && stanzas.length > 0 ? { stanzas } : {}),
    ...(summary.description ? { description: summary.description.slice(0, 390) } : {}),
    ...(summary.coords ? { coords: summary.coords } : {}),
    qid,
    importance: bundle.excerpt || stanzas?.length ? 78 : 65,
    citationId: "wikisource",
  };
}

const NON_WORK_DESC_RE =
  /\b(?:capital(?:\s+city)?|municipality|sovereign state|country in|island country|city in|town in|village in|commune in|province of|empire in|kingdom of|republic in|historical region|river in)\b/i;

function isEligibleVaultWikisourceSummary(
  summary: ReturnType<typeof summarizeWikidataEntity>,
): boolean {
  if (summary.kind === "person" || summary.kind === "place" || summary.kind === "polity") {
    return false;
  }
  if (summary.description && NON_WORK_DESC_RE.test(summary.description)) return false;
  const hasAuthor = (summary.authorQids?.length ?? 0) > 0 || (summary.creatorQids?.length ?? 0) > 0;
  return summary.kind === "work" || hasAuthor || summary.pointInTime !== undefined;
}

async function buildVaultWikisourceWork(
  vault: Vault,
  lang: string,
  qid: Qid,
  title: string,
): Promise<CultureWork | null> {
  if (SKIP_WS_NAMESPACE_RE.test(title)) return null;
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") return null;
  let summary: ReturnType<typeof summarizeWikidataEntity>;
  try {
    summary = summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
  } catch {
    return null;
  }
  if (!isEligibleVaultWikisourceSummary(summary)) return null;
  const dateObj = summary.pointInTime ?? summary.birthOrStart;
  if (!dateObj || dateObj.year > 1930) return null;
  const creator = await resolveVaultAuthorName(vault, summary.authorQids ?? summary.creatorQids);
  const workTitle = summary.label ?? title.replace(/_/g, " ");
  if (isBannedTierDWork(workTitle, creator)) return null;
  const bundle = await enrichWorkFromPinnedBundle(vault, lang, title);
  return assembleVaultWikisourceWork(lang, qid, title, creator, summary, dateObj, bundle);
}

async function mineLocalVaultWikisourceWorks(vault: Vault): Promise<CultureWork[]> {
  await vault.ensureSitelinkIndex(extractSitelinksFast);
  const works: CultureWork[] = [];
  for (const lang of WIKISOURCE_LANGS) {
    for (const { qid, title } of vault.listSitelinks(`${lang}wikisource`)) {
      const work = await buildVaultWikisourceWork(vault, lang, qid, title);
      if (work) works.push(work);
    }
  }
  return works;
}

interface SparqlBindingRow {
  item?: { value?: string };
  itemLabel?: { value?: string };
  authorLabel?: { value?: string };
  date?: { value?: string };
  genreLabel?: { value?: string };
  sitelink?: { value?: string };
  coord?: { value?: string };
}

function parseWikisourceSitelinkUrl(url: string): { lang: string; title: string } | undefined {
  const m = /^https?:\/\/([a-z]{2,3})\.wikisource\.org\/wiki\/(.+)$/i.exec(url);
  if (!m?.[1] || !m[2]) return undefined;
  return { lang: m[1].toLowerCase(), title: decodeURIComponent(m[2]).replace(/_/g, " ") };
}

function buildSparqlWork(
  row: SparqlBindingRow,
): { work: CultureWork; lang: string; title: string } | null {
  const sitelinkUrl = row.sitelink?.value;
  const parsedLink = sitelinkUrl ? parseWikisourceSitelinkUrl(sitelinkUrl) : undefined;
  const parsedDate = parseDateYearWithPrecision(row.date?.value);
  if (!sitelinkUrl || !parsedLink || SKIP_WS_NAMESPACE_RE.test(parsedLink.title)) return null;
  if (!parsedDate || parsedDate.year > 1930) return null;

  const title = (row.itemLabel?.value ?? parsedLink.title).trim();
  const creator = (row.authorLabel?.value ?? "Anonymous").trim() || "Anonymous";
  if (!title || isBannedTierDWork(title, creator)) return null;

  const qidMatch = /\/(Q[1-9]\d*)$/.exec(row.item?.value ?? "");
  const qid = QidSchema.safeParse(qidMatch?.[1]).data;
  const genre = row.genreLabel?.value?.trim() || "Work";
  const coords = parseSparqlPoint(row.coord?.value);
  const medium = inferTextMedium(`${genre} ${title}`);
  return {
    lang: parsedLink.lang,
    title: parsedLink.title,
    work: {
      id: `ws:${parsedLink.lang}:${qid ?? parsedLink.title}`,
      title,
      creator,
      year: parsedDate.year,
      dateLabel: formatCultureDateLabel(parsedDate.year, parsedDate.precision),
      datePrecision: parsedDate.precision,
      medium,
      form: genre.slice(0, 80),
      region: inferCultureRegion(`${title} ${creator} ${genre}`, parsedLink.lang, coords),
      lang: parsedLink.lang,
      repository: "wikisource",
      pdBasis: "cc-by-sa",
      license: "CC-BY-SA-4.0",
      sourceUrl: sitelinkUrl,
      ...(coords ? { coords } : {}),
      ...(qid ? { qid } : {}),
      importance: 70,
      citationId: "wikisource",
    },
  };
}

async function queryWikidataSparqlWorks(
  fetchImpl: typeof fetch,
  limit = 120,
): Promise<Array<{ work: CultureWork; lang: string; title: string }>> {
  const sparql = `SELECT ?item ?itemLabel ?authorLabel ?date ?genreLabel ?sitelink ?coord WHERE {
  ?sitelink schema:about ?item ;
            schema:inLanguage ?lang ;
            schema:isPartOf ?wiki .
  FILTER(CONTAINS(STR(?wiki), "wikisource.org"))
  FILTER(?lang IN ("en","fr","de","es","it","ru","zh","ja","ar","fa","hi","sa","ta"))
  { ?item wdt:P577 ?date . } UNION { ?item wdt:P571 ?date . }
  FILTER(YEAR(?date) <= 1928)
  OPTIONAL { ?item wdt:P50 ?author . }
  OPTIONAL { ?item wdt:P136 ?genre . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,fr,de,es,zh,ja,ar". }
} LIMIT ${limit}`;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  try {
    const data = await fetchJsonWithRetry<{ results?: { bindings?: SparqlBindingRow[] } }>(
      url,
      { headers: { Accept: "application/sparql-results+json" } },
      fetchImpl,
    );
    const out: Array<{ work: CultureWork; lang: string; title: string }> = [];
    for (const row of data.results?.bindings ?? []) {
      const built = buildSparqlWork(row);
      if (built) out.push(built);
    }
    return out;
  } catch {
    return [];
  }
}

function resolveCategoryWorkYear(
  vault: Vault,
  lang: string,
  title: string,
  catYear: Year | undefined,
): Year | undefined {
  if (catYear !== undefined) return catYear;
  const qid = vault.qidForSitelink(`${lang}wikisource`, title);
  if (qid) return undefined;
  const titleYearMatch = /\((\d{3,4}(?:\s*BCE)?)\)/i.exec(title);
  const parsed = parseDateYearWithPrecision(titleYearMatch?.[1]);
  return parsed && parsed.year <= 1930 ? parsed.year : undefined;
}

function buildCategoryWork(
  vault: Vault,
  lang: string,
  cat: string,
  catYear: Year | undefined,
  member: { title?: string; pageid?: number },
): { work: CultureWork; lang: string; title: string } | null {
  const title = member.title?.trim();
  if (!title || SKIP_WS_NAMESPACE_RE.test(title) || isBannedTierDWork(title, "")) return null;
  const workYear = resolveCategoryWorkYear(vault, lang, title, catYear);
  if (!workYear || workYear > 1930) return null;
  const medium = inferTextMedium(`${cat} ${title}`);
  return {
    lang,
    title,
    work: {
      id: `ws:${lang}:page:${member.pageid ?? title}`,
      title,
      creator: "Anonymous",
      year: workYear,
      dateLabel: formatCultureDateLabel(workYear, "exact"),
      datePrecision: "exact",
      medium,
      form: medium === "poem-essay-speech" ? "Poem / Essay" : "Work",
      region: inferCultureRegion(title, lang),
      lang,
      repository: "wikisource",
      pdBasis: "cc-by-sa",
      license: "CC-BY-SA-4.0",
      sourceUrl: `https://${lang}.wikisource.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      importance: 66,
      citationId: "wikisource",
    },
  };
}

async function fetchCategoryMemberWorks(
  vault: Vault,
  lang: string,
  categories: readonly string[],
  fetchImpl: typeof fetch,
  gapMs: number,
): Promise<Array<{ work: CultureWork; lang: string; title: string }>> {
  const out: Array<{ work: CultureWork; lang: string; title: string }> = [];
  for (const cat of categories) {
    await sleepMs(gapMs);
    const yearMatch = /^Category:(\d{4})\s+works$/i.exec(cat);
    const catYear = yearMatch?.[1] ? toValidYear(Number(yearMatch[1])) : undefined;
    if (catYear !== undefined && catYear > 1930) continue;
    const url = `https://${lang}.wikisource.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(cat)}&cmnamespace=0&cmlimit=40&format=json`;
    try {
      const data = await fetchJsonWithRetry<{
        query?: { categorymembers?: Array<{ title?: string; pageid?: number }> };
      }>(url, {}, fetchImpl);
      for (const m of data.query?.categorymembers ?? []) {
        const built = buildCategoryWork(vault, lang, cat, catYear, m);
        if (built) out.push(built);
      }
    } catch {
      // keep harvesting remaining categories
    }
  }
  return out;
}

async function fetchAndPinFlagshipBundle(
  vault: Vault,
  lang: string,
  title: string,
  fetchImpl: typeof fetch,
  gapMs: number,
): Promise<{ excerpt?: string; stanzas?: string[]; url?: string }> {
  const existing = await enrichWorkFromPinnedBundle(vault, lang, title);
  if (existing.excerpt || existing.stanzas?.length) return existing;

  await sleepMs(gapMs);
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const apiUrl = `https://${lang}.wikisource.org/w/api.php?action=parse&page=${enc}&prop=text|revid&redirects=1&format=json`;
  try {
    const data = await fetchJsonWithRetry<{
      error?: { info?: string };
      parse?: { title?: string; revid?: number; text?: { "*"?: string } };
    }>(apiUrl, {}, fetchImpl);
    const html = data.parse?.text?.["*"];
    if (data.error || typeof html !== "string" || html.trim() === "") return {};
    const resolvedTitle = data.parse?.title ?? title;
    const revid = data.parse?.revid ?? 1;
    const url = `https://${lang}.wikisource.org/w/index.php?title=${encodeURIComponent(resolvedTitle.replace(/ /g, "_"))}&oldid=${revid}`;
    const bytes = ENCODER.encode(JSON.stringify({ title: resolvedTitle, revid, url, html }));
    const parsed = parseWikisourceBundle(bytes, { lang, maxChars: 1150 });
    const stanzas = extractCleanStanzas(html, lang, resolvedTitle);
    if (parsed.excerpt === "" && stanzas.length === 0) return {};

    const vaultKey = lang === "en" ? title : `${lang}:${title}`;
    await vault.put(
      {
        source: "wikisource",
        key: vaultKey,
        revision: String(revid),
        retrieved: new Date().toISOString().slice(0, 10),
        licence: "CC-BY-SA-4.0",
      },
      bytes,
    );
    return {
      ...(parsed.excerpt ? { excerpt: trimCleanSentences(parsed.excerpt, 1180) } : {}),
      ...(stanzas.length > 0 ? { stanzas } : {}),
      url,
    };
  } catch {
    return {};
  }
}

export interface HarvestCultureWikisourceOptions {
  fetchImpl?: typeof fetch;
  categories?: readonly string[];
  sparqlLimit?: number;
  maxBundleFetches?: number;
  requestGapMs?: number;
}

function applyBundleToWork(
  work: CultureWork,
  bundle: { excerpt?: string; stanzas?: string[]; url?: string },
): CultureWork {
  const isStatute = STATUTE_OR_TREATY_TITLE_RE.test(work.title);
  const stanzas = isStatute ? undefined : bundle.stanzas;
  const hasStanzas = (stanzas?.length ?? 0) > 0;
  return {
    ...work,
    medium: hasStanzas ? "poem-essay-speech" : work.medium,
    ...(hasStanzas ? { form: "Verse / Essay" } : {}),
    ...(bundle.url ? { sourceUrl: bundle.url } : {}),
    ...(bundle.excerpt ? { excerpt: bundle.excerpt } : {}),
    ...(stanzas && stanzas.length > 0 ? { stanzas } : {}),
    importance: Math.max(work.importance, 80),
  };
}

async function enrichRemoteHitsWithFlagshipBundles(
  vault: Vault,
  hits: ReadonlyArray<{ work: CultureWork; lang: string; title: string }>,
  fetchImpl: typeof fetch,
  gapMs: number,
  maxBundles: number,
): Promise<{ works: CultureWork[]; flagshipBundles: number }> {
  const works: CultureWork[] = [];
  let flagshipBundles = 0;
  for (const item of hits) {
    if (flagshipBundles >= maxBundles) {
      works.push(item.work);
      continue;
    }
    const bundle = await fetchAndPinFlagshipBundle(vault, item.lang, item.title, fetchImpl, gapMs);
    if (!bundle.excerpt && !bundle.stanzas?.length) {
      works.push(item.work);
      continue;
    }
    flagshipBundles += 1;
    works.push(applyBundleToWork(item.work, bundle));
  }
  return { works, flagshipBundles };
}

/**
 * Mine dated primary works from local Vault `wikidata_sitelinks` (`*wikisource`),
 * Wikidata SPARQL, and MediaWiki `categorymembers`, attach stanza/prose excerpts, and pin
 * the validated catalog at `("wikisource", "culture:wikisource-catalog")`.
 */
export async function harvestCultureWikisourceIntoVault(
  vault: Vault,
  options?: HarvestCultureWikisourceOptions,
): Promise<{ total: number; flagshipBundles: number }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const gapMs = options?.requestGapMs ?? 250;
  const categories = options?.categories ?? DEFAULT_WS_CATEGORIES;

  const vaultWorks = await mineLocalVaultWikisourceWorks(vault);
  const sparqlHits = await queryWikidataSparqlWorks(fetchImpl, options?.sparqlLimit ?? 120);
  const catHits = await fetchCategoryMemberWorks(vault, "en", categories, fetchImpl, gapMs);
  const enriched = await enrichRemoteHitsWithFlagshipBundles(
    vault,
    [...sparqlHits, ...catHits],
    fetchImpl,
    gapMs,
    options?.maxBundleFetches ?? 40,
  );

  const pinned = await pinCultureCatalog(
    vault,
    "wikisource",
    "culture:wikisource-catalog",
    [...vaultWorks, ...enriched.works],
    "CC-BY-SA-4.0",
  );
  return { total: pinned.length, flagshipBundles: enriched.flagshipBundles };
}
