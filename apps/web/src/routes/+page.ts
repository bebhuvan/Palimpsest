import { AtlasIndexSchema, GlobalArcsSchema, OriginTrailsSchema } from "@atlas/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const [indexRes, arcsRes, trailsRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/global-arcs.json"),
    fetch("/api/v1/trails.json"),
  ]);
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  if (!arcsRes.ok) throw new Error(`Failed to load global-arcs.json (${arcsRes.status})`);
  if (!trailsRes.ok) throw new Error(`Failed to load trails.json (${trailsRes.status})`);
  const parsedIndex = AtlasIndexSchema.parse(await indexRes.json());
  const globalArcs = GlobalArcsSchema.parse(await arcsRes.json());
  return {
    index: {
      ...parsedIndex,
      globalArcs: parsedIndex.globalArcs.length > 0 ? parsedIndex.globalArcs : globalArcs,
    },
    trails: OriginTrailsSchema.parse(await trailsRes.json()),
  };
};
