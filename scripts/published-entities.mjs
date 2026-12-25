// Rewrites the list of live /entity pages from the site itself. Run after a deploy: `npm run published`.
import { writeFileSync } from "node:fs";

const res = await fetch("https://palimpsest.world/api/v1/entities-index.json");
if (!res.ok) throw new Error(`The live entity index answered ${res.status}`);
const live = await res.json();
if (!Array.isArray(live) || live.length < 1000)
  throw new Error("The live entity index looks wrong");
const rows = live.map((e) => [e.slug, e.qid ?? null]).sort(([a], [b]) => (a < b ? -1 : 1));
const file = new URL("../pipeline/src/compile/catalogs/published-entities.json", import.meta.url);
writeFileSync(file, `${JSON.stringify(Object.fromEntries(rows), null, 2)}\n`);
console.log(`${rows.length} live pages listed`);
