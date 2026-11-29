import type {
  Coords,
  CultureMedium,
  CultureRepository,
  CultureWork,
  PdBasis,
  WorldRegion,
} from "@palimpsest/schema";
import { QidSchema } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import { parseCommonsPage } from "./commons.ts";
import { harvestCultureGutenbergIntoVault } from "./culture-gutenberg.ts";
import { harvestCultureLibriVoxIntoVault } from "./culture-librivox.ts";
import { harvestCultureStandardEbooksIntoVault } from "./culture-standard-ebooks.ts";
import {
  fetchJsonWithRetry,
  formatCultureDateLabel,
  harvestCultureWikisourceIntoVault,
  inferCultureRegion,
  parseDateYearWithPrecision,
  parseSparqlPoint,
  pinCultureCatalog,
  sleepMs,
} from "./culture-wikisource.ts";
import { trimCleanSentences } from "./html-clean.ts";
import { isBannedTierDWork } from "./internet-archive.ts";
import {
  type ParsedMuseumObject,
  parseAicArtwork,
  parseCmaArtwork,
  parseMetObject,
} from "./museums.ts";

function museumParsedToWork(
  id: string,
  parsed: Extract<ParsedMuseumObject, { ok: true }>,
  repository: Extract<CultureRepository, "met" | "cma" | "aic">,
  citationId: string,
): CultureWork | null {
  const year = parsed.beginYear ?? parsed.endYear;
  if (year === undefined || year > 1930) return null;
  const creator = parsed.culture ?? parsed.repository;
  if (isBannedTierDWork(parsed.title, creator)) return null;
  const precision = parsed.endYear !== undefined && parsed.endYear !== year ? "circa" : "exact";
  const yearEnd =
    parsed.endYear !== undefined && parsed.endYear > year ? parsed.endYear : undefined;
  return {
    id,
    title: parsed.title,
    creator,
    year,
    ...(yearEnd !== undefined ? { yearEnd } : {}),
    dateLabel: parsed.dateLabel || formatCultureDateLabel(year, precision, yearEnd),
    datePrecision: precision,
    medium: "art-architecture",
    form: parsed.medium?.slice(0, 80) || "Artwork",
    region: inferCultureRegion(`${parsed.title} ${creator} ${parsed.medium ?? ""}`, "en"),
    lang: "en",
    repository,
    pdBasis: "cc0",
    license: "CC0-1.0",
    sourceUrl: parsed.museumUrl,
    imageUrl: parsed.media.url,
    imageThumbUrl: parsed.media.url,
    imageAlt: `${parsed.title} (${parsed.dateLabel})`.slice(0, 240),
    ...(parsed.medium ? { description: trimCleanSentences(parsed.medium, 390) } : {}),
    importance: 76,
    citationId,
  };
}

const MET_QUERIES = [
  "ukiyo-e",
  "mughal",
  "benin",
  "song dynasty",
  "islamic calligraphy",
  "renaissance",
  "pre-columbian",
  "khmer",
] as const;

async function fetchSingleMetWork(
  objId: number,
  fetchImpl: typeof fetch,
  gapMs: number,
): Promise<CultureWork | null> {
  await sleepMs(gapMs);
  const obj = await fetchJsonWithRetry<unknown>(
    `https://collectionapi.metmuseum.org/public/collection/v1/objects/${objId}`,
    {},
    fetchImpl,
  ).catch(() => undefined);
  if (!obj) return null;
  const parsed = parseMetObject(obj);
  return parsed.ok ? museumParsedToWork(`met:${objId}`, parsed, "met", "metCc0") : null;
}

async function fetchMetCatalogWorks(
  fetchImpl: typeof fetch,
  perQueryLimit: number,
  gapMs: number,
): Promise<CultureWork[]> {
  const works: CultureWork[] = [];
  const seenIds = new Set<number>();
  for (const q of MET_QUERIES) {
    await sleepMs(gapMs);
    const searchUrl = `https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&isPublicDomain=true&q=${encodeURIComponent(q)}`;
    try {
      const search = await fetchJsonWithRetry<{ objectIDs?: number[] | null }>(
        searchUrl,
        {},
        fetchImpl,
      );
      for (const objId of (search.objectIDs ?? []).slice(0, perQueryLimit)) {
        if (seenIds.has(objId)) continue;
        seenIds.add(objId);
        const work = await fetchSingleMetWork(objId, fetchImpl, gapMs);
        if (work) works.push(work);
      }
    } catch {
      // isolate per-query Met failure
    }
  }
  return works;
}

async function fetchCmaCatalogWorks(
  fetchImpl: typeof fetch,
  limit: number,
): Promise<CultureWork[]> {
  const works: CultureWork[] = [];
  const url = `https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&limit=${limit}`;
  try {
    const res = await fetchJsonWithRetry<{ data?: Array<Record<string, unknown>> }>(
      url,
      {},
      fetchImpl,
    );
    for (const row of res.data ?? []) {
      const parsed = parseCmaArtwork(row);
      if (!parsed.ok) continue;
      const rawId = row.id ?? row.accession_number ?? parsed.title;
      const work = museumParsedToWork(`cma:${String(rawId)}`, parsed, "cma", "cmaCc0");
      if (work) works.push(work);
    }
  } catch {
    // isolate CMA failure
  }
  return works;
}

async function fetchAicCatalogWorks(
  fetchImpl: typeof fetch,
  limit: number,
): Promise<CultureWork[]> {
  const works: CultureWork[] = [];
  const url = `https://api.artic.edu/api/v1/artworks/search?query[term][is_public_domain]=true&fields=id,title,date_display,date_start,date_end,image_id,medium_display,place_of_origin,artist_display,artist_title,style_title,is_public_domain&limit=${limit}`;
  try {
    const res = await fetchJsonWithRetry<{
      config?: { iiif_url?: string };
      data?: Array<Record<string, unknown>>;
    }>(url, { headers: { Accept: "application/json" } }, fetchImpl);
    const iiif = res.config?.iiif_url ?? "https://www.artic.edu/iiif/2";
    for (const row of res.data ?? []) {
      const parsed = parseAicArtwork(row, iiif);
      if (!parsed.ok) continue;
      const work = museumParsedToWork(
        `aic:${String(row.id ?? parsed.title)}`,
        parsed,
        "aic",
        "aicCc0",
      );
      if (work) works.push(work);
    }
  } catch {
    // AIC is often Cloudflare-gated; fall back cleanly without failing the catalog
  }
  return works;
}

function fileTitleFromCommonsUrlOrName(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("File:")) return trimmed;
  const specialMatch = /Special:FilePath\/([^?#]+)/i.exec(trimmed);
  if (specialMatch?.[1]) return `File:${decodeURIComponent(specialMatch[1]).replace(/_/g, " ")}`;
  const wikiMatch = /\/wiki\/(File:[^?#]+)/i.exec(trimmed);
  if (wikiMatch?.[1]) return decodeURIComponent(wikiMatch[1]).replace(/_/g, " ");
  return `File:${trimmed}`;
}

interface CommonsFileResolved {
  url: string;
  thumbUrl?: string;
  license: string;
  credit: string;
}

interface CommonsRawPage {
  title?: string;
  missing?: boolean;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    user?: string;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
      NonFree?: { value?: string };
    };
  }>;
}

function resolveSingleCommonsPage(
  page: CommonsRawPage,
  expectImage: boolean,
): CommonsFileResolved | undefined {
  if (!page.title || page.missing) return undefined;
  if (expectImage) {
    const parsed = parseCommonsPage(page);
    if (!parsed.ok) return undefined;
    return {
      url: page.imageinfo?.[0]?.url ?? parsed.media.url,
      thumbUrl: parsed.media.url,
      license: parsed.media.license,
      credit: parsed.media.credit,
    };
  }
  const info = page.imageinfo?.[0];
  if (!info?.url || info.extmetadata?.NonFree?.value?.toLowerCase() === "true") return undefined;
  return {
    url: info.url,
    ...(info.thumburl ? { thumbUrl: info.thumburl } : {}),
    license: info.extmetadata?.LicenseShortName?.value?.trim() || "Public Domain",
    credit: info.user ?? "Wikimedia Commons",
  };
}

async function resolveCommonsMediaBatch(
  fileTitles: readonly string[],
  fetchImpl: typeof fetch,
  expectImage: boolean,
): Promise<Map<string, CommonsFileResolved>> {
  const out = new Map<string, CommonsFileResolved>();
  const unique = [...new Set(fileTitles)].slice(0, 50);
  if (unique.length === 0) return out;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|size|mime|user|extmetadata&iiurlwidth=640&format=json&titles=${encodeURIComponent(unique.join("|"))}`;
  try {
    const data = await fetchJsonWithRetry<{ query?: { pages?: Record<string, CommonsRawPage> } }>(
      url,
      {},
      fetchImpl,
    );
    for (const page of Object.values(data.query?.pages ?? {})) {
      const resolved = resolveSingleCommonsPage(page, expectImage);
      if (resolved && page.title) out.set(page.title, resolved);
    }
  } catch {
    // isolate Commons batch error
  }
  return out;
}

interface SparqlMediaRow {
  item?: { value?: string };
  itemLabel?: { value?: string };
  creatorLabel?: { value?: string };
  date?: { value?: string };
  media?: { value?: string };
  poster?: { value?: string };
  placeLabel?: { value?: string };
  coord?: { value?: string };
}

function licenseToPdBasis(license: string): PdBasis {
  if (/cc0/i.test(license)) return "cc0";
  if (/cc-by-sa/i.test(license)) return "cc-by-sa";
  if (/cc-by/i.test(license)) return "cc-by";
  return "pd-worldwide";
}

function mediaFieldsForSparqlWork(
  medium: CultureMedium,
  title: string,
  dateLabel: string,
  mediaInfo: CommonsFileResolved,
  posterInfo: CommonsFileResolved | undefined,
): Partial<CultureWork> {
  if (medium === "music-audio") return { audioUrl: mediaInfo.url };
  if (medium === "cinema") {
    const posterUrl = posterInfo?.thumbUrl ?? posterInfo?.url;
    return { videoUrl: mediaInfo.url, ...(posterUrl ? { posterUrl } : {}) };
  }
  return {
    imageUrl: mediaInfo.url,
    imageThumbUrl: mediaInfo.thumbUrl ?? mediaInfo.url,
    imageAlt: `${title} (${dateLabel})`.slice(0, 240),
  };
}

function buildCommonsSparqlWork(
  row: SparqlMediaRow,
  medium: CultureMedium,
  form: string,
  resolved: Map<string, CommonsFileResolved>,
  fallbackRegion?: WorldRegion,
): CultureWork | null {
  const qidMatch = /\/(Q[1-9]\d*)$/.exec(row.item?.value ?? "");
  const qidParsed = QidSchema.safeParse(qidMatch?.[1]);
  const title = row.itemLabel?.value?.trim();
  const creator = row.creatorLabel?.value?.trim() || "Unknown";
  const parsedDate = parseDateYearWithPrecision(row.date?.value);
  const fileTitle = fileTitleFromCommonsUrlOrName(row.media?.value);
  if (!title || !parsedDate || parsedDate.year > 1930 || !fileTitle) return null;
  if (isBannedTierDWork(title, creator)) return null;

  const mediaInfo = resolved.get(fileTitle);
  if (!mediaInfo) return null;
  const posterTitle = fileTitleFromCommonsUrlOrName(row.poster?.value);
  const posterInfo = posterTitle ? resolved.get(posterTitle) : undefined;
  const coords: Coords | undefined = parseSparqlPoint(row.coord?.value);
  const placeLabel = row.placeLabel?.value?.trim();
  const dateLabel = formatCultureDateLabel(parsedDate.year, parsedDate.precision);

  return {
    id: `commons:${qidParsed.success ? qidParsed.data : fileTitle}`,
    title,
    creator,
    year: parsedDate.year,
    dateLabel,
    datePrecision: parsedDate.precision,
    medium,
    form,
    region:
      coords || placeLabel
        ? inferCultureRegion(`${title} ${creator} ${placeLabel ?? ""}`, "en", coords)
        : (fallbackRegion ?? inferCultureRegion(`${title} ${creator}`, "en")),
    lang: "en",
    repository: "wikimedia-commons",
    pdBasis: licenseToPdBasis(mediaInfo.license),
    license: mediaInfo.license.slice(0, 64),
    sourceUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle.replace(/ /g, "_"))}`,
    ...mediaFieldsForSparqlWork(medium, title, dateLabel, mediaInfo, posterInfo),
    ...(placeLabel ? { placeLabel: placeLabel.slice(0, 120) } : {}),
    ...(coords ? { coords } : {}),
    ...(qidParsed.success ? { qid: qidParsed.data } : {}),
    importance: 75,
    citationId: "wikimediaCommons",
  };
}

async function fetchWikidataCommonsMedia(
  sparql: string,
  medium: CultureMedium,
  form: string,
  expectImage: boolean,
  fetchImpl: typeof fetch,
  fallbackRegion?: WorldRegion,
): Promise<CultureWork[]> {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  try {
    const data = await fetchJsonWithRetry<{ results?: { bindings?: SparqlMediaRow[] } }>(
      url,
      { headers: { Accept: "application/sparql-results+json" } },
      fetchImpl,
    );
    const rows = data.results?.bindings ?? [];
    const fileTitles: string[] = [];
    for (const r of rows) {
      const f = fileTitleFromCommonsUrlOrName(r.media?.value);
      if (f) fileTitles.push(f);
      const p = fileTitleFromCommonsUrlOrName(r.poster?.value);
      if (p) fileTitles.push(p);
    }
    const resolved = await resolveCommonsMediaBatch(fileTitles, fetchImpl, expectImage);
    const works: CultureWork[] = [];
    for (const r of rows) {
      const work = buildCommonsSparqlWork(r, medium, form, resolved, fallbackRegion);
      if (work) works.push(work);
    }
    return works;
  } catch {
    return [];
  }
}

async function fetchWorldArtAndArchitectureCommons(
  fetchImpl: typeof fetch,
  limit = 100,
): Promise<CultureWork[]> {
  const sparql = `SELECT ?item ?itemLabel ?creatorLabel ?date ?media ?placeLabel ?coord WHERE {
  VALUES ?class { wd:Q3305213 wd:Q860861 wd:Q12280 wd:Q44539 wd:Q16560 wd:Q839954 wd:Q23413 wd:Q32815 }
  ?item wdt:P31 ?class ;
        wdt:P571 ?date ;
        wdt:P18 ?media .
  FILTER(YEAR(?date) <= 1930)
  OPTIONAL { ?item wdt:P170 ?creator . }
  OPTIONAL { ?item wdt:P276 ?place . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT ${limit}`;
  return fetchWikidataCommonsMedia(
    sparql,
    "art-architecture",
    "Art & Architecture",
    true,
    fetchImpl,
  );
}

interface IaSearchDoc {
  identifier?: string;
  title?: string;
  creator?: string | string[];
  year?: number | string;
  date?: string;
}

function selectIaMediaFile(
  files: Array<{ name?: string }> | undefined,
  exts: readonly string[],
): string | undefined {
  for (const ext of exts) {
    const hit = files?.find((f) => f.name?.toLowerCase().endsWith(ext))?.name;
    if (hit) return hit;
  }
  return undefined;
}

async function resolveSingleIaMediaDoc(
  doc: IaSearchDoc,
  medium: "music-audio" | "cinema",
  form: string,
  maxYear: number,
  fetchImpl: typeof fetch,
  gapMs: number,
): Promise<CultureWork | null> {
  const iaId = doc.identifier?.trim();
  const title = doc.title?.trim();
  const creator = Array.isArray(doc.creator)
    ? doc.creator.join(", ").trim()
    : doc.creator?.trim() || "Unknown";
  const parsedDate = parseDateYearWithPrecision(
    doc.year !== undefined ? String(doc.year) : doc.date,
  );
  if (!iaId || !title || !parsedDate || parsedDate.year > maxYear) return null;
  if (medium === "cinema" && parsedDate.year < 1895) return null;
  if (isBannedTierDWork(title, creator)) return null;
  try {
    verifyArchiveClearance({ id: iaId, pubYear: parsedDate.year, pdBasis: "pd-us" });
  } catch {
    return null;
  }

  await sleepMs(gapMs);
  const meta = await fetchJsonWithRetry<{ files?: Array<{ name?: string }> }>(
    `https://archive.org/metadata/${encodeURIComponent(iaId)}`,
    {},
    fetchImpl,
  ).catch(() => undefined);
  const exts = medium === "music-audio" ? [".mp3", ".ogg"] : [".mp4", ".webm", ".ogv"];
  const mediaFile = selectIaMediaFile(meta?.files, exts);
  if (!mediaFile) return null;
  const mediaUrl = `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(mediaFile)}`;
  return {
    id: `ia:${iaId}`,
    title,
    creator,
    year: parsedDate.year,
    dateLabel: formatCultureDateLabel(parsedDate.year, parsedDate.precision),
    datePrecision: parsedDate.precision,
    medium,
    form,
    region: inferCultureRegion(`${title} ${creator}`, "en"),
    lang: "en",
    repository: "internet-archive",
    pdBasis: "pd-us",
    license: "Public Domain (Internet Archive)",
    sourceUrl: `https://archive.org/details/${encodeURIComponent(iaId)}`,
    ...(medium === "music-audio"
      ? { audioUrl: mediaUrl }
      : {
          videoUrl: mediaUrl,
          posterUrl: `https://archive.org/services/img/${encodeURIComponent(iaId)}`,
        }),
    iaId,
    importance: 74,
    citationId: "internetArchive",
  };
}

async function fetchIaMediaItems(
  query: string,
  medium: "music-audio" | "cinema",
  form: string,
  maxYear: number,
  rows: number,
  fetchImpl: typeof fetch,
  gapMs: number,
): Promise<CultureWork[]> {
  const searchUrl = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl[]=identifier,title,creator,year,date&rows=${rows}&output=json`;
  const works: CultureWork[] = [];
  try {
    const res = await fetchJsonWithRetry<{ response?: { docs?: IaSearchDoc[] } }>(
      searchUrl,
      {},
      fetchImpl,
    );
    for (const doc of res.response?.docs ?? []) {
      const work = await resolveSingleIaMediaDoc(doc, medium, form, maxYear, fetchImpl, gapMs);
      if (work) works.push(work);
    }
  } catch {
    // isolate IA media failure
  }
  return works;
}

interface HarvestCultureMediaOptions {
  fetchImpl?: typeof fetch;
  metPerQuery?: number;
  cmaLimit?: number;
  aicLimit?: number;
  sparqlLimit?: number;
  iaRows?: number;
  requestGapMs?: number;
}

/**
 * @internal exported for tests
 * Harvest CC0 visual art & architecture (Met, CMA, AIC with graceful fallback, Wikidata+Commons)
 * and pin at `("museum-cc0", "culture:art-architecture-catalog")`.
 */
export async function harvestCultureArtArchitectureIntoVault(
  vault: Vault,
  options?: HarvestCultureMediaOptions,
): Promise<{ total: number; met: number; cma: number; aic: number; commons: number }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const gapMs = options?.requestGapMs ?? 150;
  const [met, cma, aic, commons] = await Promise.all([
    fetchMetCatalogWorks(fetchImpl, options?.metPerQuery ?? 10, gapMs),
    fetchCmaCatalogWorks(fetchImpl, options?.cmaLimit ?? 120),
    fetchAicCatalogWorks(fetchImpl, options?.aicLimit ?? 40),
    fetchWorldArtAndArchitectureCommons(fetchImpl, options?.sparqlLimit ?? 100),
  ]);
  const combined = [...met, ...cma, ...aic, ...commons];
  const pinned = await pinCultureCatalog(
    vault,
    "museum-cc0",
    "culture:art-architecture-catalog",
    combined,
    "CC0-1.0",
  );
  return {
    total: pinned.length,
    met: met.length,
    cma: cma.length,
    aic: aic.length,
    commons: commons.length,
  };
}

/**
 * @internal exported for tests
 * Harvest pre-1926 music/audio, 1895–1930 early PD cinema, and dated historic maps/scientific
 * papers from Commons + Wikidata + Internet Archive, and pin at
 * `("commons", "culture:music-cinema-science-catalog")`.
 */
export async function harvestCultureMusicCinemaScienceIntoVault(
  vault: Vault,
  options?: HarvestCultureMediaOptions,
): Promise<{ total: number; audio: number; cinema: number; mapScience: number }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const gapMs = options?.requestGapMs ?? 150;
  const iaRows = options?.iaRows ?? 25;
  const sparqlLimit = options?.sparqlLimit ?? 40;

  const audioSparql = `SELECT ?item ?itemLabel ?creatorLabel ?date ?media ?coord WHERE {
  ?item wdt:P51 ?media .
  { ?item wdt:P577 ?date . } UNION { ?item wdt:P571 ?date . }
  FILTER(YEAR(?date) <= 1926)
  OPTIONAL { ?item wdt:P86 ?creator . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT ${sparqlLimit}`;

  const cinemaSparql = `SELECT ?item ?itemLabel ?creatorLabel ?date ?media ?poster ?coord WHERE {
  ?item wdt:P31/wdt:P279* wd:Q11424 ;
        wdt:P577 ?date ;
        wdt:P10 ?media .
  FILTER(YEAR(?date) >= 1895 && YEAR(?date) <= 1930)
  OPTIONAL { ?item wdt:P57 ?creator . }
  OPTIONAL { ?item wdt:P18 ?poster . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT ${sparqlLimit}`;

  const mapScienceSparql = `SELECT ?item ?itemLabel ?creatorLabel ?date ?media ?coord WHERE {
  { ?item wdt:P31/wdt:P279* wd:Q4006 . } UNION { ?item wdt:P31 wd:Q13442814 . }
  { ?item wdt:P571 ?date . } UNION { ?item wdt:P577 ?date . }
  ?item wdt:P18 ?media .
  FILTER(YEAR(?date) <= 1930)
  OPTIONAL { ?item wdt:P170 ?creator . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT ${sparqlLimit}`;

  const [commonsAudio, iaAudio, commonsCinema, iaCinema, mapScience] = await Promise.all([
    fetchWikidataCommonsMedia(audioSparql, "music-audio", "Historic Recording", false, fetchImpl),
    fetchIaMediaItems(
      "(collection:78rpm OR collection:musopen) AND mediatype:audio AND year:[1880 TO 1926]",
      "music-audio",
      "78rpm / Historic Audio",
      1926,
      iaRows,
      fetchImpl,
      gapMs,
    ),
    fetchWikidataCommonsMedia(cinemaSparql, "cinema", "Silent Film", false, fetchImpl),
    fetchIaMediaItems(
      "(collection:silent_films OR collection:prelinger) AND mediatype:movies AND year:[1895 TO 1930]",
      "cinema",
      "Early Cinema / Newsreel",
      1930,
      iaRows,
      fetchImpl,
      gapMs,
    ),
    fetchWikidataCommonsMedia(
      mapScienceSparql,
      "map-science",
      "Map / Scientific Work",
      true,
      fetchImpl,
    ),
  ]);

  const audio = [...commonsAudio, ...iaAudio];
  const cinema = [...commonsCinema, ...iaCinema];
  const combined = [...audio, ...cinema, ...mapScience];
  const pinned = await pinCultureCatalog(
    vault,
    "commons",
    "culture:music-cinema-science-catalog",
    combined,
    "CC-BY-SA-4.0 / PD",
  );
  return {
    total: pinned.length,
    audio: audio.length,
    cinema: cinema.length,
    mapScience: mapScience.length,
  };
}

/**
 * Run all Stage 1 cultural catalog harvesters with per-source error isolation so one
 * rate-limited or Cloudflare-gated endpoint never aborts the rest.
 */
export async function harvestCultureCatalogsIntoVault(
  vault: Vault,
  rawDir: string,
  options?: { fetchImpl?: typeof fetch; requestGapMs?: number },
): Promise<{
  results: Record<string, unknown>;
  errors: Array<{ source: string; message: string }>;
}> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const requestGapMs = options?.requestGapMs ?? 150;
  const errors: Array<{ source: string; message: string }> = [];
  const results: Record<string, unknown> = {};

  const runIsolated = async (name: string, fn: () => Promise<unknown>): Promise<void> => {
    try {
      const res = await fn();
      results[name] = res;
      console.log(`[culture-harvest] ${name}:`, JSON.stringify(res));
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      errors.push({ source: name, message: msg });
      console.warn(`[culture-harvest] ${name} error: ${msg}`);
    }
  };

  await runIsolated("wikisource", () =>
    harvestCultureWikisourceIntoVault(vault, { fetchImpl, requestGapMs }),
  );
  await runIsolated("standard-ebooks", () =>
    harvestCultureStandardEbooksIntoVault(vault, { fetchImpl, requestGapMs }),
  );
  await runIsolated("gutenberg", () =>
    harvestCultureGutenbergIntoVault(vault, rawDir, { fetchImpl }),
  );
  await runIsolated("librivox", () =>
    harvestCultureLibriVoxIntoVault(vault, { fetchImpl, requestGapMs }),
  );
  await runIsolated("art-architecture", () =>
    harvestCultureArtArchitectureIntoVault(vault, { fetchImpl, requestGapMs }),
  );
  await runIsolated("music-cinema-science", () =>
    harvestCultureMusicCinemaScienceIntoVault(vault, { fetchImpl, requestGapMs }),
  );

  return { results, errors };
}
