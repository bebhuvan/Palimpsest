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
import type { LaneRunFile } from "./year";

export type { LaneRunFile } from "./year";

export interface AuditArgs {
  config: ProviderConfig;
  dispatcher?: ChatDispatcher;
  sample: number;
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
  const sampledRows = sampleSpread(fusionRowsFromCells(cells), args.sample);
  const graded = [];
  for (const row of sampledRows) {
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
