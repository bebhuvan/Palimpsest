import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ApiManifestSchema } from "@palimpsest/schema";

function findManifestPath(): string {
  for (const candidate of [
    join(process.cwd(), "static/api/v1/manifest.json"),
    join(process.cwd(), "apps/web/static/api/v1/manifest.json"),
  ]) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("Missing static/api/v1/manifest.json — run `npm run seed` before building web.");
}

export function loadManifestSlugEntries(
  key: "entitySlugs" | "dossierSlugs" | "trailSlugs",
): Array<{ slug: string }> {
  const manifest = ApiManifestSchema.parse(JSON.parse(readFileSync(findManifestPath(), "utf8")));
  return manifest[key].map((slug) => ({ slug }));
}
