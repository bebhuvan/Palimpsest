import { z } from "zod";
import { InsightDisciplineSchema, WorldRegionSchema } from "./lenses.ts";
import { ModelAttributionSchema, SourceCitationSchema, verifyCitationIds } from "./provenance.ts";
import { YearSchema } from "./time.ts";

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
  archivalSilences: z.string().min(24).max(1100).optional(),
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

export const THEMATIC_INSIGHT_THEMES = [
  "multilingual-contrasts",
  "blood-wars-shocks",
  "money-economics",
  "mind-science-folklore",
  "follies-satire-absurdities",
  "great-minds-philosophy",
  "frightful-wars-reckonings",
  "love-grief-private-life",
  "food-medicine-chemistry",
  "laws-trials-dissent",
  "inventions-everyday-objects",
] as const;
export const ThematicInsightThemeSchema = z.enum(THEMATIC_INSIGHT_THEMES);
export type ThematicInsightTheme = z.infer<typeof ThematicInsightThemeSchema>;

export const THEMATIC_INSIGHT_META: Record<
  ThematicInsightTheme,
  { label: string; subtitle: string; lens: string }
> = {
  "multilingual-contrasts": {
    label: "How Other Languages Remember It",
    subtitle:
      "Historiographical contrasts comparing Arabic, Chinese, Spanish, French, Hindi, Tamil, and Persian perspectives against English narratives.",
    lens: "Voices & Lenses",
  },
  "blood-wars-shocks": {
    label: "Blood, Wars & Shocks",
    subtitle:
      "Sieges, rebellions, forced labor, epidemics, and succession crises examined structurally without triumphalism.",
    lens: "Shocks",
  },
  "money-economics": {
    label: "Money, Markets & Daily Bread",
    subtitle:
      "Mints, coinage debasement, bill-of-exchange networks, guild taxes, irrigation commons, and household livelihoods.",
    lens: "Routes & Craft",
  },
  "mind-science-folklore": {
    label: "Mind, Science & Folklore",
    subtitle:
      "Observatories, mathematical treatises, heterodox cave rationalists, healing traditions, and folk epics across regions.",
    lens: "Beliefs & Craft",
  },
  "follies-satire-absurdities": {
    label: "Follies, Satire & Grand Absurdities",
    subtitle:
      "Financial manias (Tulip, South Sea), court jesters and folk wits (Nasreddin Hodja, Birbal, Tenali Rama, Erasmus), Pompeii graffiti, Emperor Norton, War of the Bucket, Great Emu War, 1904 Olympic Marathon, and Edo comic manuals.",
    lens: "Voices & Craft",
  },
  "great-minds-philosophy": {
    label: "Great Minds & Philosophical Ruptures",
    subtitle:
      "Rival schools of logic, skepticism, ethics, and dissent from Laozi, Nagarjuna, Carvaka, Epicurus, and Stoics through Ibn Rushd, Maimonides, Spinoza, Kant, Wollstonecraft, Ambedkar, and Arendt.",
    lens: "Beliefs & Mind",
  },
  "frightful-wars-reckonings": {
    label: "Frightful Wars & Moral Reckonings",
    subtitle:
      "Unflinching structural accounts of catastrophic wars, famines, forced labor, and moral reckonings grounded in logistics and primary testimonies without triumphalism or sensationalism.",
    lens: "Shocks & Reckonings",
  },
  "love-grief-private-life": {
    label: "Love, Grief & Private Life",
    subtitle:
      "Intimate letters home, marriage deeds, elegies, lullabies, exile diaries, and family budgets revealing private emotion inside public history.",
    lens: "Voices & Lives",
  },
  "food-medicine-chemistry": {
    label: "Food, Medicine & Kitchen Alchemy",
    subtitle:
      "Domesticated crops, everyday kitchens, fermentation, alchemy turning into chemistry, plagues, quarantine hospitals, and surgical handbooks.",
    lens: "Craft & Earth",
  },
  "laws-trials-dissent": {
    label: "Laws, Trials & Dissent",
    subtitle:
      "Landmark courtroom trials, civic charters, tax revolts, heretics under interrogation, whistleblowers, and organized labor strikes.",
    lens: "States & Law",
  },
  "inventions-everyday-objects": {
    label: "Inventions & Everyday Objects",
    subtitle:
      "Mirrors, soap, optical spectacles, rag paper, mechanical clocks, drawlooms, and suspension bridges traced from workshop to daily use.",
    lens: "Craft & Science",
  },
};

export const ThematicInsightPayloadSchema = z.object({
  angle: z.string().min(8).max(160),
  insight: z.string().min(50).max(900),
  primaryHook: z.string().min(12).max(280).optional(),
  contrastLangs: z.array(z.string().min(2).max(12)).max(6).optional(),
});
export type ThematicInsightPayload = z.infer<typeof ThematicInsightPayloadSchema>;

export const ThematicInsightEntrySchema = z.object({
  id: z.string().min(1),
  theme: ThematicInsightThemeSchema,
  targetKind: z.enum(["dossier", "entity", "polity", "conflict", "belief", "voice", "discovery"]),
  slug: z.string().min(1),
  title: z.string().min(3).max(160),
  region: WorldRegionSchema,
  year: YearSchema,
  dateLabel: z.string().min(1),
  angle: z.string().min(8).max(160),
  insight: z.string().min(50).max(900),
  primaryHook: z.string().min(12).max(280).optional(),
  contrastLangs: z.array(z.string().min(2).max(12)).max(6).optional(),
  dossierSlug: z.string().min(1).optional(),
  entitySlug: z.string().min(1).optional(),
  politySlug: z.string().min(1).optional(),
  citations: z.array(z.string().min(1)).min(1),
  modelMeta: ModelAttributionSchema.optional(),
});
export type ThematicInsightEntry = z.infer<typeof ThematicInsightEntrySchema>;

export const ThematicInsightShardSchema = z
  .object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().min(1),
    theme: ThematicInsightThemeSchema,
    label: z.string().min(1),
    subtitle: z.string().min(1),
    sourceMode: z.enum(["live-local-archives", "pinned-fallback"]),
    totals: z.object({
      entries: z.number().int().nonnegative(),
      regions: z.number().int().nonnegative(),
    }),
    entries: z.array(ThematicInsightEntrySchema),
    sources: z.array(SourceCitationSchema),
  })
  .superRefine((shard, ctx) => {
    const ids = new Set(shard.sources.map((s) => s.id));
    for (const [i, entry] of shard.entries.entries()) {
      verifyCitationIds(ids, entry.citations, ["entries", i, "citations"], ctx);
    }
  });
export type ThematicInsightShard = z.infer<typeof ThematicInsightShardSchema>;
