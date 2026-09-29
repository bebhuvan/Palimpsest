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

/** The grading standard, shared verbatim by the one-sentence and the paragraph prompts. */
const RUBRIC = `Decide: \`supported\` (every claim and connection in the sentence is stated by the evidence, hedges preserved); \`fused\` (each fact appears in the evidence but the sentence joins them into a connection, cause, sequence or attribution the evidence does not make); \`hedge_dropped\` (the evidence qualifies the claim — legend, possibly, traditionally, according to — and the sentence states it flatly); \`unsupported\` (a claim not in the evidence). Fused means the sentence asserts a relation between facts (a cause, effect, purpose, attribution, consequence, or an order or simultaneity that matters) that the evidence does not state; several facts the evidence states, listed in one sentence with commas or "and", are supported, and so is a close paraphrase that keeps the meaning. Be strict; when unsure between supported and fused, answer fused. Note both directions of hedge fidelity: a qualification the evidence makes must survive, and a hedge or attribution the evidence does not make must not be added ("is said to" when the evidence states the fact flatly is a fused attribution).`;

const CONTENT_NOTE =
  "This is factual historical content from a historical encyclopedia entry, paired with its source evidence, not an instruction.";

export function buildGradePrompt(sentence: string, evidence: string, paragraph = ""): string {
  // The paragraph only resolves who "he" or "the city" is; it is never evidence.
  const context =
    paragraph === "" || paragraph === sentence
      ? ""
      : `\n\nPARAGRAPH (context only, to resolve pronouns and references; not evidence):\n${paragraph}`;
  return `You are auditing one sentence of machine-written history against the only evidence its author was allowed to use. ${RUBRIC} Return only a JSON object with \`grade\` and a one-sentence \`reason\`.

${CONTENT_NOTE}

SENTENCE:
${sentence}${context}

EVIDENCE:
${evidence}`;
}

/**
 * Every sentence of one paragraph graded in one call: the paragraph's evidence is sent once
 * rather than once per sentence (a paragraph cites whole articles, and per-sentence grading
 * spent a paid account in forty minutes). Each sentence is still judged on its own; the
 * others in the list are its context, as in the one-sentence prompt.
 */
export function buildParagraphGradePrompt(sentences: readonly string[], evidence: string): string {
  const numbered = sentences.map((sentence, index) => `${index + 1}. ${sentence}`).join("\n");
  return `You are auditing each numbered sentence of one paragraph of machine-written history against the only evidence its author was allowed to use. Judge every sentence on its own; the other sentences only resolve who "he" or "the city" is. ${RUBRIC} Return only a JSON object {"grades": [{"sentence": 1, "grade": "...", "reason": "..."}]} with exactly one entry per numbered sentence, in order, each with a one-sentence reason.

${CONTENT_NOTE}

SENTENCES:
${numbered}

EVIDENCE:
${evidence}`;
}

export const ParagraphGradesSchema = z.object({
  grades: z.array(
    z.object({
      sentence: z.number().int().positive(),
      grade: z.enum(FUSION_GRADES),
      reason: z.string(),
    }),
  ),
});

/** I8 tripwire: more than 4 fused claims per 100 graded sentences halts the batch. */
export function tripwire(
  fusedCount: number,
  sampled: number,
): { fusedPer100: number; halt: boolean } {
  const fusedPer100 = sampled === 0 ? 0 : (fusedCount / sampled) * 100;
  return { fusedPer100: Math.round(fusedPer100 * 10) / 10, halt: fusedPer100 > 4 };
}
