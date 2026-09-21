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

export const DOSSIER_PROMPT_VERSION = "place-dossier-v4";

/** Same provider, same prices as the blurb/lede lanes (verified 2026-09-01). */
export const DOSSIER_PRICE_PER_MTOK = { input: 0.075, output: 0.25 } as const;
export const DOSSIER_LIST_PRICE_PER_MTOK = { input: 0.15, output: 0.5 } as const;

/** The lead, per-chapter section and year-context budgets: bounded packets are
 * the I7 world. SP4's first runs showed the trial model over-reasoning 13.6KB
 * history packets at `reasoning: low` (it writes them at `minimal`), and the
 * SP5 measurement showed the old caps fed 13% of the place article and none of
 * the year — these budgets are the deliberate middle: the whole natural lead,
 * most of a chapter's matched sections, and the moment year at large. */
const DOSSIER_LEAD_CHAR_CAP = 4_000;
const DOSSIER_SECTION_CHAR_CAP = 9_000;
const DOSSIER_YEAR_CHAR_CAP = 4_000;
/** The dated record joins naming this place (SP5): pinned lines the graph
 * actually carries — for Constantinople 16 records, 10 dated. */
const DOSSIER_JOINED_CHAR_CAP = 2_000;

export interface DossierSpec {
  slug: string;
  qid: string;
  name: string;
  moment: number;
  /** The page's vantage point ("the morning of 29 May 1453"), from the sidebar. */
  momentLabel: string;
  wikipediaTitle: string;
  /** The moment year's article ("1453", "429 BC") — the times at large. */
  yearTitle: string;
  /** Compiler-supplied pinned facts (joins, rulers, the constellation's own
   * presence lines) the chapter may restate. */
  pinned: string[];
  /** Dated record joins naming this place, from the release's own records. */
  joined: string[];
}

/** The Wikipedia article title for a moment's year: "1453" or "429 BC"
 * (Wikipedia's BCE convention), never the astronomical negative form. */
export function yearArticleTitle(moment: number): string {
  return moment > 0 ? String(moment) : `${-moment} BC`;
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
  /** The year context block, when the year article could be fetched (SP5). */
  year?: { revision: string; text: string };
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
  year: DossierEvidence["year"],
  joined: string[],
): string | null {
  const patterns = CHAPTER_SECTION_PATTERNS[chapter];
  const matched = sections.filter((section) => {
    if (NON_EVIDENCE_TREES.has(section.ancestors[0]?.toLowerCase() ?? "")) return false;
    const names = [section.heading, ...section.ancestors].map((name) => name.toLowerCase());
    if (!names.some((name) => patterns.some((pattern) => pattern.test(name)))) return false;
    const yearOfSection = headingYear(section.heading);
    return yearOfSection === null || yearOfSection <= spec.moment;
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
    ...(year
      ? [
          `## The year at large: ${spec.yearTitle} (revision ${year.revision}) — context for the times, not this chapter's subject`,
          year.text,
          "",
        ]
      : []),
    "## Pinned facts about this place at this moment (compiler-supplied; these may be restated)",
    ...spec.pinned.map((line) => `- ${line}`),
    ...joined.map((line) => `- ${line}`),
  ].join("\n");
}

/**
 * The chapter-scoped closed packets: the place's pinned article (lead plus the
 * sections whose headings belong to the chapter, post-moment sections
 * dropped, tail-trimmed toward the moment), the moment year's article at
 * large, and the compiler-supplied pinned facts. A chapter with no matched
 * section is honestly absent from the run. The year article is optional: a
 * year without an article (or a fetch failure) leaves the packets without it,
 * recorded in the evidence, never guessed.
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
  // The year at large: the same block in every chapter packet (the times are
  // shared context), capped from the head — the year lead summarizes it.
  let year: DossierEvidence["year"];
  try {
    const yearPin = await fetchLeadRevision(spec.yearTitle, cache, fetchImpl);
    const yearArticle = evidenceFromWikitext(new TextDecoder().decode(yearPin.bytes));
    year = { revision: yearPin.version, text: yearArticle.slice(0, DOSSIER_YEAR_CHAR_CAP) };
  } catch {
    year = undefined; // no year article: the register ships without it, recorded
  }
  // The dated joins, capped by whole lines (a truncated join line would be a
  // half-stated fact).
  const joined: string[] = [];
  let joinedChars = 0;
  for (const line of spec.joined) {
    if (joinedChars + line.length > DOSSIER_JOINED_CHAR_CAP) break;
    joined.push(line);
    joinedChars += line.length;
  }
  const chapters: DossierChapterEvidence[] = [];
  const skipped: DossierEvidence["skipped"] = [];
  for (const id of DOSSIER_CHAPTERS) {
    const text = chapterEvidenceText(spec, id, lead.version, leadText, sections, year, joined);
    if (text === null) {
      skipped.push({ id, reason: "no pinned section belongs to this chapter" });
      continue;
    }
    chapters.push({ id, text, checksum: bindEvidence(text), revision: lead.version });
  }
  return { revision: lead.version, lead: leadText, year, chapters, skipped };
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
    /** The moment the cell was written for — the repair pass re-gates with it. */
    moment: number;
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

const REPAIR_SYSTEM = `You repair one sentence of a machine-written history chapter so it can pass the project's evidence gates. You receive the sentence, the reasons it was refused, the field it sits in, and the closed evidence packet its chapter was written from. Rewrite exactly that one sentence: same subject, same place in the flow, six to sixty words, exactly one sentence ending with a full stop. State only what the packet states; keep the packet's dates, situations, attributions and hedges, and add nothing the packet does not make. Return only a JSON object with \`text\`.`;

function chapterSystemPrompt(spec: DossierSpec): string {
  return `You write one chapter of a place dossier in a reader's history atlas: ${spec.name} at ${spec.moment} (${spec.momentLabel}).

You receive one closed evidence packet: the place's revision-pinned encyclopedia lead, the sections whose subject belongs to your chapter, the moment year at large (context for the times), and pinned facts the compiler supplies. The year at large situates the chapter — this chapter is still this place's story, never a summary of the year. Write only from this packet: every name, number and date you state must be in it; a hedge the packet states (legend, possibly, traditionally, said to) must survive as a hedge, and a fact the packet states flatly stays flat — never add "is said to", "it is said" or any attribution the packet does not make (v1 added them and the audit graded them fused). Never connect two things the packet does not connect; never imply cause, sequence or destiny. Keep the packet's own situation with the fact: when the packet situates something ("in Justinian's age", "under Constantine"), the sentence carries that situation and never turns it into a timeless fact of the moment. An event from another era stays in that era: never attach the Plague of Justinian's toll, or any other dated event's detail, to this moment (v3's crisis chapter did exactly that and the audit graded it fused). A report the packet attributes to a named source or account ("Ibn Battuta wrote", "the chronicle records", "later accounts say") stays attributed in your sentence; never state a source's report as an unattributed fact. Name the subject the packet names; never use a pronoun to hand a fact to a different subject ("it included the library" when the packet says the university did). One sentence carries one fact: no relative clause ("whose …", "which …", "where …") joining facts, no second fact smuggled into a sentence, and no year the packet does not attach to that fact. The page's vantage point is the moment: write the place at that moment; a fact the packet states without a date must not be anchored to the moment year ("In ${spec.moment}, the city is …" is rejected), while events the packet dates are yours to tell. Prefer the specific fact to the general claim.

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
  const chapterSystem = chapterSystemPrompt(spec);
  const usage = { promptTokens: 0, completionTokens: 0 };
  let attemptsUsed = 0;
  // Transport retry only (I7's no-accommodation is about gates, not weather):
  // the free trial gateway answers 503/429 under a short batch and the ledger
  // lesson is that an honest gap is rerunnable, but one throttled chapter must
  // not cost the whole run. Gate rejections are never retried here.
  const TRANSPORT = /provider (429|500|502|503|504)|fetch failed|socket|timed? ?out/i;
  const call = async (user: string, maxTokens: number, system = chapterSystem): Promise<string> => {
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
        const text = await call(
          repairUserPrompt(slot, cell, reasons, evidence.text),
          1024,
          REPAIR_SYSTEM,
        );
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
          moment: spec.moment,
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

// ---- Audit-driven repair (SP5b) ---------------------------------------------

export interface DossierRepairResult {
  run: DossierRun;
  repairedSentences: number;
  /** Chapters dropped because a flagged sentence could not be repaired or the
   * repaired cell left its published shape. Recorded, never hidden. */
  droppedChapters: Array<{ slug: string; chapterId: DossierChapterId; reason: string }>;
  /** Audit rows whose sentence could not be located in the cell (a splitter
   * disagreement): left in place, named here so the next audit sees them. */
  unlocated: Array<{ cellId: string; sentence: string }>;
}

/**
 * The audit-driven repair pass (SP5b): the fusion audit names the exact
 * sentence and reason for every flagged claim; this rewrites each flagged
 * sentence on its own with the audit's reason as feedback, re-gates it
 * mechanically, and writes a NEW run. A chapter whose flagged sentence stays
 * unrepaired — or whose repaired cell leaves the published shape — is dropped
 * from the new run (recorded), so the re-audit grades only shippable prose.
 */
export async function repairDossierRun(
  run: DossierRun,
  report: { verdicts: Array<{ cellId: string; sentence: string; grade: string; reason: string }> },
  opts: {
    config: ProviderConfig;
    dispatcher?: ChatDispatcher;
    repairAttempts?: number;
    reasoningEffort?: "minimal" | "low" | "high" | "max";
    onProgress?: (message: string) => void;
  },
): Promise<DossierRepairResult> {
  const flagged = new Map<string, Map<string, string>>();
  for (const verdict of report.verdicts) {
    if (verdict.grade === "supported") continue;
    const cell = flagged.get(verdict.cellId) ?? new Map<string, string>();
    cell.set(verdict.sentence, verdict.reason);
    flagged.set(verdict.cellId, cell);
  }
  const progress = opts.onProgress ?? (() => {});
  const out: DossierRun = {
    ...run,
    cells: [],
    skipped: [...run.skipped],
    usage: { promptTokens: 0, completionTokens: 0 },
    attemptsUsed: 0,
  };
  let repairedSentences = 0;
  const droppedChapters: DossierRepairResult["droppedChapters"] = [];
  const unlocated: DossierRepairResult["unlocated"] = [];
  const call = async (user: string, maxTokens: number): Promise<string> => {
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const reply = await chatJson(
          {
            system: REPAIR_SYSTEM,
            user,
            maxTokens,
            reasoningEffort: opts.reasoningEffort ?? "minimal",
          },
          { config: opts.config, dispatcher: opts.dispatcher },
        );
        out.usage.promptTokens += reply.usage.promptTokens;
        out.usage.completionTokens += reply.usage.completionTokens;
        out.attemptsUsed += 1;
        return reply.text;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (
          attempt === 3 ||
          !/provider (429|500|502|503|504)|fetch failed|socket|timed? ?out/i.test(lastError.message)
        ) {
          throw lastError;
        }
        await new Promise((resolve) => setTimeout(resolve, 4000 * attempt));
      }
    }
    throw lastError ?? new Error("unreachable");
  };
  for (const cell of run.cells) {
    const cellId = `${cell.slug}:${cell.chapterId}`;
    const flags = flagged.get(cellId);
    if (!flags) {
      out.cells.push(cell);
      continue;
    }
    progress(`${cellId} — repairing ${flags.size} flagged sentence(s)`);
    let dossierCell: DossierCell = {
      overview: cell.overview,
      shortAnswer: cell.shortAnswer,
      paragraphs: cell.paragraphs,
    };
    let dropped: string | null = null;
    let repairedHere = 0;
    for (const [sentence, reason] of flags) {
      const slot = cellSentences(dossierCell).find((entry) => entry.text === sentence);
      if (!slot) {
        unlocated.push({ cellId, sentence });
        continue;
      }
      let reasons = [
        reason,
        "state only what the packet states; keep the packet's dates, situations, attributions and hedges",
      ];
      let fixed = false;
      for (let attempt = 1; attempt <= (opts.repairAttempts ?? 2); attempt++) {
        try {
          const parsed = z
            .object({ text: z.string() })
            .parse(
              extractJson(
                await call(repairUserPrompt(slot, dossierCell, reasons, cell.evidence), 1024),
              ),
            );
          const candidate = formatNegativeYears(parsed.text.trim());
          // The audit's classes (fusion, characterization) are not mechanical,
          // so the flagged sentence can pass gateDossierSentence unchanged: a
          // no-op replacement is not a repair.
          if (candidate === slot.text) {
            reasons = ["the replacement restates the flagged sentence — write it differently"];
            continue;
          }
          const gate = gateDossierSentence(candidate, cell.evidence, cell.moment);
          const others = cellSentences(dossierCell)
            .filter((entry) => entry.ordinal !== slot.ordinal)
            .map((entry) => entry.text);
          if (gate.ok && !others.includes(candidate)) {
            dossierCell = replaceSentence(dossierCell, slot.ordinal, candidate);
            repairedHere += 1;
            fixed = true;
            break;
          }
          reasons = gate.ok ? ["duplicate: say it in different words"] : gate.reasons;
        } catch (err) {
          reasons = [
            `the JSON could not be parsed (${err instanceof Error ? err.message : String(err)})`,
          ];
        }
      }
      if (!fixed) {
        dropped = `sentence refused after audit repair — ${sentence.slice(0, 60)}… (${reasons.join("; ")})`;
        break;
      }
    }
    if (dropped === null) {
      const shape = placeChapterShapeReasons(dossierCell);
      if (shape.length > 0) dropped = `cell out of shape after audit repair — ${shape.join("; ")}`;
      else if (duplicateSentences(dossierCell).length > 0) {
        dropped = `duplicate sentence after audit repair — ${duplicateSentences(dossierCell)[0]!.slice(0, 60)}…`;
      }
    }
    if (dropped !== null) {
      droppedChapters.push({ slug: cell.slug, chapterId: cell.chapterId, reason: dropped });
      out.skipped.push({ slug: cell.slug, chapterId: cell.chapterId, reason: dropped });
      continue;
    }
    repairedSentences += repairedHere;
    out.cells.push({
      ...cell,
      overview: dossierCell.overview,
      shortAnswer: dossierCell.shortAnswer,
      paragraphs: dossierCell.paragraphs,
      sentencesRepaired: cell.sentencesRepaired + repairedHere,
    });
  }
  return { run: out, repairedSentences, droppedChapters, unlocated };
}
