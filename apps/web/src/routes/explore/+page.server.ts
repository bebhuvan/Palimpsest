import {
  AtlasIndexSchema,
  type DossierSummary,
  ORIGIN_TRAIL_THEMES,
  type OriginTrailSummary,
  TrailsIndexSchema,
  WORLD_REGIONS,
} from "@palimpsest/schema";
import type { PageServerLoad } from "./$types";

function pickFeaturedDossiers(dossiers: readonly DossierSummary[]): DossierSummary[] {
  const picked: DossierSummary[] = [];
  for (const region of WORLD_REGIONS) {
    const regional = dossiers
      .filter((d) => d.region === region)
      .sort((a, b) => a.focalYear - b.focalYear);
    if (regional.length === 0) continue;
    const first = regional[0];
    const last = regional.at(-1);
    if (first) picked.push(first);
    if (last && last.slug !== first?.slug) picked.push(last);
  }
  return picked.map((d) => ({
    ...d,
    headline: "",
    subtitle: "",
    eraLabel: "",
    thumbnail: undefined,
  }));
}

function pickFeaturedTrails(trails: readonly OriginTrailSummary[]): OriginTrailSummary[] {
  const seen = new Set<string>();
  const picked: OriginTrailSummary[] = [];
  for (const theme of ORIGIN_TRAIL_THEMES) {
    for (const trail of trails.filter((t) => t.theme === theme).slice(0, 2)) {
      if (seen.has(trail.slug)) continue;
      seen.add(trail.slug);
      picked.push(trail);
    }
  }
  for (const trail of trails) {
    if (picked.length >= 12) break;
    if (seen.has(trail.slug)) continue;
    seen.add(trail.slug);
    picked.push(trail);
  }
  return picked.map((t) => ({ ...t, hook: "" }));
}

type PageLink = [slug: string, title: string];

/** The pages the featured few leave out, as bare links: the full catalogue only arrives by script,
 * and a search engine must be able to reach every page from this one. */
function linksBeyond(
  all: readonly { slug: string; title: string }[],
  featured: readonly { slug: string }[],
): PageLink[] {
  const shown = new Set(featured.map((f) => f.slug));
  return all.flatMap((p): PageLink[] => (shown.has(p.slug) ? [] : [[p.slug, p.title]]));
}

export const load: PageServerLoad = async ({ fetch }) => {
  const [idxRes, trailsRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/trails-index.json"),
  ]);
  if (!idxRes.ok) throw new Error(`Failed to load atlas-index.json (${idxRes.status})`);
  if (!trailsRes.ok) throw new Error(`Failed to load trails-index.json (${trailsRes.status})`);

  const index = AtlasIndexSchema.parse(await idxRes.json());
  const trailsIndex = TrailsIndexSchema.parse(await trailsRes.json());

  const featuredDossiers = pickFeaturedDossiers(index.dossiers);
  const featuredTrails = pickFeaturedTrails(trailsIndex.trails);
  return {
    stats: index.stats,
    featuredDossiers,
    featuredTrails,
    otherDossiers: linksBeyond(index.dossiers, featuredDossiers),
    otherTrails: linksBeyond(trailsIndex.trails, featuredTrails),
  };
};
