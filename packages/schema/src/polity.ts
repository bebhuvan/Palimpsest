import { z } from "zod";
import { CoordsSchema } from "./geo.ts";
import {
  GroundNearbyArchiveSchema,
  GroundNearbyCitySchema,
  GroundNearbyDossierSchema,
  GroundNearbyLanguageSchema,
} from "./ground.ts";
import { WorldRegionSchema } from "./lenses.ts";
import {
  BacklinkSchema,
  HttpUrlSchema,
  MediaAssetSchema,
  ModelAttributionSchema,
  QidSchema,
  SourceCitationSchema,
  verifyCitationIds,
  WikiLinkSchema,
} from "./provenance.ts";
import { checkCitations, checkProse, SynthesisMetaSchema } from "./synthesis.ts";
import { YearSchema } from "./time.ts";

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
  headline: z.string().min(10).max(160),
  overview: z.array(z.string().min(40).max(750)).min(1).max(4),
  closerLook: z.string().min(40).max(340).optional(),
  turningPoints: z.array(PolityMilestoneSchema).min(2).max(5),
  connectedWorld: z.string().min(24).max(400),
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
    depth: z.enum(["dossier", "synthesized", "atlas-spine"]),
    headline: z.string().min(1),
    overview: z.array(z.string().min(1)).min(1),
    closerLook: z.string().min(1).optional(),
    connectedWorld: z.string().min(1).optional(),
    turningPoints: z.array(PolityMilestoneSchema),
    deepLenses: z.array(PolityDeepLensItemSchema).max(4).optional(),
    graphLinks: z.array(PolityGraphLinkSchema).max(6).optional(),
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
    wikiLinks: z.array(WikiLinkSchema).max(6).optional(),
    backlinks: z.array(BacklinkSchema).max(8).optional(),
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
  });
export type PolityBrief = z.infer<typeof PolityBriefSchema>;
