import {
  type ArchivesIndex,
  type AtlasIndex,
  assembleGroundDrill,
  buildStaticSearchCorpus,
  type Coords,
  cellToCenterCoords,
  cellToTileKey,
  coordsToCell,
  type DossierSummary,
  type EntitySummary,
  type GroundDrillResponse,
  GroundDrillResponseSchema,
  type GroundManifest,
  GroundManifestSchema,
  type GroundTile,
  GroundTileSchema,
  type HistoricalCity,
  type HistoricalConflict,
  HistoricalConflictsSchema,
  haversineKm,
  type LanguagePoint,
  type NearbyWikiResponse,
  NearbyWikiResponseSchema,
  neighborCellIds,
  type OriginTrail,
  type OriginTrailSummary,
  PolitiesIndexSchema,
  type PolityBrief,
  PolityBriefSchema,
  type PolityIndexEntry,
  type PolityTones,
  PolityTonesSchema,
  RealmPageSchema,
  type RealmSheet,
  type RuntimeCapabilities,
  RuntimeCapabilitiesSchema,
  rankStaticSearch,
  roundCoordToGrid,
  type SearchDocKind,
  type SearchResponse,
  SearchResponseSchema,
  type StaticSearchDoc,
  unpackGroundStrata,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import { dataUrl } from "#lib/api.ts";
import { round3 } from "#lib/search-href.ts";

export { searchHitHref } from "#lib/search-href.ts";

export interface StaticSearchContext {
  index: Pick<AtlasIndex, "dossiers">;
  trails: readonly (OriginTrail | OriginTrailSummary)[];
  entities: EntitySummary[];
  cities: HistoricalCity[];
  languages: LanguagePoint[];
  archives: ArchivesIndex | null;
}

interface GlobalSearchOptions {
  query: string;
  kind?: SearchDocKind | undefined;
  region?: WorldRegion | undefined;
  yearFrom?: Year | undefined;
  yearTo?: Year | undefined;
  limit?: number | undefined;
}

/** Resolve `[yearFrom, yearTo]` bounds for a search era preset. */
export function eraBounds(eraId: SearchEraId): { yearFrom?: Year; yearTo?: Year } {
  const era = SEARCH_ERAS.find((e) => e.id === eraId);
  return {
    ...(era?.yearFrom !== undefined ? { yearFrom: era.yearFrom } : {}),
    ...(era?.yearTo !== undefined ? { yearTo: era.yearTo } : {}),
  };
}

export type SearchEraId = "all" | "ancient" | "medieval" | "early-modern" | "modern";

export const SEARCH_ERAS: readonly {
  id: SearchEraId;
  label: string;
  shortLabel: string;
  yearFrom?: Year;
  yearTo?: Year;
}[] = [
  { id: "all", label: "All Eras", shortLabel: "All Eras" },
  {
    id: "ancient",
    label: "Ancient (-3400..499)",
    shortLabel: "Ancient",
    yearFrom: -3400,
    yearTo: 499,
  },
  {
    id: "medieval",
    label: "Medieval (500..1499)",
    shortLabel: "Medieval",
    yearFrom: 500,
    yearTo: 1499,
  },
  {
    id: "early-modern",
    label: "Early Modern (1500..1799)",
    shortLabel: "Early Modern",
    yearFrom: 1500,
    yearTo: 1799,
  },
  {
    id: "modern",
    label: "Modern (1800..2024)",
    shortLabel: "Modern",
    yearFrom: 1800,
    yearTo: 2024,
  },
];

const STATIC_FALLBACK_CAPS: RuntimeCapabilities = {
  schemaVersion: 1,
  mode: "static",
  d1Search: false,
  d1Ground: false,
  indexedDocs: 0,
  groundCells: 0,
};

const EMPTY_GROUND_MANIFEST: GroundManifest = {
  schemaVersion: 1,
  stepDeg: 0.5,
  tileDeg: 30,
  nx: 720,
  ny: 360,
  totalCells: 0,
  politiesCount: 0,
  tiles: {},
};

let runtimeCapsPromise: Promise<RuntimeCapabilities> | null = null;
let politiesPromise: Promise<PolityIndexEntry[]> | null = null;
let politiesByIdCache: ReadonlyMap<number, PolityIndexEntry> | null = null;
let groundManifestPromise: Promise<GroundManifest> | null = null;
const groundTileCache = new Map<string, Promise<GroundTile | null>>();
const polityBriefCache = new Map<string, Promise<RealmRecord | null>>();

interface CorpusCache {
  index: Pick<AtlasIndex, "dossiers">;
  trails: readonly (OriginTrail | OriginTrailSummary)[];
  entities: EntitySummary[];
  polities: PolityIndexEntry[];
  cities: HistoricalCity[];
  languages: LanguagePoint[];
  archives: ArchivesIndex | null;
  citiesLen: number;
  languagesLen: number;
  entitiesLen: number;
  docs: StaticSearchDoc[];
}

let corpusCache: CorpusCache | null = null;

/** Normalize raw map click / geolocation coordinates safely into WGS84 bounds. */
export function normalizeLngLat(lon: number, lat: number): Coords {
  const wrappedLon = lon === 180 ? 180 : ((((lon + 180) % 360) + 360) % 360) - 180;
  const clampedLat = Math.max(-90, Math.min(90, lat));
  return [round3(wrappedLon), round3(clampedLat)];
}

/** Format WGS84 coordinates as compact scholarly degrees (`28.61°N, 77.21°E`). */
export function formatCoords(coords: Coords): string {
  const latLabel = `${Math.abs(coords[1]).toFixed(2)}°${coords[1] >= 0 ? "N" : "S"}`;
  const lonLabel = `${Math.abs(coords[0]).toFixed(2)}°${coords[0] >= 0 ? "E" : "W"}`;
  return `${latLabel}, ${lonLabel}`;
}

/** Detect runtime Worker D1 capabilities once and degrade safely to static mode offline/in CI. */
export function getRuntimeCapabilities(): Promise<RuntimeCapabilities> {
  if (typeof window === "undefined") return Promise.resolve(STATIC_FALLBACK_CAPS);
  if (runtimeCapsPromise) return runtimeCapsPromise;
  runtimeCapsPromise = fetch("/api/v1/runtime.json")
    .then(async (res) => {
      if (!res.ok) return STATIC_FALLBACK_CAPS;
      return RuntimeCapabilitiesSchema.parse(await res.json());
    })
    .catch(() => STATIC_FALLBACK_CAPS);
  return runtimeCapsPromise;
}

/** Fetch and memoize the compact Cliopatria polity metadata index. */
export function loadPolitiesIndex(): Promise<PolityIndexEntry[]> {
  if (typeof window === "undefined") return Promise.resolve([]);
  if (politiesPromise) return politiesPromise;
  politiesPromise = fetch(dataUrl("/api/v1/polities-index.json"))
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const parsed = PolitiesIndexSchema.parse(await res.json());
      politiesByIdCache = new Map(parsed.map((p) => [p.id, p]));
      return parsed;
    })
    .catch(() => {
      politiesPromise = null;
      return [];
    });
  return politiesPromise;
}

/** Resolve a Cliopatria polity metadata row by URL slug or exact case-insensitive polity name. */
export async function findPolityEntry(slugOrName: string): Promise<PolityIndexEntry | undefined> {
  const trimmed = slugOrName.trim();
  if (!trimmed) return undefined;
  const list = await loadPolitiesIndex();
  const bySlug = list.find((p) => p.slug === trimmed);
  if (bySlug) return bySlug;
  const lower = trimmed.toLowerCase();
  return list.find((p) => p.name.toLowerCase() === lower);
}

/** A realm's brief, with the outlines its own page draws. */
export interface RealmRecord {
  brief: PolityBrief;
  sheet: RealmSheet | null;
}

/** Fetch and memoize a compiled Tier-1 PolityBrief JSON by URL slug. */
export function loadPolityBrief(slug: string): Promise<RealmRecord | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const clean = slug.trim();
  if (!clean) return Promise.resolve(null);
  const existing = polityBriefCache.get(clean);
  if (existing) return existing;
  const promise = fetch(dataUrl(`/api/v1/polities/${encodeURIComponent(clean)}.json`))
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: unknown = await res.json();
      return {
        brief: PolityBriefSchema.parse(raw),
        sheet: RealmPageSchema.safeParse(raw).data?.page.sheet ?? null,
      };
    })
    .catch(() => {
      polityBriefCache.delete(clean);
      return null;
    });
  polityBriefCache.set(clean, promise);
  return promise;
}

let realmTones: Promise<PolityTones["tones"]> | null = null;
/** The names of the realms drawn in each of the map's tones. */
export function loadRealmTones(): Promise<PolityTones["tones"]> {
  realmTones ??= fetch(dataUrl("/api/v1/polity-tones.json"))
    .then(async (res) => {
      if (!res.ok) throw new Error(`polity-tones.json ${res.status}`);
      return PolityTonesSchema.parse(await res.json()).tones;
    })
    .catch((err: unknown) => {
      realmTones = null;
      throw err;
    });
  return realmTones;
}

/** Fetch and memoize the 0.5-degree Ground stratigraphy shard manifest. */
export function loadGroundManifest(): Promise<GroundManifest> {
  if (typeof window === "undefined") return Promise.resolve(EMPTY_GROUND_MANIFEST);
  if (groundManifestPromise) return groundManifestPromise;
  groundManifestPromise = fetch(dataUrl("/api/v1/ground/manifest.json"))
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return GroundManifestSchema.parse(await res.json());
    })
    .catch(() => {
      groundManifestPromise = null;
      return EMPTY_GROUND_MANIFEST;
    });
  return groundManifestPromise;
}

function loadGroundTile(tileKey: string, manifest: GroundManifest): Promise<GroundTile | null> {
  if ((manifest.tiles[tileKey] ?? 0) <= 0) return Promise.resolve(null);
  const existing = groundTileCache.get(tileKey);
  if (existing) return existing;
  const promise = fetch(dataUrl(`/api/v1/ground/${tileKey}.json`)).then(async (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return GroundTileSchema.parse(await res.json());
  });
  groundTileCache.set(tileKey, promise);
  return promise.catch(() => {
    groundTileCache.delete(tileKey);
    return null;
  });
}

async function resolveBestCellPacked(
  coords: Coords,
  manifest: GroundManifest,
): Promise<{ bestId: number; snappedKm: number; packed: readonly number[] }> {
  const exactId = coordsToCell(coords).cellId;
  const candidates = neighborCellIds(coords, 1);
  const tileKeys = [...new Set(candidates.map(cellToTileKey))].filter(
    (key) => (manifest.tiles[key] ?? 0) > 0,
  );
  const loadedTiles = await Promise.all(
    tileKeys.map(async (key) => [key, await loadGroundTile(key, manifest)] as const),
  );
  const tileMap = new Map(
    loadedTiles.flatMap(([key, tile]) => (tile ? [[key, tile] as const] : [])),
  );

  const exactPacked = tileMap.get(cellToTileKey(exactId))?.cells[String(exactId)];
  if (exactPacked && exactPacked.length > 0) {
    return { bestId: exactId, snappedKm: 0, packed: exactPacked };
  }

  let bestId = exactId;
  let bestKm = Number.POSITIVE_INFINITY;
  let bestPacked: readonly number[] = [];
  for (const id of candidates) {
    if (id === exactId) continue;
    const packed = tileMap.get(cellToTileKey(id))?.cells[String(id)];
    if (!packed || packed.length === 0) continue;
    const km = haversineKm(coords, cellToCenterCoords(id));
    if (km < bestKm) {
      bestId = id;
      bestKm = km;
      bestPacked = packed;
    }
  }
  return {
    bestId,
    snappedKm: bestPacked.length > 0 ? bestKm : 0,
    packed: bestPacked,
  };
}

async function queryGroundStatic(
  coords: Coords,
  year: Year,
  ctx: StaticSearchContext & { dossiers?: DossierSummary[] },
): Promise<GroundDrillResponse> {
  const [polities, manifest] = await Promise.all([loadPolitiesIndex(), loadGroundManifest()]);
  const politiesById = politiesByIdCache ?? new Map(polities.map((p) => [p.id, p]));
  const { bestId, snappedKm, packed } = await resolveBestCellPacked(coords, manifest);
  const strata = unpackGroundStrata(packed, politiesById, year);
  return assembleGroundDrill({
    coords,
    cellCoords: cellToCenterCoords(bestId),
    year,
    source: "static",
    snappedKm,
    strata,
    cities: ctx.cities,
    languages: ctx.languages,
    postmarks: ctx.archives?.postmarkDispatches ?? [],
    books: ctx.archives?.aksharaBooks ?? [],
    artifacts: ctx.archives?.museumArtifacts ?? [],
    dossiers: ctx.dossiers ?? ctx.index.dossiers,
  });
}

/** Query 5,400 years of political, urban, linguistic, and archival stratigraphy for a coordinate. */
export async function queryGround(
  coords: Coords,
  year: Year,
  ctx: StaticSearchContext & { dossiers?: DossierSummary[] },
): Promise<GroundDrillResponse> {
  const caps = await getRuntimeCapabilities();
  if (caps.d1Ground) {
    try {
      const res = await fetch(`/api/v1/ground?lat=${coords[1]}&lon=${coords[0]}&year=${year}`);
      if (res.ok) return GroundDrillResponseSchema.parse(await res.json());
    } catch {
      // Fall back transparently to static sharded tiles on transient Worker error.
    }
  }
  return queryGroundStatic(coords, year, ctx);
}

function getStaticSearchCorpus(
  ctx: StaticSearchContext,
  polities: PolityIndexEntry[],
): StaticSearchDoc[] {
  if (
    corpusCache &&
    corpusCache.index === ctx.index &&
    corpusCache.trails === ctx.trails &&
    corpusCache.entities === ctx.entities &&
    corpusCache.polities === polities &&
    corpusCache.cities === ctx.cities &&
    corpusCache.languages === ctx.languages &&
    corpusCache.archives === ctx.archives &&
    corpusCache.citiesLen === ctx.cities.length &&
    corpusCache.languagesLen === ctx.languages.length &&
    corpusCache.entitiesLen === ctx.entities.length
  ) {
    return corpusCache.docs;
  }
  const docs = buildStaticSearchCorpus({
    index: ctx.index as AtlasIndex,
    trails: ctx.trails,
    entities: ctx.entities,
    polities,
    cities: ctx.cities,
    languages: ctx.languages,
    archives: ctx.archives,
  });
  corpusCache = {
    index: ctx.index,
    trails: ctx.trails,
    entities: ctx.entities,
    polities,
    cities: ctx.cities,
    languages: ctx.languages,
    archives: ctx.archives,
    citiesLen: ctx.cities.length,
    languagesLen: ctx.languages.length,
    entitiesLen: ctx.entities.length,
    docs,
  };
  return docs;
}

function buildSearchParams(opts: GlobalSearchOptions): URLSearchParams {
  const params = new URLSearchParams();
  params.set("q", opts.query);
  if (opts.kind) params.set("kind", opts.kind);
  if (opts.region) params.set("region", opts.region);
  if (opts.yearFrom !== undefined) params.set("from", String(opts.yearFrom));
  if (opts.yearTo !== undefined) params.set("to", String(opts.yearTo));
  if (opts.limit !== undefined) params.set("limit", String(opts.limit));
  return params;
}

/** Query the unified faceted search index across D1 FTS5 or client-side static datasets. */
export async function queryGlobalSearch(
  opts: GlobalSearchOptions,
  ctx: StaticSearchContext,
): Promise<SearchResponse> {
  const caps = await getRuntimeCapabilities();
  if (caps.d1Search) {
    try {
      const params = buildSearchParams(opts);
      const res = await fetch(`/api/v1/search?${params.toString()}`);
      if (res.ok) return SearchResponseSchema.parse(await res.json());
    } catch {
      // Fall back transparently to static search on transient Worker error.
    }
  }
  const polities = await loadPolitiesIndex();
  const docs = getStaticSearchCorpus(ctx, polities);
  return rankStaticSearch(docs, opts);
}

const CONFLICT_SHARD_PATHS = [
  "/api/v1/conflicts/ancient.json",
  "/api/v1/conflicts/medieval-early-modern.json",
  "/api/v1/conflicts/modern.json",
] as const;

let conflictsCache: Promise<HistoricalConflict[] | null> | null = null;

/** Load and validate the 3 era-sharded conflicts/shocks arrays from static JSON. */
export function loadAllConflicts(): Promise<HistoricalConflict[] | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (conflictsCache) return conflictsCache;
  conflictsCache = Promise.all(CONFLICT_SHARD_PATHS.map((p) => fetch(dataUrl(p))))
    .then(async (responses) => {
      if (responses.some((r) => !r.ok)) {
        conflictsCache = null;
        return null;
      }
      const shards = await Promise.all(
        responses.map(async (r) => HistoricalConflictsSchema.parse(await r.json())),
      );
      return shards.flat();
    })
    .catch(() => {
      conflictsCache = null;
      return null;
    });
  return conflictsCache;
}

const nearbyWikiCache = new Map<string, Promise<NearbyWikiResponse | null>>();

/** Fetch edge-cached Wikipedia GeoSearch landmarks near `coords` when running on the Worker runtime. */
export async function fetchNearbyWiki(coords: Coords): Promise<NearbyWikiResponse | null> {
  const caps = await getRuntimeCapabilities();
  if (caps.mode !== "worker-d1") return null;
  const rLon = roundCoordToGrid(coords[0]);
  const rLat = roundCoordToGrid(coords[1]);
  const key = `${rLat},${rLon}`;
  const existing = nearbyWikiCache.get(key);
  if (existing) return existing;
  const promise = fetch(`/api/v1/nearby-wiki?lat=${rLat}&lon=${rLon}`)
    .then(async (res) => {
      if (!res.ok) return null;
      const parsed = NearbyWikiResponseSchema.safeParse(await res.json());
      return parsed.success ? parsed.data : null;
    })
    .catch(() => null);
  nearbyWikiCache.set(key, promise);
  return promise;
}
