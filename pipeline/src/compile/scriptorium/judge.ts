import { completeJsonObject } from "../../sources/index.ts";

/**
 * Sentence judge used by the bench (BUILD_PLAN §10.2 parts 4–5). It labels every narrative
 * sentence S (supported), P (core supported, adds an unstated detail) or U (main claim absent
 * or contradicted), judged only against the evidence and never against the model's own
 * knowledge. On the bench it is a measuring stick; K1 turns it into the bounded checker.
 */

type Verdict = "S" | "P" | "U";

export interface SentenceVerdict {
  n: number;
  v: Verdict;
  why: string;
  sentence: string;
}

const JUDGE_SYSTEM = [
  "You are a strict fact-checker for a history website. You receive EVIDENCE and numbered SENTENCES written from it.",
  "For each sentence decide: S = every factual claim is stated in or directly follows from the evidence; P = the core is supported but it adds a detail, cause, mechanism, number, date arithmetic or connection the evidence does not state; U = its main claim is not in the evidence or contradicts it.",
  "Judge only against the evidence, never against your own knowledge: a true fact that is absent from the evidence is P or U.",
  "Plain-English explanation of a term, and transitions that add no fact, are allowed and do not lower the label.",
  "Linking two things that merely happened at the same time into contact, influence or causation is U unless the evidence states the link.",
  'Return ONLY JSON: {"verdicts":[{"n":number,"v":"S"|"P"|"U","why":string (<=25 words; for S quote <=12 words of evidence; for P/U name the unsupported part)}]} with one entry per sentence.',
].join("\n");

const NIM_TIMEOUT_MS = 600_000;
const MAX_NIM_CONCURRENT = 2;
const NIM_START_GAP_MS = process.env.VITEST ? 0 : 1_500;

let nimActive = 0;
let nimLastStart = 0;
const nimWaiters: Array<() => void> = [];

async function withNimPacing<T>(modelSpec: string, fn: () => Promise<T>): Promise<T> {
  if (!modelSpec.startsWith("nvidia/")) return fn();
  if (nimActive >= MAX_NIM_CONCURRENT) {
    await new Promise<void>((resolve) => nimWaiters.push(resolve));
  }
  nimActive += 1;
  try {
    const startAt = Math.max(Date.now(), nimLastStart + NIM_START_GAP_MS);
    nimLastStart = startAt;
    const gap = startAt - Date.now();
    if (gap > 0) await new Promise<void>((r) => setTimeout(r, gap));
    return await fn();
  } finally {
    nimActive -= 1;
    nimWaiters.shift()?.();
  }
}

export async function judgeSentences(
  modelSpec: string,
  evidence: string,
  sentences: readonly string[],
): Promise<SentenceVerdict[]> {
  const user = [
    "EVIDENCE:",
    evidence,
    "",
    "SENTENCES:",
    ...sentences.map((s, i) => `${i + 1}. ${s}`),
  ].join("\n");
  const isNim = modelSpec.startsWith("nvidia/");
  const result = await withNimPacing(modelSpec, () =>
    completeJsonObject({
      modelSpec,
      systemPrompt: JUDGE_SYSTEM,
      userPrompt: user,
      maxTokens: 16_000,
      reasoningEffort: "low",
      timeoutMs: NIM_TIMEOUT_MS,
      streamIdleTimeoutMs: 180_000,
      stream: isNim ? true : undefined,
      retries: isNim ? 5 : 3,
      retryDelayMs: isNim ? 6_000 : 3_000,
    }),
  );
  const raw = Array.isArray(result.parsed)
    ? result.parsed
    : (result.parsed as { verdicts?: unknown }).verdicts;
  if (!Array.isArray(raw)) throw new Error(`Judge ${modelSpec} returned no verdicts array.`);
  const verdicts: SentenceVerdict[] = [];
  for (const item of raw) {
    const rec = item as { n?: unknown; v?: unknown; why?: unknown };
    const n = Number(rec.n);
    const v = String(rec.v);
    if (!Number.isInteger(n) || n < 1 || n > sentences.length) continue;
    if (v !== "S" && v !== "P" && v !== "U") continue;
    verdicts.push({ n, v, why: String(rec.why ?? ""), sentence: sentences[n - 1] ?? "" });
  }
  return verdicts;
}
