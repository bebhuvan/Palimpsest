// The place-dossier lane (SP4 pilot, owner-directed): one place, one model
// call per lens chapter, then the chapter's sentences are gated INDIVIDUALLY
// against the chapter's closed evidence packet and a refused sentence is
// retried on its own with the gate's reasons (the narrative-repair experiment:
// narrative scope invites bridged/characterized prose, so the claim is checked
// where it lives). A sentence that cannot be repaired refuses its chapter —
// never pads it. The run file (data/prose/, gitignored) carries each chapter's
// exact evidence bytes + checksum + revision, so the fusion audit re-verifies
// the binding fail-closed (I6) and `places compile` adopts only chapters whose
// full-sample audit stayed clean (I8).
//
// One place, one call per chapter, deliberate: the dossier's edit is the
// chapter, not the sentence (the lede lane already ships sentence-scope
// assembly). This lane tests whether sentence-scope gates + per-sentence
// repair can make a narrative cell publishable.

import {
  DOSSIER_CHAPTER_QUESTIONS,
  DOSSIER_CHAPTERS,
  type DossierChapterId,
} from "@palimpsest/contracts";
import {
  bindEvidence,
  type ChatDispatcher,
  chatJson,
  extractJson,
  gateDossierSentence,
  type ProviderConfig,
  placeChapterShapeReasons,
  splitSentences,
} from "@palimpsest/llm";
import { z } from "zod";
import { SnapshotCache } from "../cache";
import { type FetchLike, fetchLeadRevision } from "../sources/wikipedia";
import { formatNegativeYears } from "./place";
import { evidenceFromWikitext } from "./wikitext";

export const DOSSIER_PROMPT_VERSION = "place-dossier-v2";

/** Same provider, same prices as the blurb/lede lanes (verified 2026-09-01). */
export const DOSSIER_PRICE_PER_MTOK = { input: 0.075, output: 0.25 } as const;
export const DOSSIER_LIST_PRICE_PER_MTOK = { input: 0.15, output: 0.5 } as const;

/** The lead and per-chapter section budgets: bounded packets are the I7 world.
 * The first live run (2026-09-20) showed the trial model over-reasoning the
 * 13.6KB history packets past every output budget; at ~7KB it wrote. */
const DOSSIER_LEAD_CHAR_CAP = 2_500;
const DOSSIER_SECTION_CHAR_CAP = 4_500;

export interface DossierSpec {
  slug: string;
  qid: string;
  name: string;
  moment: number;
  /** The page's vantage point ("the morning of 29 May 1453"), from the sidebar. */
  momentLabel: string;
  wikipediaTitle: string;
  /** Compiler-supplied pinned facts (joins, rulers, the constellation's own
   * presence lines) the chapter may restate. */
  pinned: string[];
}

export interface DossierChapterEvidence {
  id: DossierChapterId;
  text: string;
  checksum: string;
  revision: string;
}

export interface DossierEvidence {
  revision: string;
  lead: string;
  /** Chapters with at least one matched section; the rest are honestly absent. */
  chapters: DossierChapterEvidence[];
  skipped: Array<{ id: DossierChapterId; reason: string }>;
}

/** Section → chapter roles, matched against the heading and its ancestors.
 * Deliberately a small deterministic map, not a classifier: a section that
 * matches nothing feeds no chapter. */
const CHAPTER_SECTION_PATTERNS: Record<DossierChapterId, RegExp[]> = {
  people: [/^names$/, /^history$/],
  "power-conflict": [/^history$/, /international status/],
  belief: [/religion/, /belief/, /church/],
  knowledge: [/education/, /knowledge/, /university/],
  exchange: [/market/, /trade/, /econom/],
  society: [/culture/, /architecture/, /market/, /art\b/],
  crisis: [/^history$/],
};

/** Top-level article furniture that is never evidence for a chapter. */
const NON_EVIDENCE_TREES = new Set([
  "see also",
  "notes",
  "references",
  "bibliography",
  "external links",
  "further reading",
  "sources",
]);

interface ArticleSection {
  heading: string;
  body: string;
  ancestors: string[];
}

/** Parse the normalized article into heading-delimited sections. The
 * normalizer keeps heading markers as text, so this is plain string surgery. */
export function parseArticleSections(article: string): ArticleSection[] {
  const sections: ArticleSection[] = [];
  const stack: Array<{ level: number; heading: string }> = [];
  let current: ArticleSection | null = null;
  const flush = () => {
    if (current && current.body.trim() !== "") sections.push(current);
    current = null;
  };
  for (const line of article.split("\n")) {
    const match = /^(={2,6})\s*(.+?)\s*\1$/.exec(line);
    if (match) {
      flush();
      const level = match[1]!.length - 1;
      const heading = match[2]!.trim();
      while (stack.length > 0 && stack[stack.length - 1]!.level >= level) stack.pop();
      current = {
        heading,
        body: "",
        ancestors: stack.map((entry) => entry.heading),
      };
      stack.push({ level, heading });
      continue;
    }
    if (current) current.body += `${line}\n`;
  }
  flush();
  return sections;
}

/** The first year a heading names ("1261–1453: …" → 1261, "Foundation" → null). */
function headingYear(heading: string): number | null {
  const match = /(\d{1,4})\s*(BC|BCE)?/i.exec(heading);
  if (!match) return null;
  const year = Number(match[1]);
  return match[2] ? -year : year;
}

/** Keep the tail nearest the moment, trimmed at a line boundary. */
function capTail(text: string, cap: number): string {
  if (text.length <= cap) return text;
  const tail = text.slice(text.length - cap);
  const cut = tail.indexOf("\n");
  return cut === -1 ? tail : tail.slice(cut + 1);
}

function chapterEvidenceText(
  spec: DossierSpec,
  chapter: DossierChapterId,
  revision: string,
  lead: string,
  sections: ArticleSection[],
): string | null {
  const patterns = CHAPTER_SECTION_PATTERNS[chapter];
  const matched = sections.filter((section) => {
    if (NON_EVIDENCE_TREES.has(section.ancestors[0]?.toLowerCase() ?? "")) return false;
    const names = [section.heading, ...section.ancestors].map((name) => name.toLowerCase());
    if (!names.some((name) => patterns.some((pattern) => pattern.test(name)))) return false;
    const year = headingYear(section.heading);
    return year === null || year <= spec.moment;
  });
  if (matched.length === 0) return null;
  // Trim each section toward its own close (the moment is the vantage point)
  // but keep every heading: the era framing is part of the evidence, and a
  // joined tail-only trim would cut the earliest headings off entirely.
  const budget = Math.max(Math.floor(DOSSIER_SECTION_CHAR_CAP / matched.length), 400);
  const sectionText = matched
    .map((section) => `### ${section.heading}\n${capTail(section.body.trim(), budget)}`)
    .join("\n\n");
  return [
    `## Place: ${spec.name} [${spec.slug}], moment ${spec.moment} (${spec.momentLabel})`,
    `## Chapter: ${chapter} — ${DOSSIER_CHAPTER_QUESTIONS[chapter]}`,
    "",
    `## Wikipedia lead (revision ${revision})`,
    lead,
    "",
    `## Wikipedia sections for this chapter (revision ${revision}, trimmed to the evidence nearest the moment)`,
    sectionText,
    "",
    "## Pinned facts about this place at this moment (compiler-supplied; these may be restated)",
    ...spec.pinned.map((line) => `- ${line}`),
  ].join("\n");
}

/**
 * The chapter-scoped closed packets: the place's pinned article (lead plus the
 * sections whose headings belong to the chapter, post-moment sections
 * dropped, tail-trimmed toward the moment) and the compiler-supplied pinned
 * facts. A chapter with no matched section is honestly absent from the run.
 */
export async function buildDossierEvidence(
  spec: DossierSpec,
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<DossierEvidence> {
  const lead = await fetchLeadRevision(spec.wikipediaTitle, cache, fetchImpl);
  const wikitext = new TextDecoder().decode(lead.bytes);
  const article = evidenceFromWikitext(wikitext);
  const firstHeading = article.search(/^==/m);
  const leadText = (firstHeading === -1 ? article : article.slice(0, firstHeading)).slice(
    0,
    DOSSIER_LEAD_CHAR_CAP,
  );
  const sections = parseArticleSections(article);
  const chapters: DossierChapterEvidence[] = [];
  const skipped: DossierEvidence["skipped"] = [];
  for (const id of DOSSIER_CHAPTERS) {
    const text = chapterEvidenceText(spec, id, lead.version, leadText, sections);
    if (text === null) {
      skipped.push({ id, reason: "no pinned section belongs to this chapter" });
      continue;
    }
    chapters.push({ id, text, checksum: bindEvidence(text), revision: lead.version });
  }
  return { revision: lead.version, lead: leadText, chapters, skipped };
}

// ---- Cells ------------------------------------------------------------------

const CellSchema = z.object({
  overview: z.string(),
  shortAnswer: z.string(),
  paragraphs: z.array(z.string()),
});

interface DossierSentenceSlot {
  field: "overview" | "shortAnswer" | `p${number}`;
  /** Paragraph index for `p<n>`; 0 for the single overview/shortAnswer fields. */
  index: number;
  /** Position in the cell's flat reading order — the repair anchor. */
  ordinal: number;
  text: string;
}

export interface DossierCell {
  overview: string;
  shortAnswer: string;
  paragraphs: string[];
}

/** Flat sentence view of a cell, in reading order; `ordinal` is its position
 * in that order — the repair anchor (text alone is ambiguous when a sentence
 * repeats within the same field). */
export function cellSentences(cell: DossierCell): DossierSentenceSlot[] {
  const slots: DossierSentenceSlot[] = [];
  const push = (field: DossierSentenceSlot["field"], index: number, text: string) => {
    slots.push({ field, index, ordinal: slots.length, text });
  };
  for (const sentence of splitSentences(cell.overview)) push("overview", 0, sentence);
  for (const sentence of splitSentences(cell.shortAnswer)) push("shortAnswer", 0, sentence);
  cell.paragraphs.forEach((paragraph, index) => {
    for (const sentence of splitSentences(paragraph)) push(`p${index}`, index, sentence);
  });
  return slots;
}

function replaceSentence(cell: DossierCell, ordinal: number, text: string): DossierCell {
  return joinSentences(
    cellSentences(cell).map((entry) => (entry.ordinal === ordinal ? text : entry.text)),
    cell,
  );
}

/** Reassemble a cell from a flat sentence list: the field boundaries are the
 * original cell's, sentences keep their order. */
function joinSentences(sentences: string[], original: DossierCell): DossierCell {
  let cursor = 0;
  const take = (count: number) => {
    const slice = sentences.slice(cursor, cursor + count);
    cursor += count;
    return slice.join(" ");
  };
  const overview = take(splitSentences(original.overview).length);
  const shortAnswer = take(splitSentences(original.shortAnswer).length);
  const paragraphs = original.paragraphs.map((paragraph) => take(splitSentences(paragraph).length));
  return { overview, shortAnswer, paragraphs };
}

/** Every reason a cell's sentences may not ship: the sentence-scope I7 gate,
 * one sentence at a time, plus the cell's published shape bounds. */
export function dossierCellReasons(cell: DossierCell, evidence: string, moment: number): string[] {
  const reasons = [...placeChapterShapeReasons(cell)];
  const seen = new Set<string>();
  for (const slot of cellSentences(cell)) {
    const gate = gateDossierSentence(slot.text, evidence, moment);
    reasons.push(...gate.reasons.map((reason) => `${slot.field}: ${reason}`));
    if (seen.has(slot.text))
      reasons.push(`${slot.field}: duplicate sentence — ${slot.text.slice(0, 40)}…`);
    seen.add(slot.text);
  }
  return reasons;
}

/** The batch's token/attempt ledger: a refused chapter's calls still bill. */
export interface DossierAccount {
  promptTokens: number;
  completionTokens: number;
  attemptsUsed: number;
}

interface DossierChapterCellResult {
  id: DossierChapterId;
  cell: DossierCell;
  revision: string;
  evidenceChecksum: string;
  evidence: string;
  attemptsUsed: number;
  sentencesRepaired: number;
  usage: { promptTokens: number; completionTokens: number };
}

export interface DossierRun {
  format: "palimpsest-place-dossier-run-v1";
  promptVersion: string;
  model: string;
  generatedAt: string;
  cells: Array<{
    slug: string;
    qid: string;
    chapterId: DossierChapterId;
    overview: string;
    shortAnswer: string;
    paragraphs: string[];
    revision: string;
    evidenceChecksum: string;
    evidence: string;
    attemptsUsed: number;
    sentencesRepaired: number;
  }>;
  skipped: Array<{ slug: string; chapterId: DossierChapterId; reason: string }>;
  usage: { promptTokens: number; completionTokens: number };
  attemptsUsed: number;
}

export function dossierCostUsd(run: Pick<DossierRun, "cells" | "usage">): {
  totalUsd: number;
  perShippedChapterUsd: number | null;
  listTotalUsd: number;
} {
  const usd = (price: { input: number; output: number }) =>
    (run.usage.promptTokens * price.input + run.usage.completionTokens * price.output) / 1e6;
  const totalUsd = usd(DOSSIER_PRICE_PER_MTOK);
  return {
    totalUsd,
    perShippedChapterUsd: run.cells.length > 0 ? totalUsd / run.cells.length : null,
    listTotalUsd: usd(DOSSIER_LIST_PRICE_PER_MTOK),
  };
}

function chapterSystemPrompt(spec: DossierSpec): string {
  return `You write one chapter of a place dossier in a reader's history atlas: ${spec.name} at ${spec.moment} (${spec.momentLabel}).

You receive one closed evidence packet: the place's revision-pinned encyclopedia lead, the sections whose subject belongs to your chapter, and pinned facts the compiler supplies. Write only from this packet: every name, number and date you state must be in it; a hedge the packet states (legend, possibly, traditionally, said to) must survive as a hedge, and a fact the packet states flatly stays flat — never add "is said to", "it is said" or any attribution the packet does not make (v1 added them and the audit graded them fused). Never connect two things the packet does not connect; never imply cause, sequence or destiny. Keep the packet's own situation with the fact: when the packet situates something ("in Justinian's age", "under Constantine"), the sentence carries that situation and never turns it into a timeless fact of the moment. Name the subject the packet names; never use a pronoun to hand a fact to a different subject ("it included the library" when the packet says the university did). One sentence carries one fact: no relative clause ("whose …", "which …", "where …") joining facts, no second fact smuggled into a sentence, and no year the packet does not attach to that fact. The page's vantage point is the moment: write the place at that moment; a fact the packet states without a date must not be anchored to the moment year ("In ${spec.moment}, the city is …" is rejected), while events the packet dates are yours to tell. Prefer the specific fact to the general claim.

Write plainly, in the voice of a good encyclopedia for a curious adult: concrete, unhurried, no flourish. Do not judge importance (no "pivotal", "turning point", "crucial"), do not set a scene or close with a summary. Never mention the packet, the sources or this task.

Return only a JSON object with:
- \`overview\`: two or three sentences, at most 80 words, a reader can take in at a glance;
- \`shortAnswer\`: one or two sentences, at least 40 characters;
- \`paragraphs\`: two or three paragraphs of 35 to 90 words each, the fuller account.
No headings, bullet points, citations, URLs or Markdown.`;
}

function chapterUserPrompt(evidence: string): string {
  return `EVIDENCE PACKET (the only source of names, dates and hedges):
${evidence}

Return only the JSON object with \`overview\`, \`shortAnswer\` and \`paragraphs\`.`;
}

function repairUserPrompt(
  slot: DossierSentenceSlot,
  cell: DossierCell,
  reasons: string[],
  evidence: string,
): string {
  const fieldText =
    slot.field === "overview"
      ? cell.overview
      : slot.field === "shortAnswer"
        ? cell.shortAnswer
        : (cell.paragraphs[slot.index] ?? "");
  return `One sentence of your chapter was refused by the evidence gates.

THE SENTENCE:
${slot.text}

WHY IT WAS REFUSED:
${reasons.join("\n")}

THE FIELD IT SITS IN (keep it in this place in the flow):
${fieldText}

EVIDENCE PACKET (the only source of names, dates and hedges):
${evidence}

Rewrite exactly this one sentence so it fixes the reasons and states only what the packet supports. It must read as this sentence's replacement: same subject, same place in the flow, six to sixty words, exactly one sentence, ending with a full stop. Return only a JSON object with \`text\`.`;
}

/**
 * Generate one chapter's narrative cell. One call writes the cell; each of its
 * sentences is then gated individually and a refused sentence is repaired on
 * its own (up to `repairAttempts` each) with the gate's reasons. A sentence
 * that stays refused — or a cell whose published shape cannot be reached —
 * refuses the chapter (the caller records it; nothing is padded or hand-fixed).
 */
export async function generateDossierChapter(
  spec: DossierSpec,
  evidence: DossierChapterEvidence,
  opts: {
    config: ProviderConfig;
    dispatcher?: ChatDispatcher;
    cellAttempts?: number;
    repairAttempts?: number;
    /** Reasoning effort for the trial model. Default "minimal": at "low" the
     * model over-reasoned the constrained narrative cell past every budget
     * (2048/8192/16384 all returned empty), at "minimal" it ships in ~20s. */
    reasoningEffort?: "minimal" | "low" | "high" | "max";
    maxTokens?: number;
    /** Shared batch ledger (I13): every paid call lands here, including calls
     * made by a chapter that is later refused. */
    account?: DossierAccount;
  },
): Promise<DossierChapterCellResult> {
  const system = chapterSystemPrompt(spec);
  const usage = { promptTokens: 0, completionTokens: 0 };
  let attemptsUsed = 0;
  // Transport retry only (I7's no-accommodation is about gates, not weather):
  // the free trial gateway answers 503/429 under a short batch and the ledger
  // lesson is that an honest gap is rerunnable, but one throttled chapter must
  // not cost the whole run. Gate rejections are never retried here.
  const TRANSPORT = /provider (429|500|502|503|504)|fetch failed|socket|timed? ?out/i;
  const call = async (user: string, maxTokens: number): Promise<string> => {
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const reply = await chatJson(
          { system, user, maxTokens, reasoningEffort: opts.reasoningEffort ?? "minimal" },
          { config: opts.config, dispatcher: opts.dispatcher },
        );
        usage.promptTokens += reply.usage.promptTokens;
        usage.completionTokens += reply.usage.completionTokens;
        attemptsUsed += 1;
        if (opts.account) {
          opts.account.promptTokens += reply.usage.promptTokens;
          opts.account.completionTokens += reply.usage.completionTokens;
          opts.account.attemptsUsed += 1;
        }
        return reply.text;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt === 3 || !TRANSPORT.test(lastError.message)) throw lastError;
        await new Promise((resolve) => setTimeout(resolve, 4000 * attempt));
      }
    }
    throw lastError ?? new Error("unreachable");
  };
  // Cell generation: a shape failure is retried with its reasons (the cell's
  // content is the model's; the repair loop below owns sentences).
  let cell: DossierCell | null = null;
  let feedback: string | null = null;
  for (let attempt = 1; attempt <= (opts.cellAttempts ?? 3); attempt++) {
    const text = await call(
      feedback
        ? `${chapterUserPrompt(evidence.text)}\n\nYour previous answer was refused: ${feedback}\nFix exactly those problems and return the full JSON object again.`
        : chapterUserPrompt(evidence.text),
      // A chapter cell is ~350 words of JSON; the trial model reasons before
      // it writes and can spend many thousands of tokens doing it (2048, 8192
      // and 16384 all came back with the reasoning alone over budget — the
      // SP4 live runs). The budget must carry reasoning + the cell.
      opts.maxTokens ?? 16384,
    );
    try {
      const parsed = CellSchema.parse(extractJson(text));
      cell = {
        overview: formatNegativeYears(parsed.overview.trim()),
        shortAnswer: formatNegativeYears(parsed.shortAnswer.trim()),
        paragraphs: parsed.paragraphs.map((paragraph) => formatNegativeYears(paragraph.trim())),
      };
      const shape = placeChapterShapeReasons(cell);
      if (shape.length > 0) {
        feedback = shape.join("; ");
        cell = null;
        continue;
      }
      break;
    } catch (err) {
      feedback = `the JSON could not be parsed (${err instanceof Error ? err.message : String(err)})`;
    }
  }
  if (!cell) {
    throw new Error(
      `chapter ${evidence.id}: cell refused after ${attemptsUsed} attempt(s) — ${feedback}`,
    );
  }
  // Sentence repair loop: gate every sentence, repair the refused ones. A
  // sentence that restates an earlier one is refused here too — the first
  // occurrence stands, the repetition is rewritten (a duplicate would
  // otherwise only surface at the final assembly check and kill the chapter).
  let sentencesRepaired = 0;
  const refusedSentences = (): Array<{ slot: DossierSentenceSlot; reasons: string[] }> => {
    const seen = new Set<string>();
    const refused: Array<{ slot: DossierSentenceSlot; reasons: string[] }> = [];
    for (const slot of cellSentences(cell as DossierCell)) {
      const reasons = gateDossierSentence(slot.text, evidence.text, spec.moment).reasons;
      if (seen.has(slot.text)) {
        reasons.push(
          "duplicate: this sentence restates an earlier sentence in the chapter — say something else or say it in different words",
        );
      }
      seen.add(slot.text);
      if (reasons.length > 0) refused.push({ slot, reasons });
    }
    return refused;
  };
  for (let round = 0; round < 2; round++) {
    const refused = refusedSentences();
    if (refused.length === 0) break;
    for (const { slot, reasons: initialReasons } of refused) {
      let reasons = initialReasons;
      let repaired = false;
      for (let attempt = 1; attempt <= (opts.repairAttempts ?? 2); attempt++) {
        const text = await call(repairUserPrompt(slot, cell, reasons, evidence.text), 1024);
        try {
          const parsed = z.object({ text: z.string() }).parse(extractJson(text));
          const candidate = formatNegativeYears(parsed.text.trim());
          const gate = gateDossierSentence(candidate, evidence.text, spec.moment);
          const others = cellSentences(cell)
            .filter((entry) => entry.ordinal !== slot.ordinal)
            .map((entry) => entry.text);
          if (gate.ok && !others.includes(candidate)) {
            cell = replaceSentence(cell, slot.ordinal, candidate);
            sentencesRepaired += 1;
            repaired = true;
            break;
          }
          reasons = gate.ok
            ? [
                "duplicate: this sentence restates an earlier sentence in the chapter — say something else or say it in different words",
              ]
            : gate.reasons;
        } catch (err) {
          reasons = [
            `the JSON could not be parsed (${err instanceof Error ? err.message : String(err)})`,
          ];
        }
      }
      if (!repaired) {
        throw new Error(
          `chapter ${evidence.id}: sentence refused after repair — ${slot.text.slice(0, 60)}… (${reasons.join("; ")})`,
        );
      }
    }
  }
  // The repaired cell must still hold the published shape (I2's floors are
  // the cell's own): out of shape after repair refuses the chapter.
  const shape = placeChapterShapeReasons(cell);
  if (shape.length > 0) {
    throw new Error(`chapter ${evidence.id}: cell out of shape after repair — ${shape.join("; ")}`);
  }
  const duplicates = duplicateSentences(cell);
  if (duplicates.length > 0) {
    throw new Error(
      `chapter ${evidence.id}: duplicate sentence in the cell — ${duplicates[0]!.slice(0, 60)}…`,
    );
  }
  // One last full sweep: every sentence must clear its gate on the repaired cell.
  const failures = dossierCellReasons(cell, evidence.text, spec.moment);
  if (failures.length > 0) {
    throw new Error(`chapter ${evidence.id}: repaired cell still refused — ${failures.join("; ")}`);
  }
  return {
    id: evidence.id,
    cell,
    revision: evidence.revision,
    evidenceChecksum: evidence.checksum,
    evidence: evidence.text,
    attemptsUsed,
    sentencesRepaired,
    usage,
  };
}

function duplicateSentences(cell: DossierCell): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const slot of cellSentences(cell)) {
    if (seen.has(slot.text)) duplicates.push(slot.text);
    seen.add(slot.text);
  }
  return duplicates;
}

/**
 * The batch: one place (or a few), one chapter call each, every chapter's
 * refusal recorded honestly in `skipped` — a refused chapter never vanishes
 * from the report and never pads the chapter set. The run file is what the
 * audit grades and `places compile` adopts.
 */
export async function generateDossierRun(
  specs: DossierSpec[],
  cacheRoot: string,
  opts: {
    config: ProviderConfig;
    dispatcher?: ChatDispatcher;
    fetchImpl?: FetchLike;
    cache?: SnapshotCache;
    cellAttempts?: number;
    repairAttempts?: number;
    politenessMs?: number;
    reasoningEffort?: "minimal" | "low" | "high" | "max";
    /** Per-chapter progress for long live runs (a free gateway's batch is
     * minutes long; silence reads as a hang). */
    onProgress?: (message: string) => void;
  },
): Promise<DossierRun> {
  const cache = opts.cache ?? new SnapshotCache(cacheRoot);
  const progress = opts.onProgress ?? (() => {});
  const run: DossierRun = {
    format: "palimpsest-place-dossier-run-v1",
    promptVersion: DOSSIER_PROMPT_VERSION,
    model: opts.config.model,
    generatedAt: new Date().toISOString(),
    cells: [],
    skipped: [],
    usage: { promptTokens: 0, completionTokens: 0 },
    attemptsUsed: 0,
  };
  let pending = 0;
  for (const spec of specs) {
    let evidence: DossierEvidence;
    try {
      evidence = await buildDossierEvidence(spec, cache, opts.fetchImpl);
    } catch (err) {
      for (const id of DOSSIER_CHAPTERS) {
        run.skipped.push({
          slug: spec.slug,
          chapterId: id,
          reason: `evidence: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
      continue;
    }
    for (const skip of evidence.skipped) {
      run.skipped.push({ slug: spec.slug, chapterId: skip.id, reason: skip.reason });
    }
    for (const chapter of evidence.chapters) {
      if (pending > 0) {
        await new Promise((resolve) => setTimeout(resolve, opts.politenessMs ?? 250));
      }
      pending += 1;
      progress(`${spec.slug}:${chapter.id} — writing (${chapter.text.length} chars of evidence)`);
      try {
        const result = await generateDossierChapter(spec, chapter, {
          config: opts.config,
          dispatcher: opts.dispatcher,
          cellAttempts: opts.cellAttempts,
          repairAttempts: opts.repairAttempts,
          reasoningEffort: opts.reasoningEffort,
        });
        progress(
          `${spec.slug}:${chapter.id} — shipped in ${result.attemptsUsed} call(s)` +
            `${result.sentencesRepaired > 0 ? `, ${result.sentencesRepaired} sentence(s) repaired` : ""}`,
        );
        run.cells.push({
          slug: spec.slug,
          qid: spec.qid,
          chapterId: result.id,
          overview: result.cell.overview,
          shortAnswer: result.cell.shortAnswer,
          paragraphs: result.cell.paragraphs,
          revision: result.revision,
          evidenceChecksum: result.evidenceChecksum,
          evidence: result.evidence,
          attemptsUsed: result.attemptsUsed,
          sentencesRepaired: result.sentencesRepaired,
        });
        run.usage.promptTokens += result.usage.promptTokens;
        run.usage.completionTokens += result.usage.completionTokens;
        run.attemptsUsed += result.attemptsUsed;
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        progress(`${spec.slug}:${chapter.id} — skipped (${reason})`);
        run.skipped.push({
          slug: spec.slug,
          chapterId: chapter.id,
          reason,
        });
      }
    }
  }
  return run;
}
