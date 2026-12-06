import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ApiManifestSchema, PolitiesIndexSchema } from "@palimpsest/schema";

export function findApiFile(name: string): string {
  for (const candidate of [
    join(process.cwd(), "static/api/v1", name),
    join(process.cwd(), "apps/web/static/api/v1", name),
  ]) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(`Missing static/api/v1/${name} — run \`npm run seed\` before building web.`);
}

export function loadManifestSlugEntries(
  key: "entitySlugs" | "dossierSlugs" | "trailSlugs",
): Array<{ slug: string }> {
  const manifest = ApiManifestSchema.parse(
    JSON.parse(readFileSync(findApiFile("manifest.json"), "utf8")),
  );
  return manifest[key].map((slug) => ({ slug }));
}

/** Every realm with a compiled brief gets its own prerendered page at /polity/{slug}. */
export function loadPolitySlugEntries(): Array<{ slug: string }> {
  const index = PolitiesIndexSchema.parse(
    JSON.parse(readFileSync(findApiFile("polities-index.json"), "utf8")),
  );
  return index.flatMap((p) => (p.slug ? [{ slug: p.slug }] : []));
}
