import { z } from "zod";
import { CoordsSchema } from "./geo.ts";
import { MapLensSchema, WorldRegionSchema } from "./lenses.ts";
import {
  HttpUrlSchema,
  MediaAssetSchema,
  ModelAttributionSchema,
  SourceCitationSchema,
  verifyCitationIds,
} from "./provenance.ts";
import { YearSchema } from "./time.ts";

export const STORY_DIMENSIONS = [
  "everyday-things",
  "science-and-nature",
  "sky-and-calendars",
  "poetry-and-art",
  "philosophy-and-faith",
  "law-and-dissent",
  "archaeology-and-archives",
  "shocks-and-survival",
] as const;

export const StoryDimensionSchema = z.enum(STORY_DIMENSIONS);
export type StoryDimension = z.infer<typeof StoryDimensionSchema>;

export const STORY_DIMENSION_LABELS: Record<StoryDimension, string> = {
  "everyday-things": "Everyday Things",
  "science-and-nature": "Science, Chemistry & Botany",
  "sky-and-calendars": "Astronomy, Astrology & Time",
  "poetry-and-art": "Poetry, Music & Craft",
  "philosophy-and-faith": "Philosophy & Worldviews",
  "law-and-dissent": "Law, Labor & Dissent",
  "archaeology-and-archives": "Archaeology & Lost Archives",
  "shocks-and-survival": "Plagues, Wars & Survival",
};

const ShortHistoryBeatSchema = z.object({
  heading: z.string().min(3).max(90),
  paragraphs: z.array(z.string().min(60).max(900)).min(1).max(3),
});

const ShortHistoryTimelineItemSchema = z.object({
  year: YearSchema,
  label: z.string().min(6).max(160),
});

const ShortHistoryExternalLinkSchema = z.object({
  label: z.string().min(2).max(120),
  url: HttpUrlSchema,
});

/** Page addresses, each once: a list on the page cannot be drawn with the same one twice. */
const slugList = (most: number) =>
  z
    .array(z.string().min(1))
    .max(most)
    .default([])
    .transform((slugs) => [...new Set(slugs)]);

const ShortHistoryRabbitHolesSchema = z.object({
  dossiers: slugList(6),
  entities: slugList(8),
  polities: slugList(4),
  trails: z.array(z.string().min(1)).max(4).default([]),
  external: z.array(ShortHistoryExternalLinkSchema).max(4).default([]),
});

export const ShortHistorySchema = z
  .object({
    schemaVersion: z.literal(1),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().min(8).max(110),
    dek: z.string().min(25).max(220),
    dimension: StoryDimensionSchema,
    kicker: z.string().min(3).max(48),
    year: YearSchema,
    yearSpan: z.tuple([YearSchema, YearSchema]),
    region: WorldRegionSchema,
    coords: CoordsSchema,
    placeLabel: z.string().min(2).max(80),
    lens: MapLensSchema,
    readingMinutes: z.number().int().min(1).max(8),
    lead: z.string().min(90).max(600),
    sections: z.array(ShortHistoryBeatSchema).min(2).max(4),
    timeline: z.array(ShortHistoryTimelineItemSchema).min(2).max(6),
    plate: MediaAssetSchema.optional(),
    rabbitHoles: ShortHistoryRabbitHolesSchema,
    citations: z.array(z.string().min(1)).min(1),
    sources: z.array(SourceCitationSchema).min(1),
    modelMeta: ModelAttributionSchema.optional(),
  })
  .superRefine((story, ctx) => {
    const sourceIds = new Set(story.sources.map((s) => s.id));
    verifyCitationIds(sourceIds, story.citations, ["citations"], ctx);
  });
export type ShortHistory = z.infer<typeof ShortHistorySchema>;

export const ShortHistorySummarySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  dek: z.string().min(1),
  dimension: StoryDimensionSchema,
  kicker: z.string().min(1),
  year: YearSchema,
  region: WorldRegionSchema,
  coords: CoordsSchema,
  placeLabel: z.string().min(1),
  lens: MapLensSchema,
  readingMinutes: z.number().int().min(1).max(8),
  dossierSlugs: z.array(z.string().min(1)).max(6),
  politySlugs: z.array(z.string().min(1)).max(4),
  thumbUrl: HttpUrlSchema.optional(),
});
export type ShortHistorySummary = z.infer<typeof ShortHistorySummarySchema>;

export const ShortHistoriesIndexSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().min(1),
  stories: z.array(ShortHistorySummarySchema),
});
export type ShortHistoriesIndex = z.infer<typeof ShortHistoriesIndexSchema>;
