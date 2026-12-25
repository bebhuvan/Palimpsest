import { readFileSync } from "node:fs";
import { type OriginTrailTheme, TRAIL_THEME_LABELS, TrailsIndexSchema } from "@palimpsest/schema";
import { findApiFile } from "#lib/server/entries.ts";
import { listMaps } from "#lib/server/page-notes.ts";
import type { PageServerLoad } from "./$types";

/** Where in a day a thing is met with, which says more than the subject it is filed under. */
const MET: Record<OriginTrailTheme, string> = {
  "kitchen-crops": "On your plate",
  "numbers-money": "In your pocket",
  "craft-music-games": "Around the house",
  "words-scripts": "In your mouth",
  "science-medicine": "Keeping you alive",
  "faiths-ideas": "In your head",
};

export const load: PageServerLoad = () => {
  const { trails } = TrailsIndexSchema.parse(
    JSON.parse(readFileSync(findApiFile("trails-index.json"), "utf8")),
  );
  const maps = listMaps().trails;
  const themes = (Object.keys(MET) as OriginTrailTheme[]).map((theme) => {
    const own = trails.filter((t) => t.theme === theme);
    const first = own[0];
    const tall = first && maps.tall[first.slug];
    if (!tall) throw new Error(`No trail with a map under ${TRAIL_THEME_LABELS[theme]}`);
    return {
      name: MET[theme],
      tall,
      trails: own.map(({ slug, title, hook, everydayItem, yearSpan }) => ({
        slug,
        title,
        hook,
        item: everydayItem,
        from: yearSpan[0],
        to: yearSpan[1],
      })),
    };
  });
  const listed = themes.reduce((n, t) => n + t.trails.length, 0);
  if (listed !== trails.length) throw new Error(`${trails.length - listed} trail(s) have no theme`);
  return { themes, ground: maps.ground, count: listed };
};
