import { z } from "zod";
import { rabbitHoleShelfFields } from "./culture.ts";
import { CoordsSchema } from "./geo.ts";
import { INSIGHT_OVERLAY_SHAPE, verifyInsightCitations } from "./insights.ts";
import { DossierFacetSchema, MapLensSchema, WorldRegionSchema } from "./lenses.ts";
import {
  BacklinkSchema,
  HttpUrlSchema,
  MediaAssetSchema,
  ModelAttributionSchema,
  MuseumProviderSchema,
  QidSchema,
  SourceCitationSchema,
  verifyCitationIds,
  WikiLinkSchema,
} from "./provenance.ts";
import { SynthesisMetaSchema } from "./synthesis.ts";
import { type EraTileId, YearSchema } from "./time.ts";

const PlacePinSchema = z.object({
  name: z.string().min(1),
  coords: CoordsSchema,
});

const ArcKindSchema = z.enum([
  "trade",
  "crop",
  "migration",
  "pilgrimage",
  "script",
  "diplomacy",
  "letter",
  "conflict",
  "plague",
  "craft",
  "etymology",
  "finance",
  "science",
  "ecology",
]);
export type ArcKind = z.infer<typeof ArcKindSchema>;

export const ARC_KIND_META: Record<ArcKind, { label: string; color: string; dashed: boolean }> = {
  trade: { label: "Trade", color: "#147D64", dashed: false },
  crop: { label: "Crop Exchange", color: "#15803D", dashed: false },
  migration: { label: "Migration", color: "#26547C", dashed: false },
  pilgrimage: { label: "Pilgrimage", color: "#B45309", dashed: false },
  script: { label: "Script & Text", color: "#D97706", dashed: false },
  diplomacy: { label: "Diplomacy", color: "#0E7490", dashed: false },
  letter: { label: "Postmark", color: "#7C3AED", dashed: false },
  conflict: { label: "Conflict", color: "#C83E2B", dashed: true },
  plague: { label: "Shock / Plague", color: "#991B1B", dashed: true },
  craft: { label: "Craft & Science", color: "#0F62FE", dashed: false },
  etymology: { label: "Word & Script Drift", color: "#9333EA", dashed: false },
  finance: { label: "Credit & Coin", color: "#0D9488", dashed: false },
  science: { label: "Sky, Math & Medicine", color: "#2563EB", dashed: false },
  ecology: { label: "Climate & Ecology", color: "#65A30D", dashed: true },
};

const ConnectionArcSchema = z.object({
  id: z.string().min(1),
  kind: ArcKindSchema,
  lenses: z.array(MapLensSchema).min(1),
  from: PlacePinSchema,
  to: PlacePinSchema,
  yearSpan: z.tuple([YearSchema, YearSchema]),
  label: z.string().min(1),
  summary: z.string().min(1),
  dossierSlug: z.string().min(1).optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type ConnectionArc = z.infer<typeof ConnectionArcSchema>;

/**
 * Arcs whose own note sets two places side by side ("While Song builders…, Pohnpeian engineers…") and
 * records no contact between them. They are worth reading, but drawing one as a route, or listing it
 * among contacts, would claim a meeting no source attests.
 */
const COMPARISON_ARCS: ReadonlySet<string> = new Set([
  "arc-cahokia-chaco-solar",
  "arc-paris-brno-biology",
  "arc-m5-ghazna-chola-1030",
  "arc-m5-puebla-beijing-1690",
  "arc-m5-suriname-cambridge-1700",
  "arc-p6-makuria-ellora",
  "arc-p6-gondar-amritsar",
  "arc-p6-gondar-beijing",
  "arc-p6-pyu-aksum",
  "arc-p6-nanmadol-hangzhou",
  "arc-p6-nanmadol-angkor",
  "arc-p6-kashmir-komnene",
  "arc-p6-simaqian-meroe",
  "arc-p6-silla-palenque",
  "arc-p6-sogdia-aksum",
  "arc-p6-ugarit-anyang",
  "arc-p6-amazonia-djenne",
  "arc-p6-amazonia-bali",
  "arc-p6-texcoco-beijing",
  "arc-p6-texcoco-chimor",
  "arc-p6-cocoliztli-baku",
  "arc-p6-komnene-bagan",
  "arc-p6-komnene-hangzhou",
  "arc-p6-novgorod-ganghwa",
  "arc-p6-novgorod-hangzhou",
  "arc-p7-kartini-manila",
  "arc-p8-lapita-budj-bim-parallel",
]);

export function isComparisonArc(arc: Pick<ConnectionArc, "id">): boolean {
  return COMPARISON_ARCS.has(arc.id);
}

const StoryBeaconSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  placeLabel: z.string().min(1),
  hook: z.string().min(1),
  year: YearSchema,
  yearSpan: z.tuple([YearSchema, YearSchema]),
  lenses: z.array(MapLensSchema).min(1),
  region: WorldRegionSchema,
  coords: CoordsSchema,
  dossierSlug: z.string().min(1),
  citations: z.array(z.string().min(1)).min(1),
});
export type StoryBeacon = z.infer<typeof StoryBeaconSchema>;

const personCommonFields = {
  blurb: z.string().min(1),
  portrait: MediaAssetSchema.optional(),
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  qid: QidSchema.optional(),
  citations: z.array(z.string().min(1)).min(1),
} as const;

const DynastyNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  reignLabel: z.string().min(1),
  startYear: YearSchema,
  endYear: YearSchema,
  parentIds: z.array(z.string().min(1)),
  edgeKind: z
    .enum(["parent", "sibling", "consort", "predecessor", "usurper"])
    .optional()
    .default("parent"),
  highlight: z.boolean().optional(),
  ...personCommonFields,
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
  ...personCommonFields,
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
  modernizedExcerpt: z.string().min(20).optional(),
  arcId: z.string().min(1).optional(),
  editorialContext: z.string().min(1),
  citationId: z.string().min(1),
});
export type ArchiveVoice = z.infer<typeof ArchiveVoiceSchema>;

const EntityRecordKindSchema = z.enum(["person", "event", "work", "artifact", "place", "polity"]);
export type EntityRecordKind = z.infer<typeof EntityRecordKindSchema>;

const MultilingualPerspectiveSchema = z.object({
  lang: z.string().min(2).max(8),
  langLabel: z.string().min(1),
  nativeTitle: z.string().min(1),
  summary: z.string().min(1),
  englishContrast: z.string().min(16).optional(),
  url: HttpUrlSchema.optional(),
  citationId: z.string().min(1),
});
export type MultilingualPerspective = z.infer<typeof MultilingualPerspectiveSchema>;

const EntitySectionLinkSchema = z.object({
  text: z.string().min(1),
  targetSlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  wikipediaUrl: HttpUrlSchema.optional(),
});

const EntitySectionSchema = z.object({
  heading: z.string().min(1),
  facet: DossierFacetSchema.optional(),
  paragraphs: z.array(z.string().min(1)).min(1),
  links: z.array(EntitySectionLinkSchema).optional(),
});

const EntityRelationItemSchema = z.object({
  name: z.string().min(1),
  qid: QidSchema.optional(),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  wikipediaUrl: HttpUrlSchema.optional(),
});

const EntityRelationGroupSchema = z.object({
  label: z.string().min(1),
  items: z.array(EntityRelationItemSchema).min(1),
});

const EntityQuoteSchema = z.object({
  text: z.string().min(20),
  sourceTitle: z.string().min(1),
  sourceUrl: HttpUrlSchema,
  archive: z.enum(["wikisource", "wikiquote", "paper-lanterns", "akshara"]),
});

const FacetBriefingSchema = z.object({
  headline: z.string().min(8),
  summary: z.string().min(32),
  citations: z.array(z.string().min(1)).min(1),
});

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
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  qid: QidSchema.optional(),
  museumMeta: z
    .object({
      provider: MuseumProviderSchema,
      accessionOrId: z.string().min(1),
      repository: z.string().min(1),
      objectUrl: HttpUrlSchema,
      medium: z.string().min(1).optional(),
    })
    .optional(),
  citations: z.array(z.string().min(1)).min(1),
});
export type EntityCard = z.infer<typeof EntityCardSchema>;

const entityHead = {
  slug: z.string().regex(/^[a-z0-9-]+$/),
  qid: QidSchema.optional(),
  kind: EntityRecordKindSchema,
  name: z.string().min(1),
  nativeLabel: z.string().optional(),
  subtitle: z.string().min(1),
  dateLabel: z.string().min(1),
  focalYear: YearSchema,
  region: WorldRegionSchema,
  coords: CoordsSchema.optional(),
  shortBlurb: z.string().min(1),
} as const;

const EntitySummarySchema = z.object({
  ...entityHead,
  thumbUrl: HttpUrlSchema.optional(),
  primaryDossierSlug: z.string().min(1),
  aliases: z.array(z.string().min(1)).optional(),
});
export const EntitySummariesSchema = z.array(EntitySummarySchema);
export type EntitySummary = z.infer<typeof EntitySummarySchema>;

/** A link to a reference work that has its own entry on the subject; the text stays there. */
export const ReadFurtherLinkSchema = z.object({
  work: z.string().min(1),
  url: HttpUrlSchema,
});
export type ReadFurtherLink = z.infer<typeof ReadFurtherLinkSchema>;

export const EntityRecordSchema = z
  .object({
    schemaVersion: z.literal(1),
    ...entityHead,
    media: MediaAssetSchema.optional(),
    paragraphs: z.array(z.string().min(1)).min(1),
    weirdFact: z.string().min(20).max(280).optional(),
    sections: z.array(EntitySectionSchema).optional(),
    relations: z.array(EntityRelationGroupSchema).optional(),
    primaryQuote: EntityQuoteSchema.optional(),
    gallery: z.array(MediaAssetSchema).optional(),
    facts: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })),
    multilingual: z.array(MultilingualPerspectiveSchema),
    dossierLinks: z
      .array(
        z.object({
          slug: z.string().min(1),
          title: z.string().min(1),
          eraLabel: z.string().min(1),
          roleInStory: z.string().min(1),
        }),
      )
      .min(1),
    relatedEntities: z.array(
      z.object({
        slug: z.string().min(1),
        name: z.string().min(1),
        subtitle: z.string().min(1),
        kind: EntityRecordKindSchema,
      }),
    ),
    wikipediaUrl: HttpUrlSchema.optional(),
    wikiLinks: z.array(WikiLinkSchema).max(40).optional(),
    backlinks: z.array(BacklinkSchema).max(8).optional(),
    readFurther: z.array(ReadFurtherLinkSchema).max(8).optional(),
    modelMeta: ModelAttributionSchema.optional(),
    sources: z.array(SourceCitationSchema).min(1),
  })
  .superRefine((entity, ctx) => {
    const sourceIds = new Set(entity.sources.map((s) => s.id));
    for (const [i, item] of entity.multilingual.entries()) {
      verifyCitationIds(sourceIds, [item.citationId], ["multilingual", i, "citationId"], ctx);
    }
  });
export type EntityRecord = z.infer<typeof EntityRecordSchema>;

const ArchivalTableSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  columns: z.array(z.string().min(1)).min(2),
  rows: z.array(z.array(z.string())).min(1),
  sourceBookId: z.string().min(1).optional(),
  printedFolio: z.string().min(1).optional(),
  arithmeticVerified: z.boolean().optional(),
  totalBookTables: z.number().int().positive().optional(),
  citationId: z.string().min(1),
});
export type ArchivalTable = z.infer<typeof ArchivalTableSchema>;

const BridgeCardSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  eraLabel: z.string().min(1),
  focalYear: YearSchema,
  region: WorldRegionSchema,
  whyRelated: z.string().min(1),
  bridgeKind: z.enum(["direct", "same-sky", "unexpected-rhyme"]).optional(),
  sharedSignal: z.string().min(3).max(90).optional(),
});
export type BridgeCard = z.infer<typeof BridgeCardSchema>;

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

function verifyOptionalFacetBriefings(
  sourceIds: Set<string>,
  facetBriefings: Partial<Record<string, { citations: readonly string[] }>> | undefined,
  ctx: z.RefinementCtx,
): void {
  if (!facetBriefings) return;
  for (const [facet, briefing] of Object.entries(facetBriefings)) {
    if (briefing) {
      verifyCitationIds(sourceIds, briefing.citations, ["facetBriefings", facet, "citations"], ctx);
    }
  }
}

export const DossierSchema = z
  .object({
    schemaVersion: z.literal(1),
    ...dossierHead,
    historianIntro: z.object({
      headline: z.string().min(1),
      paragraphs: z.array(z.string().min(1)).min(2),
      watchFor: z.array(z.string().min(1)).min(2),
      citations: z.array(z.string().min(1)).min(1),
    }),
    lineageKind: z.enum(["dynasty", "intellectual", "institutional"]).optional(),
    historiographicalNote: z.string().min(20).optional(),
    historiographicalCitations: z.array(z.string().min(1)).optional(),
    facetBriefings: z.partialRecord(DossierFacetSchema, FacetBriefingSchema).optional(),
    ...INSIGHT_OVERLAY_SHAPE,
    connections: z.array(ConnectionArcSchema),
    dynastyTree: z.array(DynastyNodeSchema),
    contemporaries: z.array(ContemporarySchema),
    voices: z.array(ArchiveVoiceSchema),
    entities: z.array(EntityCardSchema),
    archivalTable: ArchivalTableSchema.optional(),
    multilingualPerspectives: z.array(MultilingualPerspectiveSchema).optional(),
    peekDoors: z.array(EntitySummarySchema).optional(),
    relatedCards: z.array(BridgeCardSchema),
    hostPolitySlug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    ...rabbitHoleShelfFields,
    synthesisMeta: SynthesisMetaSchema.optional(),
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
    verifyCitationIds(sourceIds, dossier.historianIntro.citations, ["historianIntro"], ctx);
    if (dossier.historiographicalCitations) {
      verifyCitationIds(
        sourceIds,
        dossier.historiographicalCitations,
        ["historiographicalCitations"],
        ctx,
      );
    }
    verifyOptionalFacetBriefings(sourceIds, dossier.facetBriefings, ctx);
    verifyInsightCitations(sourceIds, dossier, ctx);
    for (const [i, arc] of dossier.connections.entries()) {
      verifyCitationIds(sourceIds, arc.citations, ["connections", i, "citations"], ctx);
    }
    for (const [i, node] of dossier.dynastyTree.entries()) {
      verifyCitationIds(sourceIds, node.citations, ["dynastyTree", i, "citations"], ctx);
    }
    for (const [i, person] of dossier.contemporaries.entries()) {
      verifyCitationIds(sourceIds, person.citations, ["contemporaries", i, "citations"], ctx);
      if (person.birthYear > dossier.yearSpan[1] || person.deathYear < dossier.yearSpan[0]) {
        ctx.addIssue({
          code: "custom",
          path: ["contemporaries", i],
          message: `${person.name} (${person.birthYear}..${person.deathYear}) does not overlap ${dossier.yearSpan[0]}..${dossier.yearSpan[1]}`,
        });
      }
    }
    for (const [i, voice] of dossier.voices.entries()) {
      verifyCitationIds(sourceIds, [voice.citationId], ["voices", i, "citationId"], ctx);
    }
    for (const [i, entity] of dossier.entities.entries()) {
      verifyCitationIds(sourceIds, entity.citations, ["entities", i, "citations"], ctx);
    }
    if (dossier.archivalTable) {
      verifyCitationIds(sourceIds, [dossier.archivalTable.citationId], ["archivalTable"], ctx);
    }
    for (const [i, item] of (dossier.multilingualPerspectives ?? []).entries()) {
      verifyCitationIds(
        sourceIds,
        [item.citationId],
        ["multilingualPerspectives", i, "citationId"],
        ctx,
      );
    }
    for (const [i, note] of (dossier.fromTheSource ?? []).entries()) {
      verifyCitationIds(sourceIds, [note.citationId], ["fromTheSource", i, "citationId"], ctx);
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

const TrailStopSchema = z.object({
  step: z.number().int().positive(),
  placeName: z.string().min(1),
  coords: CoordsSchema,
  year: YearSchema,
  eraLabel: z.string().min(1),
  headline: z.string().min(1),
  detail: z.string().min(1),
  dossierSlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  arcToNext: ConnectionArcSchema.optional(),
  citations: z.array(z.string().min(1)).min(1),
});

export const ORIGIN_TRAIL_THEMES = [
  "kitchen-crops",
  "words-scripts",
  "numbers-money",
  "science-medicine",
  "craft-music-games",
  "faiths-ideas",
] as const;
const OriginTrailThemeSchema = z.enum(ORIGIN_TRAIL_THEMES);
export type OriginTrailTheme = z.infer<typeof OriginTrailThemeSchema>;
export const TRAIL_THEME_LABELS: Record<OriginTrailTheme, string> = {
  "kitchen-crops": "Kitchen & Crops",
  "words-scripts": "Words & Scripts",
  "numbers-money": "Numbers & Money",
  "science-medicine": "Science & Medicine",
  "craft-music-games": "Craft, Music & Games",
  "faiths-ideas": "Faiths & Ideas",
};

const trailHead = {
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  everydayItem: z.string().min(1),
  hook: z.string().min(1),
  accentColor: z.string().min(1),
  theme: OriginTrailThemeSchema.optional(),
  lenses: z.array(MapLensSchema).min(1),
  yearSpan: z.tuple([YearSchema, YearSchema]),
} as const;

const OriginTrailSummarySchema = z.object({
  ...trailHead,
  stopCount: z.number().int().min(3),
  stopCoords: z.array(CoordsSchema).min(2).optional(),
  /** When and where each stop is, in the order of `stopCoords`: what the map needs to place a thing in a year. */
  stopMarks: z.array(z.object({ year: YearSchema, place: z.string().min(1) })).optional(),
});
export type OriginTrailSummary = z.infer<typeof OriginTrailSummarySchema>;

export const OriginTrailSchema = z
  .object({
    schemaVersion: z.literal(1),
    ...trailHead,
    summary: z.string().min(1),
    stops: z.array(TrailStopSchema).min(3),
    wikiLinks: z.array(WikiLinkSchema).max(6).optional(),
    sources: z.array(SourceCitationSchema).min(1),
  })
  .superRefine((trail, ctx) => {
    const sourceIds = new Set(trail.sources.map((s) => s.id));
    for (const [i, stop] of trail.stops.entries()) {
      verifyCitationIds(sourceIds, stop.citations, ["stops", i, "citations"], ctx);
      if (stop.arcToNext) {
        verifyCitationIds(sourceIds, stop.arcToNext.citations, ["stops", i, "arcToNext"], ctx);
      }
    }
  });
export type OriginTrail = z.infer<typeof OriginTrailSchema>;
export const OriginTrailsSchema = z.array(OriginTrailSchema);

export const cityEnrichmentFields = {
  blurb: z.string().min(1).max(260).optional(),
  signatureDetail: z.string().min(1).max(280).optional(),
  wikipediaUrl: HttpUrlSchema.optional(),
  modelMeta: ModelAttributionSchema.optional(),
  dossierSlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
} as const;

export const HistoricalCitySchema = z.object({
  name: z.string().min(1),
  country: z.string(),
  coords: CoordsSchema,
  samples: z.array(z.tuple([YearSchema, z.number().positive()])).min(1),
  endedYear: YearSchema.optional(),
  ...cityEnrichmentFields,
});
export const HistoricalCitiesSchema = z.array(HistoricalCitySchema);
export type HistoricalCity = z.infer<typeof HistoricalCitySchema>;

export const LanguagePointSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  family: z.string().min(1),
  macroarea: z.string().min(1),
  coords: CoordsSchema,
  activeFrom: YearSchema.optional(),
  activeTo: YearSchema.optional(),
  isFamilyHomeland: z.boolean().optional(),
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

const AtlasStatsSchema = z.object({
  politiesCount: z.number().int().nonnegative(),
  citiesCount: z.number().int().nonnegative(),
  languagesCount: z.number().int().nonnegative(),
  dossiersCount: z.number().int().nonnegative(),
  beaconsCount: z.number().int().nonnegative(),
  trailsCount: z.number().int().nonnegative(),
  entitiesCount: z.number().int().nonnegative(),
  lettersCount: z.number().int().nonnegative(),
  aksharaBooksCount: z.number().int().nonnegative(),
  aksharaTablesCount: z.number().int().nonnegative(),
  museumCount: z.number().int().nonnegative(),
});

function verifyBeaconCitations(
  index: { beacons: readonly StoryBeacon[]; sources: readonly { id: string }[] },
  ctx: z.RefinementCtx,
): Set<string> {
  const sourceIds = new Set(index.sources.map((s) => s.id));
  for (const [i, beacon] of index.beacons.entries()) {
    verifyCitationIds(sourceIds, beacon.citations, ["beacons", i, "citations"], ctx);
  }
  return sourceIds;
}

export const AtlasIndexSchema = z
  .object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().min(1),
    stats: AtlasStatsSchema,
    tiles: z.object({
      landFile: z.string().min(1),
      detailFile: z.string().min(1).optional(),
      /** Shaded-relief raster PMTiles archive, when the relief step has run. */
      reliefFile: z.string().min(1).optional(),
      /** Legacy shaded-relief {z}/{y}/{x} template fallback. */
      reliefTemplate: z.string().min(1).optional(),
      eras: z.array(EraTileEntrySchema).min(1),
    }),
    beacons: z.array(StoryBeaconSchema).default([]),
    globalArcs: z.array(ConnectionArcSchema),
    trails: z.array(OriginTrailSummarySchema).default([]),
    dossiers: z.array(DossierSummarySchema).min(1),
    sources: z.array(SourceCitationSchema).default([]),
  })
  .superRefine((index, ctx) => {
    const sourceIds = verifyBeaconCitations(index, ctx);
    for (const [i, arc] of index.globalArcs.entries()) {
      verifyCitationIds(sourceIds, arc.citations, ["globalArcs", i, "citations"], ctx);
    }
  });
export const GlobalArcsSchema = z.array(ConnectionArcSchema);
export type AtlasIndex = z.infer<typeof AtlasIndexSchema>;

export const BeaconsIndexSchema = z
  .object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().min(1),
    beacons: z.array(StoryBeaconSchema).min(1),
    sources: z.array(SourceCitationSchema),
  })
  .superRefine((index, ctx) => {
    verifyBeaconCitations(index, ctx);
  });
export type BeaconsIndex = z.infer<typeof BeaconsIndexSchema>;

export const TrailsIndexSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().min(1),
  trails: z.array(OriginTrailSummarySchema).min(1),
});
export type TrailsIndex = z.infer<typeof TrailsIndexSchema>;

const SpanListSchema = z.array(z.tuple([YearSchema, YearSchema]));
/**
 * The years each lens's own records cover, with nothing else: enough to count what a lens holds in
 * a year and to draw its shape on the time bar without loading the records themselves.
 */
export const LensSpansSchema = z.object({
  schemaVersion: z.literal(1),
  beliefs: SpanListSchema,
  shocks: SpanListSchema,
  craft: SpanListSchema,
  voices: SpanListSchema,
});
export type LensSpans = z.infer<typeof LensSpansSchema>;

export const ApiManifestSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().min(1),
  siteUrl: HttpUrlSchema,
  stats: AtlasStatsSchema,
  lenses: z.array(MapLensSchema),
  facets: z.array(DossierFacetSchema),
  regions: z.array(WorldRegionSchema),
  dossierSlugs: z.array(z.string().min(1)),
  trailSlugs: z.array(z.string().min(1)),
  entitySlugs: z.array(z.string().min(1)),
  endpoints: z.object({
    index: z.string().min(1),
    beacons: z.string().min(1),
    trailsIndex: z.string().min(1),
    trails: z.string().min(1),
    cities: z.string().min(1),
    peoples: z.string().min(1),
    entitiesIndex: z.string().min(1),
    dossierPattern: z.string().min(1),
    trailPattern: z.string().min(1),
    entityPattern: z.string().min(1),
    archives: z.string().min(1),
    literatureArchives: z.string().min(1).optional(),
    insightsPattern: z.string().min(1).optional(),
    insights: z.record(z.string().min(1), z.string().min(1)).optional(),
    culture: z.string().min(1).optional(),
    cultureDensity: z.string().min(1).optional(),
    cultureShardPattern: z.string().min(1).optional(),
    politiesIndex: z.string().min(1),
    polityPattern: z.string().min(1),
    groundManifest: z.string().min(1),
    groundTilePattern: z.string().min(1),
    runtime: z.string().min(1),
    search: z.string().min(1),
    ground: z.string().min(1),
  }),
});
export type ApiManifest = z.infer<typeof ApiManifestSchema>;
