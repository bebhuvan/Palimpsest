import { PolityBriefSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch, params }) => {
  const res = await fetch(`/api/v1/polities/${params.slug}.json`);
  if (!res.ok) throw new Error(`Realm "${params.slug}" not found (${res.status})`);
  return {
    brief: PolityBriefSchema.parse(await res.json()),
  };
};
