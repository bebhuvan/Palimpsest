import { readFileSync } from "node:fs";
import { EntityRecordSchema, PolityBriefSchema, RealmPageSchema } from "@palimpsest/schema";
import { findApiFile, loadManifestSlugEntries } from "#lib/server/entries.ts";
import { entityMaps } from "#lib/server/page-notes.ts";
import { buildRecordYears } from "#lib/server/world.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => loadManifestSlugEntries("entitySlugs");

const readApi = (name: string): unknown => JSON.parse(readFileSync(findApiFile(name), "utf8"));

/** The map of the realm a record is about. */
function realmOf(slug: string | undefined) {
  if (!slug) return null;
  const file = readApi(`polities/${slug}.json`);
  const { name } = PolityBriefSchema.parse(file);
  return { slug, name, sheet: RealmPageSchema.parse(file).page.sheet };
}

/** Settled at build time: who shared these years, so the page needs no index of everybody. */
export const load: PageServerLoad = ({ params: { slug } }) => {
  const maps = entityMaps();
  return {
    years: buildRecordYears(EntityRecordSchema.parse(readApi(`entities/${slug}.json`))),
    realm: realmOf(maps.realms[slug]),
    point: maps.points[slug] ?? null,
  };
};
