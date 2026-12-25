import { readFileSync } from "node:fs";
import { AtlasIndexSchema, bareTitle, DossierSchema, type PointMap } from "@palimpsest/schema";
import { findApiFile } from "./entries.ts";
import { listMaps } from "./page-notes.ts";

const readJson = (name: string): unknown => JSON.parse(readFileSync(findApiFile(name), "utf8"));

/** Every story, with a picture of someone or something in it, or the land it stands on where there is none. */
export function listStories() {
  const { stories: maps } = listMaps();
  return AtlasIndexSchema.parse(readJson("atlas-index.json")).dossiers.map((d) => {
    const { entities } = DossierSchema.parse(readJson(`dossiers/${d.slug}.json`));
    const picture = entities.find((e) => e.media)?.media?.url;
    const map: PointMap | undefined = picture ? undefined : maps[d.slug];
    if (!picture && !map)
      throw new Error(`${d.slug} has neither a picture nor a map: run \`npm run sheets\``);
    const { slug, subtitle, region, focalYear } = d;
    return { slug, title: bareTitle(d.title), subtitle, region, year: focalYear, picture, map };
  });
}
