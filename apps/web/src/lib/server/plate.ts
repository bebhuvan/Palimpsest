import { readFileSync } from "node:fs";
import { PolitiesIndexSchema } from "@palimpsest/schema";
import { findApiFile } from "./entries.ts";

// Read once per build: every prerendered record page asks for the same file.
let realmNames: Map<string, string> | null = null;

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
