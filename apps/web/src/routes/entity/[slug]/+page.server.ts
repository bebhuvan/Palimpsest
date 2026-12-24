import { readFileSync } from "node:fs";
import { EntityRecordSchema } from "@palimpsest/schema";
import { findApiFile, loadManifestSlugEntries } from "#lib/server/entries.ts";
import { buildRecordYears } from "#lib/server/world.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => loadManifestSlugEntries("entitySlugs");

/** Settled at build time: who shared these years, so the page needs no index of everybody. */
export const load: PageServerLoad = ({ params }) => {
  const file = readFileSync(findApiFile(`entities/${params.slug}.json`), "utf8");
  return { years: buildRecordYears(EntityRecordSchema.parse(JSON.parse(file))) };
};
