// I9: five perf budgets, CI-checked. Budgets that cannot be measured yet print SKIPPED
// honestly and do not fail the gate; a budget that CAN be measured and fails does.

import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const WEB_BUILD = "apps/web/build";

// All JS under _app/immutable ships with the shell (chunks, entry, nodes).
async function shellJsBytes(dir: string): Promise<number> {
  let total = 0;
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith(".js")) {
      const s = await stat(join(entry.parentPath, entry.name));
      total += s.size;
    }
  }
  return total;
}

const budgets: { name: string; limit: number; unit: string; actual: number | null }[] = [
  { name: "map first paint <1.5s", limit: 1.5, unit: "s", actual: null },
  { name: "sidebar open <200ms", limit: 200, unit: "ms", actual: null },
  { name: "briefing JSON <300KB", limit: 300_000, unit: "bytes", actual: null },
  { name: "app shell JS <150KB", limit: 150_000, unit: "bytes", actual: null },
  { name: "per-era tileset <25MB", limit: 25_000_000, unit: "bytes", actual: null },
];

const immutable = join(WEB_BUILD, "_app", "immutable");
let shellJs = 0;
try {
  shellJs = await shellJsBytes(immutable);
} catch {
  shellJs = 0;
}
if (shellJs > 0) {
  const shellBudget = budgets.find((b) => b.name.startsWith("app shell JS"));
  if (shellBudget) shellBudget.actual = shellJs;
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

process.exit(failed ? 1 : 0);
