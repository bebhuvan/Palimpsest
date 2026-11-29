import { existsSync, readFileSync } from "node:fs";
import {
  type CuratedFairUseQuote,
  type Dossier,
  formatYear,
  type LiteratureArchivesShard,
  LiteratureArchivesShardSchema,
  type LiteratureWork,
  type LiteratureWorkKind,
  type PolityBrief,
  type SourceCitation,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import {
  harvestGutendexIntoVault,
  harvestInternetArchiveWhitelistIntoVault,
  harvestMultilingualWikisourceIntoVault,
  harvestStandardEbooksIntoVault,
  isBannedTierDWork,
  parseWikisourceBundle,
  slugifyUnique,
  trimCleanSentences,
  verifyArchiveClearance,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { CURATED_EXTERNAL_QUOTES } from "./catalogs/curated-external-quotes.ts";
import {
  GUTENDEX_HARVEST_IDS,
  IA_TIER_B_WHITELIST,
  type LiteratureCanonSeed,
  MULTILINGUAL_WIKISOURCE_TARGETS,
  TIER_B_LITERATURE_CANON,
} from "./catalogs/literature-canon.ts";

const DECODER = new TextDecoder();
const ENCODER = new TextEncoder();
const LITERATURE_MAX_BYTES = 256 * 1024;
const PL_SITE_CATALOG =
  "/home/bebhuvan/Documents/Akshara wokspace/Paper Lanterns Site/public/catalog.json";
const AK_SITE_CATALOG =
  "/home/bebhuvan/Documents/Akshara wokspace/akshara_new_portable/akshara_site_v2/public/catalog.json";

const REPO_CITATION_MAP: Record<LiteratureWork["repository"], SourceCitation> = {
  gutenberg: {
    id: "lit-gutenberg",
    source: "gutenberg",
    title: "Project Gutenberg / Gutendex Public-Domain Primary Corpus",
    url: "https://www.gutenberg.org/",
    license: "Public Domain (US/World, boilerplate stripped)",
    pdBasis: "pd-us",
  },
  "standard-ebooks": {
    id: "lit-standard-ebooks",
    source: "standard-ebooks",
    title: "Standard Ebooks CC0 Public-Domain Editions",
    url: "https://standardebooks.org/",
    license: "CC0 1.0 Typesetting + Public Domain Text",
    pdBasis: "cc0",
  },
  "internet-archive": {
    id: "lit-internet-archive",
    source: "internet-archive",
    title: "Internet Archive Whitelisted Tier B Primary Texts (<= 1928)",
    url: "https://archive.org/",
    license: "Public Domain (pre-1929 texts, Victorian prefaces stripped)",
    pdBasis: "pd-us",
  },
  wikisource: {
    id: "lit-wikisource",
    source: "wikisource",
    title: "Multilingual Wikisource Primary Editions",
    url: "https://wikisource.org/",
    license: "CC BY-SA 4.0 / Public Domain",
    pdBasis: "cc-by-sa",
  },
  "paper-lanterns": {
    id: "lit-paper-lanterns",
    source: "paper-lanterns",
    title: "Paper Lanterns Curated Epistolary, Essay & Speech Corpus",
    url: "https://paperlanterns.ink/",
    license: "CC BY 4.0 / Public Domain",
    pdBasis: "cc-by",
  },
  akshara: {
    id: "lit-akshara",
    source: "akshara",
    title: "Project Akshara Digitized Heritage & Economic Books",
    url: "https://akshara.ink/",
    license: "CC0 1.0 / CC BY 4.0",
    pdBasis: "cc0",
  },
};

function parseValidYear(raw: unknown, fallback: Year = 1900): Year {
  if (typeof raw === "number") {
    return Number.isInteger(raw) && raw !== 0 && raw >= -3400 && raw <= 2024
      ? (raw as Year)
      : fallback;
  }
  const str = String(raw ?? "").trim();
  const match = /\b(\d{1,4})\b/.exec(str);
  if (!match?.[1]) return fallback;
  let num = Number.parseInt(match[1], 10);
  if (/\b(?:bce?|before\s+common\s+era)\b/i.test(str) || /^\s*-/.test(str)) {
    num = -Math.abs(num);
  }
  if (!Number.isInteger(num) || num === 0 || num < -3400 || num > 2024) return fallback;
  return num as Year;
}

function normalizePaperLanternsUrl(rawUrl: string): string {
  const cleaned = rawUrl.replace(/^https?:\/\/localhost:\d+/i, "https://paperlanterns.ink");
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return cleaned.startsWith("/")
    ? `https://paperlanterns.ink${cleaned}`
    : "https://paperlanterns.ink/";
}

function mapPaperLanternsKind(form: string): LiteratureWorkKind {
  const lower = form.toLowerCase();
  if (lower === "letter") return "letters";
  if (lower === "essay" || lower === "lecture" || lower === "speech") return "essay";
  return "essay";
}

function inferRegionFromMeta(text: string): WorldRegion {
  const t = text.toLowerCase();
  if (
    /\b(?:india|bengal|mysore|madras|bombay|surat|mughal|hindu|sanskrit|delhi|punjab|tagore|gandhi|rammohun|naoroji|dutt)\b/.test(
      t,
    )
  ) {
    return "south-asia";
  }
  if (/\b(?:china|japan|korea|beijing|tokyo|edo|kyoto|lu xun)\b/.test(t)) return "east-asia";
  if (/\b(?:persia|iran|arab|egypt|cairo|ottoman|istanbul|syria|iraq|baghdad)\b/.test(t)) {
    return "west-asia-north-africa";
  }
  if (/\b(?:africa|kongo|ethiopia|timbuktu|mali|swahili|ghana|nigeria)\b/.test(t)) return "africa";
  if (
    /\b(?:america|united states|boston|virginia|mexico|peru|brazil|haiti|adams|jefferson|douglass)\b/.test(
      t,
    )
  ) {
    return "americas";
  }
  if (/\b(?:java|sumatra|malacca|siam|vietnam|philippines|manila|oceania)\b/.test(t)) {
    return "southeast-asia-oceania";
  }
  if (/\b(?:mongol|samarkand|bukhara|steppe|kazakh|silk road)\b/.test(t)) {
    return "central-asia-steppe";
  }
  return "europe";
}

function matchRelatedSlugs(
  work: { region: WorldRegion; year: Year; title: string; author: string; editorialHook?: string },
  dossiers: readonly Dossier[],
  briefs: readonly PolityBrief[],
): { dossierSlugs: string[]; politySlugs: string[] } {
  const haystack = `${work.title} ${work.author} ${work.editorialHook ?? ""}`.toLowerCase();
  const words = haystack.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);

  const scoreDossier = (d: Dossier): number => {
    const t = `${d.slug} ${d.title}`.toLowerCase();
    const hits = words.filter((w) => t.includes(w)).length;
    return hits * 10_000 - Math.abs(d.focalYear - work.year);
  };

  const dossierSlugs = dossiers
    .filter((d) => {
      if (d.region !== work.region) return false;
      const inSpan = work.year >= d.yearSpan[0] - 120 && work.year <= d.yearSpan[1] + 120;
      const titleHit = words.some((w) => d.title.toLowerCase().includes(w));
      return inSpan || titleHit;
    })
    .sort((a, b) => scoreDossier(b) - scoreDossier(a))
    .slice(0, 3)
    .map((d) => d.slug);

  const polityHits = (b: PolityBrief): number => {
    const pText = `${b.slug} ${b.name}`.toLowerCase();
    return words.filter((w) => w.length >= 5 && pText.includes(w)).length;
  };

  const politySlugs = briefs
    .filter((b) => {
      if (b.region !== work.region) return false;
      return work.year >= b.from - 60 && work.year <= b.to + 60;
    })
    .sort((a, b) => polityHits(b) - polityHits(a) || b.maxAreaKm2 - a.maxAreaKm2)
    .slice(0, 3)
    .map((b) => b.slug);

  return { dossierSlugs, politySlugs };
}

async function resolveWikisourceExcerpt(vault: Vault, url: string): Promise<string | undefined> {
  const match = /([a-z]{2})\.wikisource\.org\/wiki\/([^#?]+)/i.exec(url);
  if (!match?.[1] || !match[2]) return undefined;
  const lang = match[1].toLowerCase();
  const title = decodeURIComponent(match[2]).replace(/_/g, " ");
  const hit = await vault.get("wikisource", lang === "en" ? title : `${lang}:${title}`);
  if (hit.status !== "hit") return undefined;
  const parsed = parseWikisourceBundle(hit.bytes, { lang, maxChars: 380 });
  return parsed.excerpt.length >= 40 ? parsed.excerpt : undefined;
}

async function resolveVaultExcerpt(
  vault: Vault | null,
  seed: LiteratureCanonSeed,
): Promise<string | undefined> {
  if (!vault) return undefined;
  if (seed.repository === "wikisource") return resolveWikisourceExcerpt(vault, seed.url);
  if (seed.repository !== "gutenberg") return undefined;
  const pgId = GUTENDEX_HARVEST_IDS.find((id) => seed.url.includes(`/ebooks/${id}`));
  if (pgId === undefined) return undefined;
  const hit = await vault.get("gutenberg", `pg:${pgId}`);
  if (hit.status !== "hit") return undefined;
  const parsed = JSON.parse(DECODER.decode(hit.bytes)) as { excerpt?: string };
  return parsed.excerpt && parsed.excerpt.length >= 40
    ? trimCleanSentences(parsed.excerpt, 380)
    : undefined;
}

interface RawPlCuratedItem {
  author?: string;
  form?: string;
  recipient?: string;
  source?: string;
  title?: string;
  url?: string;
  year?: string | number;
}

function toPlCuratedWork(
  item: RawPlCuratedItem,
  usedIds: Set<string>,
  seenTitles: Set<string>,
): Omit<LiteratureWork, "dossierSlugs" | "politySlugs"> | null {
  const title = (item.title ?? "").trim();
  const author = (item.author ?? "Unknown").trim();
  if (!title || isBannedTierDWork(title, author)) return null;
  const normTitle = title.toLowerCase();
  if (seenTitles.has(normTitle)) return null;
  seenTitles.add(normTitle);
  const year = parseValidYear(item.year, 1900);
  const form = item.form || "work";
  const recipientNote = item.recipient ? ` addressed to ${item.recipient}` : "";
  const sourceText = item.source ? ` (${item.source})` : "";
  return {
    id: slugifyUnique(`pl-${title}`, usedIds, "pl-work"),
    title,
    author,
    year,
    dateLabel: formatYear(year),
    region: inferRegionFromMeta(`${title} ${author} ${item.source ?? ""}`),
    kind: mapPaperLanternsKind(form),
    repository: "paper-lanterns",
    lang: "en",
    excerpt: trimCleanSentences(
      `${author}'s ${form} "${title}"${recipientNote}${sourceText} preserves a primary text from the Paper Lanterns digital archive.`,
      340,
    ),
    editorialHook: trimCleanSentences(
      `Curated ${form} by ${author}${recipientNote} in the Paper Lanterns corpus.`,
      220,
    ),
    url: normalizePaperLanternsUrl(item.url ?? "https://paperlanterns.ink/"),
    pdBasis: "cc-by",
    citationId: REPO_CITATION_MAP["paper-lanterns"].id,
  };
}

function loadPaperLanternsCuratedWorks(
  usedIds: Set<string>,
  seenTitles: Set<string>,
): Array<Omit<LiteratureWork, "dossierSlugs" | "politySlugs">> {
  if (!existsSync(PL_SITE_CATALOG)) return [];
  const raw = JSON.parse(readFileSync(PL_SITE_CATALOG, "utf8")) as { curated?: RawPlCuratedItem[] };
  return (raw.curated ?? []).flatMap((item) => {
    const work = toPlCuratedWork(item, usedIds, seenTitles);
    return work ? [work] : [];
  });
}

interface RawAkBookItem {
  id?: string;
  title?: string;
  cover_title?: string;
  author?: string;
  year?: number;
  subtitle?: string;
  url?: string;
  shelf?: string;
  tables_count?: number;
  pages?: number;
}

function formatAkExcerpt(
  title: string,
  author: string,
  subtitle: string,
  statsNote: string,
): string {
  const raw = subtitle
    ? `${subtitle} (${statsNote} in Akshara).`
    : `${title} by ${author} (${statsNote} in Project Akshara).`;
  return trimCleanSentences(raw, 340);
}

function resolveAkBookUrl(book: RawAkBookItem): string {
  if (book.url?.startsWith("http")) return book.url;
  if (book.id) return `https://akshara.ink/books/${encodeURIComponent(book.id)}/`;
  if (book.url?.startsWith("/")) return `https://akshara.ink${book.url}`;
  return "https://akshara.ink/";
}

function toAkSiteWork(
  book: RawAkBookItem,
  usedIds: Set<string>,
  seenTitles: Set<string>,
): Omit<LiteratureWork, "dossierSlugs" | "politySlugs"> | null {
  const title = (book.cover_title || book.title || "").trim();
  const author = (book.author ?? "Unknown").trim();
  if (!title || isBannedTierDWork(title, author) || seenTitles.has(title.toLowerCase()))
    return null;
  seenTitles.add(title.toLowerCase());
  const year = parseValidYear(book.year, 1900);
  if (year <= 1930) {
    verifyArchiveClearance({ id: book.id ?? title, pubYear: year, pdBasis: "pd-us" });
  }
  const tablesCount = book.tables_count ?? 0;
  const statsNote = `${book.pages ?? 0} digitized pages, ${tablesCount} extracted tables`;
  return {
    id: slugifyUnique(`ak-${book.id ?? title}`, usedIds, "ak-book"),
    title,
    author,
    year,
    dateLabel: formatYear(year),
    region: "south-asia",
    kind: tablesCount > 5 ? "treatise" : "chronicle",
    repository: "akshara",
    lang: "en",
    excerpt: formatAkExcerpt(title, author, (book.subtitle ?? "").trim(), statsNote),
    editorialHook: trimCleanSentences(
      `${book.shelf || "Project Akshara"} digitized edition by ${author} (${statsNote}).`,
      220,
    ),
    url: resolveAkBookUrl(book),
    pdBasis: "cc0",
    citationId: REPO_CITATION_MAP.akshara.id,
  };
}

function loadAksharaSiteWorks(
  usedIds: Set<string>,
  seenTitles: Set<string>,
): Array<Omit<LiteratureWork, "dossierSlugs" | "politySlugs">> {
  if (!existsSync(AK_SITE_CATALOG)) return [];
  const raw = JSON.parse(readFileSync(AK_SITE_CATALOG, "utf8")) as { books?: RawAkBookItem[] };
  return (raw.books ?? []).flatMap((book) => {
    const work = toAkSiteWork(book, usedIds, seenTitles);
    return work ? [work] : [];
  });
}

function fitShardByteBudget(shard: LiteratureArchivesShard): LiteratureArchivesShard {
  let current = shard;
  const maxLengths = [260, 180, 110];
  for (const maxExcerpt of maxLengths) {
    if (ENCODER.encode(JSON.stringify(current)).byteLength <= LITERATURE_MAX_BYTES) return current;
    current = {
      ...current,
      works: current.works.map((w) => ({
        ...w,
        excerpt: trimCleanSentences(w.excerpt, maxExcerpt),
      })),
    };
  }
  return current;
}

/**
 * Compile `/api/v1/archives/literature.json` strictly <= 260 KB from vetted Tier B primary canon,
 * Vault-pinned Gutenberg/Wikisource/IA excerpts, Paper Lanterns curated works, and Akshara books.
 */
export async function buildLiteratureArchivesShard(input: {
  generatedAt: string;
  sourceMode: "live-local-archives" | "pinned-fallback";
  vault: Vault | null;
  dossiers: readonly Dossier[];
  briefs: readonly PolityBrief[];
}): Promise<LiteratureArchivesShard> {
  const usedIds = new Set<string>();
  const seenTitles = new Set<string>();
  const works: LiteratureWork[] = [];

  for (const seed of TIER_B_LITERATURE_CANON) {
    if (isBannedTierDWork(seed.title, seed.author)) continue;
    usedIds.add(seed.id);
    seenTitles.add(seed.title.toLowerCase());
    const vaultExcerpt = await resolveVaultExcerpt(input.vault, seed);
    const links = matchRelatedSlugs(seed, input.dossiers, input.briefs);
    works.push({
      id: seed.id,
      title: seed.title,
      author: seed.author,
      year: seed.year,
      dateLabel: formatYear(seed.year),
      region: seed.region,
      kind: seed.kind,
      repository: seed.repository,
      lang: seed.lang,
      excerpt: trimCleanSentences(vaultExcerpt ?? seed.editorialHook, 380),
      editorialHook: trimCleanSentences(seed.editorialHook, 240),
      url: seed.url,
      pdBasis: seed.pdBasis,
      ...(links.dossierSlugs.length > 0 ? { dossierSlugs: links.dossierSlugs } : {}),
      ...(links.politySlugs.length > 0 ? { politySlugs: links.politySlugs } : {}),
      citationId: REPO_CITATION_MAP[seed.repository].id,
    });
  }

  for (const extra of [
    ...loadPaperLanternsCuratedWorks(usedIds, seenTitles),
    ...loadAksharaSiteWorks(usedIds, seenTitles),
  ]) {
    const links = matchRelatedSlugs(extra, input.dossiers, input.briefs);
    works.push({
      ...extra,
      ...(links.dossierSlugs.length > 0 ? { dossierSlugs: links.dossierSlugs } : {}),
      ...(links.politySlugs.length > 0 ? { politySlugs: links.politySlugs } : {}),
    });
  }

  const usedRepos = new Set(works.map((w) => w.repository));
  const usedRegions = new Set(works.map((w) => w.region));
  const shard: LiteratureArchivesShard = {
    schemaVersion: 1,
    generatedAt: input.generatedAt,
    sourceMode: input.sourceMode,
    totals: {
      works: works.length,
      repositories: usedRepos.size,
      regions: usedRegions.size,
    },
    works,
    sources: [...usedRepos].map((repo) => REPO_CITATION_MAP[repo]),
  };
  return LiteratureArchivesShardSchema.parse(fitShardByteBudget(shard));
}

function appendUniqueQuote(
  target: { furtherReadingQuotes?: CuratedFairUseQuote[] | undefined } | undefined,
  quote: CuratedFairUseQuote,
): void {
  if (!target) return;
  const list = target.furtherReadingQuotes ?? [];
  if (list.length < 4 && !list.some((q) => q.id === quote.id)) {
    target.furtherReadingQuotes = [...list, quote];
  }
}

/** Attach manually curated World History Encyclopedia fair-use quotes to matching dossiers and polity briefs. */
export function attachFurtherReadingQuotes(dossiers: Dossier[], briefs: PolityBrief[]): void {
  const dossierMap = new Map(dossiers.map((d) => [d.slug, d]));
  const briefMap = new Map(briefs.map((b) => [b.slug, b]));
  for (const entry of CURATED_EXTERNAL_QUOTES) {
    for (const dSlug of entry.dossierSlugs ?? [])
      appendUniqueQuote(dossierMap.get(dSlug), entry.quote);
    for (const pSlug of entry.politySlugs ?? [])
      appendUniqueQuote(briefMap.get(pSlug), entry.quote);
  }
}

/**
 * Harvest live primary texts across Gutenberg (Gutendex), Standard Ebooks (GitHub API),
 * whitelisted Internet Archive Tier B identifiers, and multilingual Wikisource into Vault.
 */
export async function harvestLiteratureIntoVault(vault: Vault): Promise<{
  gutenberg: { pinned: number; skipped: number; failed: string[] };
  standardEbooks: { pinned: number; skipped: number; failed: string[] };
  internetArchive: { pinned: number; skipped: number; failed: string[] };
  wikisource: { pinned: number; skipped: number; failed: string[] };
}> {
  const gutenberg = await harvestGutendexIntoVault(vault, GUTENDEX_HARVEST_IDS);
  const standardEbooks = await harvestStandardEbooksIntoVault(vault, 40);
  const internetArchive = await harvestInternetArchiveWhitelistIntoVault(
    vault,
    IA_TIER_B_WHITELIST,
  );
  const wikisource = await harvestMultilingualWikisourceIntoVault(
    vault,
    MULTILINGUAL_WIKISOURCE_TARGETS,
  );
  return { gutenberg, standardEbooks, internetArchive, wikisource };
}
