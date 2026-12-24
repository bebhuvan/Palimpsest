import { DossierSchema } from "@palimpsest/schema";
import { error } from "@sveltejs/kit";
import { coverOf } from "#lib/server/cover.ts";
import { loadManifestSlugEntries } from "#lib/server/entries.ts";
import { loadPlateTiles, realmName } from "#lib/server/plate.ts";
import { temperOf } from "#lib/tempers.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => loadManifestSlugEntries("dossierSlugs");

/** Settled at build time: the cover, which tiles the map plate reads, and the realm it bands. */
export const load: PageServerLoad = async ({ params, fetch }) => {
  const res = await fetch(`/api/v1/dossiers/${params.slug}.json`);
  if (!res.ok) error(404, `Unknown dossier "${params.slug}"`);
  const dossier = DossierSchema.parse(await res.json());
  return {
    plateTiles: loadPlateTiles(),
    realm: realmName(dossier.hostPolitySlug),
    cover: coverOf(dossier),
    temper: temperOf(dossier.slug, dossier.connections),
  };
};
