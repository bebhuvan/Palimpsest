import { AtlasIndexSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const indexRes = await fetch("/api/v1/atlas-index.json");
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  return {
    index: AtlasIndexSchema.parse(await indexRes.json()),
  };
};
