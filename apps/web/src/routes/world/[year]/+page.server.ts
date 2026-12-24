import { WORLD_YEARS, worldYearSlug } from "@palimpsest/schema";
import { error } from "@sveltejs/kit";
import { loadPlateTiles } from "#lib/server/plate.ts";
import { buildWorldYear } from "#lib/server/world.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => WORLD_YEARS.map((y) => ({ year: worldYearSlug(y) }));

export const load: PageServerLoad = ({ params }) => {
  const year = WORLD_YEARS.find((y) => worldYearSlug(y) === params.year);
  if (year === undefined) error(404, `No side-by-side page for "${params.year}"`);
  return { world: buildWorldYear(year), plateTiles: loadPlateTiles() };
};
