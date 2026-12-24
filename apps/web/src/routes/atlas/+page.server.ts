import { AtlasIndexSchema } from "@palimpsest/schema";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ fetch }) => {
  const indexRes = await fetch("/api/v1/atlas-index.json");
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  const index = AtlasIndexSchema.parse(await indexRes.json());
  return {
    index: {
      ...index,
      beacons: [],
      trails: [],
      sources: [],
    },
  };
};

export const prerender = true;
