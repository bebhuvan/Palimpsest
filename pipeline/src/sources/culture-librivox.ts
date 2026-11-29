import type { CultureDatePrecision, CultureWork, Qid, Year } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { buildGutenbergYearLookup } from "./culture-gutenberg.ts";
import {
  computeLifespanWorkYear,
  fetchJsonWithRetry,
  formatCultureDateLabel,
  inferCultureRegion,
  normalizeCultureKey,
  pinCultureCatalog,
  readCultureCatalog,
  sleepMs,
  toValidYear,
} from "./culture-wikisource.ts";
import { decodeHtmlEntities, stripHtmlTags, trimCleanSentences } from "./html-clean.ts";
import { isBannedTierDWork } from "./internet-archive.ts";

interface LibriVoxAuthor {
  first_name?: string;
  last_name?: string;
  dob?: string;
  dod?: string;
}

interface LibriVoxSection {
  listen_url?: string;
  title?: string;
}

interface LibriVoxBook {
  id?: string | number;
  title?: string;
  description?: string;
  url_text_source?: string;
  url_librivox?: string;
  url_iarchive?: string;
  url_zip_file?: string;
  language?: string;
  authors?: LibriVoxAuthor[];
  sections?: LibriVoxSection[];
  genres?: Array<{ name?: string }>;
}

const LIBRIVOX_LANG_CODES: Record<string, string> = {
  english: "en",
  french: "fr",
  german: "de",
  spanish: "es",
  italian: "it",
  russian: "ru",
  chinese: "zh",
  japanese: "ja",
  arabic: "ar",
  latin: "la",
  greek: "el",
  portuguese: "pt",
  dutch: "nl",
};

function parseGutenbergIdFromUrl(url: string | undefined): number | undefined {
  if (!url) return undefined;
  const m = /gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i.exec(url);
  if (!m?.[1]) return undefined;
  const id = Number(m[1]);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function parseIaIdFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const m = /archive\.org\/details\/([^/?#]+)/i.exec(url);
  return m?.[1] ? decodeURIComponent(m[1]).trim() : undefined;
}

function selectPlaybackAudioUrl(book: LibriVoxBook): string | undefined {
  for (const sec of book.sections ?? []) {
    const u = sec.listen_url?.trim();
    if (u && /^https?:\/\/.+\.(?:mp3|ogg|m4b)(?:\?.*)?$/i.test(u)) return u;
  }
  const firstListen = book.sections?.[0]?.listen_url?.trim();
  if (firstListen && /^https?:\/\//i.test(firstListen)) return firstListen;
  return undefined;
}

function formatAuthorNames(authors: readonly LibriVoxAuthor[] | undefined): string {
  const names = (authors ?? [])
    .map((a) => `${a.first_name ?? ""} ${a.last_name ?? ""}`.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return names.join(", ") || "Anonymous";
}

function parseEndpointYear(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "0" || /\?/.test(trimmed)) return undefined;
  const m = /^(-?\d{1,4})(?:\s*(?:BCE|BC|CE|AD))?$/i.exec(trimmed);
  if (!m?.[1]) return undefined;
  const n = Number(m[1]);
  if (!Number.isInteger(n) || n === 0) return undefined;
  const hasEra = /(?:BCE|BC|CE|AD)/i.test(trimmed);
  if (!hasEra && n > 0 && n < 100) return undefined;
  return /BCE|BC/i.test(trimmed) ? -Math.abs(n) : n;
}

function resolveLibriVoxYear(
  gutenbergId: number | undefined,
  title: string,
  creator: string,
  authors: readonly LibriVoxAuthor[] | undefined,
  pgLookup: Map<number, { year: Year; precision: CultureDatePrecision; qid?: Qid }>,
  titleYearMap: Map<string, { year: Year; precision: CultureDatePrecision; qid?: Qid }>,
): { year: Year; precision: CultureDatePrecision; qid?: Qid } | null {
  if (gutenbergId !== undefined) {
    const joined = pgLookup.get(gutenbergId);
    if (joined) return joined;
  }
  const titleMatch = titleYearMap.get(normalizeCultureKey(title, creator));
  if (titleMatch) return titleMatch;

  for (const author of authors ?? []) {
    const dob = parseEndpointYear(author.dob);
    const dod = parseEndpointYear(author.dod);
    if (dod !== undefined && dod > 1955) continue;
    const est = computeLifespanWorkYear(dob, dod);
    if (est && est.year <= 1930) return est;
  }
  return null;
}

function mapLibriVoxLanguage(rawLang: string | undefined): string {
  const lower = (rawLang ?? "English").trim().toLowerCase();
  return LIBRIVOX_LANG_CODES[lower] ?? (lower.length >= 2 ? lower.slice(0, 8) : "en");
}

function cleanPlainText(raw: string | undefined): string {
  return decodeHtmlEntities(stripHtmlTags(raw ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}

function buildLibriVoxWork(
  book: LibriVoxBook,
  pgLookup: Map<number, { year: Year; precision: CultureDatePrecision; qid?: Qid }>,
  titleYearMap: Map<string, { year: Year; precision: CultureDatePrecision; qid?: Qid }>,
): CultureWork | null {
  const librivoxId = Number(book.id);
  const title = cleanPlainText(book.title);
  const creator = formatAuthorNames(book.authors);
  if (
    !Number.isInteger(librivoxId) ||
    librivoxId <= 0 ||
    !title ||
    isBannedTierDWork(title, creator)
  ) {
    return null;
  }

  const gutenbergId = parseGutenbergIdFromUrl(book.url_text_source);
  const resolved = resolveLibriVoxYear(
    gutenbergId,
    title,
    creator,
    book.authors,
    pgLookup,
    titleYearMap,
  );
  const validYear = resolved && resolved.year <= 1930 ? toValidYear(resolved.year) : undefined;
  if (!resolved || !validYear) return null;

  const sourceUrl =
    book.url_librivox?.trim() || `https://librivox.org/search?q=${encodeURIComponent(title)}`;
  if (!/^https?:\/\//i.test(sourceUrl)) return null;

  const audioUrl = selectPlaybackAudioUrl(book);
  const iaId = parseIaIdFromUrl(book.url_iarchive);
  const lang = mapLibriVoxLanguage(book.language);
  const cleanDesc = cleanPlainText(book.description);
  const genre = book.genres?.[0]?.name?.trim() || "Audiobook";

  return {
    id: `lv:${librivoxId}`,
    title,
    creator,
    year: validYear,
    dateLabel: formatCultureDateLabel(validYear, resolved.precision),
    datePrecision: resolved.precision,
    medium: "music-audio",
    form: genre.slice(0, 80),
    region: inferCultureRegion(`${title} ${creator} ${cleanDesc}`, lang),
    lang,
    repository: "librivox",
    pdBasis: "cc0",
    license: "CC0-1.0 (LibriVox)",
    sourceUrl,
    ...(cleanDesc ? { description: trimCleanSentences(cleanDesc, 390) } : {}),
    ...(audioUrl ? { audioUrl } : {}),
    ...(resolved.qid ? { qid: resolved.qid } : {}),
    ...(gutenbergId !== undefined ? { gutenbergId } : {}),
    librivoxId,
    ...(iaId ? { iaId } : {}),
    importance: audioUrl ? 72 : 58,
    citationId: "librivox",
  };
}

export interface HarvestCultureLibriVoxOptions {
  fetchImpl?: typeof fetch;
  pageSize?: number;
  maxPages?: number;
  requestGapMs?: number;
}

async function fetchLibriVoxPage(
  pageSize: number,
  offset: number,
  fetchImpl: typeof fetch,
): Promise<LibriVoxBook[]> {
  const url = `https://librivox.org/api/feed/audiobooks/?format=json&extended=1&limit=${pageSize}&offset=${offset}`;
  try {
    const data = await fetchJsonWithRetry<{ books?: LibriVoxBook[] }>(url, {}, fetchImpl);
    return Array.isArray(data.books) ? data.books : [];
  } catch {
    return [];
  }
}

function buildTitleYearMap(
  pgWorks: readonly CultureWork[],
): Map<string, { year: Year; precision: CultureDatePrecision; qid?: Qid }> {
  const titleYearMap = new Map<
    string,
    { year: Year; precision: CultureDatePrecision; qid?: Qid }
  >();
  for (const w of pgWorks) {
    titleYearMap.set(normalizeCultureKey(w.title, w.creator), {
      year: w.year,
      precision: w.datePrecision,
      ...(w.qid ? { qid: w.qid } : {}),
    });
  }
  return titleYearMap;
}

/**
 * Paginate the LibriVox audiobooks JSON API, join onto Gutenberg IDs (`url_text_source`) and
 * Wikidata/author lifespans for original work year (NEVER recording year), extract direct
 * Internet Archive `.mp3`/`.ogg` playback URLs, and pin at `("librivox", "culture:librivox-catalog")`.
 */
export async function harvestCultureLibriVoxIntoVault(
  vault: Vault,
  options?: HarvestCultureLibriVoxOptions,
): Promise<{ total: number; joinedGutenberg: number; withAudio: number }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const pageSize = Math.min(100, Math.max(10, options?.pageSize ?? 50));
  const maxPages = options?.maxPages ?? 30;
  const gapMs = options?.requestGapMs ?? 200;

  const pgWorks = await readCultureCatalog(vault, "gutenberg", "culture:gutenberg-catalog");
  const pgLookup = buildGutenbergYearLookup(pgWorks);
  const titleYearMap = buildTitleYearMap(pgWorks);

  const works: CultureWork[] = [];
  for (let page = 0; page < maxPages; page += 1) {
    await sleepMs(page > 0 ? gapMs : 0);
    const books = await fetchLibriVoxPage(pageSize, page * pageSize, fetchImpl);
    for (const book of books) {
      const built = buildLibriVoxWork(book, pgLookup, titleYearMap);
      if (built) works.push(built);
    }
    if (books.length < pageSize) break;
  }

  const pinned = await pinCultureCatalog(
    vault,
    "librivox",
    "culture:librivox-catalog",
    works,
    "CC0-1.0",
  );
  return {
    total: pinned.length,
    joinedGutenberg: pinned.filter((w) => w.gutenbergId !== undefined).length,
    withAudio: pinned.filter((w) => w.audioUrl !== undefined).length,
  };
}
