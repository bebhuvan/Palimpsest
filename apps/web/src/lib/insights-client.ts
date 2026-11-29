import {
  THEMATIC_INSIGHT_THEMES,
  type ThematicInsightEntry,
  type ThematicInsightShard,
  ThematicInsightShardSchema,
  type ThematicInsightTheme,
} from "@palimpsest/schema";
import { dataUrl } from "./api.ts";

const cache = new Map<ThematicInsightTheme, ThematicInsightShard>();
const inflight = new Map<ThematicInsightTheme, Promise<ThematicInsightShard>>();

const MAX_INSIGHT_TRAIL_HOPS = 16;

export interface InsightTrailHop {
  theme: ThematicInsightTheme;
  entry: ThematicInsightEntry;
  reason?: string | undefined;
}

interface CrossThemeMatch {
  theme: ThematicInsightTheme;
  entry: ThematicInsightEntry;
  shard: ThematicInsightShard;
  reason: string;
  score: number;
}

/** Lazy-fetch `/api/v1/insights/<theme>.json` once per theme and cache in browser memory. */
export async function loadThematicInsightShard(
  theme: ThematicInsightTheme,
): Promise<ThematicInsightShard> {
  const hit = cache.get(theme);
  if (hit) return hit;
  let pending = inflight.get(theme);
  if (!pending) {
    pending = fetch(dataUrl(`/api/v1/insights/${theme}.json`))
      .then(async (res) => {
        if (!res.ok) throw new Error(`insights/${theme}.json ${res.status}`);
        const parsed = ThematicInsightShardSchema.parse(await res.json());
        cache.set(theme, parsed);
        return parsed;
      })
      .finally(() => {
        inflight.delete(theme);
      });
    inflight.set(theme, pending);
  }
  return pending;
}

/** Append a unique insight hop to the in-memory session trail, capped at the 16 latest hops. */
export function recordInsightTrailHop(
  trail: readonly InsightTrailHop[],
  hop: InsightTrailHop,
): InsightTrailHop[] {
  const deduped = trail.filter((item) => item.entry.id !== hop.entry.id);
  return [...deduped, hop].slice(-MAX_INSIGHT_TRAIL_HOPS);
}

function yearGap(a: number, b: number): number {
  const raw = Math.abs(a - b);
  return a < 0 !== b < 0 ? Math.max(0, raw - 1) : raw;
}

function shuffleWith<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const current = copy[i];
    const swap = copy[j];
    if (current !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = current;
    }
  }
  return copy;
}

/** Order candidate cross-theme targets, prioritizing themes not yet visited in the trail. */
function pickCandidateInsightThemes(
  currentTheme: ThematicInsightTheme,
  trail: readonly InsightTrailHop[],
  rng: () => number = Math.random,
): ThematicInsightTheme[] {
  const visitedThemes = new Set(trail.map((h) => h.theme));
  const others = THEMATIC_INSIGHT_THEMES.filter((t) => t !== currentTheme);
  const unvisited = shuffleWith(
    others.filter((t) => !visitedThemes.has(t)),
    rng,
  );
  const visited = shuffleWith(
    others.filter((t) => visitedThemes.has(t)),
    rng,
  );
  return [...unvisited, ...visited];
}

/** Score a cross-theme candidate entry for serendipitous continuity with the current entry. */
function scoreCrossThemeEntry(
  current: ThematicInsightEntry,
  candidate: ThematicInsightEntry,
): { score: number; reason: string } {
  const gap = yearGap(current.year, candidate.year);
  const proximity = 150 - Math.min(150, gap);
  if (current.dossierSlug && candidate.dossierSlug === current.dossierSlug) {
    return { score: 1000 + proximity, reason: "Shared dossier" };
  }
  if (current.entitySlug && candidate.entitySlug === current.entitySlug) {
    return { score: 950 + proximity, reason: "Shared figure or work" };
  }
  if (current.politySlug && candidate.politySlug === current.politySlug) {
    return { score: 900 + proximity, reason: "Shared realm" };
  }
  if (gap <= 150) {
    if (candidate.region === current.region) {
      return { score: 600 + proximity, reason: "Same region & era" };
    }
    return { score: 400 + proximity, reason: `Same Sky (${current.dateLabel})` };
  }
  if (candidate.region === current.region) {
    return { score: 200 - Math.min(190, Math.floor(gap / 20)), reason: "Same region" };
  }
  return { score: 100 - Math.min(95, Math.floor(gap / 40)), reason: "Cross-theme jump" };
}

async function loadCandidateShards(
  orderedThemes: readonly ThematicInsightTheme[],
  visitedIds: ReadonlySet<string>,
  loadShard: (theme: ThematicInsightTheme) => Promise<ThematicInsightShard>,
): Promise<ThematicInsightShard[]> {
  const firstWave = await Promise.allSettled(orderedThemes.slice(0, 3).map((t) => loadShard(t)));
  const shards: ThematicInsightShard[] = [];
  for (const res of firstWave) {
    if (res.status === "fulfilled" && res.value.entries.length > 0) shards.push(res.value);
  }
  const hasFresh = () => shards.some((s) => s.entries.some((e) => !visitedIds.has(e.id)));
  if (hasFresh()) return shards;

  for (const theme of orderedThemes.slice(3)) {
    try {
      const shard = await loadShard(theme);
      if (shard.entries.length > 0) {
        shards.push(shard);
        if (hasFresh()) break;
      }
    } catch {
      // Uncompiled shard (404) or transient fetch error — skip cleanly.
    }
  }
  return shards;
}

function scoreShardEntries(
  shards: readonly ThematicInsightShard[],
  currentEntry: ThematicInsightEntry,
  skipIds: ReadonlySet<string>,
): CrossThemeMatch[] {
  const scored: CrossThemeMatch[] = [];
  for (const shard of shards) {
    for (const entry of shard.entries) {
      if (skipIds.has(entry.id)) continue;
      const { score, reason } = scoreCrossThemeEntry(currentEntry, entry);
      scored.push({ theme: shard.theme, entry, shard, reason, score });
    }
  }
  return scored;
}

/** Lazy-load 2–3 other theme shards and pick the strongest serendipitous cross-theme hop. */
export async function findNextCrossThemeHop(options: {
  currentTheme: ThematicInsightTheme;
  currentEntry: ThematicInsightEntry;
  trail: readonly InsightTrailHop[];
  loadShard?: ((theme: ThematicInsightTheme) => Promise<ThematicInsightShard>) | undefined;
  rng?: (() => number) | undefined;
}): Promise<CrossThemeMatch | null> {
  const loadShard = options.loadShard ?? loadThematicInsightShard;
  const rng = options.rng ?? Math.random;
  const ordered = pickCandidateInsightThemes(options.currentTheme, options.trail, rng);
  const visitedIds = new Set(options.trail.map((h) => h.entry.id));
  visitedIds.add(options.currentEntry.id);

  const shards = await loadCandidateShards(ordered, visitedIds, loadShard);
  if (shards.length === 0) return null;

  let scored = scoreShardEntries(shards, options.currentEntry, visitedIds);
  if (scored.length === 0) {
    scored = scoreShardEntries(shards, options.currentEntry, new Set([options.currentEntry.id]));
  }
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best) return null;
  const nearBest = scored.filter((item) => best.score - item.score <= 15).slice(0, 3);
  return nearBest[Math.floor(rng() * nearBest.length)] ?? best;
}
