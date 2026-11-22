import { AtlasIndexSchema, OriginTrailsSchema } from "@atlas/schema";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ fetch }) => {
  const [idxRes, trailsRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/trails.json"),
  ]);
  if (!idxRes.ok) throw new Error(`Failed to load atlas-index.json (${idxRes.status})`);
  if (!trailsRes.ok) throw new Error(`Failed to load trails.json (${trailsRes.status})`);

  const index = AtlasIndexSchema.parse(await idxRes.json());
  const trails = OriginTrailsSchema.parse(await trailsRes.json());

  return {
    stats: index.stats,
    dossiers: index.dossiers,
    trails,
  };
};
