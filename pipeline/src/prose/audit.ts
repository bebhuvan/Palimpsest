// Fusion audit assembly (I8): consumes a lane run output file, re-verifies the
// evidence binding fail-closed (I6 — drift retires the run before anything is
// graded), pairs every gradeable sentence with its evidence, grades a
// deterministic spread sample through the provider with V1's ported rubric
// (buildGradePrompt: the four grade definitions + the strict tie-breaker), and
// reports the tripwire.
import {
  bindEvidence,
  buildGradePrompt,
  type ChatDispatcher,
  chatJson,
  extractJson,
  FusionGradeSchema,
  type FusionReport,
  fusionReport,
  fusionRowsFromCells,
  type ProviderConfig,
  sampleSpread,
} from "@palimpsest/llm";
import type { BlurbRun } from "./blurb";
import type { LaneRunFile } from "./year";

export type { LaneRunFile } from "./year";

export interface AuditArgs {
  config: ProviderConfig;
  dispatcher?: ChatDispatcher;
  sample: number;
}

export interface AuditCell {
  cellId: string;
  text: string;
  evidence: string;
}

/** The provider half of grading: one verdict per row, then the report. */
async function gradeRows(
  rows: ReturnType<typeof fusionRowsFromCells>,
  args: AuditArgs,
): Promise<FusionReport> {
  const graded = [];
  for (const row of rows) {
    const result = await chatJson(
      {
        system:
          "You audit machine-written history sentences. Return only the JSON object requested.",
        user: buildGradePrompt(row.sentence, row.evidence),
        maxTokens: 1024,
        reasoningEffort: "low",
      },
      { config: args.config, dispatcher: args.dispatcher },
    );
    const verdict = FusionGradeSchema.parse(extractJson(result.text));
    graded.push({ ...row, grade: verdict.grade, reason: verdict.reason });
  }
  return fusionReport(graded);
}

/** The year and blurb lanes grade a deterministic spread sample — at those
 * lanes' lede-length cells, a spread measures the batch. */
async function gradeCells(cells: AuditCell[], args: AuditArgs): Promise<FusionReport> {
  return gradeRows(sampleSpread(fusionRowsFromCells(cells), args.sample), args);
}

export async function auditLaneRun(run: LaneRunFile, args: AuditArgs): Promise<FusionReport> {
  if (!Number.isInteger(args.sample) || args.sample < 1) {
    throw new Error(`audit: sample must be a positive integer, got ${args.sample}`);
  }
  // Fail-closed retirement: the evidence bytes must still hash to the checksum
  // the cells were bound to. Drift kills the run, it never grades.
  if (bindEvidence(run.evidence.text) !== run.evidence.checksum) {
    throw new Error(
      `audit: evidence checksum drift — cells bound to ${run.evidence.checksum.slice(0, 12)}…, bytes hash to ${bindEvidence(run.evidence.text).slice(0, 12)}… — retire this run`,
    );
  }
  const cells = [
    { cellId: "lede", text: run.pack.lede.text, evidence: run.evidence.text },
    ...run.pack.throughlines.map((t) => ({
      cellId: t.id,
      text: t.text,
      evidence: run.evidence.text,
    })),
    ...run.pack.register.map((c) => ({
      cellId: c.door,
      text: c.text,
      evidence: run.evidence.text,
    })),
  ];
  return gradeCells(cells, args);
}

/**
 * The blurb-batch audit (I8 over ⑰ runs): every cell carries its own packet;
 * each binding is re-verified fail-closed before anything grades.
 */
export async function auditBlurbRun(run: BlurbRun, args: AuditArgs): Promise<FusionReport> {
  if (!Number.isInteger(args.sample) || args.sample < 1) {
    throw new Error(`audit: sample must be a positive integer, got ${args.sample}`);
  }
  for (const cell of run.cells) {
    if (bindEvidence(cell.evidence) !== cell.evidenceChecksum) {
      throw new Error(`audit: blurb ${cell.door} evidence checksum drift — retire this run (I6)`);
    }
  }
  return gradeCells(
    run.cells.map((cell) => ({ cellId: cell.door, text: cell.text, evidence: cell.evidence })),
    args,
  );
}

/**
 * The place-lede batch audit (I8): sentence cells from the per-sentence run,
 * each re-verifying its evidence binding fail-closed before anything grades.
 * The graded unit is the shipped sentence itself, and EVERY cell grades — the
 * run's shipped universe is the audit's universe, full coverage costs cents at
 * the grader's price, and a spread sample would leave most shipped prose
 * ungraded. (`sample` is accepted for the shared AuditArgs shape and ignored;
 * the report's `sampled` is the full gradeable row count.)
 */
export async function auditPlaceLedeRun(
  run: import("./place").PlaceSentenceRun,
  args: AuditArgs,
): Promise<FusionReport> {
  for (const cell of run.cells) {
    if (bindEvidence(cell.evidence) !== cell.evidenceChecksum) {
      throw new Error(`audit: lede ${cell.slug} evidence checksum drift — retire this run (I6)`);
    }
  }
  return gradeRows(
    fusionRowsFromCells(
      run.cells.map((cell) => ({
        cellId: `${cell.slug}:${cell.rowKind}${cell.rowIndex}`,
        text: cell.text,
        evidence: cell.evidence,
      })),
    ),
    args,
  );
}
