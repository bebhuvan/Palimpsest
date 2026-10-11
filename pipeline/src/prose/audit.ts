// The audit and repair loop (I8): a model other than the writer grades every
// generated sentence, more than 4 fused per 100 halts the batch, and flagged
// sentences are rewritten with the grader's own reason, re-gated and dropped
// when unrepairable. The report measures the writer's first pass, never the
// repair, so a grader that fixes its own complaints cannot hide a bad writer.
import {
  BudgetExhausted,
  buildGradePrompt,
  buildParagraphGradePrompt,
  type ChatClient,
  closedWorldReport,
  EmptyResponse,
  type FusionGrade,
  FusionGradeSchema,
  InvalidOutput,
  ParagraphGradesSchema,
  splitSentences,
  tripwire,
} from "@palimpsest/llm";
import { z } from "zod";

/**
 * The minimal structural input the audit needs: an id and its paragraphs, each
 * written against a set of evidence labels. Structural on purpose, so the
 * writer lane's own drafts type meets it by shape without either importing the
 * other.
 */
export interface AuditUnit {
  id: string;
  paragraphs: { text: string; evidence: string[] }[];
}

/** What the repair loop did with a sentence: kept, rewritten, or dropped. */
type SentenceOutcome = "supported" | "repaired" | "dropped";

/**
 * Why a sentence was dropped without the audit judging it: no grade came back (an outage or a
 * provider's content refusal), or its repair could not run. Flags are left for a later fix,
 * such as a re-grade by another auditor; they are listed by the CLI's `flags` command.
 */
type SentenceFlag = "ungraded" | "repair-lost";

/** One sentence's first-pass grade, the reason it was flagged, and its fate. */
export interface SentenceVerdict {
  unitId: string;
  paragraphIndex: number;
  sentenceIndex: number;
  sentence: string;
  grade: FusionGrade | "ungraded";
  reason: string;
  outcome: SentenceOutcome;
  replacement: string | null;
  flag?: SentenceFlag;
}

export interface AuditResult {
  units: AuditUnit[];
  report: {
    sentences: number;
    supported: number;
    fused: number;
    hedgeDropped: number;
    unsupported: number;
    ungraded: number;
    repaired: number;
    dropped: number;
    /** Flagged sentences dropped because a repair or its re-grade could not run (an outage). */
    repairsLost: number;
    fusedPer100: number;
    halt: boolean;
  };
  verdicts: SentenceVerdict[];
}

interface AuditDeps {
  grader: ChatClient;
  writer: ChatClient;
  evidenceText: (label: string) => string;
}

const GRADE_SYSTEM =
  "You audit machine-written history sentences. Return only the JSON object requested.";
const WRITER_SYSTEM =
  "You rewrite one machine-written history sentence so it stays inside its evidence. Return only the JSON object requested.";
// Generous on purpose: DeepSeek v4 Pro on OpenCode Go spent a 1,024-token budget reasoning and
// returned nothing (measured 2026-09-28). These models are free; the cap only bounds thought.
// A paragraph's verdicts run longer than one sentence's, and 8,000 ran out on 272 sentences.
const GRADE_MAX_TOKENS = 16_000;
// The repair writer reasons before answering; 8,000 ran out four times on Timbuktu.
const REPAIR_MAX_TOKENS = 16_000;
const GRADE_ATTEMPTS = 2;
const DEFAULT_CONCURRENCY = 4;
/** Grading is a short, high-volume call; more than four at once buys little. */
const MAX_CONCURRENCY = 4;

const RepairSchema = z.object({ text: z.string().min(1) });

interface GradeOutcome {
  grade: FusionGrade | "ungraded";
  reason: string;
}

interface SentenceTask {
  unitIndex: number;
  unitId: string;
  paragraphIndex: number;
  sentenceIndex: number;
  sentence: string;
  paragraph: string;
  evidence: string;
}

interface RepairOutcome {
  outcome: "repaired" | "dropped";
  replacement: string | null;
  /** Why the repair failed, carried into the verdict's reason. */
  cause?: string;
  /** The repair could not run (a writer or grader outage), as distinct from a refused rewrite. */
  lost?: boolean;
}

interface SentenceResult {
  task: SentenceTask;
  grade: FusionGrade | "ungraded";
  reason: string;
  /** Dropped because the repair could not run, not because the rewrite was refused. */
  lost?: boolean;
  outcome: SentenceOutcome;
  replacement: string | null;
}

/**
 * Grade every sentence, then repair the non-supported ones and rebuild the
 * units from the surviving sentences. The grader and writer must be different
 * models: a model cannot audit its own prose.
 */
export async function auditAndRepair(
  deps: AuditDeps,
  units: AuditUnit[],
  options?: { concurrency?: number },
): Promise<AuditResult> {
  assertDistinctModels(deps.grader, deps.writer);
  const concurrency = resolveConcurrency(options);
  const tasks = buildTasks(units, deps.evidenceText);
  const paragraphs = paragraphTasks(tasks);
  const graded = await mapWithConcurrency(paragraphs, concurrency, (group) =>
    gradeParagraph(deps.grader, group),
  );
  const grades = graded.flat();
  const results = await applyRepairs(tasks, grades, deps, concurrency);
  return {
    units: rebuildUnits(units, results),
    report: summarize(results),
    verdicts: results.map(toVerdict),
  };
}

function assertDistinctModels(grader: ChatClient, writer: ChatClient): void {
  if (grader.model === undefined || writer.model === undefined) {
    throw new Error("audit needs each client to report its model id");
  }
  if (grader.model === writer.model) {
    throw new Error(
      `audit grader and writer must be different models, both report "${grader.model}"`,
    );
  }
}

function resolveConcurrency(options?: { concurrency?: number }): number {
  const requested = options?.concurrency ?? DEFAULT_CONCURRENCY;
  if (!Number.isFinite(requested)) return DEFAULT_CONCURRENCY;
  return Math.min(Math.max(Math.floor(requested), 1), MAX_CONCURRENCY);
}

/** Flatten the units into gradeable sentences, each paired with its paragraph and evidence. */
function buildTasks(units: AuditUnit[], evidenceText: (label: string) => string): SentenceTask[] {
  const tasks: SentenceTask[] = [];
  units.forEach((unit, unitIndex) => {
    unit.paragraphs.forEach((paragraph, paragraphIndex) => {
      const evidence = paragraph.evidence
        .map((label) => {
          const text = evidenceText(label);
          // Grading against empty evidence would erase true prose; a missing label is a bug.
          if (text.trim() === "")
            throw new Error(`unit ${unit.id} cites evidence "${label}" with no text`);
          return text;
        })
        .join("\n\n");
      splitSentences(paragraph.text).forEach((sentence, sentenceIndex) => {
        tasks.push({
          unitIndex,
          unitId: unit.id,
          paragraphIndex,
          sentenceIndex,
          sentence,
          paragraph: paragraph.text,
          evidence,
        });
      });
    });
  });
  return tasks;
}

/** Tasks in order, split where the paragraph changes; buildTasks emits a paragraph's together. */
function paragraphTasks(tasks: SentenceTask[]): SentenceTask[][] {
  const groups: SentenceTask[][] = [];
  for (const task of tasks) {
    const last = groups[groups.length - 1];
    const head = last?.[0];
    if (
      last !== undefined &&
      head !== undefined &&
      head.unitIndex === task.unitIndex &&
      head.paragraphIndex === task.paragraphIndex
    ) {
      last.push(task);
    } else {
      groups.push([task]);
    }
  }
  return groups;
}

/**
 * A paragraph's sentences graded in one call. A reply that does not give exactly one verdict
 * per sentence, in order, is retried once; then the paragraph falls back to one call per
 * sentence, so a malformed reply costs tokens, never a sentence's grade.
 */
async function gradeParagraph(grader: ChatClient, group: SentenceTask[]): Promise<GradeOutcome[]> {
  const first = group[0];
  if (first === undefined) return [];
  if (group.length === 1) {
    return [await gradeSentence(grader, first.sentence, first.evidence, first.paragraph)];
  }
  const sentences = group.map((task) => task.sentence);
  for (let attempt = 0; attempt < GRADE_ATTEMPTS; attempt++) {
    try {
      const outcome = await grader.chatJson({
        system: GRADE_SYSTEM,
        user: buildParagraphGradePrompt(sentences, first.evidence),
        maxTokens: GRADE_MAX_TOKENS,
        reasoningEffort: "low",
        schema: ParagraphGradesSchema,
      });
      const grades = outcome.value.grades;
      const aligned =
        grades.length === group.length &&
        grades.every((entry, index) => entry.sentence === index + 1);
      if (aligned) return grades.map((entry) => ({ grade: entry.grade, reason: entry.reason }));
    } catch {
      // A failed or malformed paragraph call is retried, then graded sentence by sentence.
    }
  }
  const fallback: GradeOutcome[] = [];
  for (const task of group) {
    fallback.push(await gradeSentence(grader, task.sentence, task.evidence, task.paragraph));
  }
  return fallback;
}

/** One sentence, graded twice before it is declared ungraded with the cause. */
async function gradeSentence(
  grader: ChatClient,
  sentence: string,
  evidence: string,
  paragraph: string,
): Promise<GradeOutcome> {
  let cause = "unknown error";
  for (let attempt = 0; attempt < GRADE_ATTEMPTS; attempt++) {
    try {
      const outcome = await grader.chatJson({
        system: GRADE_SYSTEM,
        user: buildGradePrompt(sentence, evidence, paragraph),
        maxTokens: GRADE_MAX_TOKENS,
        reasoningEffort: "low",
        schema: FusionGradeSchema,
      });
      return { grade: outcome.value.grade, reason: outcome.value.reason };
    } catch (error) {
      cause = error instanceof Error ? error.message : String(error);
    }
  }
  return { grade: "ungraded", reason: `grader failed twice (${cause})` };
}

/** Repair every non-supported sentence, then fold the outcomes back onto the tasks. */
async function applyRepairs(
  tasks: SentenceTask[],
  grades: GradeOutcome[],
  deps: AuditDeps,
  concurrency: number,
): Promise<SentenceResult[]> {
  const repairs: { task: SentenceTask; grade: FusionGrade; reason: string }[] = [];
  tasks.forEach((task, index) => {
    const grade = grades[index];
    if (grade === undefined || grade.grade === "supported" || grade.grade === "ungraded") return;
    repairs.push({ task, grade: grade.grade, reason: grade.reason });
  });
  const outcomes = await mapWithConcurrency(repairs, concurrency, (repair) =>
    repairSentence(deps.writer, deps.grader, {
      sentence: repair.task.sentence,
      paragraph: repair.task.paragraph,
      evidence: repair.task.evidence,
      grade: repair.grade,
      reason: repair.reason,
    }),
  );
  const byTask = new Map<SentenceTask, RepairOutcome>();
  repairs.forEach((repair, index) => {
    const outcome = outcomes[index];
    if (outcome !== undefined) byTask.set(repair.task, outcome);
  });
  return tasks.map((task, index) => {
    const grade = grades[index] ?? { grade: "ungraded" as const, reason: "missing grade" };
    if (grade.grade === "supported") {
      return {
        task,
        grade: grade.grade,
        reason: grade.reason,
        outcome: "supported",
        replacement: null,
      };
    }
    const outcome = byTask.get(task);
    if (outcome?.outcome === "repaired") {
      return {
        task,
        grade: grade.grade,
        reason: grade.reason,
        outcome: "repaired",
        replacement: outcome.replacement,
      };
    }
    const cause = outcome?.cause;
    return {
      task,
      grade: grade.grade,
      reason: cause === undefined ? grade.reason : `${grade.reason} (${cause})`,
      outcome: "dropped",
      replacement: null,
      ...(outcome?.lost === true ? { lost: true } : {}),
    };
  });
}

interface RepairInput {
  sentence: string;
  paragraph: string;
  evidence: string;
  grade: FusionGrade;
  reason: string;
}

/**
 * Rewrite one flagged sentence. A replacement is refused when it repeats the
 * original, leaves the closed world, or is still not supported when re-graded.
 */
async function repairSentence(
  writer: ChatClient,
  grader: ChatClient,
  input: RepairInput,
): Promise<RepairOutcome> {
  let replacement: string;
  try {
    const outcome = await writer.chatJson({
      system: WRITER_SYSTEM,
      user: buildRepairPrompt(input),
      maxTokens: REPAIR_MAX_TOKENS,
      schema: RepairSchema,
    });
    replacement = outcome.value.text.trim();
  } catch (error) {
    // A reply the writer got wrong is a refused rewrite; anything else is an outage. Either
    // way the cause travels into the verdict's reason.
    const message = error instanceof Error ? error.message : String(error);
    const refused =
      error instanceof InvalidOutput ||
      error instanceof EmptyResponse ||
      error instanceof BudgetExhausted;
    return {
      outcome: "dropped",
      replacement: null,
      cause: `repair failed: ${message}`,
      ...(refused ? {} : { lost: true }),
    };
  }
  if (replacement === "" || replacement === input.sentence.trim()) {
    return { outcome: "dropped", replacement: null };
  }
  const finding = closedWorldReport(replacement, input.evidence);
  if (
    finding.unsupportedNames.length > 0 ||
    finding.unsupportedNumbers.length > 0 ||
    finding.longerThanSource
  ) {
    return { outcome: "dropped", replacement: null };
  }
  const repaired = input.paragraph.replace(input.sentence, replacement);
  const regrade = await gradeSentence(grader, replacement, input.evidence, repaired);
  // A re-grade the grader could not give is an outage, not a refused rewrite.
  if (regrade.grade === "ungraded") {
    return {
      outcome: "dropped",
      replacement: null,
      cause: `re-grade failed: ${regrade.reason}`,
      lost: true,
    };
  }
  if (regrade.grade !== "supported") return { outcome: "dropped", replacement: null };
  return { outcome: "repaired", replacement };
}

function buildRepairPrompt(input: RepairInput): string {
  return `An independent auditor flagged one sentence of machine-written history. Rewrite that sentence so a strict reader finds every claim and connection fully stated by the evidence, then return it.

AUDITOR'S GRADE: ${input.grade}
AUDITOR'S REASON: ${input.reason}

THE SENTENCE:
${input.sentence}

ITS PARAGRAPH (context only, do not rewrite the rest):
${input.paragraph}

THE ONLY EVIDENCE YOU MAY USE:
${input.evidence}

Rules: keep every name, number and qualification inside the evidence; do not add a connection, cause, sequence or attribution the evidence does not make; do not return the sentence unchanged; return only JSON {"text": "<the rewritten sentence>"}.`;
}

/** Rebuild each paragraph from its surviving sentences, in order. */
function rebuildUnits(units: AuditUnit[], results: SentenceResult[]): AuditUnit[] {
  const byParagraph = groupByParagraph(results);
  return units.map((unit, unitIndex) => {
    const paragraphs: { text: string; evidence: string[] }[] = [];
    unit.paragraphs.forEach((paragraph, paragraphIndex) => {
      const kept = (byParagraph.get(`${unitIndex}:${paragraphIndex}`) ?? [])
        .slice()
        .sort((a, b) => a.task.sentenceIndex - b.task.sentenceIndex);
      const surviving = kept.filter((result) => result.outcome !== "dropped");
      if (surviving.length === 0) return;
      const unchanged =
        surviving.length === kept.length &&
        surviving.every((result) => result.outcome === "supported");
      paragraphs.push({
        text: unchanged ? paragraph.text : surviving.map(replacementOrOriginal).join(" "),
        evidence: paragraph.evidence,
      });
    });
    return { id: unit.id, paragraphs };
  });
}

function groupByParagraph(results: SentenceResult[]): Map<string, SentenceResult[]> {
  const byParagraph = new Map<string, SentenceResult[]>();
  for (const result of results) {
    const key = `${result.task.unitIndex}:${result.task.paragraphIndex}`;
    const list = byParagraph.get(key);
    if (list === undefined) byParagraph.set(key, [result]);
    else list.push(result);
  }
  return byParagraph;
}

function replacementOrOriginal(result: SentenceResult): string {
  return result.outcome === "repaired" && result.replacement !== null
    ? result.replacement
    : result.task.sentence;
}

function summarize(results: SentenceResult[]): AuditResult["report"] {
  const counts = { supported: 0, fused: 0, hedgeDropped: 0, unsupported: 0, ungraded: 0 };
  const countKey = {
    supported: "supported",
    fused: "fused",
    hedge_dropped: "hedgeDropped",
    unsupported: "unsupported",
    ungraded: "ungraded",
  } as const;
  for (const result of results) counts[countKey[result.grade]]++;
  const repaired = results.filter((result) => result.outcome === "repaired").length;
  const dropped = results.filter((result) => result.outcome === "dropped").length;
  const repairsLost = results.filter((result) => result.lost === true).length;
  const graded = counts.supported + counts.fused + counts.hedgeDropped + counts.unsupported;
  const measured = tripwire(counts.fused, graded);
  // Nothing graded is no measurement at all: the batch halts rather than passing unexamined.
  const halt = measured.halt || (results.length > 0 && graded === 0);
  const { fusedPer100 } = measured;
  return {
    sentences: results.length,
    ...counts,
    repaired,
    dropped,
    repairsLost,
    fusedPer100,
    halt,
  };
}

/**
 * More than this share lost means a model was down, not that the prose failed: an exhausted
 * account returned HTTP 402 for 663 of 905 grades, and a withdrawn writer lost all 82 of
 * 1543's repairs while touching only 13% of its sentences.
 */
const MAX_LOST_SHARE = 0.2;
// A unit with a handful of flagged sentences must not stop on one flaky call.
const MIN_LOST_REPAIRS = 2;

/**
 * Whether the audit was gutted by an outage of either model, measured both over the
 * sentences (grades and repairs lost) and over the flagged sentences, so a broken repair
 * route stops the run even when few sentences needed repair.
 */
export function auditOutage(report: AuditResult["report"]): boolean {
  const lost = report.ungraded + report.repairsLost;
  const flagged = report.fused + report.hedgeDropped + report.unsupported;
  return (
    lost > report.sentences * MAX_LOST_SHARE ||
    report.repairsLost > Math.max(MIN_LOST_REPAIRS, flagged * MAX_LOST_SHARE)
  );
}

function toVerdict(result: SentenceResult): SentenceVerdict {
  return {
    unitId: result.task.unitId,
    paragraphIndex: result.task.paragraphIndex,
    sentenceIndex: result.task.sentenceIndex,
    sentence: result.task.sentence,
    grade: result.grade,
    reason: result.reason,
    outcome: result.outcome,
    replacement: result.replacement,
    ...(result.grade === "ungraded" ? { flag: "ungraded" as const } : {}),
    ...(result.lost === true ? { flag: "repair-lost" as const } : {}),
  };
}

/** Run `fn` over `items` with at most `limit` in flight, preserving order. */
async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      const index = cursor++;
      if (index >= items.length) return;
      const item = items[index];
      if (item === undefined) continue;
      results[index] = await fn(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
