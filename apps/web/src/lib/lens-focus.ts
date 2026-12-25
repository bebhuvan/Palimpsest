import type { DossierSummary, MapLens, StoryBeacon, Year } from "@palimpsest/schema";

/** Score a dossier summary for the sidebar "world in <year>" list under the active lens. */
export function scoreDossierForYearAndLens(
  dossier: DossierSummary,
  year: Year,
  lens: MapLens,
): number {
  const gap = Math.abs(dossier.focalYear - year);
  return (dossier.lenses.includes(lens) ? 0 : 1200) + gap;
}

/** Pick a surprise beacon aligned with the active lens/mood while avoiding immediate repeats. */
export function pickSurpriseBeacon(
  beacons: readonly StoryBeacon[],
  lens: MapLens,
  activeSlug: string | undefined,
  recentSlugs: readonly string[],
): StoryBeacon | undefined {
  const recent = new Set(recentSlugs);
  const notCurrent = beacons.filter((b) => b.dossierSlug !== activeSlug);
  const lensPool = notCurrent.filter((b) => b.lenses.includes(lens));
  const freshLens = lensPool.filter((b) => !recent.has(b.dossierSlug));
  const freshAny = notCurrent.filter((b) => !recent.has(b.dossierSlug));
  const pool =
    freshLens.length > 0
      ? freshLens
      : lensPool.length > 0
        ? lensPool
        : freshAny.length > 0
          ? freshAny
          : notCurrent;
  const candidates = pool.length > 0 ? pool : beacons;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
