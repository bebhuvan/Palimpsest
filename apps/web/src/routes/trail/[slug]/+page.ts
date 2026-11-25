import { OriginTrailSchema, OriginTrailsSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch }) => {
  const [res, allRes] = await Promise.all([
    fetch(`/api/v1/trails/${params.slug}.json`),
    fetch("/api/v1/trails.json"),
  ]);
  if (!res.ok) throw new Error(`Unknown trail "${params.slug}" (${res.status})`);
  if (!allRes.ok) throw new Error(`Failed to load trails.json (${allRes.status})`);
  return {
    trail: OriginTrailSchema.parse(await res.json()),
    others: OriginTrailsSchema.parse(await allRes.json()).filter((t) => t.slug !== params.slug),
  };
};
