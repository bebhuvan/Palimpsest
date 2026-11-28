import { formatYear, type Qid, type WikiLink } from "@palimpsest/schema";
import {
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

/** @internal */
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
}

interface EvidenceRichnessVerdict {
  ok: boolean;
  wordCount: number;
  sourceCount: number;
  blocksPresent: string[];
  reason?: string | undefined;
}

/** @internal */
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

function toWikiCitationId(lang: string, title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `wp-${lang}-${slug || "article"}`;
}

async function loadWikiSlice(
  vault: Vault,
  lang: string,
  title: string,
  maxChars: number,
): Promise<WikiSliceResult | undefined> {
  const hit = await vault.get("wikipedia", `${lang}:${title}`);
  if (hit.status !== "hit") return undefined;
  const article = parseWikipediaBundle(hit.bytes, lang);
  const rawBody = [
    article.leadSummary,
    ...(article.infoboxFacts ?? []),
    ...article.leadParagraphs.map((p) => p.text),
    ...article.sections.slice(0, 4).map((s) => `${s.heading}: ${s.paragraphs.join(" ")}`),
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
  const iaSpecs = (input.iaIds ?? []).map((id) => ({
    source: "internet-archive" as const,
    vaultSource: "internet-archive" as const,
    key: id,
    citId: `ia-${id}`,
    fallbackTitle: id,
    fallbackUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
  }));
  await appendJsonPrimarySlices(vault, [...pgSpecs, ...iaSpecs], maxChars, works, citations);
  return { works, citations };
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
    const slice = await loadWikiSlice(vault, "en", relTitle, Math.min(maxChars, 1800));
    if (!slice) continue;
    blockB.push({ title: slice.title, url: slice.url, text: slice.text });
    citationSet.add(slice.citationId);
    appendUniqueLinks(linkPool, seenUrls, slice.links);
  }
  const blockC: MultiArticleEvidencePacket["blockC"] = [];
  for (const lang of input.langs ?? DEFAULT_MULTILINGUAL_LANGS) {
    const langTitle = sitelinks[`${lang}wiki`] ?? primaryTitle;
    if (!langTitle) continue;
    const slice = await loadWikiSlice(vault, lang, langTitle, Math.min(maxChars, 1400));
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
 * @internal exported for tests
 */
export async function buildMultiArticleEvidencePacket(
  vault: Vault,
  input: EvidencePacketInput,
): Promise<MultiArticleEvidencePacket> {
  const maxChars = input.maxArticleChars ?? 2600;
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
  const primaryWorks = await loadPrimaryWorksBlock(vault, input, Math.min(maxChars, 1600));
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
 * @internal exported for tests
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
    packet.blockD.map((work) => `- [${work.source}] ${work.title}: ${work.text}`),
  );
  appendPromptSection(
    lines,
    "BLOCK E — VERIFIED RABBIT-HOLE LINK POOL:",
    packet.blockE.map((link) => `- ${link.label} => ${link.url}`),
  );
  lines.push("", `ALLOWED CITATION IDS: ${packet.citationIds.join(", ")}`);
  return lines.join("\n");
}
