import { z } from "zod";
import type { AksharaBookSummary, MuseumArtifact, PostmarkDispatch } from "./archives.ts";
import {
  cityEnrichmentFields,
  type DossierSummary,
  type HistoricalCity,
  type LanguagePoint,
  LanguagePointSchema,
} from "./atlas.ts";
import { type Coords, CoordsSchema, haversineKm, interpolateCityPopulation } from "./geo.ts";
import { WorldRegionSchema } from "./lenses.ts";
import { HttpUrlSchema, MUSEUM_PROVIDER_LABELS, QidSchema } from "./provenance.ts";
import { type Year, YearSchema } from "./time.ts";

const polityMetaFields = {
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  qid: QidSchema.optional(),
  nativeLabel: z.string().min(1).optional(),
  summary: z.string().min(1).optional(),
  dossierSlug: z.string().min(1).optional(),
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
} as const;

export const PolityIndexEntrySchema = z.object({
  id: z.number().int().nonnegative(),
  name: z.string().min(1),
  from: YearSchema,
  to: YearSchema,
  peakYear: YearSchema,
  coords: CoordsSchema,
  maxAreaKm2: z.number().nonnegative(),
  region: WorldRegionSchema.optional(),
  hasAlmanac: z.boolean().optional(),
  ...polityMetaFields,
});
export const PolitiesIndexSchema = z.array(PolityIndexEntrySchema);
export type PolityIndexEntry = z.infer<typeof PolityIndexEntrySchema>;

/** Eight map tones; neighbouring polities never share one (greedy-coloured in the pipeline). */
export const POLITY_TONE_COUNT = 8;
export const PolityTonesSchema = z.object({
  schemaVersion: z.literal(1),
  tones: z.array(z.array(z.string().min(1))).length(POLITY_TONE_COUNT),
});
export type PolityTones = z.infer<typeof PolityTonesSchema>;

/** Thinned land silhouette for decorative mini globes (never for borders or claims). */
export const LandOutlineSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.string().min(1),
  rings: z.array(z.array(z.tuple([z.number(), z.number()])).min(3)),
});
export type LandOutline = z.infer<typeof LandOutlineSchema>;

export const GroundTileSchema = z.object({
  schemaVersion: z.literal(1),
  tileKey: z.string().regex(/^\d+_\d+$/),
  cells: z.record(z.string().regex(/^\d+$/), z.array(z.number().int())),
});
export type GroundTile = z.infer<typeof GroundTileSchema>;

export const GroundManifestSchema = z.object({
  schemaVersion: z.literal(1),
  stepDeg: z.number().positive(),
  tileDeg: z.number().positive(),
  nx: z.number().int().positive(),
  ny: z.number().int().positive(),
  totalCells: z.number().int().nonnegative(),
  politiesCount: z.number().int().nonnegative(),
  tiles: z.record(z.string().regex(/^\d+_\d+$/), z.number().int().nonnegative()),
});
export type GroundManifest = z.infer<typeof GroundManifestSchema>;

const GroundStratumSchema = z.object({
  polityId: z.number().int().nonnegative(),
  name: z.string().min(1),
  from: YearSchema,
  to: YearSchema,
  peakYear: YearSchema,
  activeAtYear: z.boolean(),
  ...polityMetaFields,
});
export type GroundStratum = z.infer<typeof GroundStratumSchema>;

export const GroundNearbyCitySchema = z.object({
  name: z.string().min(1),
  country: z.string(),
  coords: CoordsSchema,
  distanceKm: z.number().nonnegative(),
  populationAtYear: z.number().int().positive().optional(),
  peakYear: YearSchema,
  peakPopulation: z.number().int().positive(),
  samples: z.array(z.tuple([YearSchema, z.number().positive()])).min(1),
  ...cityEnrichmentFields,
});
export type GroundNearbyCity = z.infer<typeof GroundNearbyCitySchema>;

export const GroundNearbyLanguageSchema = LanguagePointSchema.pick({
  id: true,
  name: true,
  family: true,
  macroarea: true,
  coords: true,
}).extend({
  distanceKm: z.number().nonnegative(),
  isFamilyHomeland: z.boolean(),
  activeAtYear: z.boolean(),
});

export const GroundNearbyArchiveSchema = z.object({
  kind: z.enum(["postmark", "akshara-book", "artifact"]),
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  year: YearSchema,
  coords: CoordsSchema,
  distanceKm: z.number().nonnegative(),
  dossierSlug: z.string().min(1).optional(),
  entitySlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});
export type GroundNearbyArchive = z.infer<typeof GroundNearbyArchiveSchema>;

export const GroundNearbyDossierSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  eraLabel: z.string().min(1),
  focalYear: YearSchema,
  region: WorldRegionSchema,
  coords: CoordsSchema,
  distanceKm: z.number().nonnegative(),
});

export const GroundDrillResponseSchema = z.object({
  schemaVersion: z.literal(1),
  coords: CoordsSchema,
  cellCoords: CoordsSchema,
  year: YearSchema,
  source: z.enum(["d1", "static"]),
  isOcean: z.boolean(),
  snappedKm: z.number().nonnegative(),
  activeStrata: z.array(GroundStratumSchema),
  strata: z.array(GroundStratumSchema),
  nearbyCities: z.array(GroundNearbyCitySchema),
  nearbyLanguages: z.array(GroundNearbyLanguageSchema),
  nearbyArchives: z.array(GroundNearbyArchiveSchema),
  nearbyDossiers: z.array(GroundNearbyDossierSchema),
});
export type GroundDrillResponse = z.infer<typeof GroundDrillResponseSchema>;

function buildStratum(
  polityId: number,
  from: number,
  to: number,
  meta: PolityIndexEntry,
  year: Year,
): GroundStratum {
  return {
    polityId,
    name: meta.name,
    from: from as Year,
    to: to as Year,
    peakYear: meta.peakYear,
    activeAtYear: year >= from && year <= to,
    ...(meta.slug ? { slug: meta.slug } : {}),
    ...(meta.qid ? { qid: meta.qid } : {}),
    ...(meta.nativeLabel ? { nativeLabel: meta.nativeLabel } : {}),
    ...(meta.summary ? { summary: meta.summary } : {}),
    ...(meta.dossierSlug ? { dossierSlug: meta.dossierSlug } : {}),
    ...(meta.entitySlug ? { entitySlug: meta.entitySlug } : {}),
  };
}

/** Decode packed `[polityId, from, to, ...]` triples into sorted `GroundStratum` entries. */
export function unpackGroundStrata(
  packed: readonly number[],
  politiesById: ReadonlyMap<number, PolityIndexEntry>,
  year: Year,
): GroundStratum[] {
  const out: GroundStratum[] = [];
  for (let i = 0; i + 2 < packed.length; i += 3) {
    const polityId = packed[i];
    const from = packed[i + 1];
    const to = packed[i + 2];
    if (polityId === undefined || !from || !to) continue;
    const meta = politiesById.get(polityId);
    if (meta) out.push(buildStratum(polityId, from, to, meta, year));
  }
  out.sort((a, b) => a.from - b.from || a.to - b.to || a.name.localeCompare(b.name));
  return out;
}

function toGroundNearbyCity(
  city: HistoricalCity,
  distanceKm: number,
  year: Year,
): GroundNearbyCity | null {
  const peak = [...city.samples].sort((a, b) => b[1] - a[1])[0] ?? city.samples[0];
  if (!peak) return null;
  const popAtYear = interpolateCityPopulation(city, year);
  return {
    name: city.name,
    country: city.country,
    coords: city.coords,
    distanceKm,
    ...(popAtYear !== null ? { populationAtYear: popAtYear } : {}),
    peakYear: peak[0],
    peakPopulation: peak[1],
    samples: [...city.samples],
    ...(city.blurb ? { blurb: city.blurb } : {}),
    ...(city.signatureDetail ? { signatureDetail: city.signatureDetail } : {}),
    ...(city.wikipediaUrl ? { wikipediaUrl: city.wikipediaUrl } : {}),
    ...(city.modelMeta ? { modelMeta: city.modelMeta } : {}),
    ...(city.dossierSlug ? { dossierSlug: city.dossierSlug } : {}),
    ...(city.entitySlug ? { entitySlug: city.entitySlug } : {}),
  };
}

function collectNearbyCities(
  coords: Coords,
  year: Year,
  cities: readonly HistoricalCity[],
): GroundNearbyCity[] {
  const list: GroundNearbyCity[] = [];
  for (const city of cities) {
    const distanceKm = haversineKm(coords, city.coords);
    if (distanceKm > 450) continue;
    const item = toGroundNearbyCity(city, distanceKm, year);
    if (item) list.push(item);
  }
  list.sort(
    (a, b) =>
      Number(b.populationAtYear !== undefined) - Number(a.populationAtYear !== undefined) ||
      a.distanceKm - b.distanceKm ||
      b.peakPopulation - a.peakPopulation,
  );
  return list.slice(0, 6);
}

function collectNearbyLanguages(coords: Coords, year: Year, languages: readonly LanguagePoint[]) {
  const list: z.infer<typeof GroundNearbyLanguageSchema>[] = [];
  for (const lang of languages) {
    const distanceKm = haversineKm(coords, lang.coords);
    if (distanceKm > 450) continue;
    const activeAtYear =
      (lang.activeFrom === undefined || year >= lang.activeFrom) &&
      (lang.activeTo === undefined || year <= lang.activeTo);
    list.push({
      id: lang.id,
      name: lang.name,
      family: lang.family,
      macroarea: lang.macroarea,
      coords: lang.coords,
      distanceKm,
      isFamilyHomeland: Boolean(lang.isFamilyHomeland),
      activeAtYear,
    });
  }
  list.sort(
    (a, b) =>
      Number(b.activeAtYear) - Number(a.activeAtYear) ||
      Number(b.isFamilyHomeland) - Number(a.isFamilyHomeland) ||
      a.distanceKm - b.distanceKm,
  );
  return list.slice(0, 10);
}

export type CatalogArchiveItem = Omit<GroundNearbyArchive, "distanceKm">;

/** Flatten postmarks, Akshara books, and museum/mint artifacts into a uniform spatial catalog list. */
export function flattenArchivesCatalog(input: {
  postmarks: readonly PostmarkDispatch[];
  books: readonly AksharaBookSummary[];
  artifacts: readonly MuseumArtifact[];
}): CatalogArchiveItem[] {
  const items: CatalogArchiveItem[] = [];
  for (const p of input.postmarks) {
    items.push({
      kind: "postmark",
      id: p.id,
      title: p.recipient ? `${p.sender} → ${p.recipient}` : p.sender,
      subtitle: `${p.dateline} · ${p.origin.name}`,
      year: p.year,
      coords: p.origin.coords,
      ...(p.dossierSlug ? { dossierSlug: p.dossierSlug } : {}),
    });
  }
  for (const b of input.books) {
    items.push({
      kind: "akshara-book",
      id: b.bookId,
      title: b.title,
      subtitle: `${b.authors[0] ?? "Project Akshara"} (${b.publicationYear}) · ${b.tablesCount} tables`,
      year: b.focalYear,
      coords: b.coords,
      ...(b.linkedDossierSlug ? { dossierSlug: b.linkedDossierSlug } : {}),
    });
  }
  for (const a of input.artifacts) {
    items.push({
      kind: "artifact",
      id: a.id,
      title: a.title,
      subtitle: `${MUSEUM_PROVIDER_LABELS[a.provider]} · ${a.dateLabel} · ${a.origin.name}`,
      year: a.focalYear,
      coords: a.origin.coords,
      ...(a.dossierSlug ? { dossierSlug: a.dossierSlug } : {}),
      ...(a.entitySlug ? { entitySlug: a.entitySlug } : {}),
    });
  }
  return items;
}

function collectNearbyArchives(
  coords: Coords,
  year: Year,
  postmarks: readonly PostmarkDispatch[],
  books: readonly AksharaBookSummary[],
  artifacts: readonly MuseumArtifact[],
): GroundNearbyArchive[] {
  const items: Array<GroundNearbyArchive & { score: number }> = [];
  for (const entry of flattenArchivesCatalog({ postmarks, books, artifacts })) {
    const distanceKm = haversineKm(coords, entry.coords);
    if (distanceKm > 550) continue;
    const score = distanceKm + Math.min(350, Math.abs(year - entry.year) * 0.45);
    items.push({ ...entry, distanceKm, score });
  }
  items.sort((a, b) => a.score - b.score || a.distanceKm - b.distanceKm);
  return items.slice(0, 8).map(({ score: _score, ...rest }) => rest);
}

function collectNearbyDossiers(coords: Coords, dossiers: readonly DossierSummary[]) {
  const ranked = dossiers
    .map((d) => ({
      slug: d.slug,
      title: d.title,
      subtitle: d.subtitle,
      eraLabel: d.eraLabel,
      focalYear: d.focalYear,
      region: d.region,
      coords: d.coords,
      distanceKm: haversineKm(coords, d.coords),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const regional = ranked.filter((d) => d.distanceKm <= 1400).slice(0, 5);
  return regional.length > 0 ? regional : ranked.slice(0, 3);
}

/** Assemble and schema-validate a full stratigraphic Ground Drill payload for Worker or Static clients. */
export function assembleGroundDrill(input: {
  coords: Coords;
  cellCoords: Coords;
  year: Year;
  source: "d1" | "static";
  snappedKm: number;
  strata: GroundStratum[];
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  postmarks: readonly PostmarkDispatch[];
  books: readonly AksharaBookSummary[];
  artifacts: readonly MuseumArtifact[];
  dossiers: readonly DossierSummary[];
}): GroundDrillResponse {
  const activeStrata = input.strata.filter((s) => s.activeAtYear);
  return GroundDrillResponseSchema.parse({
    schemaVersion: 1,
    coords: input.coords,
    cellCoords: input.cellCoords,
    year: input.year,
    source: input.source,
    isOcean: input.strata.length === 0,
    snappedKm: input.snappedKm,
    activeStrata,
    strata: input.strata,
    nearbyCities: collectNearbyCities(input.coords, input.year, input.cities),
    nearbyLanguages: collectNearbyLanguages(input.coords, input.year, input.languages),
    nearbyArchives: collectNearbyArchives(
      input.coords,
      input.year,
      input.postmarks,
      input.books,
      input.artifacts,
    ),
    nearbyDossiers: collectNearbyDossiers(input.coords, input.dossiers),
  });
}

/** Quantize a coordinate to 0.05-degree (~5 km) tiles for cache-friendly nearby queries. */
export function roundCoordToGrid(value: number): number {
  return Math.round(value * 20) / 20;
}

export const NearbyWikiPlaceSchema = z.object({
  title: z.string().min(1),
  pageId: z.number().int().positive(),
  distMeters: z.number().nonnegative(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  url: HttpUrlSchema,
});
export type NearbyWikiPlace = z.infer<typeof NearbyWikiPlaceSchema>;

export const NearbyWikiResponseSchema = z.object({
  schemaVersion: z.literal(1),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  places: z.array(NearbyWikiPlaceSchema),
});
export type NearbyWikiResponse = z.infer<typeof NearbyWikiResponseSchema>;
