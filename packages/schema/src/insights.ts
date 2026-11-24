import { z } from "zod";
import { InsightDisciplineSchema } from "./lenses.ts";
import { verifyCitationIds } from "./provenance.ts";

const CausalStepSchema = z.object({
  step: z.number().int().positive(),
  discipline: InsightDisciplineSchema,
  title: z.string().min(4).max(128),
  detail: z.string().min(16).max(680),
  citations: z.array(z.string().min(1)).min(1),
});
export type CausalStep = z.infer<typeof CausalStepSchema>;

const DeepInsightSchema = z.object({
  discipline: InsightDisciplineSchema,
  headline: z.string().min(8).max(160),
  mechanism: z.string().min(12).max(320),
  insight: z.string().min(40).max(1450),
  citations: z.array(z.string().min(1)).min(1),
});
export type DeepInsight = z.infer<typeof DeepInsightSchema>;

const MythCheckSchema = z.object({
  myth: z.string().min(12).max(280),
  evidence: z.string().min(24).max(820),
  citations: z.array(z.string().min(1)).min(1),
});
export type MythCheck = z.infer<typeof MythCheckSchema>;

export const INSIGHT_OVERLAY_SHAPE = {
  causalChain: z.array(CausalStepSchema).min(3).max(5).optional(),
  deepInsights: z.array(DeepInsightSchema).min(1).max(4).optional(),
  mythVsEvidence: z.array(MythCheckSchema).min(1).max(2).optional(),
  archivalSilences: z.string().min(24).max(880).optional(),
} as const;

export function verifyInsightCitations(
  sourceIds: Set<string>,
  target: {
    causalChain?: readonly CausalStep[] | undefined;
    deepInsights?: readonly DeepInsight[] | undefined;
    mythVsEvidence?: readonly MythCheck[] | undefined;
  },
  ctx: z.RefinementCtx,
): void {
  for (const [i, item] of (target.causalChain ?? []).entries()) {
    verifyCitationIds(sourceIds, item.citations, ["causalChain", i, "citations"], ctx);
  }
  for (const [i, item] of (target.deepInsights ?? []).entries()) {
    verifyCitationIds(sourceIds, item.citations, ["deepInsights", i, "citations"], ctx);
  }
  for (const [i, item] of (target.mythVsEvidence ?? []).entries()) {
    verifyCitationIds(sourceIds, item.citations, ["mythVsEvidence", i, "citations"], ctx);
  }
}
