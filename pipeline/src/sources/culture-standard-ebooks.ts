import type { CultureWork } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import {
  fetchJsonWithRetry,
  fetchWithRetry,
  formatCultureDateLabel,
  inferCultureRegion,
  inferTextMedium,
  normalizeCultureKey,
  parseDateYearWithPrecision,
  pinCultureCatalog,
  sleepMs,
  toValidYear,
} from "./culture-wikisource.ts";
import { decodeHtmlEntities, stripHtmlTags, trimCleanSentences } from "./html-clean.ts";
import { isBannedTierDWork } from "./internet-archive.ts";

const OPDS_URLS = [
  "https://standardebooks.org/feeds/opds/all",
  "https://standardebooks.org/opds/all",
] as const;

function titleCaseSlug(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function parseRepoSlug(repoName: string): {
  slugPath: string;
  creator: string;
  title: string;
  ebookUrl: string;
} | null {
  if (!repoName.includes("_") || repoName.startsWith(".") || repoName === "tools") return null;
  const parts = repoName.split("_").filter(Boolean);
  if (parts.length < 2) return null;
  const slugPath = parts.join("/");
  return {
    slugPath,
    creator: titleCaseSlug(parts[0] ?? "Unknown"),
    title: titleCaseSlug(parts.slice(1).join(" ")),
    ebookUrl: `https://standardebooks.org/ebooks/${slugPath}`,
  };
}

function extractXmlTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const m = re.exec(block);
  return m?.[1] ? decodeHtmlEntities(stripHtmlTags(m[1])).replace(/\s+/g, " ").trim() : "";
}

function extractXmlAttr(block: string, tagRe: RegExp, attrName: string): string | undefined {
  const m = tagRe.exec(block);
  if (!m?.[0]) return undefined;
  const attrRe = new RegExp(`${attrName}=["']([^"']+)["']`, "i");
  return attrRe.exec(m[0])?.[1];
}

function extractOriginalYearFromText(text: string): number | undefined {
  const patterns = [
    /(?:first|originally)\s+published\s+(?:in\s+)?(-?\d{3,4}(?:\s*BCE)?)/i,
    /(?:written|composed|published)\s+(?:in|c\.)\s+(-?\d{3,4}(?:\s*BCE)?)/i,
    /\((\d{3,4}(?:\s*BCE)?)\)/i,
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    const parsed = parseDateYearWithPrecision(m?.[1]);
    if (parsed && parsed.year <= 1930) return parsed.year;
  }
  return undefined;
}

function extractGutenbergIdFromText(text: string): number | undefined {
  const m = /gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i.exec(text);
  if (!m?.[1]) return undefined;
  const id = Number(m[1]);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function cleanOptionalText(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = decodeHtmlEntities(stripHtmlTags(raw)).replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function pickOriginalPre1930Year(rawDate: string, fallbackText?: string): number | undefined {
  const parsed = parseDateYearWithPrecision(rawDate);
  if (parsed && parsed.year <= 1930) return parsed.year;
  return fallbackText ? extractOriginalYearFromText(fallbackText) : undefined;
}

function resolveOpfOriginalYear(
  dcDate: string,
  candidates: readonly (string | undefined)[],
): number | undefined {
  const fromDate = parseDateYearWithPrecision(dcDate);
  if (fromDate && fromDate.year <= 1930) return fromDate.year;
  for (const text of candidates) {
    if (!text) continue;
    const found = extractOriginalYearFromText(text);
    if (found !== undefined) return found;
  }
  return undefined;
}

function parseOpfOriginalMeta(opfXml: string): {
  title?: string;
  creator?: string;
  year?: number;
  description?: string;
  lang?: string;
  gutenbergId?: number;
  subject?: string;
} {
  const title = extractXmlTag(opfXml, "dc:title") || undefined;
  const creator = extractXmlTag(opfXml, "dc:creator") || undefined;
  const rawLong = /<meta[^>]*property=["']se:long-description["'][^>]*>([\s\S]*?)<\/meta>/i.exec(
    opfXml,
  )?.[1];
  const dcDesc = cleanOptionalText(extractXmlTag(opfXml, "dc:description"));
  const longDesc = cleanOptionalText(rawLong);
  const dcSource = cleanOptionalText(extractXmlTag(opfXml, "dc:source"));
  const cleanDesc = dcDesc ?? longDesc;
  const year = resolveOpfOriginalYear(extractXmlTag(opfXml, "dc:date"), [
    longDesc,
    dcSource,
    dcDesc,
  ]);
  const lang = extractXmlTag(opfXml, "dc:language") || undefined;
  const subject = extractXmlTag(opfXml, "dc:subject") || undefined;
  const gutenbergId = extractGutenbergIdFromText(opfXml);
  return {
    ...(title ? { title } : {}),
    ...(creator ? { creator } : {}),
    ...(year !== undefined ? { year } : {}),
    ...(cleanDesc ? { description: cleanDesc } : {}),
    ...(lang ? { lang } : {}),
    ...(gutenbergId !== undefined ? { gutenbergId } : {}),
    ...(subject ? { subject } : {}),
  };
}

interface StandardEbooksWorkInput {
  slug: string;
  title: string;
  creator: string;
  rawYear: number | undefined;
  lang: string;
  form: string;
  description: string;
  sourceUrl: string;
  imageThumbUrl?: string;
  gutenbergId?: number;
  importance: number;
}

function buildStandardEbooksWork(input: StandardEbooksWorkInput): CultureWork | null {
  if (!input.title || isBannedTierDWork(input.title, input.creator)) return null;
  const year = input.rawYear !== undefined ? toValidYear(input.rawYear) : undefined;
  if (!year || year > 1930) return null;
  const medium = inferTextMedium(`${input.form} ${input.title} ${input.description}`);
  return {
    id: `se:${input.slug || input.title}`,
    title: input.title,
    creator: input.creator,
    year,
    dateLabel: formatCultureDateLabel(year, "exact"),
    datePrecision: "exact",
    medium,
    form: input.form.slice(0, 80) || "Literary Edition",
    region: inferCultureRegion(`${input.title} ${input.creator} ${input.description}`, input.lang),
    lang: input.lang.slice(0, 16) || "en",
    repository: "standard-ebooks",
    pdBasis: "cc0",
    license: "CC0-1.0",
    sourceUrl: input.sourceUrl,
    ...(input.description ? { description: trimCleanSentences(input.description, 390) } : {}),
    ...(input.imageThumbUrl?.startsWith("http") ? { imageThumbUrl: input.imageThumbUrl } : {}),
    ...(input.gutenbergId !== undefined ? { gutenbergId: input.gutenbergId } : {}),
    importance: input.importance,
    citationId: "standardEbooks",
  };
}

function parseOpdsEntry(entryXml: string): CultureWork | null {
  const title = extractXmlTag(entryXml, "title");
  const authorBlock = /<author\b[^>]*>([\s\S]*?)<\/author>/i.exec(entryXml)?.[1] ?? "";
  const creator = extractXmlTag(authorBlock, "name") || "Unknown";
  const altHref =
    extractXmlAttr(entryXml, /<link\b[^>]*rel=["']alternate["'][^>]*>/i, "href") ??
    extractXmlTag(entryXml, "id");
  const sourceUrl = altHref.startsWith("http")
    ? altHref
    : `https://standardebooks.org${altHref.startsWith("/") ? "" : "/"}${altHref}`;
  const thumbHref = extractXmlAttr(
    entryXml,
    /<link\b[^>]*rel=["']http:\/\/opds-spec\.org\/image\/thumbnail["'][^>]*>/i,
    "href",
  );
  const summary = extractXmlTag(entryXml, "summary") || extractXmlTag(entryXml, "content");
  const dcDate = extractXmlTag(entryXml, "dc:date") || extractXmlTag(entryXml, "dcterms:issued");
  const gutenbergId = extractGutenbergIdFromText(entryXml);
  return buildStandardEbooksWork({
    slug: sourceUrl.replace(/^https?:\/\/standardebooks\.org\/ebooks\//, ""),
    title,
    creator,
    rawYear: pickOriginalPre1930Year(dcDate, `${summary} ${title}`),
    lang: extractXmlTag(entryXml, "dc:language") || "en",
    form: extractXmlAttr(entryXml, /<category\b[^>]*>/i, "term") ?? "Literary Edition",
    description: summary,
    sourceUrl,
    ...(thumbHref ? { imageThumbUrl: thumbHref } : {}),
    ...(gutenbergId !== undefined ? { gutenbergId } : {}),
    importance: 76,
  });
}

function parseOpdsXml(xml: string): CultureWork[] {
  const works: CultureWork[] = [];
  const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  let match = entryRe.exec(xml);
  while (match) {
    const parsed = match[1] ? parseOpdsEntry(match[1]) : null;
    if (parsed) works.push(parsed);
    match = entryRe.exec(xml);
  }
  return works;
}

async function tryFetchOpdsCatalog(fetchImpl: typeof fetch): Promise<CultureWork[] | null> {
  for (const url of OPDS_URLS) {
    try {
      const res = await fetchWithRetry(
        url,
        { headers: { Accept: "application/atom+xml, application/xml, text/xml" } },
        fetchImpl,
      );
      if (!res.ok) continue;
      const xml = await res.text();
      if (!xml.includes("<entry")) continue;
      const works = parseOpdsXml(xml);
      if (works.length > 0) return works;
    } catch {
      // fall through to next URL or GitHub fallback
    }
  }
  return null;
}

interface GithubRepoRow {
  name?: string;
  description?: string | null;
  html_url?: string;
  default_branch?: string;
}

async function enrichRepoFromOpf(
  repoName: string,
  branch: string,
  fetchImpl: typeof fetch,
): Promise<ReturnType<typeof parseOpfOriginalMeta>> {
  const url = `https://raw.githubusercontent.com/standardebooks/${encodeURIComponent(repoName)}/${encodeURIComponent(branch)}/src/epub/content.opf`;
  try {
    const res = await fetchWithRetry(url, {}, fetchImpl, 1);
    if (!res.ok) return {};
    return parseOpfOriginalMeta(await res.text());
  } catch {
    return {};
  }
}

async function buildGithubRepoWork(
  repo: GithubRepoRow,
  fetchImpl: typeof fetch,
  fetchOpf: boolean,
): Promise<CultureWork | null> {
  const parsedSlug = repo.name ? parseRepoSlug(repo.name) : null;
  if (!repo.name || !parsedSlug) return null;
  const desc = (repo.description ?? "").trim();
  const meta = fetchOpf
    ? await enrichRepoFromOpf(repo.name, repo.default_branch ?? "master", fetchImpl)
    : {};
  const title = meta.title ?? parsedSlug.title;
  return buildStandardEbooksWork({
    slug: parsedSlug.slugPath,
    title,
    creator: meta.creator ?? parsedSlug.creator,
    rawYear: meta.year ?? extractOriginalYearFromText(desc) ?? extractOriginalYearFromText(title),
    lang: meta.lang ?? "en",
    form: meta.subject ?? "Literary Edition",
    description: meta.description ?? desc,
    sourceUrl: parsedSlug.ebookUrl,
    ...(meta.gutenbergId !== undefined ? { gutenbergId: meta.gutenbergId } : {}),
    importance: 75,
  });
}

async function buildGithubRepoBatch(
  repos: readonly GithubRepoRow[],
  fetchImpl: typeof fetch,
  opfAllowance: number,
): Promise<CultureWork[]> {
  const BATCH_SIZE = 12;
  const works: CultureWork[] = [];
  let remaining = opfAllowance;
  for (let i = 0; i < repos.length; i += BATCH_SIZE) {
    const slice = repos.slice(i, i + BATCH_SIZE);
    const flags = slice.map(() => {
      if (remaining <= 0) return false;
      remaining -= 1;
      return true;
    });
    const built = await Promise.all(
      slice.map((repo, idx) => buildGithubRepoWork(repo, fetchImpl, Boolean(flags[idx]))),
    );
    for (const work of built) {
      if (work) works.push(work);
    }
  }
  return works;
}

async function fetchGithubStandardEbooks(
  fetchImpl: typeof fetch,
  maxPages: number,
  maxOpfFetches: number,
  gapMs: number,
): Promise<CultureWork[]> {
  const works: CultureWork[] = [];
  let opfRemaining = maxOpfFetches;
  for (let page = 1; page <= maxPages; page += 1) {
    await sleepMs(page > 1 ? gapMs : 0);
    const url = `https://api.github.com/orgs/standardebooks/repos?per_page=100&page=${page}`;
    const repos = await fetchJsonWithRetry<GithubRepoRow[]>(
      url,
      { headers: { Accept: "application/vnd.github+json" } },
      fetchImpl,
    );
    if (!Array.isArray(repos) || repos.length === 0) break;
    works.push(...(await buildGithubRepoBatch(repos, fetchImpl, opfRemaining)));
    opfRemaining = Math.max(0, opfRemaining - repos.length);
    if (repos.length < 100) break;
  }
  return works;
}

export interface HarvestStandardEbooksCultureOptions {
  fetchImpl?: typeof fetch;
  maxPages?: number;
  maxOpfFetches?: number;
  requestGapMs?: number;
}

/**
 * Ingest the full Standard Ebooks CC0 catalog (OPDS first, paginated GitHub + `content.opf`
 * fallback), enforce Tier D ban, and pin at `("standard-ebooks", "culture:standard-ebooks-catalog")`.
 */
export async function harvestCultureStandardEbooksIntoVault(
  vault: Vault,
  options?: HarvestStandardEbooksCultureOptions,
): Promise<{ total: number; channel: "opds" | "github" }> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const opdsWorks = await tryFetchOpdsCatalog(fetchImpl);
  if (opdsWorks && opdsWorks.length > 0) {
    const pinned = await pinCultureCatalog(
      vault,
      "standard-ebooks",
      "culture:standard-ebooks-catalog",
      opdsWorks,
      "CC0-1.0",
    );
    return { total: pinned.length, channel: "opds" };
  }

  const githubWorks = await fetchGithubStandardEbooks(
    fetchImpl,
    options?.maxPages ?? 20,
    options?.maxOpfFetches ?? 1200,
    options?.requestGapMs ?? 100,
  );
  const pinned = await pinCultureCatalog(
    vault,
    "standard-ebooks",
    "culture:standard-ebooks-catalog",
    githubWorks,
    "CC0-1.0",
  );
  return { total: pinned.length, channel: "github" };
}

/** Build fast `(gutenbergId / title+creator) -> year` lookup maps from Standard Ebooks works. */
export function buildStandardEbooksYearLookup(works: readonly CultureWork[]): {
  byGutenbergId: Map<number, number>;
  byTitleCreator: Map<string, number>;
} {
  const byGutenbergId = new Map<number, number>();
  const byTitleCreator = new Map<string, number>();
  for (const w of works) {
    if (w.gutenbergId !== undefined) byGutenbergId.set(w.gutenbergId, w.year);
    byTitleCreator.set(normalizeCultureKey(w.title, w.creator), w.year);
  }
  return { byGutenbergId, byTitleCreator };
}
