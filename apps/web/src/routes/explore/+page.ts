import { AtlasIndexSchema } from "@atlas/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const res = await fetch("/api/v1/atlas-index.json");
  if (!res.ok) throw new Error(`Failed to load atlas-index.json (${res.status})`);
  return {
    index: AtlasIndexSchema.parse(await res.json()),
  };
};
