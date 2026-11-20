import { OriginTrailSchema } from "@atlas/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch }) => {
  const res = await fetch(`/api/v1/trails/${params.slug}.json`);
  if (!res.ok) throw new Error(`Unknown trail "${params.slug}" (${res.status})`);
  return {
    trail: OriginTrailSchema.parse(await res.json()),
  };
};
