// The place-briefing lede lane (P3 ship pass, owner-delegated 2026-09-04):
// one I2 lede per seated briefing place, written from a closed packet — the
// place's fresh-pinned Wikipedia lead plus the compiler-supplied evidence
// labels (doored people, pinned conflict windows) — under the I7 gates
// (closed world, hedge preservation, fusion scan, the 150-word I2 floor).
// Rejections retry with feedback; a cell the gates never pass is SKIPPED,
// never accommodated, and its retries still bill to the batch. Run files live
// in data/prose/ (gitignored); `places compile` consumes them fail-closed and
// the fusion audit re-verifies the evidence binding (I6).

import {
  bindEvidence,
  type ChatDispatcher,
  chatJson,
  extractJson,
  fusionReasons,
  gatePlaceLede,
  generateValidated,
  LaneRejected,
  type ProviderConfig,
} from "@palimpsest/llm";
import { z } from "zod";
import { SnapshotCache } from "../cache";
import { type FetchLike, fetchLeadRevision } from "../sources/wikipedia";
import { evidenceFromWikitext } from "./wikitext";

export const PLACE_LEDE_PROMPT_VERSION = "place-lede-prose-v1";

/** Same provider, same prices as the blurb lane (verified 2026-09-01). */
export const PLACE_LEDE_PRICE_PER_MTOK = { input: 0.075, output: 0.25 } as const;
export const PLACE_LEDE_LIST_PRICE_PER_MTOK = { input: 0.15, output: 0.5 } as const;

export interface PlaceLedeSpec {
  slug: string;
  qid: string;
  name: string;
  moment: number;
  wikipediaTitle: string;
  /** Doored people the lede may name as subjects (the constellation). */
  people: Array<{ name: string; door: string; dates?: string }>;
  /** Pinned conflict windows the lede may reuse. */
  conflicts: Array<{ name: string; window: string }>;
}

export interface PlaceLedeEvidence {
  text: string;
  checksum: string;
  revision: string;
}

const LEAD_CHAR_CAP = 12_000;

export async function buildPlaceLedeEvidence(
  spec: PlaceLedeSpec,
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<PlaceLedeEvidence> {
  const lead = await fetchLeadRevision(spec.wikipediaTitle, cache, fetchImpl);
  const wikitext = new TextDecoder().decode(lead.bytes);
  const article = evidenceFromWikitext(wikitext);
  const firstHeading = article.search(/^==/m);
  const normalized = (firstHeading === -1 ? article : article.slice(0, firstHeading)).slice(
    0,
    LEAD_CHAR_CAP,
  );
  const structure = [
    `## Compiler-supplied evidence (labels the lede may reuse; doored people are candidate subjects)`,
    ...spec.people.map((p) => `- ${p.name} [${p.door}]${p.dates ? ` — ${p.dates}` : ""}`),
    ...spec.conflicts.map((c) => `- conflict: ${c.name} (${c.window})`),
  ].join("\n");
  const text = [
    `## Wikipedia lead: ${spec.wikipediaTitle} (revision ${lead.version})`,
    normalized,
    "",
    structure,
  ].join("\n");
  return { text, checksum: bindEvidence(text), revision: lead.version };
}

function systemPrompt(): string {
  return `You write the opening lede for a place's moment page in a reader's history atlas: the place at one specific year, when its recorded story peaks.

You receive one closed evidence packet: the place's revision-pinned encyclopedia lead, plus compiler-supplied labels for people and conflicts. Write only from this packet. Every name, number and date you state must be in it. This place's story only — never connect it to anything the packet does not connect, and never imply cause, sequence or destiny. Where the packet hedges or qualifies, keep a hedge of your own; never state a contested detail flatly. Prefer the specific fact to the general claim. Do not judge importance; never call anything pivotal, crucial or a turning point.

Write plainly, in the voice of a good encyclopedia written for a curious adult: concrete, grounded in the place and the year, no flourish. Name two to four of the listed people as subjects of what happened here. Write for the reader of the finished page: never mention the packet, the sources, or this task. No headings, citations, URLs or Markdown.

Hard limits, checked mechanically after you answer: 150 to 260 words; every name and number must exist in the evidence packet; output may not exceed its evidence; the hedge rules above. A rejected answer is retried with its rejection reasons — fix those exactly. Return only the JSON object described in the request.`;
}

function userPrompt(spec: PlaceLedeSpec, evidence: PlaceLedeEvidence): string {
  return `PLACE: ${spec.name} [${spec.slug}], moment ${spec.moment}

EVIDENCE PACKET (the only source of facts):
${evidence.text}

Return only a JSON object with:
- \`text\`: 150 to 260 words — this place's lede at its moment, naming two to four of the listed people.`;
}

const OutputSchema = z.object({ text: z.string() });

export interface PlaceLedeCell {
  slug: string;
  qid: string;
  text: string;
  revision: string;
  evidenceChecksum: string;
  evidence: string;
  attemptsUsed: number;
}

export interface PlaceLedeRun {
  format: "palimpsest-place-lede-run-v1";
  promptVersion: string;
  model: string;
  generatedAt: string;
  cells: PlaceLedeCell[];
  skipped: Array<{ slug: string; reason: string }>;
  usage: { promptTokens: number; completionTokens: number };
  attemptsUsed: number;
}

export function placeLedeCostUsd(run: Pick<PlaceLedeRun, "cells" | "usage">): {
  totalUsd: number;
  perShippedCellUsd: number | null;
  listTotalUsd: number;
} {
  const usd = (price: { input: number; output: number }) =>
    (run.usage.promptTokens * price.input + run.usage.completionTokens * price.output) / 1e6;
  const totalUsd = usd(PLACE_LEDE_PRICE_PER_MTOK);
  return {
    totalUsd,
    perShippedCellUsd: run.cells.length > 0 ? totalUsd / run.cells.length : null,
    listTotalUsd: usd(PLACE_LEDE_LIST_PRICE_PER_MTOK),
  };
}

export async function generatePlaceLedeBatch(
  specs: PlaceLedeSpec[],
  cacheRoot: string,
  opts: {
    config: ProviderConfig;
    dispatcher?: ChatDispatcher;
    fetchImpl?: FetchLike;
    cache?: SnapshotCache;
    attempts?: number;
    politenessMs?: number;
  },
): Promise<PlaceLedeRun> {
  const cache = opts.cache ?? new SnapshotCache(cacheRoot);
  const attemptsPerCell = opts.attempts ?? 3;
  const system = systemPrompt();
  const run: PlaceLedeRun = {
    format: "palimpsest-place-lede-run-v1",
    promptVersion: PLACE_LEDE_PROMPT_VERSION,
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
    let evidence: PlaceLedeEvidence;
    try {
      evidence = await buildPlaceLedeEvidence(spec, cache, opts.fetchImpl);
    } catch (err) {
      run.skipped.push({
        slug: spec.slug,
        reason: `evidence: ${err instanceof Error ? err.message : String(err)}`,
      });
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
          const gate = gatePlaceLede(output.text, evidence.text, evidence.checksum);
          return [...gate.reasons, ...fusionReasons(output.text)];
        },
      });
      run.attemptsUsed += result.attemptsUsed;
      run.cells.push({
        slug: spec.slug,
        qid: spec.qid,
        text: result.value.text,
        revision: evidence.revision,
        evidenceChecksum: evidence.checksum,
        evidence: evidence.text,
        attemptsUsed: result.attemptsUsed,
      });
    } catch (err) {
      run.attemptsUsed += err instanceof LaneRejected ? err.attemptsUsed : 0;
      run.skipped.push({
        slug: spec.slug,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return run;
}
