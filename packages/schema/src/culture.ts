import { z } from "zod";
import { CoordsSchema } from "./geo.ts";
import { WORLD_REGIONS, WorldRegionSchema } from "./lenses.ts";
import {
  BacklinkSchema,
  CuratedFairUseQuoteSchema,
  HttpUrlSchema,
  ModelAttributionSchema,
  PdBasisSchema,
  QidSchema,
  SourceCitationSchema,
  verifyCitationIds,
  WikiLinkSchema,
} from "./provenance.ts";
import { type Year, YearSchema } from "./time.ts";

export const CULTURE_MEDIA = [
  "book",
  "letter",
  "poem-essay-speech",
  "art-architecture",
  "music-audio",
  "cinema",
  "map-science",
  "document",
] as const;
export const CultureMediumSchema = z.enum(CULTURE_MEDIA);
export type CultureMedium = z.infer<typeof CultureMediumSchema>;

export const CULTURE_MEDIUM_LABELS: Record<CultureMedium, string> = {
  book: "Books",
  letter: "Letters & Diaries",
  "poem-essay-speech": "Poems, Essays & Speeches",
  "art-architecture": "Art & Architecture",
  "music-audio": "Music & Audio",
  cinema: "Cinema",
  "map-science": "Maps & Science",
  document: "Laws, Treaties & Records",
};

export const CULTURE_DATE_PRECISIONS = ["exact", "circa", "decade", "century"] as const;
export const CultureDatePrecisionSchema = z.enum(CULTURE_DATE_PRECISIONS);
export type CultureDatePrecision = z.infer<typeof CultureDatePrecisionSchema>;

export const CULTURE_REPOSITORIES = [
  "wikisource",
  "gutenberg",
  "standard-ebooks",
  "librivox",
  "paper-lanterns",
  "akshara",
  "met",
  "cma",
  "aic",
  "smithsonian",
  "nomisma",
  "wikimedia-commons",
  "internet-archive",
] as const;
export const CultureRepositorySchema = z.enum(CULTURE_REPOSITORIES);
export type CultureRepository = z.infer<typeof CultureRepositorySchema>;

export const CULTURE_REPOSITORY_LABELS: Record<CultureRepository, string> = {
  wikisource: "Wikisource",
  gutenberg: "Project Gutenberg",
  "standard-ebooks": "Standard Ebooks",
  librivox: "LibriVox",
  "paper-lanterns": "Paper Lanterns",
  akshara: "Project Akshara",
  met: "The Met",
  cma: "Cleveland Museum of Art",
  aic: "Art Institute of Chicago",
  smithsonian: "Smithsonian Open Access",
  nomisma: "Nomisma.org",
  "wikimedia-commons": "Wikimedia Commons",
  "internet-archive": "Internet Archive",
};

export const CULTURE_SHARD_ERAS = [
  "ancient",
  "medieval",
  "early-modern",
  "enlightenment",
  "nineteenth-early",
  "nineteenth-late",
  "twentieth-early",
  "twentieth-late",
] as const;
export const CultureShardEraSchema = z.enum(CULTURE_SHARD_ERAS);
export type CultureShardEra = z.infer<typeof CultureShardEraSchema>;

export const CULTURE_ERA_BOUNDS: Record<
  CultureShardEra,
  { readonly label: string; readonly from: Year; readonly to: Year }
> = {
  ancient: { label: "Ancient World", from: -3400, to: 499 },
  medieval: { label: "Medieval", from: 500, to: 1499 },
  "early-modern": { label: "Early Modern", from: 1500, to: 1699 },
  enlightenment: { label: "18th Century", from: 1700, to: 1799 },
  "nineteenth-early": { label: "1800–1859", from: 1800, to: 1859 },
  "nineteenth-late": { label: "1860–1899", from: 1860, to: 1899 },
  "twentieth-early": { label: "1900–1929", from: 1900, to: 1929 },
  "twentieth-late": { label: "1930–2024", from: 1930, to: 2024 },
};

/** Resolve which static culture shard covers a single historical year. */
export function cultureShardEraForYear(year: Year): CultureShardEra {
  for (const era of CULTURE_SHARD_ERAS) {
    const bounds = CULTURE_ERA_BOUNDS[era];
    if (year >= bounds.from && year <= bounds.to) return era;
  }
  return "twentieth-late";
}

/** Resolve all static culture shard eras intersecting `[from, to]`. */
export function cultureShardErasForRange(from: number, to: number): CultureShardEra[] {
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  return CULTURE_SHARD_ERAS.filter((era) => {
    const bounds = CULTURE_ERA_BOUNDS[era];
    return bounds.to >= lo && bounds.from <= hi;
  });
}

/** Smart default year-window around a selected year (`±2y` modern, `±10y` early modern, `±25y` deeper). */
export function defaultCultureWindowForYear(year: Year): number {
  if (year >= 1800) return 2;
  if (year >= 1500) return 10;
  return 25;
}

const SlugListSchema = z.array(z.string().regex(/^[a-z0-9-]+$/)).optional();

export const CultureWorkSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    creator: z.string().min(1),
    year: YearSchema,
    yearEnd: YearSchema.optional(),
    dateLabel: z.string().min(1),
    datePrecision: CultureDatePrecisionSchema,
    medium: CultureMediumSchema,
    form: z.string().min(1).max(80),
    region: WorldRegionSchema,
    lang: z.string().min(2).max(16),
    repository: CultureRepositorySchema,
    pdBasis: PdBasisSchema,
    license: z.string().min(1),
    sourceUrl: HttpUrlSchema,
    excerpt: z.string().min(1).max(1200).optional(),
    stanzas: z.array(z.string().min(1).max(500)).max(6).optional(),
    description: z.string().min(1).max(400).optional(),
    imageUrl: HttpUrlSchema.optional(),
    imageThumbUrl: HttpUrlSchema.optional(),
    imageAlt: z.string().min(1).max(240).optional(),
    audioUrl: HttpUrlSchema.optional(),
    videoUrl: HttpUrlSchema.optional(),
    posterUrl: HttpUrlSchema.optional(),
    placeLabel: z.string().min(1).max(120).optional(),
    coords: CoordsSchema.optional(),
    qid: QidSchema.optional(),
    gutenbergId: z.number().int().positive().optional(),
    librivoxId: z.number().int().positive().optional(),
    iaId: z.string().min(1).optional(),
    dossierSlugs: SlugListSchema,
    politySlugs: SlugListSchema,
    entitySlugs: SlugListSchema,
    fromTheSourceNote: z.string().min(20).max(480).optional(),
    importance: z.number().min(0).max(100),
    citationId: z.string().min(1),
  })
  .refine((w) => w.yearEnd === undefined || w.yearEnd >= w.year, {
    path: ["yearEnd"],
    message: "yearEnd must not precede year",
  });
export type CultureWork = z.infer<typeof CultureWorkSchema>;

export const YearZeitgeistSchema = z.object({
  year: YearSchema,
  headline: z.string().min(10).max(200),
  summary: z.string().min(60).max(800),
  crossContinentalThreads: z
    .array(
      z.object({
        regions: z.array(WorldRegionSchema).min(2).max(4),
        title: z.string().min(6).max(120),
        insight: z.string().min(40).max(450),
        workIds: z.array(z.string().min(1)).min(1).max(6),
      }),
    )
    .min(2)
    .max(4),
  citations: z.array(z.string().min(1)).min(1),
  modelMeta: ModelAttributionSchema.optional(),
});
export type YearZeitgeist = z.infer<typeof YearZeitgeistSchema>;

const MediumCountsSchema = z.record(CultureMediumSchema, z.number().int().nonnegative());
const RegionCountsSchema = z.record(WorldRegionSchema, z.number().int().nonnegative());

export const CultureDensityBinSchema = z.object({
  from: YearSchema,
  to: YearSchema,
  count: z.number().int().nonnegative(),
  topMedium: CultureMediumSchema.optional(),
});
export type CultureDensityBin = z.infer<typeof CultureDensityBinSchema>;

export const CultureDensitySchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().min(1),
  totalWorks: z.number().int().nonnegative(),
  byMedium: MediumCountsSchema,
  byRegion: RegionCountsSchema,
  bins: z.array(CultureDensityBinSchema).min(1),
  zeitgeistYears: z.array(YearSchema),
});
export type CultureDensity = z.infer<typeof CultureDensitySchema>;

function verifyCultureShardCitations(
  shard: {
    works: ReadonlyArray<{ citationId: string }>;
    zeitgeists?: ReadonlyArray<{ citations: readonly string[] }> | undefined;
    sources: ReadonlyArray<{ id: string }>;
  },
  ctx: z.RefinementCtx,
): void {
  const sourceIds = new Set(shard.sources.map((s) => s.id));
  shard.works.forEach((w, i) => {
    verifyCitationIds(sourceIds, [w.citationId], ["works", i, "citationId"], ctx);
  });
  shard.zeitgeists?.forEach((zItem, i) => {
    verifyCitationIds(sourceIds, zItem.citations, ["zeitgeists", i, "citations"], ctx);
  });
}

export const CultureEraShardSchema = z
  .object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().min(1),
    era: CultureShardEraSchema,
    yearFrom: YearSchema,
    yearTo: YearSchema,
    totalInEra: z.number().int().nonnegative(),
    works: z.array(CultureWorkSchema),
    zeitgeists: z.array(YearZeitgeistSchema).optional(),
    sources: z.array(SourceCitationSchema).min(1),
  })
  .superRefine(verifyCultureShardCitations);
export type CultureEraShard = z.infer<typeof CultureEraShardSchema>;

export const CultureQueryResponseSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.enum(["d1", "static-shard"]),
  year: YearSchema,
  window: z.number().int().min(0).max(500),
  total: z.number().int().nonnegative(),
  facets: z.object({
    media: MediumCountsSchema,
    regions: RegionCountsSchema,
  }),
  works: z.array(CultureWorkSchema),
  zeitgeist: YearZeitgeistSchema.optional(),
  sources: z.array(SourceCitationSchema),
});
export type CultureQueryResponse = z.infer<typeof CultureQueryResponseSchema>;

export const PrimarySourceNoteSchema = z.object({
  id: z.string().min(1),
  workTitle: z.string().min(1).max(200),
  author: z.string().min(1).max(160),
  yearLabel: z.string().min(1).max(48),
  passage: z.string().min(40).max(650),
  insight: z.string().min(40).max(520),
  sourceUrl: HttpUrlSchema,
  citationId: z.string().min(1),
  modelMeta: ModelAttributionSchema.optional(),
});
export type PrimarySourceNote = z.infer<typeof PrimarySourceNoteSchema>;

export const rabbitHoleShelfFields = {
  wikiLinks: z.array(WikiLinkSchema).max(40).optional(),
  backlinks: z.array(BacklinkSchema).max(8).optional(),
  furtherReadingQuotes: z.array(CuratedFairUseQuoteSchema).max(4).optional(),
  fromTheSource: z.array(PrimarySourceNoteSchema).max(4).optional(),
} as const;

/** Initialize an empty count map across all culture media. */
export function emptyCultureMediumCounts(): Record<CultureMedium, number> {
  return Object.fromEntries(CULTURE_MEDIA.map((m) => [m, 0])) as Record<CultureMedium, number>;
}

/** Initialize an empty count map across all 8 world regions. */
export function emptyCultureRegionCounts(): Record<(typeof WORLD_REGIONS)[number], number> {
  return Object.fromEntries(WORLD_REGIONS.map((r) => [r, 0])) as Record<
    (typeof WORLD_REGIONS)[number],
    number
  >;
}
