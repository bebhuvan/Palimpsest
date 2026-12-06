import { DossierSchema } from "@palimpsest/schema";
import { loadManifestSlugEntries } from "#lib/server/entries.ts";
import { loadPlateTiles, realmName } from "#lib/server/plate.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => loadManifestSlugEntries("dossierSlugs");

/** Settled at build time: which tiles the page's map plates read, and the realm they band. */
export const load: PageServerLoad = async ({ params, fetch }) => {
  const res = await fetch(`/api/v1/dossiers/${params.slug}.json`);
  const slug = res.ok ? DossierSchema.parse(await res.json()).hostPolitySlug : undefined;
  return { plateTiles: loadPlateTiles(), realm: realmName(slug) };
};
