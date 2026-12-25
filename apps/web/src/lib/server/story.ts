import { readFileSync } from "node:fs";
import {
  AtlasIndexSchema,
  type StorySheets,
  StorySheetsSchema,
  titleParts,
  type Year,
} from "@palimpsest/schema";
import { findApiFile } from "./entries.ts";

export function loadStorySheets(slug: string): StorySheets {
  return StorySheetsSchema.parse(
    JSON.parse(readFileSync(findApiFile(`sheets/${slug}.json`), "utf8")),
  );
}

export interface StoryDoor {
  slug: string;
  title: string;
  year: Year;
}

let inOrder: StoryDoor[] | null = null;

/** The stories either side of this one in time. */
export function storiesBeside(slug: string): { before: StoryDoor | null; after: StoryDoor | null } {
  inOrder ??= AtlasIndexSchema.parse(
    JSON.parse(readFileSync(findApiFile("atlas-index.json"), "utf8")),
  )
    .dossiers.map((d) => ({ slug: d.slug, title: titleParts(d.title).place, year: d.focalYear }))
    .sort((a, b) => a.year - b.year || a.slug.localeCompare(b.slug));
  const at = inOrder.findIndex((d) => d.slug === slug);
  return { before: inOrder[at - 1] ?? null, after: at < 0 ? null : (inOrder[at + 1] ?? null) };
}
