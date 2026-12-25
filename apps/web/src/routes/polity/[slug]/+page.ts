import {
  PolityBriefSchema,
  RealmPageSchema,
  ShortHistoriesIndexSchema,
  seaOf,
} from "@palimpsest/schema";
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
  const body: unknown = await res.json();
  const { page } = RealmPageSchema.parse(body);
  return {
    brief: PolityBriefSchema.parse(body),
    notes: page,
    water: seaOf(page.sheet.year),
    relatedStories,
  };
};
