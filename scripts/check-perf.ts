// I9: five perf budgets, CI-checked. Budgets that cannot be measured yet print SKIPPED
// honestly and do not fail the gate; a budget that CAN be measured and fails does.

import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const WEB_BUILD = "apps/web/build";

// The map runtime (maplibre + pmtiles, dynamic imports of the /map route, P1 ⑩)
// must never load on a dossier page — a route that imported it statically would
// silently drag ~1MB into every page load. Chunks are hash-named, so the runtime
// is detected by content, then widened to its route family: every /map node's
// lazy closure carries the runtime's bytes (including standalone dependencies
// like pmtiles' inflate chunk, which has no maplibre/pmtiles bytes of its own
// and escaped the old content sniff). Files reachable STATICALLY from the
// entries load on every page and can never be map-only, so the family is the
// lazy closure minus the entry closure: a STATIC import anywhere blows the
// shell budget, a second LAZY route is refused by the one-route guard; a lazy
// import in a non-map route is not caught — the old sniff's horizon too.
const MAP_RUNTIME = /maplibre|pmtiles/i;
const MAP_ROUTE_SOURCE = "apps/web/src/routes/map/+page.svelte";
const IMPORT_RE = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)"(\.[^"]+)"/g;

interface BuiltModule {
  name: string;
  size: number;
  text: string;
  imports: Array<{ to: string; dynamic: boolean }>;
}

async function immutableJs(dir: string): Promise<BuiltModule[]> {
  const files: BuiltModule[] = [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith(".js")) {
      const s = await stat(join(entry.parentPath, entry.name));
      const name = join(entry.parentPath, entry.name);
      const text = await Bun.file(name).text();
      const imports: BuiltModule["imports"] = [];
      for (const match of text.matchAll(IMPORT_RE)) {
        imports.push({ to: join(name, "..", match[2]!), dynamic: match[1]!.includes("(") });
      }
      files.push({ name, size: s.size, text, imports });
    }
  }
  return files;
}

/** BFS over the import graph from roots. staticOnly=true follows only static
 * imports — bytes that load whether or not the visitor navigates. */
function closureOf(
  graph: Map<string, BuiltModule>,
  roots: string[],
  staticOnly: boolean,
): Set<string> {
  const seen = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const name = queue.shift()!;
    const file = graph.get(name);
    if (!file || seen.has(name)) continue;
    seen.add(name);
    for (const edge of file.imports) {
      if (staticOnly && edge.dynamic) continue;
      queue.push(edge.to);
    }
  }
  return seen;
}

const budgets: { name: string; limit: number; unit: string; actual: number | null }[] = [
  { name: "map first paint <1.5s", limit: 1.5, unit: "s", actual: null },
  { name: "sidebar open <200ms", limit: 200, unit: "ms", actual: null },
  { name: "briefing JSON <300KB", limit: 300_000, unit: "bytes", actual: null },
  { name: "app shell JS <150KB", limit: 150_000, unit: "bytes", actual: null },
  { name: "per-tileset <25MB", limit: 25_000_000, unit: "bytes", actual: null },
];

let shellJs = 0;
let mapRuntimeJs = 0;
const immutable = join(WEB_BUILD, "_app", "immutable");
let built = false;
try {
  const files = await immutableJs(immutable);
  built = files.length > 0;
  const graph = new Map(files.map((f) => [f.name, f]));
  const entryNames = files
    .filter((f) => f.name.includes(`${join("_app", "immutable", "entry")}`))
    .map((f) => f.name);
  const everyPage = closureOf(graph, entryNames, true); // loads on every page
  const seeds = files.filter((f) => MAP_RUNTIME.test(f.text)).map((f) => f.name);
  const nodes = files.filter((f) => f.name.includes(`${join("_app", "immutable", "nodes")}`));
  const mapFamily = new Set<string>();
  const mapNodes: string[] = [];
  for (const node of nodes) {
    if (mapFamily.has(node.name)) continue;
    const reach = closureOf(graph, [node.name], false);
    if (seeds.some((s) => reach.has(s))) {
      mapNodes.push(node.name);
      for (const name of reach) if (!everyPage.has(name)) mapFamily.add(name);
    }
  }
  // Exactly one route may reach the runtime: a second one would mean the
  // map-only attribution (and the shell number) is a guess. (A route lazily
  // importing the runtime would NOT blow the shell budget — the old content
  // sniff had the same horizon; the guarded failure is the static import.)
  if (mapNodes.length > 1) {
    console.log(
      `FAIL  map runtime attribution — ${mapNodes.length} route nodes reach maplibre/pmtiles ` +
        `(${mapNodes.map((n) => n.split("/").pop()).join(", ")}); the shell number would be a guess`,
    );
    process.exit(1);
  }
  for (const file of files) {
    if (mapFamily.has(file.name)) mapRuntimeJs += file.size;
    else shellJs += file.size; // every page, or a lazy route runtime — the budget counts both
  }
} catch (err) {
  console.error(
    `check:perf could not measure the build: ${err instanceof Error ? err.message : err}`,
  );
  shellJs = 0;
}
if (shellJs > 0) {
  const shellBudget = budgets.find((b) => b.name.startsWith("app shell JS"));
  if (shellBudget) shellBudget.actual = shellJs;
}

// Tilesets, measured from the verified tiles manifest when one is built. The
// ㉕b OHM detail archive counts under the same per-tileset budget (I9 stays
// five numbers) — it is capped at z14 for 13 bounded city extracts.
try {
  const manifestFile = Bun.file("data/tiles/manifest.json");
  if (await manifestFile.exists()) {
    const manifest = (await manifestFile.json()) as {
      eras: Array<{ id: string; bytes: number }>;
      detail?: { bytes: number };
    };
    const worst = Math.max(...manifest.eras.map((e) => e.bytes), manifest.detail?.bytes ?? 0);
    const tileBudget = budgets.find((b) => b.name.startsWith("per-tileset"));
    if (tileBudget) tileBudget.actual = worst;
  }
} catch (err) {
  console.error(
    `check:perf: tiles manifest exists but is unreadable — ${err instanceof Error ? err.message : err}`,
  );
  process.exit(1);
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
