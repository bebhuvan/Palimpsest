import {
  type CultureDensity,
  CultureDensitySchema,
  type CultureEraShard,
  CultureEraShardSchema,
  type CultureMedium,
  type CultureQueryResponse,
  CultureQueryResponseSchema,
  type CultureShardEra,
  type CultureWork,
  cultureShardErasForRange,
  emptyCultureMediumCounts,
  emptyCultureRegionCounts,
  HISTORY_END,
  HISTORY_START,
  type SourceCitation,
  type WorldRegion,
  type Year,
  type YearZeitgeist,
} from "@palimpsest/schema";
import { dataUrl } from "#lib/api.ts";
import { getRuntimeCapabilities } from "#lib/runtime-client.ts";

export interface CultureQueryParams {
  year: Year;
  window: number;
  medium?: CultureMedium | "all" | undefined;
  region?: WorldRegion | "all" | undefined;
  q?: string | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
}

let densityPromise: Promise<CultureDensity | null> | null = null;
const shardCache = new Map<CultureShardEra, Promise<CultureEraShard | null>>();

/** Fetch and memoize the static cultural density histogram and medium/region totals. */
export function loadCultureDensity(): Promise<CultureDensity | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (densityPromise) return densityPromise;
  densityPromise = fetch(dataUrl("/api/v1/culture/density.json"))
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return CultureDensitySchema.parse(await res.json());
    })
    .catch(() => {
      densityPromise = null;
      return null;
    });
  return densityPromise;
}

function loadCultureEraShard(era: CultureShardEra): Promise<CultureEraShard | null> {
  const existing = shardCache.get(era);
  if (existing) return existing;
  const promise = fetch(dataUrl(`/api/v1/culture/shards/${era}.json`))
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return CultureEraShardSchema.parse(await res.json());
    })
    .catch(() => {
      shardCache.delete(era);
      return null;
    });
  shardCache.set(era, promise);
  return promise;
}

function buildCultureSearchParams(params: CultureQueryParams): URLSearchParams {
  const sp = new URLSearchParams();
  sp.set("year", String(params.year));
  sp.set("window", String(params.window));
  if (params.medium && params.medium !== "all") sp.set("medium", params.medium);
  if (params.region && params.region !== "all") sp.set("region", params.region);
  const q = params.q?.trim();
  if (q) sp.set("q", q);
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  if (params.offset !== undefined) sp.set("offset", String(params.offset));
  return sp;
}

function matchesQueryTokens(work: CultureWork, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true;
  const haystack = [
    work.title,
    work.creator,
    work.form,
    work.placeLabel,
    work.description,
    work.excerpt,
    work.stanzas?.join(" "),
    work.fromTheSourceNote,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function collectShardWorks(shards: readonly CultureEraShard[]): CultureWork[] {
  const byId = new Map<string, CultureWork>();
  for (const shard of shards) {
    for (const work of shard.works) {
      if (!byId.has(work.id)) byId.set(work.id, work);
    }
  }
  return [...byId.values()];
}

function computeCultureFacets(
  candidates: readonly CultureWork[],
  medium: CultureMedium | "all",
  region: WorldRegion | "all",
) {
  const media = emptyCultureMediumCounts();
  const regions = emptyCultureRegionCounts();
  for (const work of candidates) {
    if (region === "all" || work.region === region) {
      media[work.medium] += 1;
    }
    if (medium === "all" || work.medium === medium) {
      regions[work.region] += 1;
    }
  }
  return { media, regions };
}

function pickZeitgeist(
  shards: readonly CultureEraShard[],
  targetYear: Year,
  lo: number,
  hi: number,
): YearZeitgeist | undefined {
  let best: YearZeitgeist | undefined;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const shard of shards) {
    for (const entry of shard.zeitgeists ?? []) {
      if (entry.year < lo || entry.year > hi) continue;
      const dist = Math.abs(entry.year - targetYear);
      if (dist < bestDist) {
        best = entry;
        bestDist = dist;
      }
    }
  }
  return best;
}

function collectUsedSources(
  shards: readonly CultureEraShard[],
  works: readonly CultureWork[],
  zeitgeist: YearZeitgeist | undefined,
): SourceCitation[] {
  const wanted = new Set<string>(works.map((w) => w.citationId));
  for (const id of zeitgeist?.citations ?? []) wanted.add(id);
  const byId = new Map<string, SourceCitation>();
  for (const shard of shards) {
    for (const src of shard.sources) {
      if (wanted.has(src.id) && !byId.has(src.id)) byId.set(src.id, src);
    }
  }
  return [...byId.values()];
}

function sortWorksForYear(works: readonly CultureWork[], targetYear: Year): CultureWork[] {
  return [...works].sort((a, b) => {
    const scoreA = a.importance - Math.abs(a.year - targetYear) * 1.5;
    const scoreB = b.importance - Math.abs(b.year - targetYear) * 1.5;
    if (scoreB !== scoreA) return scoreB - scoreA;
    const distDiff = Math.abs(a.year - targetYear) - Math.abs(b.year - targetYear);
    if (distDiff !== 0) return distDiff;
    return a.title.localeCompare(b.title);
  });
}

async function queryCultureFromShards(params: CultureQueryParams): Promise<CultureQueryResponse> {
  const safeWindow = Math.max(0, Math.min(500, Math.round(params.window)));
  const lo = Math.max(HISTORY_START, params.year - safeWindow);
  const hi = Math.min(HISTORY_END, params.year + safeWindow);
  const eras = cultureShardErasForRange(lo, hi);
  const loaded = await Promise.all(eras.map((era) => loadCultureEraShard(era)));
  const shards = loaded.filter((s): s is CultureEraShard => s !== null);

  const tokens = (params.q ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  const medium = params.medium ?? "all";
  const region = params.region ?? "all";

  const inRangeAndQuery = collectShardWorks(shards).filter(
    (w) => w.year >= lo && w.year <= hi && matchesQueryTokens(w, tokens),
  );
  const facets = computeCultureFacets(inRangeAndQuery, medium, region);
  const matching = inRangeAndQuery.filter(
    (w) => (medium === "all" || w.medium === medium) && (region === "all" || w.region === region),
  );
  const sorted = sortWorksForYear(matching, params.year);
  const offset = Math.max(0, params.offset ?? 0);
  const limit = Math.max(1, Math.min(200, params.limit ?? 36));
  const works = sorted.slice(offset, offset + limit);
  const zeitgeist = pickZeitgeist(shards, params.year, lo, hi);
  const sources = collectUsedSources(shards, works, zeitgeist);

  return {
    schemaVersion: 1,
    source: "static-shard",
    year: params.year,
    window: safeWindow,
    total: sorted.length,
    facets,
    works,
    ...(zeitgeist ? { zeitgeist } : {}),
    sources,
  };
}

/** Query cultural works around a focal year via Worker D1 API with static era-shard fallback. */
export async function queryCulture(params: CultureQueryParams): Promise<CultureQueryResponse> {
  if (typeof window === "undefined") {
    return {
      schemaVersion: 1,
      source: "static-shard",
      year: params.year,
      window: params.window,
      total: 0,
      facets: {
        media: emptyCultureMediumCounts(),
        regions: emptyCultureRegionCounts(),
      },
      works: [],
      sources: [],
    };
  }
  const caps = await getRuntimeCapabilities();
  if (caps.mode !== "static") {
    try {
      const qs = buildCultureSearchParams(params).toString();
      const res = await fetch(`/api/v1/culture?${qs}`);
      if (res.ok) return CultureQueryResponseSchema.parse(await res.json());
    } catch {
      // Fall back gracefully to static sharded JSONs on transient Worker error.
    }
  }
  return queryCultureFromShards(params);
}

/**
 * The works a year overview's threads cite, in the order given. The Worker reads them by id;
 * the static fallback finds those its era shards hold (a shard keeps only a year's best few).
 */
export async function loadCultureWorksById(
  year: Year,
  ids: readonly string[],
): Promise<CultureWork[]> {
  if (typeof window === "undefined" || ids.length === 0) return [];
  const caps = await getRuntimeCapabilities();
  if (caps.mode !== "static") {
    try {
      const sp = new URLSearchParams({ year: String(year), ids: ids.join(",") });
      const res = await fetch(`/api/v1/culture?${sp.toString()}`);
      if (res.ok) return CultureQueryResponseSchema.parse(await res.json()).works;
    } catch {
      // Fall back to the static shards below on a transient Worker error.
    }
  }
  const eras = cultureShardErasForRange(
    Math.max(HISTORY_START, year - 50),
    Math.min(HISTORY_END, year + 50),
  );
  const shards = (await Promise.all(eras.map((era) => loadCultureEraShard(era)))).filter(
    (s): s is CultureEraShard => s !== null,
  );
  const byId = new Map(collectShardWorks(shards).map((w) => [w.id, w]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
