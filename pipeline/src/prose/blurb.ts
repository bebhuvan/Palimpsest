// The record blurb lane (P2 ⑰, BUILD_PLAN §6 "next tier LLM cells"): one
// standing line per entity record, written from a closed packet — the
// entity's fresh-pinned Wikipedia lead plus the compiler-supplied labels —
// under the same I7 gates as the year lane (closed world, hedge preservation,
// fusion scan, word bounds). Rejections retry with feedback; a cell the gates
// never pass is SKIPPED, never accommodated, and its retries still bill to
// the batch — I13 measures cost per SHIPPED cell over the whole batch's
// tokens. The batch's output is a run file (data/prose/, gitignored): cells
// carry their evidence bytes + checksum + revision so the audit re-verifies
// the binding fail-closed (I6). Nothing here ships to the release yet.

import {
  bindEvidence,
  type ChatDispatcher,
  chatJson,
  extractJson,
  fusionReasons,
  gateBlurb,
  generateValidated,
  LaneRejected,
  type ProviderConfig,
} from "@palimpsest/llm";
import { z } from "zod";
import { SnapshotCache } from "../cache";
import { type FetchLike, fetchLeadRevision } from "../sources/wikipedia";
import { evidenceFromWikitext } from "./wikitext";

export const BLURB_PROMPT_VERSION = "blurb-prose-v2";

// Z.ai GLM-5.3-Flash pricing, verified 2026-09-01 against
// docs.z.ai/guides/overview/pricing: promo $0.075/1M input, $0.25/1M output
// (50% off list $0.15/$0.50; promo ends 2026-09-09 24:00 UTC+8). I13: the
// measured number is recorded against THESE prices and this date.
export const BLURB_PRICE_PER_MTOK = { input: 0.075, output: 0.25 } as const;
export const BLURB_LIST_PRICE_PER_MTOK = { input: 0.15, output: 0.5 } as const;

export interface BlurbSpec {
  door: string;
  name: string;
  kind: string;
  when?: string;
  wikipediaTitle: string;
}

export interface BlurbEvidence {
  text: string;
  checksum: string;
  revision: string;
}

/** The packet ceiling: a lead beyond this is truncated deterministically. */
const LEAD_CHAR_CAP = 12_000;

/**
 * The closed packet for one record's blurb: the lead section only (article
 * body never enters), normalized, capped, plus the compiler-supplied labels
 * the model may reuse without closed-world punishment. Fail-closed: a lead
 * that cannot be fetched and pinned stops the cell.
 */
export async function buildBlurbEvidence(
  spec: BlurbSpec,
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<BlurbEvidence> {
  const lead = await fetchLeadRevision(spec.wikipediaTitle, cache, fetchImpl);
  const wikitext = new TextDecoder().decode(lead.bytes);
  // Strip templates FIRST: a heading-like line inside an infobox must not
  // truncate the packet. Heading markers survive the normalizer as text.
  const article = evidenceFromWikitext(wikitext);
  const firstHeading = article.search(/^==/m);
  const normalized = (firstHeading === -1 ? article : article.slice(0, firstHeading)).slice(
    0,
    LEAD_CHAR_CAP,
  );
  const text = [
    `## Wikipedia lead: ${spec.wikipediaTitle} (revision ${lead.version})`,
    normalized,
    "",
    "## Editorial structure (compiler-supplied labels)",
    `- record: ${spec.name} [${spec.door}], kind ${spec.kind}${spec.when ? `, ${spec.when}` : ""}`,
  ].join("\n");
  return { text, checksum: bindEvidence(text), revision: lead.version };
}

function systemPrompt(): string {
  return `You write one standing line for a record in a reader's history atlas.

You receive one closed evidence packet: the record's revision-pinned encyclopedia lead. Write only from this packet. Every name, number and date you state must be in it. One record's facts only — never connect the record to anything the packet does not connect it to, and never imply cause, sequence or destiny. Make the record itself the subject of your sentence; never let a place, date or parenthetical stand in for it. Keep every fact attached to exactly the subject and the moment the packet attaches it to: never move a number, prize, office or event from one subject to another, never widen or narrow who did what, never compress a list into a count, and never state a limit the packet sets (for part of a reign, at the close of a war) as if it held throughout. State one of the packet's claims per clause; do not stack two of its claims into one sentence with a connective the packet does not use. Where the packet hedges or qualifies, your line keeps a hedge of its own; never state a contested detail flatly. Prefer the specific fact to the general claim. Do not judge importance, never call anything pivotal or a turning point.

Write plainly, in the voice of a good encyclopedia entry written for a curious adult: concrete, no flourish. Write for a reader of the finished page: never mention the packet, the sources, or this task. No headings, citations, URLs or Markdown.

Hard limits, checked mechanically after you answer: 10 to 45 words; every name and number must exist in the evidence packet; output may not exceed its evidence; the hedge rules above. A rejected answer is retried with its rejection reasons — fix those exactly. Return only the JSON object described in the request.`;
}

function userPrompt(spec: BlurbSpec, evidence: BlurbEvidence): string {
  return `RECORD: ${spec.name} [${spec.door}]${spec.when ? ` (${spec.when})` : ""}

EVIDENCE PACKET (the only source of facts):
${evidence.text}

Return only a JSON object with:
- \`text\`: 10 to 45 words — the record's standing line, written from the packet.`;
}

const OutputSchema = z.object({ text: z.string() });

export interface BlurbCell {
  door: string;
  text: string;
  revision: string;
  evidenceChecksum: string;
  /** The exact packet bytes the cell was gated against (audit re-binds, I6). */
  evidence: string;
  attemptsUsed: number;
}

export interface BlurbRun {
  format: "palimpsest-blurb-run-v1";
  promptVersion: string;
  model: string;
  generatedAt: string;
  cells: BlurbCell[];
  skipped: Array<{ door: string; reason: string }>;
  usage: { promptTokens: number; completionTokens: number };
  attemptsUsed: number;
}

export interface BlurbCost {
  totalUsd: number;
  perShippedCellUsd: number | null;
  /** What the same tokens cost at list price once the promo lapses. */
  listTotalUsd: number;
}

/** I13: the whole batch's bill — retries and skipped cells included. */
export function blurbCostUsd(run: Pick<BlurbRun, "cells" | "usage">): BlurbCost {
  const usd = (price: { input: number; output: number }) =>
    (run.usage.promptTokens * price.input + run.usage.completionTokens * price.output) / 1e6;
  const totalUsd = usd(BLURB_PRICE_PER_MTOK);
  return {
    totalUsd,
    perShippedCellUsd: run.cells.length > 0 ? totalUsd / run.cells.length : null,
    listTotalUsd: usd(BLURB_LIST_PRICE_PER_MTOK),
  };
}

export async function generateBlurbBatch(
  specs: BlurbSpec[],
  cacheRoot: string,
  opts: {
    config: ProviderConfig;
    dispatcher?: ChatDispatcher;
    fetchImpl?: FetchLike;
    cache?: SnapshotCache;
    attempts?: number;
    /** Pause between entities — the lane is a guest of Wikipedia's API. */
    politenessMs?: number;
    /** Per-cell progress for 100-minute batches (the summary prints last). */
    progress?: (line: string) => void;
  },
): Promise<BlurbRun> {
  const cache = opts.cache ?? new SnapshotCache(cacheRoot);
  const attemptsPerCell = opts.attempts ?? 3;
  const system = systemPrompt();
  const run: BlurbRun = {
    format: "palimpsest-blurb-run-v1",
    promptVersion: BLURB_PROMPT_VERSION,
    model: opts.config.model,
    generatedAt: new Date().toISOString(),
    cells: [],
    skipped: [],
    usage: { promptTokens: 0, completionTokens: 0 },
    attemptsUsed: 0,
  };

  for (const [index, spec] of specs.entries()) {
    if (index > 0) {
      await new Promise((resolve) => setTimeout(resolve, opts.politenessMs ?? 250));
    }
    let evidence: BlurbEvidence;
    try {
      evidence = await buildBlurbEvidence(spec, cache, opts.fetchImpl);
    } catch (err) {
      run.skipped.push({
        door: spec.door,
        reason: `evidence: ${err instanceof Error ? err.message : String(err)}`,
      });
      opts.progress?.(`[${index + 1}/${specs.length}] ${spec.door} skipped (evidence)`);
      continue;
    }
    const user = userPrompt(spec, evidence);
    try {
      const result = await generateValidated({
        attempts: attemptsPerCell,
        call: async (feedback) => {
          const reply = await chatJson(
            {
              system,
              user: feedback ? `${user}\n\n${feedback}` : user,
              // GLM-5.3-family reasons by default and will exhaust a small
              // budget before writing content: cap effort, give JSON room.
              maxTokens: 2048,
              reasoningEffort: "low",
            },
            { config: opts.config, dispatcher: opts.dispatcher },
          );
          run.usage.promptTokens += reply.usage.promptTokens;
          run.usage.completionTokens += reply.usage.completionTokens;
          run.model = reply.model;
          return reply.text;
        },
        parse: (text) => OutputSchema.parse(extractJson(text)),
        validate: (output) => {
          const gate = gateBlurb(output.text, evidence.text, evidence.checksum);
          return [...gate.reasons, ...fusionReasons(output.text)];
        },
      });
      run.attemptsUsed += result.attemptsUsed;
      run.cells.push({
        door: spec.door,
        text: result.value.text,
        revision: evidence.revision,
        evidenceChecksum: evidence.checksum,
        evidence: evidence.text,
        attemptsUsed: result.attemptsUsed,
      });
      opts.progress?.(`[${index + 1}/${specs.length}] ${spec.door} shipped`);
    } catch (err) {
      run.attemptsUsed += err instanceof LaneRejected ? err.attemptsUsed : 0;
      run.skipped.push({
        door: spec.door,
        reason: err instanceof Error ? err.message : String(err),
      });
      opts.progress?.(`[${index + 1}/${specs.length}] ${spec.door} skipped (gates)`);
    }
  }
  return run;
}
