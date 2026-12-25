import { DossierSchema, seaOf, temperOf } from "@palimpsest/schema";
import { error } from "@sveltejs/kit";
import { loadManifestSlugEntries } from "#lib/server/entries.ts";
import { loadStorySheets } from "#lib/server/page-notes.ts";
import { realmName } from "#lib/server/plate.ts";
import { storiesBeside } from "#lib/server/story.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => loadManifestSlugEntries("dossierSlugs");

/** Settled at build time: the maps, the sea of the year, and the stories either side of this one. */
export const load: PageServerLoad = async ({ params, fetch }) => {
  const res = await fetch(`/api/v1/dossiers/${params.slug}.json`);
  if (!res.ok) error(404, `Unknown dossier "${params.slug}"`);
  const dossier = DossierSchema.parse(await res.json());
  return {
    sheets: loadStorySheets(dossier.slug),
    beside: storiesBeside(dossier.slug),
    realm: realmName(dossier.hostPolitySlug),
    night: temperOf(dossier.slug, dossier.connections) === "night",
    water: seaOf(dossier.focalYear),
  };
};
