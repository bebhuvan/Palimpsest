import { AtlasIndexSchema } from "@palimpsest/schema";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ fetch }) => {
  const idxRes = await fetch("/api/v1/atlas-index.json");
  if (!idxRes.ok) throw new Error(`Failed to load atlas-index.json (${idxRes.status})`);

  const index = AtlasIndexSchema.parse(await idxRes.json());

  return {
    stats: index.stats,
    dossiers: index.dossiers.map((d) => ({
      ...d,
      headline: "",
      subtitle: "",
      eraLabel: "",
      thumbnail: undefined,
    })),
    trails: index.trails.map((t) => ({
      ...t,
      hook: "",
    })),
  };
};
