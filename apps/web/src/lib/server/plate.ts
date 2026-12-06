import { readFileSync } from "node:fs";
import { AtlasIndexSchema, PolitiesIndexSchema } from "@palimpsest/schema";
import type { PlateTiles } from "#lib/components/PlateMap.svelte";
import { findApiFile } from "./entries.ts";

// Read once per build: every prerendered record page asks for the same two files.
let tiles: PlateTiles | null = null;
let realmNames: Map<string, string> | null = null;

/** The tile archives a record page's map plates draw from. */
export function loadPlateTiles(): PlateTiles {
  if (!tiles) {
    const index = AtlasIndexSchema.parse(
      JSON.parse(readFileSync(findApiFile("atlas-index.json"), "utf8")),
    );
    tiles = {
      landFile: index.tiles.landFile,
      reliefFile: index.tiles.reliefFile,
      eras: index.tiles.eras,
    };
  }
  return tiles;
}

/** A realm's name as the border tiles spell it, for banding it on a plate. */
export function realmName(slug: string | undefined): string | null {
  if (!slug) return null;
  if (!realmNames) {
    const index = PolitiesIndexSchema.parse(
      JSON.parse(readFileSync(findApiFile("polities-index.json"), "utf8")),
    );
    realmNames = new Map(index.flatMap((p) => (p.slug ? [[p.slug, p.name] as const] : [])));
  }
  return realmNames.get(slug) ?? null;
}
