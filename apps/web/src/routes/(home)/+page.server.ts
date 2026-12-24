import {
  AtlasIndexSchema,
  CultureDensitySchema,
  DossierSchema,
  type DossierSummary,
} from "@palimpsest/schema";
import { bareTitle } from "#lib/dossier-view.ts";
import type { HomeStory } from "#lib/home.ts";
import { loadPolitySlugEntries } from "#lib/server/entries.ts";
import { temperOf } from "#lib/tempers.ts";
import type { PageServerLoad } from "./$types";

export const prerender = true;

export const load: PageServerLoad = async ({ fetch }) => {
  const read = async (path: string): Promise<unknown> => {
    const res = await fetch(`/api/v1/${path}`);
    if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
    return res.json();
  };
  const [index, density] = await Promise.all([
    read("atlas-index.json").then((json) => AtlasIndexSchema.parse(json)),
    read("culture/density.json").then((json) => CultureDensitySchema.parse(json)),
  ]);
  const storyOf = async (d: DossierSummary): Promise<HomeStory> => {
    const { connections } = DossierSchema.parse(await read(`dossiers/${d.slug}.json`));
    return {
      slug: d.slug,
      year: d.focalYear,
      title: bareTitle(d.title),
      at: d.coords,
      temper: temperOf(d.slug, connections),
    };
  };
  const stories = await Promise.all(index.dossiers.map(storyOf));
  return {
    stories: stories.sort((a, b) => a.year - b.year),
    eras: index.tiles.eras.map(({ file, startYear, endYear }) => ({ file, startYear, endYear })),
    counts: {
      realms: loadPolitySlugEntries().length,
      trails: index.stats.trailsCount,
      works: density.totalWorks,
    },
  };
};
