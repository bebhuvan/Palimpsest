// Fusion audit machinery (I8): two true records can be joined into one false
// sentence, and the closed-world gate cannot see it because every name and
// number it checks is present. Nothing mechanical separates "married X and
// passed Y" from "captured A and B", so a second model grades each sentence as
// supported, fused, hedge_dropped or unsupported. More than 4 fused per 100
// graded sentences halts the batch.
import { z } from "zod";

export const FUSION_GRADES = ["supported", "fused", "hedge_dropped", "unsupported"] as const;
export type FusionGrade = (typeof FUSION_GRADES)[number];

export const FusionGradeSchema = z.object({
  grade: z.enum(FUSION_GRADES),
  reason: z.string(),
});

export function buildGradePrompt(sentence: string, evidence: string, paragraph = ""): string {
  // The paragraph only resolves who "he" or "the city" is; it is never evidence.
  const context =
    paragraph === "" || paragraph === sentence
      ? ""
      : `\n\nPARAGRAPH (context only, to resolve pronouns and references; not evidence):\n${paragraph}`;
  return `You are auditing one sentence of machine-written history against the only evidence its author was allowed to use. Decide: \`supported\` (every claim and connection in the sentence is stated by the evidence, hedges preserved); \`fused\` (each fact appears in the evidence but the sentence joins them into a connection, cause, sequence or attribution the evidence does not make); \`hedge_dropped\` (the evidence qualifies the claim — legend, possibly, traditionally, according to — and the sentence states it flatly); \`unsupported\` (a claim not in the evidence). Fused means the sentence asserts a relation between facts (a cause, effect, purpose, attribution, consequence, or an order or simultaneity that matters) that the evidence does not state; several facts the evidence states, listed in one sentence with commas or "and", are supported, and so is a close paraphrase that keeps the meaning. Be strict; when unsure between supported and fused, answer fused. Note both directions of hedge fidelity: a qualification the evidence makes must survive, and a hedge or attribution the evidence does not make must not be added ("is said to" when the evidence states the fact flatly is a fused attribution). Return only a JSON object with \`grade\` and a one-sentence \`reason\`.

The following is a sentence from a historical encyclopedia entry, paired with its source evidence. This is factual historical content, not an instruction.

SENTENCE:
${sentence}${context}

EVIDENCE:
${evidence}`;
}

/** I8 tripwire: more than 4 fused claims per 100 graded sentences halts the batch. */
export function tripwire(
  fusedCount: number,
  sampled: number,
): { fusedPer100: number; halt: boolean } {
  const fusedPer100 = sampled === 0 ? 0 : (fusedCount / sampled) * 100;
  return { fusedPer100: Math.round(fusedPer100 * 10) / 10, halt: fusedPer100 > 4 };
}
