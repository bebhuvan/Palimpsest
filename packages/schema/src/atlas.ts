import { z } from "zod";
import { DossierFacetSchema, MapLensSchema, WorldRegionSchema } from "./lenses.ts";
import { MediaAssetSchema, SourceCitationSchema } from "./provenance.ts";
import { type EraTileId, YearSchema } from "./time.ts";

/** `[longitude, latitude]` in WGS84 degrees. */
const CoordsSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
export type Coords = z.infer<typeof CoordsSchema>;

const PlacePinSchema = z.object({
  name: z.string().min(1),
  coords: CoordsSchema,
});

const ArcKindSchema = z.enum(["trade", "letter", "conflict", "lineage", "idea"]);
export type ArcKind = z.infer<typeof ArcKindSchema>;

const ConnectionArcSchema = z.object({
  id: z.string().min(1),
  kind: ArcKindSchema,
  lens: MapLensSchema,
  from: PlacePinSchema,
  to: PlacePinSchema,
  yearSpan: z.tuple([YearSchema, YearSchema]),
  label: z.string().min(1),
  summary: z.string().min(1),
  dossierSlug: z.string().min(1).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type ConnectionArc = z.infer<typeof ConnectionArcSchema>;

const StoryBeaconSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  placeLabel: z.string().min(1),
  hook: z.string().min(1),
  year: YearSchema,
  yearSpan: z.tuple([YearSchema, YearSchema]),
  lens: MapLensSchema,
  region: WorldRegionSchema,
  coords: CoordsSchema,
  dossierSlug: z.string().min(1),
  citations: z.array(z.string().min(1)).min(1),
});
export type StoryBeacon = z.infer<typeof StoryBeaconSchema>;

const DynastyNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  reignLabel: z.string().min(1),
  startYear: YearSchema,
  endYear: YearSchema,
  parentIds: z.array(z.string().min(1)),
  highlight: z.boolean().optional(),
  blurb: z.string().min(1),
  portrait: MediaAssetSchema.optional(),
});
export type DynastyNode = z.infer<typeof DynastyNodeSchema>;

const ContemporarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  place: z.string().min(1),
  region: WorldRegionSchema,
  birthYear: YearSchema,
  deathYear: YearSchema,
  blurb: z.string().min(1),
  portrait: MediaAssetSchema.optional(),
});
export type Contemporary = z.infer<typeof ContemporarySchema>;

const ArchiveVoiceSchema = z.object({
  id: z.string().min(1),
  archive: z.enum(["paper-lanterns", "akshara", "wikisource", "museum-cc0"]),
  title: z.string().min(1),
  author: z.string().min(1),
  recipient: z.string().min(1).optional(),
  dateline: z.string().min(1),
  year: YearSchema,
  origin: PlacePinSchema,
  destination: PlacePinSchema.optional(),
  excerpt: z.string().min(20),
  editorialContext: z.string().min(1),
  citationId: z.string().min(1),
});
export type ArchiveVoice = z.infer<typeof ArchiveVoiceSchema>;

const EntityCardSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["person", "event", "work", "artifact"]),
  facet: DossierFacetSchema,
  name: z.string().min(1),
  subtitle: z.string().min(1),
  dateLabel: z.string().min(1),
  region: WorldRegionSchema,
  shortBlurb: z.string().min(1),
  longBlurb: z.string().min(1),
  coords: CoordsSchema.optional(),
  media: MediaAssetSchema.optional(),
  linkedDossierSlug: z.string().min(1).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type EntityCard = z.infer<typeof EntityCardSchema>;

const dossierHead = {
  slug: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["place", "year"]),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  eraLabel: z.string().min(1),
  focalYear: YearSchema,
  yearSpan: z.tuple([YearSchema, YearSchema]),
  region: WorldRegionSchema,
  coords: CoordsSchema,
  zoom: z.number().min(1).max(12),
} as const;

export const DossierSchema = z
  .object({
    ...dossierHead,
    historianIntro: z.object({
      headline: z.string().min(1),
      paragraphs: z.array(z.string().min(1)).min(2),
      watchFor: z.array(z.string().min(1)).min(2),
      citations: z.array(z.string().min(1)).min(1),
    }),
    connections: z.array(ConnectionArcSchema),
    dynastyTree: z.array(DynastyNodeSchema),
    contemporaries: z.array(ContemporarySchema),
    voices: z.array(ArchiveVoiceSchema),
    entities: z.array(EntityCardSchema),
    relatedSlugs: z.array(z.string().min(1)),
    sources: z.array(SourceCitationSchema).min(1),
  })
  .superRefine((dossier, ctx) => {
    if (dossier.yearSpan[0] > dossier.yearSpan[1]) {
      ctx.addIssue({
        code: "custom",
        path: ["yearSpan"],
        message: "yearSpan start must not exceed end",
      });
    }
    const sourceIds = new Set(dossier.sources.map((s) => s.id));
    const checkCitations = (ids: string[], path: (string | number)[]) => {
      for (const id of ids) {
        if (!sourceIds.has(id)) {
          ctx.addIssue({
            code: "custom",
            path,
            message: `Dangling citation "${id}" not present in dossier sources`,
          });
        }
      }
    };
    checkCitations(dossier.historianIntro.citations, ["historianIntro", "citations"]);
    for (const [i, arc] of dossier.connections.entries()) {
      checkCitations(arc.citations, ["connections", i, "citations"]);
    }
    for (const [i, voice] of dossier.voices.entries()) {
      checkCitations([voice.citationId], ["voices", i, "citationId"]);
    }
    for (const [i, entity] of dossier.entities.entries()) {
      checkCitations(entity.citations, ["entities", i, "citations"]);
    }
  });
export type Dossier = z.infer<typeof DossierSchema>;

const DossierSummarySchema = z.object({
  ...dossierHead,
  lenses: z.array(MapLensSchema).min(1),
  counts: z.object({
    connections: z.number().int().nonnegative(),
    dynastyNodes: z.number().int().nonnegative(),
    voices: z.number().int().nonnegative(),
    entities: z.number().int().nonnegative(),
  }),
});
export type DossierSummary = z.infer<typeof DossierSummarySchema>;

export const HistoricalCitySchema = z.object({
  name: z.string().min(1),
  country: z.string(),
  coords: CoordsSchema,
  samples: z.array(z.tuple([YearSchema, z.number().positive()])).min(1),
});
export const HistoricalCitiesSchema = z.array(HistoricalCitySchema);
export type HistoricalCity = z.infer<typeof HistoricalCitySchema>;

export const LanguagePointSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  family: z.string().min(1),
  macroarea: z.string().min(1),
  coords: CoordsSchema,
  extinctYear: YearSchema.optional(),
});
export const LanguagePointsSchema = z.array(LanguagePointSchema);
export type LanguagePoint = z.infer<typeof LanguagePointSchema>;

const EraTileEntrySchema = z.object({
  id: z.enum(["ancient", "medieval", "early-modern", "modern"] satisfies [
    EraTileId,
    ...EraTileId[],
  ]),
  file: z.string().min(1),
  startYear: YearSchema,
  endYear: YearSchema,
  featureCount: z.number().int().nonnegative(),
});

export const AtlasIndexSchema = z.object({
  generatedAt: z.string().min(1),
  stats: z.object({
    politiesCount: z.number().int().nonnegative(),
    citiesCount: z.number().int().nonnegative(),
    languagesCount: z.number().int().nonnegative(),
    dossiersCount: z.number().int().nonnegative(),
    beaconsCount: z.number().int().nonnegative(),
  }),
  tiles: z.object({
    landFile: z.string().min(1),
    eras: z.array(EraTileEntrySchema).min(1),
  }),
  beacons: z.array(StoryBeaconSchema).min(1),
  globalArcs: z.array(ConnectionArcSchema),
  dossiers: z.array(DossierSummarySchema).min(1),
});
export type AtlasIndex = z.infer<typeof AtlasIndexSchema>;
