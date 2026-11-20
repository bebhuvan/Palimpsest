import { AtlasIndexSchema, OriginTrailsSchema } from "@atlas/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const [indexRes, trailsRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/trails.json"),
  ]);
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  if (!trailsRes.ok) throw new Error(`Failed to load trails.json (${trailsRes.status})`);
  return {
    index: AtlasIndexSchema.parse(await indexRes.json()),
    trails: OriginTrailsSchema.parse(await trailsRes.json()),
  };
};
