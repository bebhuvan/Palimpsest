import { AtlasIndexSchema } from "@palimpsest/schema";

/** How much of everything the atlas holds. */
export async function loadStats({ fetch }: { fetch: typeof globalThis.fetch }) {
  const res = await fetch("/api/v1/atlas-index.json");
  if (!res.ok) throw new Error(`Failed to load atlas-index.json (${res.status})`);
  return { stats: AtlasIndexSchema.parse(await res.json()).stats };
}
