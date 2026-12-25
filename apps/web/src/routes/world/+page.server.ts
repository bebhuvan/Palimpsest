import { WORLD_YEARS } from "@palimpsest/schema";
import { buildWorldYear } from "#lib/server/world.ts";
import type { PageServerLoad } from "./$types";

/** Each year with the few people who place it: enough to choose by, without the whole table. */
export const load: PageServerLoad = () => ({
  years: WORLD_YEARS.map((year) => {
    const { ages, rows } = buildWorldYear(year);
    return {
      year,
      ages: ages.slice(0, 3).map(({ name, age, circa }) => ({ name, age, circa })),
      happened: rows
        .flatMap((r) => [...r.happened, ...r.made])
        .filter((h) => !h.outside)
        .slice(0, 2)
        .map((h) => h.title),
    };
  }),
});
