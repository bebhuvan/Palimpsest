import { readFileSync } from "node:fs";
import { type Qid, QidSchema } from "@palimpsest/schema";
import { z } from "zod";

/**
 * Every /entity page that is live, by slug, with its Wikidata id. The build keeps all of them, and
 * `npm run audit:corpus` fails when one is missing. `npm run published` rewrites it from the site.
 */
const FILE = new URL("./catalogs/published-entities.json", import.meta.url);

export function publishedEntities(): Map<Qid, string> {
  const bySlug = z
    .record(z.string().min(1), QidSchema.nullable())
    .parse(JSON.parse(readFileSync(FILE, "utf8")));
  return new Map(
    Object.entries(bySlug).flatMap(([slug, qid]) => (qid === null ? [] : [[qid, slug] as const])),
  );
}
