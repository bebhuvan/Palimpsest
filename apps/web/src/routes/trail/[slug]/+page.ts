import { OriginTrailSchema, TrailsIndexSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch }) => {
  // The slim index, not full trails.json: SvelteKit inlines every fetched body into the page,
  // and the "other trails" list only needs each trail's title, item and years.
  const [res, indexRes] = await Promise.all([
    fetch(`/api/v1/trails/${params.slug}.json`),
    fetch("/api/v1/trails-index.json"),
  ]);
  if (!res.ok) throw new Error(`Unknown trail "${params.slug}" (${res.status})`);
  if (!indexRes.ok) throw new Error(`Failed to load trails-index.json (${indexRes.status})`);
  return {
    trail: OriginTrailSchema.parse(await res.json()),
    others: TrailsIndexSchema.parse(await indexRes.json()).trails.filter(
      (t) => t.slug !== params.slug,
    ),
  };
};
