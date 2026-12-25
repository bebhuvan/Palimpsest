import { AtlasIndexSchema, DossierSchema, temperOf, titleParts } from "@palimpsest/schema";
import { type HomeStory, OPENING } from "#lib/home.ts";
import { openingMaps } from "#lib/server/page-notes.ts";
import type { PageServerLoad } from "./$types";

export const prerender = true;

export const load: PageServerLoad = async ({ fetch }) => {
  const read = async (path: string): Promise<unknown> => {
    const res = await fetch(`/api/v1/${path}`);
    if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
    return res.json();
  };
  const short = new Map(OPENING);
  const { dossiers } = AtlasIndexSchema.parse(await read("atlas-index.json"));
  for (const slug of short.keys())
    if (!dossiers.some((d) => d.slug === slug))
      throw new Error(`The home page opens on ${slug}, which is not a story any more`);
  const stories = await Promise.all(
    dossiers.map(async ({ slug }): Promise<HomeStory> => {
      const d = DossierSchema.parse(await read(`dossiers/${slug}.json`));
      return {
        slug,
        year: d.focalYear,
        place: short.get(slug) ?? titleParts(d.title).place,
        headline: d.historianIntro.headline.replace(/\.$/, ""),
        at: d.coords,
        night: temperOf(slug, d.connections) === "night",
      };
    }),
  );
  return { stories: stories.sort((a, b) => a.year - b.year), pictures: openingMaps().globe };
};
