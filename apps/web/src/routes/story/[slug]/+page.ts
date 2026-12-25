import { ShortHistoriesIndexSchema, ShortHistorySchema, seaOf } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch, data }) => {
  const [res, indexRes] = await Promise.all([
    fetch(`/api/v1/stories/${params.slug}.json`),
    fetch("/api/v1/stories-index.json"),
  ]);
  if (!res.ok) throw new Error(`Unknown short history "${params.slug}" (${res.status})`);
  const story = ShortHistorySchema.parse(await res.json());
  const others = indexRes.ok
    ? ShortHistoriesIndexSchema.parse(await indexRes.json()).stories.filter(
        (s) => s.slug !== params.slug,
      )
    : [];
  return { ...data, story, others, water: seaOf(story.year) };
};
