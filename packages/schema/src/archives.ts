import { z } from "zod";
import { CoordsSchema } from "./geo.ts";
import { WorldRegionSchema } from "./lenses.ts";
import {
  HttpUrlSchema,
  MediaAssetSchema,
  MuseumProviderSchema,
  PdBasisSchema,
  QidSchema,
  SourceCitationSchema,
  verifyCitationIds,
} from "./provenance.ts";
import { YearSchema } from "./time.ts";

const PlacePinSchema = z.object({
  name: z.string().min(1),
  coords: CoordsSchema,
});

export const PaperLanternsCollectionSchema = z.enum([
  "indian-epistolary-heritage",
  "scientific-and-philosophical-letters",
  "world-correspondence",
]);
export type PaperLanternsCollection = z.infer<typeof PaperLanternsCollectionSchema>;

export const PaperLanternsVolumeSummarySchema = z.object({
  bookId: z.string().min(1),
  collection: PaperLanternsCollectionSchema,
  title: z.string().min(1),
  authorOrEditor: z.string().min(1),
  publicationYear: z.number().int(),
  letterCount: z.number().int().nonnegative(),
  datedLetterCount: z.number().int().nonnegative(),
  geolocatedLetterCount: z.number().int().nonnegative(),
  yearSpan: z.tuple([YearSchema, YearSchema]).optional(),
  region: WorldRegionSchema,
  rubricScore: z.number().min(0).max(100),
  pdBasis: PdBasisSchema,
  archiveUrl: HttpUrlSchema.optional(),
  sampleSenders: z.array(z.string().min(1)),
  linkedDossierSlug: z.string().min(1).optional(),
});
export type PaperLanternsVolumeSummary = z.infer<typeof PaperLanternsVolumeSummarySchema>;

export const PostmarkDispatchSchema = z.object({
  id: z.string().min(1),
  bookId: z.string().min(1),
  volumeTitle: z.string().min(1),
  sender: z.string().min(1),
  recipient: z.string().min(1).optional(),
  dateline: z.string().min(1),
  year: YearSchema,
  origin: PlacePinSchema,
  destination: PlacePinSchema.optional(),
  incipit: z.string().min(15),
  dossierSlug: z.string().min(1).optional(),
  citationId: z.string().min(1),
});
export type PostmarkDispatch = z.infer<typeof PostmarkDispatchSchema>;

export const AksharaBookSummarySchema = z.object({
  bookId: z.string().min(1),
  collection: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1).optional(),
  authors: z.array(z.string().min(1)).min(1),
  publicationYear: z.number().int(),
  pages: z.number().int().positive(),
  tablesCount: z.number().int().nonnegative(),
  verifiedTablesCount: z.number().int().nonnegative(),
  rubricScore: z.number().min(0).max(100),
  focalYear: YearSchema,
  region: WorldRegionSchema,
  coords: CoordsSchema,
  pdBasis: PdBasisSchema,
  archiveUrl: HttpUrlSchema.optional(),
  sampleTableCaptions: z.array(z.string().min(1)),
  linkedDossierSlug: z.string().min(1).optional(),
});
export type AksharaBookSummary = z.infer<typeof AksharaBookSummarySchema>;

export const MuseumArtifactKindSchema = z.enum([
  "artwork",
  "manuscript",
  "textile",
  "ceramics",
  "arms",
  "sculpture",
  "mint",
  "hoard",
]);
export type MuseumArtifactKind = z.infer<typeof MuseumArtifactKindSchema>;

export const MuseumArtifactSchema = z
  .object({
    id: z.string().min(1),
    provider: MuseumProviderSchema,
    objectId: z.string().min(1),
    kind: MuseumArtifactKindSchema,
    title: z.string().min(1),
    creatorOrCulture: z.string().min(1),
    dateLabel: z.string().min(1),
    yearSpan: z.tuple([YearSchema, YearSchema]),
    focalYear: YearSchema,
    origin: PlacePinSchema,
    region: WorldRegionSchema,
    medium: z.string().min(1),
    repository: z.string().min(1),
    museumUrl: HttpUrlSchema,
    media: MediaAssetSchema.optional(),
    description: z.string().min(1),
    dossierSlug: z.string().min(1).optional(),
    entitySlug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    qid: QidSchema.optional(),
    citationId: z.string().min(1),
  })
  .refine((item) => item.yearSpan[0] <= item.yearSpan[1], {
    path: ["yearSpan"],
    message: "museum artifact yearSpan start must not exceed end",
  });
export type MuseumArtifact = z.infer<typeof MuseumArtifactSchema>;

export const ArchivesIndexSchema = z
  .object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().min(1),
    sourceMode: z.enum(["live-local-archives", "pinned-fallback"]),
    totals: z.object({
      paperLanternsVolumes: z.number().int().nonnegative(),
      paperLanternsLetters: z.number().int().nonnegative(),
      postmarkDispatches: z.number().int().nonnegative(),
      aksharaBooks: z.number().int().nonnegative(),
      aksharaTables: z.number().int().nonnegative(),
      museumArtifacts: z.number().int().nonnegative(),
    }),
    paperLanternsVolumes: z.array(PaperLanternsVolumeSummarySchema).min(1),
    postmarkDispatches: z.array(PostmarkDispatchSchema).min(1),
    aksharaBooks: z.array(AksharaBookSummarySchema).min(1),
    museumArtifacts: z.array(MuseumArtifactSchema).min(1),
    sources: z.array(SourceCitationSchema).min(1),
  })
  .superRefine((archives, ctx) => {
    const sourceIds = new Set(archives.sources.map((s) => s.id));
    for (const [i, d] of archives.postmarkDispatches.entries()) {
      verifyCitationIds(sourceIds, [d.citationId], ["postmarkDispatches", i, "citationId"], ctx);
    }
    for (const [i, a] of archives.museumArtifacts.entries()) {
      verifyCitationIds(sourceIds, [a.citationId], ["museumArtifacts", i, "citationId"], ctx);
    }
  });
export type ArchivesIndex = z.infer<typeof ArchivesIndexSchema>;

const archiveShardHeader = {
  schemaVersion: z.literal(1),
  generatedAt: z.string().min(1),
  sourceMode: z.enum(["live-local-archives", "pinned-fallback"]),
  sources: z.array(SourceCitationSchema).min(1),
} as const;

export const MuseumArchivesShardSchema = z
  .object({
    ...archiveShardHeader,
    museumArtifacts: z.array(MuseumArtifactSchema).min(1),
  })
  .superRefine((shard, ctx) => {
    const sourceIds = new Set(shard.sources.map((s) => s.id));
    for (const [i, a] of shard.museumArtifacts.entries()) {
      verifyCitationIds(sourceIds, [a.citationId], ["museumArtifacts", i, "citationId"], ctx);
    }
  });
export type MuseumArchivesShard = z.infer<typeof MuseumArchivesShardSchema>;

export const VoicesArchivesShardSchema = z
  .object({
    ...archiveShardHeader,
    postmarkDispatches: z.array(PostmarkDispatchSchema).min(1),
    aksharaBooks: z.array(AksharaBookSummarySchema).min(1),
  })
  .superRefine((shard, ctx) => {
    const sourceIds = new Set(shard.sources.map((s) => s.id));
    for (const [i, d] of shard.postmarkDispatches.entries()) {
      verifyCitationIds(sourceIds, [d.citationId], ["postmarkDispatches", i, "citationId"], ctx);
    }
  });
export type VoicesArchivesShard = z.infer<typeof VoicesArchivesShardSchema>;

/** The letter collections as books. Only search reads them, so the Eyewitnesses lens need not wait. */
export const VolumesArchivesShardSchema = z.object({
  schemaVersion: archiveShardHeader.schemaVersion,
  generatedAt: archiveShardHeader.generatedAt,
  sourceMode: archiveShardHeader.sourceMode,
  paperLanternsVolumes: z.array(PaperLanternsVolumeSummarySchema).min(1),
});
export type VolumesArchivesShard = z.infer<typeof VolumesArchivesShardSchema>;

export const LiteratureWorkKindSchema = z.enum([
  "epic",
  "poetry",
  "chronicle",
  "treatise",
  "drama",
  "letters",
  "travelogue",
  "folklore",
  "law",
  "science",
  "memoir",
  "novel",
  "essay",
]);
export type LiteratureWorkKind = z.infer<typeof LiteratureWorkKindSchema>;

export const LiteratureRepositorySchema = z.enum([
  "gutenberg",
  "standard-ebooks",
  "internet-archive",
  "wikisource",
  "paper-lanterns",
  "akshara",
]);
export type LiteratureRepository = z.infer<typeof LiteratureRepositorySchema>;

const SlugListSchema = z.array(z.string().regex(/^[a-z0-9-]+$/)).optional();

export const LiteratureWorkSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  author: z.string().min(1),
  year: YearSchema,
  dateLabel: z.string().min(1),
  region: WorldRegionSchema,
  kind: LiteratureWorkKindSchema,
  repository: LiteratureRepositorySchema,
  lang: z.string().min(2).max(12),
  excerpt: z.string().min(30).max(700),
  editorialHook: z.string().min(20).max(260),
  url: HttpUrlSchema,
  pdBasis: PdBasisSchema,
  dossierSlugs: SlugListSchema,
  politySlugs: SlugListSchema,
  entitySlugs: SlugListSchema,
  citationId: z.string().min(1),
});
export type LiteratureWork = z.infer<typeof LiteratureWorkSchema>;

export const LiteratureArchivesShardSchema = z
  .object({
    ...archiveShardHeader,
    totals: z.object({
      works: z.number().int().nonnegative(),
      repositories: z.number().int().nonnegative(),
      regions: z.number().int().nonnegative(),
    }),
    works: z.array(LiteratureWorkSchema).min(1),
  })
  .superRefine((shard, ctx) => {
    const sourceIds = new Set(shard.sources.map((s) => s.id));
    for (const [i, w] of shard.works.entries()) {
      verifyCitationIds(sourceIds, [w.citationId], ["works", i, "citationId"], ctx);
    }
  });
export type LiteratureArchivesShard = z.infer<typeof LiteratureArchivesShardSchema>;
