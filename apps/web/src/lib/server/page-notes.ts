import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EntityMapsSchema,
  ListMapsSchema,
  OpeningMapsSchema,
  ShortSheetsSchema,
  type StorySheets,
  StorySheetsSchema,
  YearSheetsSchema,
} from "@palimpsest/schema";

/** What `npm run sheets` worked out for the pages alone. It is read as they are built, never published. */
function readNotes(name: string): unknown {
  const file = [
    join(process.cwd(), "../../data/pages", name),
    join(process.cwd(), "data/pages", name),
  ].find(existsSync);
  if (!file) throw new Error(`Missing data/pages/${name}: run \`npm run sheets\` first.`);
  return JSON.parse(readFileSync(file, "utf8"));
}

/** Read once per build: every page of a kind asks for the same file. */
function once<T>(read: () => T): () => T {
  let held: { value: T } | null = null;
  return () => {
    held ??= { value: read() };
    return held.value;
  };
}

export const loadStorySheets = (slug: string): StorySheets =>
  StorySheetsSchema.parse(readNotes(`stories/${slug}.json`));
export const entityMaps = once(() => EntityMapsSchema.parse(readNotes("entities.json")));
export const shortSheets = once(() => ShortSheetsSchema.parse(readNotes("shorts.json")));
export const yearSheets = once(() => YearSheetsSchema.parse(readNotes("years.json")));
export const listMaps = once(() => ListMapsSchema.parse(readNotes("lists.json")));
export const openingMaps = once(() => OpeningMapsSchema.parse(readNotes("opening.json")));
