import type { OriginTrail } from "@palimpsest/schema";

/**
 * Drop trail-stop links to dossier or entity pages this build does not produce. Trail catalogs
 * are hand-written against the full corpus, so a smaller build (CI's stub, or a vault missing an
 * entity) would otherwise publish links to pages that do not exist. Returns each dropped link as
 * `trail-slug → kind/slug` so the build can report it rather than hide it.
 */
export function pruneTrailStopLinks(
  trails: readonly OriginTrail[],
  builtDossierSlugs: ReadonlySet<string>,
  builtEntitySlugs: ReadonlySet<string>,
): string[] {
  const dropped: string[] = [];
  for (const trail of trails) {
    for (const stop of trail.stops) {
      if (stop.dossierSlug !== undefined && !builtDossierSlugs.has(stop.dossierSlug)) {
        dropped.push(`${trail.slug} → dossier/${stop.dossierSlug}`);
        delete stop.dossierSlug;
      }
      if (stop.entitySlug !== undefined && !builtEntitySlugs.has(stop.entitySlug)) {
        dropped.push(`${trail.slug} → entity/${stop.entitySlug}`);
        delete stop.entitySlug;
      }
    }
  }
  return dropped;
}
