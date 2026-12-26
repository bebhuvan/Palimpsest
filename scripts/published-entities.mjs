// Rewrites the lists of live /entity pages from the site itself. Run after a deploy: `npm run published`.
import { writeFileSync } from "node:fs";

const catalogs = new URL("../pipeline/src/compile/catalogs/", import.meta.url);

/** The audit fails a build that has lost a page listed here. */
async function list(index, file) {
  const res = await fetch(`https://palimpsest.world/api/v1/${index}`);
  if (!res.ok) throw new Error(`The live ${index} answered ${res.status}`);
  const live = await res.json();
  if (!Array.isArray(live) || live.length < 1000) throw new Error(`The live ${index} looks wrong`);
  const rows = live.map((e) => [e.slug, e.qid ?? null]).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(new URL(file, catalogs), `${JSON.stringify(Object.fromEntries(rows), null, 2)}\n`);
  console.log(`${rows.length} live pages listed in ${file}`);
}

await list("entities-index.json", "published-entities.json");
await list("people-index.json", "published-people.json");
