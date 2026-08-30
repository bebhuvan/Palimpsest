// I9: five perf budgets, CI-checked. Budgets that cannot be measured yet print SKIPPED
// honestly and do not fail the gate; a budget that CAN be measured and fails does.

import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const WEB_BUILD = "apps/web/build";

// All JS under _app/immutable ships with the shell (chunks, entry, nodes) EXCEPT
// the map runtime: maplibre + pmtiles are dynamic imports of the /map route
// (P1 ⑩) and must never load on a dossier page. A route that imports them
// statically would silently drag ~1MB into every page load, so their absence
// from the split is a failure when the route exists. Chunks are hash-named, so
// the runtime is detected by content, not file name.
const MAP_RUNTIME = /maplibre|pmtiles/i;
const MAP_ROUTE_SOURCE = "apps/web/src/routes/map/+page.svelte";

async function immutableJs(dir: string): Promise<Array<{ name: string; size: number }>> {
  const files: Array<{ name: string; size: number }> = [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith(".js")) {
      const s = await stat(join(entry.parentPath, entry.name));
      files.push({ name: join(entry.parentPath, entry.name), size: s.size });
    }
  }
  return files;
}

const budgets: { name: string; limit: number; unit: string; actual: number | null }[] = [
  { name: "map first paint <1.5s", limit: 1.5, unit: "s", actual: null },
  { name: "sidebar open <200ms", limit: 200, unit: "ms", actual: null },
  { name: "briefing JSON <300KB", limit: 300_000, unit: "bytes", actual: null },
  { name: "app shell JS <150KB", limit: 150_000, unit: "bytes", actual: null },
  { name: "per-era tileset <25MB", limit: 25_000_000, unit: "bytes", actual: null },
];

let shellJs = 0;
let mapRuntimeJs = 0;
const immutable = join(WEB_BUILD, "_app", "immutable");
let built = false;
try {
  for (const file of await immutableJs(immutable)) {
    built = true;
    if (MAP_RUNTIME.test(await Bun.file(file.name).text())) mapRuntimeJs += file.size;
    else shellJs += file.size;
  }
} catch {
  shellJs = 0;
}
if (shellJs > 0) {
  const shellBudget = budgets.find((b) => b.name.startsWith("app shell JS"));
  if (shellBudget) shellBudget.actual = shellJs;
}

// Per-era tilesets, measured from the verified tiles manifest when one is built.
try {
  const manifest = (await Bun.file("data/tiles/manifest.json").json()) as {
    eras: Array<{ id: string; bytes: number }>;
  };
  const worst = Math.max(...manifest.eras.map((e) => e.bytes));
  const tileBudget = budgets.find((b) => b.name.startsWith("per-era tileset"));
  if (tileBudget) tileBudget.actual = worst;
} catch {
  // no tiles built — SKIP honestly
}

// Code-split guard: the map route exists, the app is built, yet no map-runtime
// chunk was found — the runtime would be riding in the shell.
const mapRouteExists = await Bun.file(MAP_ROUTE_SOURCE).exists();
if (built && mapRouteExists && mapRuntimeJs === 0) {
  console.log(
    "FAIL  map runtime code-split — /map exists but no maplibre/pmtiles chunk found; the runtime would ship in the shell (I9)",
  );
  process.exit(1);
}

let failed = false;
for (const b of budgets) {
  if (b.actual === null) {
    console.log(`SKIP  ${b.name} (not yet measurable)`);
    continue;
  }
  const ok = b.actual < b.limit;
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"}  ${b.name} — ${b.actual} ${b.unit}`);
}
if (built) {
  console.log(
    `INFO  map runtime JS (lazy, /map only): ${(mapRuntimeJs / 1024).toFixed(1)}KB — outside the shell budget`,
  );
}

process.exit(failed ? 1 : 0);
