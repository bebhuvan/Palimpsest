import { AtlasIndexSchema, EntitySummariesSchema, OriginTrailsSchema } from "@atlas/schema";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ fetch }) => {
  const [idxRes, entRes, trailsRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/entities-index.json"),
    fetch("/api/v1/trails.json"),
  ]);
  if (!idxRes.ok) throw new Error(`Failed to load atlas-index.json (${idxRes.status})`);
  if (!entRes.ok) throw new Error(`Failed to load entities-index.json (${entRes.status})`);
  if (!trailsRes.ok) throw new Error(`Failed to load trails.json (${trailsRes.status})`);

  const index = AtlasIndexSchema.parse(await idxRes.json());
  const entities = EntitySummariesSchema.parse(await entRes.json());
  const trails = OriginTrailsSchema.parse(await trailsRes.json());

  return {
    stats: index.stats,
    dossiers: index.dossiers,
    trails,
    featuredEntities: entities.slice(0, 36),
    totalEntitiesCount: entities.length,
  };
};
