import { AtlasIndexSchema } from "@palimpsest/schema";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ fetch }) => {
  const res = await fetch("/api/v1/atlas-index.json");
  if (!res.ok) throw new Error(`Failed to load atlas-index.json (${res.status})`);
  return { stats: AtlasIndexSchema.parse(await res.json()).stats };
};
