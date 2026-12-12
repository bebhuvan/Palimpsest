import { createHash } from "node:crypto";
import {
  formatYear,
  type PdBasis,
  type Qid,
  type SourceCitation,
  type WikiLink,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import {
  CURATED_ARCHIVE_OCR_CATALOG,
  type CuratedArchiveOcrEntry,
  type OcrBookPayload,
  type OcrChapterSlice,
  parseWikidataEntity,
  parseWikipediaBundle,
  parseWikisourceBundle,
  summarizeWikidataEntity,
  trimCleanSentences,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { extractArticleVerifiedLinks } from "./rabbit-holes.ts";

const DECODER = new TextDecoder();
const DEFAULT_MULTILINGUAL_LANGS = ["zh", "ar", "es", "fr", "hi", "ta", "fa"] as const;

export interface EvidencePacketInput {
  primaryQid?: Qid | undefined;
  primaryWpTitle?: string | undefined;
  relatedWpTitles?: readonly string[] | undefined;
  langs?: readonly string[] | undefined;
  wikisourceTitles?: readonly { lang?: string | undefined; title: string }[] | undefined;
  gutenbergIds?: readonly number[] | undefined;
  iaIds?: readonly string[] | undefined;
  extraLinks?: readonly WikiLink[] | undefined;
  maxArticleChars?: number | undefined;
  minWords?: number | undefined;
  minSources?: number | undefined;
}

interface PrimaryWorkSlice {
  source: "wikisource" | "gutenberg" | "internet-archive";
  id: string;
  title: string;
  url: string;
  text: string;
  author?: string | undefined;
  year?: number | undefined;
  chapterIndex?: number | undefined;
  heading?: string | undefined;
  pageHint?: string | undefined;
  citationId?: string | undefined;
}

export interface ArchiveOcrSliceResult {
  iaId: string;
  citationId: string;
  citation: SourceCitation;
  title: string;
  author: string;
  year: number;
  historicalYear: Year;
  url: string;
  chapterIndex: number;
  heading: string;
  pageHint?: string | undefined;
  text: string;
}

interface EvidenceRichnessVerdict {
  ok: boolean;
  wordCount: number;
  sourceCount: number;
  blocksPresent: string[];
  reason?: string | undefined;
}

export interface MultiArticleEvidencePacket {
  blockA: {
    qid?: Qid | undefined;
    label?: string | undefined;
    description?: string | undefined;
    facts: string[];
    wpTitle?: string | undefined;
    url?: string | undefined;
    text: string;
  };
  blockB: Array<{ title: string; url: string; text: string }>;
  blockC: Array<{ lang: string; title: string; url: string; text: string }>;
  blockD: PrimaryWorkSlice[];
  blockE: WikiLink[];
  blockF: EvidenceRichnessVerdict;
  citationIds: string[];
}

interface WikiSliceResult {
  title: string;
  url: string;
  text: string;
  links: WikiLink[];
  citationId: string;
}

/** Build a stable, ASCII-safe Wikipedia citation ID without collapsing non-Latin titles. */
export function toWikiCitationId(lang: string, title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (slug) return `wp-${lang}-${slug}`;
  const hash = createHash("sha256").update(`${lang}:${title}`).digest("hex").slice(0, 10);
  return `wp-${lang}-${hash}`;
}

async function loadWikiSlice(
  vault: Vault,
  lang: string,
  title: string,
  maxChars: number,
): Promise<WikiSliceResult | undefined> {
  const hit = await vault.get("wikipedia", `${lang}:${title}`);
  if (hit.status !== "hit") return undefined;
  const article = parseWikipediaBundle(hit.bytes, lang, { full: true });
  const rawBody = [
    article.leadSummary,
    ...(article.infoboxFacts ?? []),
    ...article.leadParagraphs.map((p) => p.text),
    ...article.sections.slice(0, 14).map((s) => `${s.heading}: ${s.paragraphs.join(" ")}`),
  ]
    .filter(Boolean)
    .join(" ");
  const text = trimCleanSentences(rawBody, maxChars);
  if (!text) return undefined;
  return {
    title: article.title,
    url: article.url,
    text,
    links: extractArticleVerifiedLinks(article),
    citationId: toWikiCitationId(lang, article.title),
  };
}

function appendUniqueLinks(
  target: WikiLink[],
  seenUrls: Set<string>,
  links: readonly WikiLink[],
): void {
  for (const link of links) {
    if (seenUrls.has(link.url)) continue;
    seenUrls.add(link.url);
    target.push(link);
    if (target.length >= 36) return;
  }
}

async function loadWikidataSummary(
  vault: Vault,
  qid: Qid | undefined,
): Promise<{
  label?: string | undefined;
  description?: string | undefined;
  facts: string[];
  enTitle?: string | undefined;
  sitelinks: Record<string, string>;
}> {
  if (!qid) return { facts: [], sitelinks: {} };
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") return { facts: [], sitelinks: {} };
  const summary = summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
  const facts = [
    ...(summary.birthOrStart ? [`Start/Birth: ${formatYear(summary.birthOrStart.year)}`] : []),
    ...(summary.deathOrEnd ? [`End/Death: ${formatYear(summary.deathOrEnd.year)}`] : []),
    ...(summary.pointInTime ? [`Point in time: ${formatYear(summary.pointInTime.year)}`] : []),
  ];
  return {
    label: summary.label,
    description: summary.description,
    facts,
    enTitle: summary.sitelinks.enwiki,
    sitelinks: summary.sitelinks,
  };
}

function parseJsonSlice(bytes: Uint8Array): { title?: string; url?: string; excerpt?: string } {
  try {
    return JSON.parse(DECODER.decode(bytes)) as { title?: string; url?: string; excerpt?: string };
  } catch {
    return {};
  }
}

async function appendWikisourceSlices(
  vault: Vault,
  entries: readonly { lang?: string | undefined; title: string }[],
  maxChars: number,
  works: PrimaryWorkSlice[],
  citations: string[],
): Promise<void> {
  for (const ws of entries) {
    const lang = ws.lang ?? "en";
    const key = lang === "en" ? ws.title : `${lang}:${ws.title}`;
    const hit = await vault.get("wikisource", key);
    if (hit.status !== "hit") continue;
    const parsed = parseWikisourceBundle(hit.bytes, { lang, maxChars });
    if (!parsed.excerpt) continue;
    works.push({
      source: "wikisource",
      id: key,
      title: parsed.title,
      url: parsed.url,
      text: parsed.excerpt,
    });
    citations.push(`ws-${lang}-${ws.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
  }
}

async function appendJsonPrimarySlices(
  vault: Vault,
  specs: ReadonlyArray<{
    source: "gutenberg" | "internet-archive";
    vaultSource: "gutenberg" | "internet-archive";
    key: string;
    citId: string;
    fallbackTitle: string;
    fallbackUrl: string;
  }>,
  maxChars: number,
  works: PrimaryWorkSlice[],
  citations: string[],
): Promise<void> {
  for (const spec of specs) {
    const hit = await vault.get(spec.vaultSource, spec.key);
    if (hit.status !== "hit") continue;
    const obj = parseJsonSlice(hit.bytes);
    if (!obj.excerpt) continue;
    works.push({
      source: spec.source,
      id: spec.key,
      title: obj.title ?? spec.fallbackTitle,
      url: obj.url ?? spec.fallbackUrl,
      text: trimCleanSentences(obj.excerpt, maxChars),
    });
    citations.push(spec.citId);
  }
}

function parseOcrBookPayload(bytes: Uint8Array): OcrBookPayload | undefined {
  try {
    const raw = JSON.parse(DECODER.decode(bytes)) as Partial<OcrBookPayload>;
    if (!raw || typeof raw.iaId !== "string" || !Array.isArray(raw.chapters)) return undefined;
    return {
      iaId: raw.iaId,
      title: typeof raw.title === "string" ? raw.title : raw.iaId,
      author: typeof raw.author === "string" ? raw.author : "Unknown",
      year: typeof raw.year === "number" ? raw.year : 1900,
      url:
        typeof raw.url === "string"
          ? raw.url
          : `https://archive.org/details/${encodeURIComponent(raw.iaId)}`,
      readabilityScore: typeof raw.readabilityScore === "number" ? raw.readabilityScore : 0.8,
      chapters: raw.chapters,
    };
  } catch {
    return undefined;
  }
}

function isNonNarrativeOcrSlice(text: string): boolean {
  const sample = text.trim().slice(0, 600);
  if (/(?:\.{4,}|(?:\.\s){4,})/.test(sample)) return true;
  if (/^This is a digital copy of a book that was preserved/i.test(sample)) return true;
  if (/(?:§\s*\([a-z0-9]\).*){2,}/is.test(sample)) return true;
  return false;
}

function selectOcrChapterSlices(
  chapters: readonly OcrChapterSlice[],
  maxChapters = 3,
): OcrChapterSlice[] {
  const narrative = chapters.filter(
    (ch) => ch.text.trim().length >= 80 && !isNonNarrativeOcrSlice(ch.text),
  );
  const substantive =
    narrative.length > 0 ? narrative : chapters.filter((ch) => ch.text.trim().length >= 80);
  const pool = substantive.length > 0 ? substantive : [...chapters];
  if (pool.length <= maxChapters) return pool.slice(0, maxChapters);

  const usable = pool.length > 5 ? pool.slice(1) : pool;
  const picked: OcrChapterSlice[] = [];
  const seenIdx = new Set<number>();
  for (let slot = 0; slot < maxChapters; slot += 1) {
    const idx = Math.min(
      usable.length - 1,
      Math.floor((slot * usable.length) / Math.max(1, maxChapters)),
    );
    const ch = usable[idx];
    if (ch && !seenIdx.has(ch.chapterIndex)) {
      seenIdx.add(ch.chapterIndex);
      picked.push(ch);
    }
  }
  return picked;
}

/** Build a canonical `SourceCitation` for an Internet Archive OCR primary book (`ia-<iaId>`). */
export function buildArchiveOcrCitation(
  iaId: string,
  meta?: { title?: string; creator?: string; year?: number; url?: string; pdBasis?: PdBasis },
): SourceCitation {
  const catalog = CURATED_ARCHIVE_OCR_CATALOG.find((e) => e.iaId === iaId);
  const title = catalog?.title ?? meta?.title ?? iaId;
  const creator = catalog?.creator ?? meta?.creator;
  const year = catalog?.year ?? meta?.year;
  const label = creator && year ? `${title} (${creator}, ${year})` : title;
  return {
    id: `ia-${iaId}`,
    source: "internet-archive",
    title: `Internet Archive — ${label}`,
    url: meta?.url ?? `https://archive.org/details/${encodeURIComponent(iaId)}`,
    license: "Public Domain (Internet Archive)",
    pdBasis: catalog?.sourceBasis ?? meta?.pdBasis ?? "pd-us",
  };
}

async function appendSingleIaOcrSlices(
  vault: Vault,
  id: string,
  maxChars: number,
  works: PrimaryWorkSlice[],
  citations: string[],
): Promise<boolean> {
  const ocrHit = await vault.get("internet-archive", `ocr:${id}`);
  if (ocrHit.status !== "hit") return false;
  const book = parseOcrBookPayload(ocrHit.bytes);
  if (!book || book.chapters.length === 0) return false;
  const picked = selectOcrChapterSlices(book.chapters, 3);
  const citId = `ia-${id}`;
  let added = 0;
  for (const ch of picked) {
    const text = trimCleanSentences(ch.text, maxChars);
    if (!text) continue;
    added += 1;
    works.push({
      source: "internet-archive",
      id: `${citId}-ch${ch.chapterIndex}`,
      title: `${book.title} — ${ch.heading}`,
      url: book.url,
      text,
      author: book.author,
      year: book.year,
      chapterIndex: ch.chapterIndex,
      heading: ch.heading,
      ...(ch.pageHint ? { pageHint: ch.pageHint } : {}),
      citationId: citId,
    });
  }
  if (added === 0) return false;
  citations.push(citId);
  return true;
}

async function loadPrimaryWorksBlock(
  vault: Vault,
  input: EvidencePacketInput,
  maxChars: number,
): Promise<{ works: PrimaryWorkSlice[]; citations: string[] }> {
  const works: PrimaryWorkSlice[] = [];
  const citations: string[] = [];
  await appendWikisourceSlices(vault, input.wikisourceTitles ?? [], maxChars, works, citations);
  const pgSpecs = (input.gutenbergIds ?? []).map((id) => ({
    source: "gutenberg" as const,
    vaultSource: "gutenberg" as const,
    key: `pg:${id}`,
    citId: `pg-${id}`,
    fallbackTitle: `Project Gutenberg #${id}`,
    fallbackUrl: `https://www.gutenberg.org/ebooks/${id}`,
  }));
  const missingOcrIds: string[] = [];
  for (const id of input.iaIds ?? []) {
    const ok = await appendSingleIaOcrSlices(vault, id, maxChars, works, citations);
    if (!ok) missingOcrIds.push(id);
  }
  const iaFallbackSpecs = missingOcrIds.map((id) => ({
    source: "internet-archive" as const,
    vaultSource: "internet-archive" as const,
    key: id,
    citId: `ia-${id}`,
    fallbackTitle: id,
    fallbackUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
  }));
  await appendJsonPrimarySlices(
    vault,
    [...pgSpecs, ...iaFallbackSpecs],
    maxChars,
    works,
    citations,
  );
  return { works, citations };
}

function rankCatalogMatchesForSlug(
  slug: string,
  region: WorldRegion,
  yearSpan: readonly [number, number],
): CuratedArchiveOcrEntry[] {
  const direct = CURATED_ARCHIVE_OCR_CATALOG.filter(
    (e) => e.dossierSlugs?.includes(slug) || e.politySlugs?.includes(slug),
  );
  const directIds = new Set(direct.map((e) => e.iaId));
  const lo = Math.min(yearSpan[0], yearSpan[1]) - 120;
  const hi = Math.max(yearSpan[0], yearSpan[1]) + 120;
  const mid = (yearSpan[0] + yearSpan[1]) / 2;
  const regional = CURATED_ARCHIVE_OCR_CATALOG.filter(
    (e) =>
      !directIds.has(e.iaId) &&
      e.region === region &&
      e.historicalYear >= lo &&
      e.historicalYear <= hi,
  ).sort((a, b) => Math.abs(a.historicalYear - mid) - Math.abs(b.historicalYear - mid));
  return [...direct, ...regional];
}

function bookToArchiveSlices(
  entry: CuratedArchiveOcrEntry,
  book: OcrBookPayload,
  chaptersPerBook: number,
  maxChars: number,
): ArchiveOcrSliceResult[] {
  const citation = buildArchiveOcrCitation(entry.iaId, {
    title: book.title,
    creator: book.author,
    year: book.year,
    url: book.url,
    pdBasis: entry.sourceBasis,
  });
  return selectOcrChapterSlices(book.chapters, chaptersPerBook).flatMap((ch) => {
    const text = trimCleanSentences(ch.text, maxChars);
    if (!text) return [];
    return [
      {
        iaId: entry.iaId,
        citationId: citation.id,
        citation,
        title: entry.title,
        author: entry.creator,
        year: entry.year,
        historicalYear: entry.historicalYear,
        url: book.url,
        chapterIndex: ch.chapterIndex,
        heading: ch.heading,
        ...(ch.pageHint ? { pageHint: ch.pageHint } : {}),
        text,
      },
    ];
  });
}

async function loadCatalogEntryOcrSlices(
  vault: Vault,
  entry: CuratedArchiveOcrEntry,
  chaptersPerBook: number,
  maxChars: number,
): Promise<ArchiveOcrSliceResult[]> {
  const ocrHit = await vault.get("internet-archive", `ocr:${entry.iaId}`);
  if (ocrHit.status === "hit") {
    const book = parseOcrBookPayload(ocrHit.bytes);
    if (book && book.chapters.length > 0) {
      const slices = bookToArchiveSlices(entry, book, chaptersPerBook, maxChars);
      if (slices.length > 0) return slices;
    }
  }
  const bareHit = await vault.get("internet-archive", entry.iaId);
  if (bareHit.status !== "hit") return [];
  const bare = parseJsonSlice(bareHit.bytes);
  if (!bare.excerpt) return [];
  const citation = buildArchiveOcrCitation(entry.iaId, {
    ...(bare.title ? { title: bare.title } : {}),
    ...(bare.url ? { url: bare.url } : {}),
    pdBasis: entry.sourceBasis,
  });
  return [
    {
      iaId: entry.iaId,
      citationId: citation.id,
      citation,
      title: entry.title,
      author: entry.creator,
      year: entry.year,
      historicalYear: entry.historicalYear,
      url: bare.url ?? `https://archive.org/details/${encodeURIComponent(entry.iaId)}`,
      chapterIndex: 1,
      heading: "Opening Excerpt",
      text: trimCleanSentences(bare.excerpt, maxChars),
    },
  ];
}

/**
 * Resolve curated Archive.org OCR chapter slices matching a dossier/polity slug (direct catalog link
 * first, then same-region historical-year overlap) from pinned Vault records.
 */
export async function resolveArchiveOcrSlicesForSlug(
  vault: Vault,
  slug: string,
  region: WorldRegion,
  yearSpan: readonly [number, number],
  options?: { maxBooks?: number; chaptersPerBook?: number; maxChars?: number },
): Promise<ArchiveOcrSliceResult[]> {
  const maxBooks = options?.maxBooks ?? 3;
  const chaptersPerBook = options?.chaptersPerBook ?? 4;
  const maxChars = options?.maxChars ?? 4_000;
  const candidates = rankCatalogMatchesForSlug(slug, region, yearSpan);
  const out: ArchiveOcrSliceResult[] = [];
  let matchedBooks = 0;

  for (const entry of candidates) {
    if (matchedBooks >= maxBooks) break;
    const slices = await loadCatalogEntryOcrSlices(vault, entry, chaptersPerBook, maxChars);
    if (slices.length === 0) continue;
    out.push(...slices);
    matchedBooks += 1;
  }
  return out;
}

async function loadRelatedAndLangBlocks(
  vault: Vault,
  input: EvidencePacketInput,
  primaryTitle: string | undefined,
  sitelinks: Record<string, string>,
  maxChars: number,
  citationSet: Set<string>,
  linkPool: WikiLink[],
  seenUrls: Set<string>,
): Promise<{
  blockB: MultiArticleEvidencePacket["blockB"];
  blockC: MultiArticleEvidencePacket["blockC"];
}> {
  const blockB: MultiArticleEvidencePacket["blockB"] = [];
  for (const relTitle of input.relatedWpTitles ?? []) {
    const slice = await loadWikiSlice(vault, "en", relTitle, Math.min(maxChars, 8_000));
    if (!slice) continue;
    blockB.push({ title: slice.title, url: slice.url, text: slice.text });
    citationSet.add(slice.citationId);
    appendUniqueLinks(linkPool, seenUrls, slice.links);
  }
  const blockC: MultiArticleEvidencePacket["blockC"] = [];
  for (const lang of input.langs ?? DEFAULT_MULTILINGUAL_LANGS) {
    const langTitle = sitelinks[`${lang}wiki`] ?? primaryTitle;
    if (!langTitle) continue;
    const slice = await loadWikiSlice(vault, lang, langTitle, Math.min(maxChars, 6_000));
    if (!slice) continue;
    blockC.push({ lang, title: slice.title, url: slice.url, text: slice.text });
    citationSet.add(slice.citationId);
  }
  return { blockB, blockC };
}

function checkEvidenceRichness(
  packet: Omit<MultiArticleEvidencePacket, "blockF">,
  minWords = 120,
  minSources = 1,
): EvidenceRichnessVerdict {
  const chunks = [
    packet.blockA.text,
    ...packet.blockA.facts,
    ...packet.blockB.map((b) => b.text),
    ...packet.blockC.map((c) => c.text),
    ...packet.blockD.map((d) => d.text),
  ];
  const wordCount = chunks.join(" ").trim().split(/\s+/).filter(Boolean).length;
  const blocksPresent = [
    ...(packet.blockA.text.length > 0 || packet.blockA.facts.length > 0 ? ["A"] : []),
    ...(packet.blockB.length > 0 ? ["B"] : []),
    ...(packet.blockC.length > 0 ? ["C"] : []),
    ...(packet.blockD.length > 0 ? ["D"] : []),
    ...(packet.blockE.length > 0 ? ["E"] : []),
  ];
  const sourceCount = packet.citationIds.length;
  const ok = wordCount >= minWords && sourceCount >= minSources;
  const reason = ok
    ? undefined
    : `Evidence below richness floor: words=${wordCount}/${minWords}, sources=${sourceCount}/${minSources}`;
  return { ok, wordCount, sourceCount, blocksPresent, ...(reason ? { reason } : {}) };
}

/**
 * Assemble a Blocks A–F multi-article evidence packet from pinned Vault records.
 */
export async function buildMultiArticleEvidencePacket(
  vault: Vault,
  input: EvidencePacketInput,
): Promise<MultiArticleEvidencePacket> {
  const maxChars = input.maxArticleChars ?? 18_000;
  const wd = await loadWikidataSummary(vault, input.primaryQid);
  const primaryTitle = input.primaryWpTitle ?? wd.enTitle;
  const primaryWiki = primaryTitle
    ? await loadWikiSlice(vault, "en", primaryTitle, maxChars)
    : undefined;

  const citationSet = new Set<string>();
  const linkPool: WikiLink[] = [];
  const seenUrls = new Set<string>();
  if (input.primaryQid) citationSet.add(`wd-${input.primaryQid.toLowerCase()}`);
  if (primaryWiki) {
    citationSet.add(primaryWiki.citationId);
    appendUniqueLinks(linkPool, seenUrls, primaryWiki.links);
  }

  const { blockB, blockC } = await loadRelatedAndLangBlocks(
    vault,
    input,
    primaryTitle,
    wd.sitelinks,
    maxChars,
    citationSet,
    linkPool,
    seenUrls,
  );
  const primaryWorks = await loadPrimaryWorksBlock(vault, input, Math.min(maxChars, 5_000));
  for (const c of primaryWorks.citations) citationSet.add(c);
  if (input.extraLinks) appendUniqueLinks(linkPool, seenUrls, input.extraLinks);

  const partial = {
    blockA: {
      qid: input.primaryQid,
      label: wd.label,
      description: wd.description,
      facts: wd.facts,
      wpTitle: primaryWiki?.title ?? primaryTitle,
      url: primaryWiki?.url,
      text: primaryWiki?.text ?? "",
    },
    blockB,
    blockC,
    blockD: primaryWorks.works,
    blockE: linkPool,
    citationIds: [...citationSet],
  };
  return {
    ...partial,
    blockF: checkEvidenceRichness(partial, input.minWords ?? 120, input.minSources ?? 1),
  };
}

function appendPromptSection(lines: string[], header: string, entries: readonly string[]): void {
  if (entries.length === 0) return;
  lines.push("", header, ...entries);
}

/**
 * Format a MultiArticleEvidencePacket into Blocks A–E prompt text for grounded synthesis.
 */
export function formatEvidencePacketPrompt(packet: MultiArticleEvidencePacket): string {
  const title = packet.blockA.wpTitle ?? packet.blockA.label ?? "Primary Topic";
  const desc = packet.blockA.description ? ` — ${packet.blockA.description}` : "";
  const lines: string[] = ["BLOCK A — PRIMARY ARTICLE & STRUCTURED FACTS:", `${title}${desc}`];
  if (packet.blockA.facts.length > 0) lines.push(`Facts: ${packet.blockA.facts.join(" | ")}`);
  if (packet.blockA.text) lines.push(packet.blockA.text);

  appendPromptSection(
    lines,
    "BLOCK B — CONNECTED ARTICLES:",
    packet.blockB.map((rel) => `- ${rel.title}: ${rel.text}`),
  );
  appendPromptSection(
    lines,
    "BLOCK C — MULTILINGUAL HISTORIOGRAPHY:",
    packet.blockC.map((ml) => `- [${ml.lang}] ${ml.title}: ${ml.text}`),
  );
  appendPromptSection(
    lines,
    "BLOCK D — PRIMARY ARCHIVE EXCERPTS:",
    packet.blockD.map((work) => {
      const hint = work.pageHint ? ` (${work.pageHint})` : "";
      const cit = work.citationId ? ` [${work.citationId}]` : "";
      return `- [${work.source}] ${work.title}${hint}${cit}: ${work.text}`;
    }),
  );
  appendPromptSection(
    lines,
    "BLOCK E — VERIFIED RABBIT-HOLE LINK POOL:",
    packet.blockE.map((link) => `- ${link.label} => ${link.url}`),
  );
  lines.push("", `ALLOWED CITATION IDS: ${packet.citationIds.join(", ")}`);
  return lines.join("\n");
}
