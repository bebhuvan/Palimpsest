import { z } from "zod";
import { rabbitHoleShelfFields } from "./culture.ts";
import { CoordsSchema } from "./geo.ts";
import {
  GroundNearbyArchiveSchema,
  GroundNearbyCitySchema,
  GroundNearbyDossierSchema,
  GroundNearbyLanguageSchema,
} from "./ground.ts";
import { WorldRegionSchema } from "./lenses.ts";
import {
  HttpUrlSchema,
  MediaAssetSchema,
  ModelAttributionSchema,
  QidSchema,
  SourceCitationSchema,
  verifyCitationIds,
} from "./provenance.ts";
import { checkCitations, checkProse, SynthesisMetaSchema } from "./synthesis.ts";
import { type Year, YearSchema } from "./time.ts";

const SlugSchema = z.string().regex(/^[a-z0-9-]+$/);

const PolityFactSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

const PolityLinkRefSchema = z.object({
  name: z.string().min(1),
  slug: SlugSchema.optional(),
  qid: QidSchema.optional(),
  yearSpan: z.tuple([YearSchema, YearSchema]).optional(),
});
export type PolityLinkRef = z.infer<typeof PolityLinkRefSchema>;

const PolityRulerRefSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1).optional(),
  dateLabel: z.string().min(1).optional(),
  qid: QidSchema.optional(),
  entitySlug: SlugSchema.optional(),
});
export type PolityRulerRef = z.infer<typeof PolityRulerRefSchema>;

const PolityMilestoneSchema = z.object({
  year: YearSchema.optional(),
  dateLabel: z.string().min(1),
  title: z.string().min(4).max(120),
  detail: z.string().min(12).max(380),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityMilestone = z.infer<typeof PolityMilestoneSchema>;

export const PolityDeepLensItemSchema = z.object({
  domain: z.enum(["society", "exchange", "material", "mind"]),
  title: z.string().min(6).max(120),
  summary: z.string().min(60).max(680),
  detail: z.string().min(40).max(340).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityDeepLensItem = z.infer<typeof PolityDeepLensItemSchema>;

export const PolityRelationKindSchema = z.enum([
  "trade",
  "war",
  "diplomacy",
  "vassalage",
  "faith",
  "science",
]);
export type PolityRelationKind = z.infer<typeof PolityRelationKindSchema>;

export const PolityGraphLinkSchema = z.object({
  targetSlug: SlugSchema,
  targetName: z.string().min(1),
  relation: PolityRelationKindSchema,
  yearLabel: z.string().min(2).max(40),
  summary: z.string().min(24).max(260),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityGraphLink = z.infer<typeof PolityGraphLinkSchema>;

export const PolityRabbitHoleSchema = z
  .object({
    label: z.string().min(2).max(80),
    url: HttpUrlSchema.optional(),
    entitySlug: SlugSchema.optional(),
  })
  .refine((r) => Boolean(r.url || r.entitySlug), "rabbitHole requires url or entitySlug");
export type PolityRabbitHole = z.infer<typeof PolityRabbitHoleSchema>;

export const PolityRulerProfileSchema = z.object({
  name: z.string().min(2).max(100),
  role: z.string().min(2).max(100),
  reignStart: YearSchema.optional(),
  reignEnd: YearSchema.optional(),
  reignLabel: z.string().min(2).max(48),
  dynastyBranch: z.string().min(2).max(60).optional(),
  portrait: z.string().min(80).max(520),
  humanDetail: z.string().min(40).max(320).optional(),
  entitySlug: SlugSchema.optional(),
  rabbitHoles: z.array(PolityRabbitHoleSchema).max(3).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityRulerProfile = z.infer<typeof PolityRulerProfileSchema>;

export const PolityWarShockSchema = z.object({
  year: YearSchema,
  endYear: YearSchema.optional(),
  dateLabel: z.string().min(2).max(48),
  kind: z.enum(["war", "civil-war", "rebellion", "siege", "treaty", "shock"]),
  title: z.string().min(6).max(120),
  opponents: z.string().min(3).max(160).optional(),
  summary: z.string().min(80).max(520),
  outcome: z.string().min(20).max(240),
  rabbitHoles: z.array(PolityRabbitHoleSchema).max(3).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityWarShock = z.infer<typeof PolityWarShockSchema>;

export const PolityLedgerEntrySchema = z.object({
  title: z.string().min(6).max(120),
  detail: z.string().min(80).max(480),
  rabbitHoles: z.array(PolityRabbitHoleSchema).max(3).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityLedgerEntry = z.infer<typeof PolityLedgerEntrySchema>;

export const POLITY_CULTURAL_DOMAINS = [
  "science",
  "religion",
  "philosophy",
  "literature",
  "art",
  "daily-life",
  "trade",
] as const;
export type PolityCulturalDomain = (typeof POLITY_CULTURAL_DOMAINS)[number];

export const PolityCulturalCutSchema = z.object({
  domain: z.enum(POLITY_CULTURAL_DOMAINS),
  title: z.string().min(8).max(120),
  essay: z.string().min(220).max(1050),
  signatureDetail: z.string().min(40).max(340).optional(),
  rabbitHoles: z.array(PolityRabbitHoleSchema).max(3).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityCulturalCut = z.infer<typeof PolityCulturalCutSchema>;

export const PolityAlmanacSchema = z.object({
  historyExpansion: z.array(z.string().min(140).max(850)).max(2).optional(),
  rulerProfiles: z.array(PolityRulerProfileSchema).max(10),
  warsAndShocks: z.array(PolityWarShockSchema).max(8),
  achievements: z.array(PolityLedgerEntrySchema).max(4),
  disachievements: z.array(PolityLedgerEntrySchema).max(4),
  culturalCuts: z.array(PolityCulturalCutSchema).max(6),
  strangeTruths: z.array(PolityLedgerEntrySchema).max(3),
});
export type PolityAlmanac = z.infer<typeof PolityAlmanacSchema>;

export const LinksGraphPayloadSchema = z
  .object({
    links: z.array(PolityGraphLinkSchema).min(0).max(5),
    noDocumentedLinksReason: z.string().min(20).max(280).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.links.length === 0 && !data.noDocumentedLinksReason) {
      ctx.addIssue({
        code: "custom",
        path: ["noDocumentedLinksReason"],
        message: "Provide noDocumentedLinksReason (20-280 chars) when links is empty.",
      });
    }
  });

export const PolityBriefOverlaySchema = z.object({
  schemaVersion: z.literal(1),
  slug: SlugSchema,
  model: z.string().min(1),
  synthesizedAt: z.string().min(1),
  evidenceSha256: z.string().regex(/^[0-9a-f]{64}$/),
  promptVersion: z.string().min(1),
  headline: z.string().min(10).max(220),
  overview: z.array(z.string().min(40).max(1200)).min(1).max(4),
  closerLook: z.string().min(40).max(380).optional(),
  turningPoints: z.array(PolityMilestoneSchema).min(2).max(5),
  connectedWorld: z.string().min(24).max(450),
  citations: z.array(z.string().min(1)).min(1),
});
export type PolityBriefOverlay = z.infer<typeof PolityBriefOverlaySchema>;

/** Fail-closed provenance and prose hygiene check for a synthesized Tier-1 polity brief overlay. */
export function verifyPolityBriefOverlay(
  overlay: PolityBriefOverlay,
  allowedSourceIds: ReadonlySet<string>,
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  checkCitations(overlay.citations, allowedSourceIds, "polityBrief", errors);
  checkProse(
    [
      overlay.headline,
      ...overlay.overview,
      ...(overlay.closerLook ? [overlay.closerLook] : []),
      overlay.connectedWorld,
    ],
    "polityBrief",
    errors,
    true,
  );
  for (const [i, tp] of overlay.turningPoints.entries()) {
    const label = `turningPoints[${i}]`;
    checkCitations(tp.citations, allowedSourceIds, label, errors);
    checkProse([tp.title, tp.detail], label, errors, true);
  }
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

export const PolityBriefSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.number().int().nonnegative(),
    slug: SlugSchema,
    name: z.string().min(1),
    nativeLabel: z.string().min(1).optional(),
    from: YearSchema,
    to: YearSchema,
    peakYear: YearSchema,
    coords: CoordsSchema,
    maxAreaKm2: z.number().nonnegative(),
    region: WorldRegionSchema,
    qid: QidSchema.optional(),
    seshatId: z.string().min(1).optional(),
    wikipediaTitle: z.string().min(1).optional(),
    wikipediaUrl: HttpUrlSchema.optional(),
    depth: z.enum(["dossier", "synthesized", "palimpsest-spine"]),
    headline: z.string().min(1),
    overview: z.array(z.string().min(1)).min(1),
    closerLook: z.string().min(1).optional(),
    connectedWorld: z.string().min(1).optional(),
    turningPoints: z.array(PolityMilestoneSchema),
    deepLenses: z.array(PolityDeepLensItemSchema).max(4).optional(),
    graphLinks: z.array(PolityGraphLinkSchema).max(6).optional(),
    noDocumentedLinksReason: z.string().min(20).max(280).optional(),
    almanac: PolityAlmanacSchema.optional(),
    facts: z.array(PolityFactSchema),
    predecessors: z.array(PolityLinkRefSchema),
    successors: z.array(PolityLinkRefSchema),
    rulers: z.array(PolityRulerRefSchema),
    cities: z.array(GroundNearbyCitySchema),
    languages: z.array(GroundNearbyLanguageSchema),
    archives: z.array(GroundNearbyArchiveSchema),
    relatedDossiers: z.array(GroundNearbyDossierSchema),
    media: MediaAssetSchema.optional(),
    dossierSlug: SlugSchema.optional(),
    entitySlug: SlugSchema.optional(),
    synthesisMeta: SynthesisMetaSchema.optional(),
    deepLensesMeta: ModelAttributionSchema.optional(),
    graphLinksMeta: ModelAttributionSchema.optional(),
    almanacMeta: ModelAttributionSchema.optional(),
    ...rabbitHoleShelfFields,
    sources: z.array(SourceCitationSchema).min(1),
  })
  .superRefine((brief, ctx) => {
    const sourceIds = new Set(brief.sources.map((s) => s.id));
    for (const [i, tp] of brief.turningPoints.entries()) {
      verifyCitationIds(sourceIds, tp.citations, ["turningPoints", i, "citations"], ctx);
    }
    for (const [i, lens] of (brief.deepLenses ?? []).entries()) {
      verifyCitationIds(sourceIds, lens.citations, ["deepLenses", i, "citations"], ctx);
    }
    for (const [i, link] of (brief.graphLinks ?? []).entries()) {
      verifyCitationIds(sourceIds, link.citations, ["graphLinks", i, "citations"], ctx);
    }
    for (const [i, note] of (brief.fromTheSource ?? []).entries()) {
      verifyCitationIds(sourceIds, [note.citationId], ["fromTheSource", i, "citationId"], ctx);
    }
    if ((brief.graphLinks?.length ?? 0) > 0 && brief.noDocumentedLinksReason) {
      ctx.addIssue({
        code: "custom",
        path: ["noDocumentedLinksReason"],
        message: "Omit noDocumentedLinksReason when graphLinks is non-empty.",
      });
    }
    verifyAlmanacCitations(sourceIds, brief.almanac, ctx);
  });
export type PolityBrief = z.infer<typeof PolityBriefSchema>;

function verifyAlmanacArrayCitations(
  sourceIds: Set<string>,
  items: readonly { citations: readonly string[] }[],
  key: keyof PolityAlmanac,
  ctx: z.RefinementCtx,
): void {
  for (const [i, item] of items.entries()) {
    verifyCitationIds(sourceIds, item.citations, ["almanac", key, i, "citations"], ctx);
  }
}

function verifyAlmanacCitations(
  sourceIds: Set<string>,
  almanac: PolityAlmanac | undefined,
  ctx: z.RefinementCtx,
): void {
  if (!almanac) return;
  verifyAlmanacArrayCitations(sourceIds, almanac.rulerProfiles, "rulerProfiles", ctx);
  verifyAlmanacArrayCitations(sourceIds, almanac.warsAndShocks, "warsAndShocks", ctx);
  verifyAlmanacArrayCitations(sourceIds, almanac.achievements, "achievements", ctx);
  verifyAlmanacArrayCitations(sourceIds, almanac.disachievements, "disachievements", ctx);
  verifyAlmanacArrayCitations(sourceIds, almanac.culturalCuts, "culturalCuts", ctx);
  verifyAlmanacArrayCitations(sourceIds, almanac.strangeTruths, "strangeTruths", ctx);
}

/** The realms standing in a year, the largest first. A name in brackets is a union of several, not a realm. */
export function largestRealms<T extends { name: string; from: Year; to: Year; maxAreaKm2: number }>(
  realms: readonly T[],
  year: Year,
  count: number,
): T[] {
  return realms
    .filter((r) => r.from <= year && r.to >= year && !r.name.startsWith("("))
    .toSorted((a, b) => b.maxAreaKm2 - a.maxAreaKm2)
    .slice(0, count);
}
