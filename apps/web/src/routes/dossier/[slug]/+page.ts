import { DossierSchema, ShortHistoriesIndexSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch, data }) => {
  const [dossierRes, storiesRes] = await Promise.all([
    fetch(`/api/v1/dossiers/${params.slug}.json`),
    fetch("/api/v1/stories-index.json"),
  ]);
  if (!dossierRes.ok) throw new Error(`Unknown dossier "${params.slug}" (${dossierRes.status})`);
  const relatedStories = storiesRes.ok
    ? ShortHistoriesIndexSchema.parse(await storiesRes.json()).stories.filter((s) =>
        s.dossierSlugs.includes(params.slug),
      )
    : [];
  return {
    ...data,
    dossier: DossierSchema.parse(await dossierRes.json()),
    relatedStories,
  };
};
