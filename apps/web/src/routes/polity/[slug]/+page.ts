import { PolityBriefSchema, ShortHistoriesIndexSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch, params }) => {
  const [res, storiesRes] = await Promise.all([
    fetch(`/api/v1/polities/${params.slug}.json`),
    fetch("/api/v1/stories-index.json"),
  ]);
  if (!res.ok) throw new Error(`Realm "${params.slug}" not found (${res.status})`);
  const relatedStories = storiesRes.ok
    ? ShortHistoriesIndexSchema.parse(await storiesRes.json()).stories.filter((s) =>
        s.politySlugs.includes(params.slug),
      )
    : [];
  return {
    brief: PolityBriefSchema.parse(await res.json()),
    relatedStories,
  };
};
