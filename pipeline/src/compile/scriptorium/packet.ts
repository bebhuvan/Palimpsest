import type { Dossier, SourceCitation } from "@palimpsest/schema";
import { type ParsedWikipediaArticle, parseWikipediaBundle } from "../../sources/index.ts";
import type { Vault } from "../../vault/index.ts";
import type { EvidencePack } from "../synthesis.ts";
import { buildGlossary, glossaryTerms, sectionKey } from "./glossary.ts";
import { type GlossaryInput, isOffEra, type WikiPassageInput } from "./passages.ts";

/**
 * The K1 evidence builder (BUILD_PLAN §10.2 part 3, §10.5 findings 1, 4, 5). It re-reads every
 * Wikipedia article the live packet drew on, straight from the vault, and keeps whole sections
 * instead of 1,350-character clips (the Makuria clip cut off the Baqt's slave tribute). Every
 * article gets its own citable source, so a fact from "Baqt" is credited to "Baqt", not to the
 * dossier's main article. Off-era sections are dropped before they spend the budget, and the
 * rest are ranked by how much they talk about this dossier's people, places and years.
 */

export interface PacketBudget {
  readonly sectionMaxChars: number;
  readonly wikiBudgetChars: number;
  readonly primaryShare: number;
}

/** @internal exported for tests */
export const STANDARD_PACKET_BUDGET: PacketBudget = {
  sectionMaxChars: 5_000,
  wikiBudgetChars: 38_000,
  primaryShare: 0.5,
};

export const FULL_PACKET_BUDGET: PacketBudget = {
  sectionMaxChars: 30_000,
  wikiBudgetChars: 250_000,
  primaryShare: 0.5,
};

const SKIP_HEADING_RE =
  /^(?:see also|references|bibliography|further reading|external links|notes|citations|sources|gallery|important authors|footnotes|works cited)$/i;

function clipAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > max * 0.6 ? cut.slice(0, end + 1) : cut;
}

function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function keyTerms(dossier: Dossier): string[] {
  const raw = [
    dossier.title,
    dossier.subtitle,
    ...dossier.entities.map((e) => e.name),
    ...dossier.dynastyTree.map((r) => r.name),
  ].join(" ");
  const words = raw.toLowerCase().match(/[\p{L}]{5,}/gu) ?? [];
  return [...new Set(words)];
}

interface Candidate extends WikiPassageInput {
  score: number;
}

function sectionCandidates(
  wp: ParsedWikipediaArticle,
  cite: string,
  terms: readonly string[],
  span: readonly [number, number],
  sectionMaxChars: number,
): Candidate[] {
  const out: Candidate[] = [];
  const lead = wp.leadParagraphs
    .map((p) => p.text)
    .join(" ")
    .trim();
  if (lead.length >= 80) {
    out.push({
      topic: wp.title,
      heading: "Overview",
      text: clipAtSentence(lead, sectionMaxChars),
      cite,
      score: 1e6,
    });
  }
  for (const sec of wp.sections) {
    const heading = sec.heading.trim();
    if (SKIP_HEADING_RE.test(heading) || isOffEra(heading, span)) continue;
    const body = sec.paragraphs.join(" ").trim();
    if (body.length < 120) continue;
    const lower = body.toLowerCase();
    const hits = terms.reduce((n, t) => n + (lower.includes(t) ? 1 : 0), 0);
    out.push({
      topic: wp.title,
      heading,
      text: clipAtSentence(body, sectionMaxChars),
      cite,
      score: (hits * 1000) / Math.max(400, body.length) + hits,
    });
  }
  return out;
}

function pickWithinBudget(
  groups: readonly Candidate[][],
  budget: PacketBudget,
): WikiPassageInput[] {
  const picked: Candidate[] = [];
  let used = 0;
  const take = (c: Candidate, limit: number): void => {
    if (used + c.text.length > limit) return;
    picked.push(c);
    used += c.text.length;
  };
  const [primary = [], ...rest] = groups;
  for (const c of [...primary].sort((a, b) => b.score - a.score)) {
    take(c, budget.wikiBudgetChars * budget.primaryShare);
  }
  const others = rest.flat().sort((a, b) => b.score - a.score);
  for (const c of others) take(c, budget.wikiBudgetChars);
  for (const c of [...primary].sort((a, b) => b.score - a.score)) {
    if (!picked.includes(c)) take(c, budget.wikiBudgetChars);
  }
  return picked.map(({ score: _score, ...p }) => p);
}

/**
 * Select Wikipedia sections across candidate articles within `budget`, filtering out
 * boilerplate headings (`See also`, `References`, etc.) and off-era sections.
 * @internal exported for tests
 */
export function selectWikiPassages(
  articles: readonly { wp: ParsedWikipediaArticle; cite: string }[],
  terms: readonly string[],
  span: readonly [number, number],
  budget: PacketBudget = STANDARD_PACKET_BUDGET,
): WikiPassageInput[] {
  const groups = articles.map(({ wp, cite }) =>
    sectionCandidates(wp, cite, terms, span, budget.sectionMaxChars),
  );
  return pickWithinBudget(groups, budget);
}

export interface ScriptoriumPacket {
  /** Sources the dossier lacked: one per Wikipedia article now cited directly. */
  addedSources: SourceCitation[];
  wikiPassages: WikiPassageInput[];
  /** K1c: one definition per hard term, from that term's own article. */
  glossary?: GlossaryInput[];
  /** Full multi-section non-English Wikipedia text keyed by lang code. */
  multilingualTexts?: Record<string, string>;
}

export async function buildScriptoriumPacket(
  vault: Vault,
  dossier: Dossier,
  pack: EvidencePack,
  glossaryStore: Vault,
  budget: PacketBudget = STANDARD_PACKET_BUDGET,
): Promise<ScriptoriumPacket> {
  const topics = [
    ...new Set([...pack.deepWikiSections, ...pack.extraWikiSections].map((s) => s.topic)),
  ];
  const span = pack.yearSpan as readonly [number, number];
  const terms = keyTerms(dossier);
  const existing = new Map(
    dossier.sources
      .filter((s) => s.source === "wikipedia" && s.url)
      .map((s) => [s.url as string, s.id]),
  );
  const addedSources: SourceCitation[] = [];
  const paired: { wp: ParsedWikipediaArticle; cite: string }[] = [];
  for (const topic of topics) {
    const hit = await vault.get("wikipedia", `en:${topic}`);
    if (hit.status !== "hit") continue;
    const wp = parseWikipediaBundle(hit.bytes, "en", { full: true });
    let cite = existing.get(wp.url);
    if (!cite) {
      cite = `wp-en-${slugify(wp.title)}-${wp.revision}`;
      addedSources.push({
        id: cite,
        source: "wikipedia",
        title: `Wikipedia — ${wp.title} (rev ${wp.revision})`,
        url: wp.url,
        license: "CC-BY-SA-4.0",
        pdBasis: "cc-by-sa",
      });
      existing.set(wp.url, cite);
    }
    paired.push({ wp, cite });
  }
  const wikiPassages = selectWikiPassages(paired, terms, span, budget);
  const articles = paired.map((p) => p.wp);
  const topicSet = new Set(topics.map((t) => t.toLowerCase()));
  const picked = new Set(wikiPassages.map((w) => sectionKey(w.topic, w.heading)));
  const glossary = await buildGlossary(glossaryStore, glossaryTerms(articles, topicSet, picked));
  const known = new Set([...existing.values(), ...addedSources.map((s) => s.id)]);
  addedSources.push(...glossary.sources.filter((s) => !known.has(s.id)));

  const multilingualTexts: Record<string, string> = {};
  const mlCap = Math.min(budget.sectionMaxChars, 12_000);
  for (const m of pack.multilingual) {
    const hit = await vault.get("wikipedia", `${m.lang}:${m.nativeTitle}`);
    if (hit.status !== "hit") continue;
    const mWp = parseWikipediaBundle(hit.bytes, m.lang, { full: true });
    const fullText = [
      mWp.leadParagraphs.map((p) => p.text).join(" "),
      ...mWp.sections
        .filter((s) => !SKIP_HEADING_RE.test(s.heading.trim()) && !isOffEra(s.heading, span))
        .slice(0, 8)
        .map((s) => `${s.heading}: ${s.paragraphs.join(" ")}`),
    ]
      .filter(Boolean)
      .join("\n")
      .trim();
    if (fullText.length > 0) multilingualTexts[m.lang] = clipAtSentence(fullText, mlCap);
  }
  return { addedSources, wikiPassages, glossary: glossary.entries, multilingualTexts };
}
