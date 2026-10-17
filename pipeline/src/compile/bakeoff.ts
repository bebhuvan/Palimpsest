// Writer bake-off (BUILD_PLAN §6.6, §8; I8, I13): run several writers over one saved packet
// and grade them all with the same auditor, so the comparison is about the writer and nothing
// else. It reuses the lane's own write and audit steps and never compiles or publishes.
import type { DossierUnit } from "@palimpsest/contracts";
import { type ChatClient, type MeterTotals, meter, wordCount } from "@palimpsest/llm";
import { type AuditResult, type DraftParagraph, type Drafts, writeDrafts } from "../prose";
import type { HttpClient } from "../sources";
import type { Vault } from "../vault";
import { audit, type DraftCheckpoint, removeMechanismSentences } from "./run";

/** What one writer produced on a fixed packet, audited by the one fixed grader. */
export interface BakeoffResult {
  /** Route-qualified writer id. */
  writer: string;
  grader: string;
  unit: DossierUnit;
  /** Mechanism sentences removed before the audit. */
  removed: number;
  audit: AuditResult["report"];
  /** Verdicts whose grade is not "supported", with reason and fate. */
  flagged: AuditResult["verdicts"];
  /** Words after the audit: narrative is In view plus chapters, register is the notes. */
  words: { narrative: number; register: number };
  wallMs: { write: number; audit: number };
  usage: { writer: MeterTotals; grader: MeterTotals };
  /** The audited drafts, for reading beside the numbers. */
  drafts: Drafts;
}

interface BakeoffDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
  writer: ChatClient;
  grader: ChatClient;
  languages: string[];
  log: (line: string) => void;
}

/**
 * Write the checkpoint's plan with the writer, then grade and repair that prose with the grader.
 * The packet (harvest and scout) stays fixed, so only the writer varies. An outage throws from
 * the audit, as it would in a real run; the bake-off never fakes a writer.
 */
export async function runBakeoff(
  deps: BakeoffDeps,
  unit: DossierUnit,
  checkpoint: DraftCheckpoint,
): Promise<BakeoffResult> {
  const writerModel = deps.writer.model;
  const graderModel = deps.grader.model;
  if (writerModel === undefined || graderModel === undefined) {
    throw new Error("the bake-off needs each client to report its model id");
  }
  if (writerModel === graderModel) {
    throw new Error(`a model cannot grade its own drafts: both report "${writerModel}"`);
  }
  const writerMeter = meter(deps.writer);
  const graderMeter = meter(deps.grader);
  const base = { vault: deps.vault, http: deps.http, today: deps.today };

  const writeStart = performance.now();
  const drafts = await writeDrafts(
    { ...base, client: writerMeter.client },
    unit,
    checkpoint.plan,
    deps.languages,
  );
  const writeMs = performance.now() - writeStart;
  // The same step a real run applies before the audit, so the numbers match a run's.
  const removed = removeMechanismSentences(drafts);

  const auditStart = performance.now();
  const audited = await audit(
    { grader: graderMeter.client, writer: writerMeter.client, log: deps.log },
    base,
    drafts,
  );
  const auditMs = performance.now() - auditStart;

  return {
    writer: writerModel,
    grader: graderModel,
    unit,
    removed,
    audit: audited.report,
    flagged: audited.verdicts.filter((verdict) => verdict.grade !== "supported"),
    words: {
      narrative:
        words(drafts.inView) +
        drafts.chapters.reduce((total, chapter) => total + words(chapter.paragraphs), 0),
      register: drafts.register.reduce((total, note) => total + words(note.paragraphs), 0),
    },
    wallMs: { write: writeMs, audit: auditMs },
    usage: { writer: writerMeter.totals(), grader: graderMeter.totals() },
    drafts,
  };
}

/** One flat row of a comparison table: the audit's numbers plus the economics (I13). */
export function bakeoffRow(result: BakeoffResult): Record<string, string | number> {
  return {
    writer: result.writer,
    sentences: result.audit.sentences,
    fusedPer100: Number(result.audit.fusedPer100.toFixed(1)),
    unsupported: result.audit.unsupported,
    hedgeDropped: result.audit.hedgeDropped,
    repaired: result.audit.repaired,
    dropped: result.audit.dropped,
    repairsLost: result.audit.repairsLost,
    ungraded: result.audit.ungraded,
    narrativeWords: result.words.narrative,
    registerWords: result.words.register,
    writeMin: Number((result.wallMs.write / 60_000).toFixed(1)),
    auditMin: Number((result.wallMs.audit / 60_000).toFixed(1)),
    writerTokens: result.usage.writer.promptTokens + result.usage.writer.completionTokens,
    writerCalls: result.usage.writer.calls,
    writerFailures: result.usage.writer.failures,
  };
}

function words(paragraphs: readonly DraftParagraph[]): number {
  return paragraphs.reduce((total, paragraph) => total + wordCount(paragraph.text), 0);
}
