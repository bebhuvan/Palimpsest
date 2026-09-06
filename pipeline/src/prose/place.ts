// The place-briefing lede lane, per-sentence (P3 ship pass, owner decision
// 2026-09-05): one evidence row per gated call — a lead sentence, a doored
// person, or a pinned conflict — and deterministic assembly of the passed
// sentences into the lede. Narrative scope at lede length is what the fusion
// audit kept halting on (v1–v4, see CHANGELOG); one sentence per call bounds
// what the model can bridge. The I2 150-word floor is checked on the
// assembled whole by the compiler (compose/place), never by padding a cell;
// a place whose rows cannot reach it is SKIPPED, never accommodated. Run
// files live in data/prose/ (gitignored); `places compile` assembles them
// fail-closed and the fusion audit re-verifies the evidence binding (I6).

import {
  bindEvidence,
  type ChatDispatcher,
  chatJson,
  extractJson,
  fusionReasons,
  gatePlaceSentence,
  generateValidated,
  LaneRejected,
  momentAnchoringReasons,
  type ProviderConfig,
  splitSentences,
  wordCount,
} from "@palimpsest/llm";
import { z } from "zod";
import { SnapshotCache } from "../cache";
import { PLACE_LEDE_FLOOR_WORDS } from "../compose/place";
import { type FetchLike, fetchLeadRevision } from "../sources/wikipedia";
import { evidenceFromWikitext } from "./wikitext";

export const PLACE_SENTENCE_PROMPT_VERSION = "place-lede-sentences-v6";
/** v6 (v5's audit halted at 6.7/100): the fused class was precision and
 * relational joins — a year the row's label doesn't carry ("in 1930 it
 * served…"), and "whose preserved X" / "which connects to Y" relative clauses
 * joining two labeled entities. v6: one sentence, one fact, no borrowed
 * years, no relative-clause joins. The audit gates the RUN, not the cell:
 * compile consumes only runs whose full-coverage audit stayed under the I8
 * tripwire, and individual flagged cells ride the rate decision (recorded
 * per run in the audit report). */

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
  people: Array<{
    name: string;
    door: string;
    dates?: string;
    relations: Array<"born" | "died" | "worked">;
  }>;
  /** Pinned conflict windows the lede may reuse. */
  conflicts: Array<{ name: string; window: string }>;
}

export interface PlaceLedeEvidence {
  text: string;
  /** The normalized lead alone — where the lead rows come from. */
  lead: string;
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
    "## Compiler-supplied evidence (labels the lede may reuse; these people are candidate subjects)",
    ...spec.people.map((p) => `- ${personRowText(p)}`),
    ...spec.conflicts.map((c) => `- ${conflictRowText(c)}`),
  ].join("\n");
  const text = [
    `## Wikipedia lead: ${spec.wikipediaTitle} (revision ${lead.version})`,
    normalized,
    "",
    structure,
  ].join("\n");
  return { text, lead: normalized, checksum: bindEvidence(text), revision: lead.version };
}

export type SentenceRowKind = "lead" | "person" | "conflict";

export interface SentenceRow {
  kind: SentenceRowKind;
  /** Ordinal within its kind — the deterministic assembly order key. */
  index: number;
  text: string;
}

/** Lead sentences become rows, capped: four sentences carry the place's own
 * standing facts; the floor must be met with evidence, not restatement mass. */
export const LEAD_ROWS_PER_PLACE = 4;
/** A lead sentence too long to be one row is skipped, never truncated mid-fact. */
export const LEAD_ROW_MAX_CHARS = 600;

export function personRowText(p: PlaceLedeSpec["people"][number]): string {
  const relation =
    p.relations.length > 0
      ? `${p.relations.map((r) => `${r} here`).join(" and ")} (pinned join)`
      : "recorded here (pinned join)";
  return `${p.name}${p.dates ? ` — ${p.dates}` : ""} — ${relation}`;
}

export function conflictRowText(c: PlaceLedeSpec["conflicts"][number]): string {
  return `conflict: ${c.name} (${c.window})`;
}

export function sentenceRows(spec: PlaceLedeSpec, lead: string): SentenceRow[] {
  const rows: SentenceRow[] = [];
  // The SAME sentence rule the cell contract enforces (splitSentences) — a
  // looser definition here corrupted real rows; an uppercase abbreviation
  // still splits, and the fail direction is an odd row, never a corrupted one.
  for (const raw of splitSentences(lead)) {
    if (rows.length >= LEAD_ROWS_PER_PLACE) break;
    if (raw.length > LEAD_ROW_MAX_CHARS) continue;
    rows.push({ kind: "lead", index: rows.length, text: raw });
  }
  for (const [index, person] of spec.people.entries()) {
    rows.push({ kind: "person", index, text: personRowText(person) });
  }
  for (const [index, conflict] of spec.conflicts.entries()) {
    rows.push({ kind: "conflict", index, text: conflictRowText(conflict) });
  }
  return rows;
}

const ROW_ORDER: Record<SentenceRowKind, number> = { lead: 0, person: 1, conflict: 2 };

/** Deterministic assembly: lead sentences, then people, then conflicts, each
 * in row order — generation order and reading order agree. */
/** Astronomical years never ship raw: "-496" is reader prose for "496 BC". */
export function formatNegativeYears(text: string): string {
  return text.replace(/(^|\s)-(\d{1,4})\b/g, "$1$2 BC");
}

export function assembleLede(
  cells: Array<Pick<SentenceCell, "rowKind" | "rowIndex" | "text">>,
): string {
  const ordered = [...cells]
    .sort((a, b) => ROW_ORDER[a.rowKind] - ROW_ORDER[b.rowKind] || a.rowIndex - b.rowIndex)
    .map((c) => c.text);
  const seen = new Set<string>();
  for (const text of ordered) {
    if (seen.has(text)) {
      throw new Error(
        `assemble: duplicate sentence "${text.slice(0, 60)}…" — two rows produced the same sentence; the place is skipped rather than padded`,
      );
    }
    seen.add(text);
  }
  return formatNegativeYears(ordered.join(" "));
}

function systemPrompt(): string {
  return `You write one sentence for a place's moment page in a reader's history atlas: the place at one specific year, when its recorded story peaks.

You receive one closed evidence packet: the place's revision-pinned encyclopedia lead, plus compiler-supplied labels for its people and conflicts. One line is designated as YOUR ROW. Write exactly one sentence that states YOUR ROW's fact for this place. Every name, number and date you state must be in the packet. Do not state facts from other rows in this sentence; never connect this place to anything the packet does not connect; never imply cause, sequence or destiny. One sentence carries ONE fact and nothing else: no second fact, no year the row's own label does not carry, and no relative clause ("whose …", "which …", "where …") joining your fact to another entity or place feature — write the row's fact as its own sentence instead. Where your row or the packet hedges or qualifies, keep a hedge of your own; never state a contested detail flatly. Prefer the specific fact to the general claim. Do not judge importance; never call anything pivotal, crucial or a turning point.

The moment year is the page's vantage point, not a date for every fact. A fact the packet states in the present tense or without any year must NOT be anchored to the moment year: never write "In <moment year>, <place> is <standing fact>" — that dates a standing fact the packet does not date. Use the moment year only for events the packet dates to it. For example, if the packet says "the city is the capital of the kingdom", writing "In 1700, the city was the capital of the kingdom" is REJECTED; writing "The packet-dated siege began here in 1697" is correct. Never characterize or set a scene: "the city's recorded story is long and marked by dates", "was the setting of that founding", "the founding did not happen on empty ground" are all REJECTED — each is a conclusion the packet does not state. If the row carries little, state its fact plainly in the fewest honest words.

Write plainly, in the voice of a good encyclopedia written for a curious adult: concrete, grounded in the place and the year, no flourish. Write for the reader of the finished page: never mention the row, the packet, the sources, or this task. No headings, citations, URLs or Markdown. Exactly one sentence.

Hard limits, checked mechanically after you answer: 8 to 45 words; exactly one sentence; every name and number must exist in the evidence packet. A rejected answer is retried with its rejection reasons — fix those exactly. Return only the JSON object described in the request.`;
}

function userPrompt(spec: PlaceLedeSpec, evidence: PlaceLedeEvidence, row: SentenceRow): string {
  return `PLACE: ${spec.name} [${spec.slug}], moment ${spec.moment}

YOUR ROW (state this row's fact in one sentence):
${row.text}

EVIDENCE PACKET (the only source of names, dates and hedges):
${evidence.text}

Return only a JSON object with:
- \`text\`: exactly one sentence, 8 to 45 words, stating the row's fact.`;
}

const OutputSchema = z.object({ text: z.string() });

export interface SentenceCell {
  slug: string;
  qid: string;
  rowKind: SentenceRowKind;
  rowIndex: number;
  text: string;
  revision: string;
  evidenceChecksum: string;
  evidence: string;
  attemptsUsed: number;
}

export interface PlaceSentenceRun {
  format: "palimpsest-place-sentence-run-v1";
  promptVersion: string;
  model: string;
  generatedAt: string;
  cells: SentenceCell[];
  skipped: Array<{ slug: string; reason: string }>;
  usage: { promptTokens: number; completionTokens: number };
  attemptsUsed: number;
}

export function placeSentenceCostUsd(run: Pick<PlaceSentenceRun, "cells" | "usage">): {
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

export async function generatePlaceSentenceBatch(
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
): Promise<PlaceSentenceRun> {
  const cache = opts.cache ?? new SnapshotCache(cacheRoot);
  const attemptsPerRow = opts.attempts ?? 3;
  const system = systemPrompt();
  const run: PlaceSentenceRun = {
    format: "palimpsest-place-sentence-run-v1",
    promptVersion: PLACE_SENTENCE_PROMPT_VERSION,
    model: opts.config.model,
    generatedAt: new Date().toISOString(),
    cells: [],
    skipped: [],
    usage: { promptTokens: 0, completionTokens: 0 },
    attemptsUsed: 0,
  };
  let pending = 0; // rows requested so far — politeness applies between rows

  for (const spec of specs) {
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
    const rows = sentenceRows(spec, evidence.lead);
    const cells: SentenceCell[] = [];
    const acceptedTexts = new Set<string>();
    let failedRows = 0;
    let firstFailure: string | null = null;
    for (const row of rows) {
      if (pending > 0) {
        await new Promise((resolve) => setTimeout(resolve, opts.politenessMs ?? 250));
      }
      pending += 1;
      const cellCountBefore = cells.length;
      try {
        const result = await generateValidated({
          attempts: attemptsPerRow,
          call: async (feedback) => {
            const reply = await chatJson(
              {
                system,
                user: feedback
                  ? `${userPrompt(spec, evidence, row)}\n\n${feedback}`
                  : userPrompt(spec, evidence, row),
                maxTokens: 1024,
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
            const gate = gatePlaceSentence(output.text, evidence.text, evidence.checksum);
            const reasons = [
              ...gate.reasons,
              ...fusionReasons(output.text),
              ...momentAnchoringReasons(output.text, spec.moment),
            ];
            const sentences = splitSentences(output.text);
            if (sentences.length !== 1) {
              reasons.push(
                `cell: exactly one sentence per row — this answer carried ${sentences.length}`,
              );
            }
            return reasons;
          },
        });
        run.attemptsUsed += result.attemptsUsed;
        if (acceptedTexts.has(result.value.text)) {
          // A repeated sentence pads the assembled lede with nothing: refuse
          // it as a failed row (named in the place's skip reason) instead of
          // shipping the duplicate.
          throw new Error(
            `duplicate sentence: this row restates an accepted cell (${result.value.text.slice(0, 40)}…)`,
          );
        }
        acceptedTexts.add(result.value.text);
        cells.push({
          slug: spec.slug,
          qid: spec.qid,
          rowKind: row.kind,
          rowIndex: row.index,
          text: result.value.text,
          revision: evidence.revision,
          evidenceChecksum: evidence.checksum,
          evidence: evidence.text,
          attemptsUsed: result.attemptsUsed,
        });
        // The stop rule: once the assembled whole clears the I2 floor with
        // two named doored subjects, this place asks for nothing more.
        const personSentences = cells.filter((c) => c.rowKind === "person").length;
        if (wordCount(assembleLede(cells)) >= PLACE_LEDE_FLOOR_WORDS && personSentences >= 2) {
          break;
        }
      } catch (err) {
        // The stop-rule assembly can refuse a duplicate sentence. The just-
        // pushed cell is the offender; leaving it in would crash the WHOLE
        // batch at the post-loop assembly. Undo the push so this row fails
        // and the place lands in skipped like any other refusal.
        cells.length = cellCountBefore;
        run.attemptsUsed += err instanceof LaneRejected ? err.attemptsUsed : 0;
        failedRows += 1;
        if (firstFailure === null) {
          firstFailure = err instanceof Error ? err.message : String(err);
        }
      }
    }
    let assembled: string;
    try {
      assembled = assembleLede(cells);
    } catch (err) {
      // Defense in depth: a duplicate that somehow reached here skips the
      // place — it never takes down the rest of the batch.
      run.skipped.push({
        slug: spec.slug,
        reason: err instanceof Error ? err.message : String(err),
      });
      continue;
    }
    const personSentences = cells.filter((c) => c.rowKind === "person").length;
    if (wordCount(assembled) < PLACE_LEDE_FLOOR_WORDS || personSentences === 0) {
      // The same refusal the compiler would give (I2 floor, I3 subjects) —
      // made here so the run file ships only assemblable places. The calls
      // still bill (I13); the cells are not shipped.
      run.skipped.push({
        slug: spec.slug,
        reason:
          `floor: ${wordCount(assembled)} words, ${personSentences} person sentences, ` +
          `${failedRows} of ${rows.length} rows failed their gates${firstFailure ? ` — ${firstFailure}` : ""}`,
      });
      continue;
    }
    run.cells.push(...cells);
  }
  return run;
}
