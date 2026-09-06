// I5: pipeline LOC ceiling. History: 8,000→8,600 (P2 ⑱, owner-approved),
// 8,600→9,200 and 9,200→9,500 (ship pass, owner-delegated), 9,500→9,700 (same
// delegation, 2026-09-05), 9,700→9,800 (same delegation, 2026-09-06): ship
// pass part 2 (per-sentence lede lane, records/compile/verify machinery, the
// adversarial-review fixes and their fail-closed bindings) cost ≈ +264 net
// since the 9,500 baseline — the 9,700 allocation assumed +55 — after
// in-slice consolidation (shared briefing/door helpers) and trims. ㉕ OHM
// (≈ +80 estimated) must land with the still-owed dream-place deletion or
// its own accounting.
const CEILING = 9800;

const patterns = [
  "pipeline/src/**/*.ts",
  "packages/llm/src/**/*.ts",
  "packages/contracts/src/**/*.ts",
  "worker/**/*.ts",
  "scripts/**/*.ts",
];

async function countLines(pattern: string): Promise<number> {
  let lines = 0;
  for await (const file of new Bun.Glob(pattern).scan({ cwd: process.cwd() })) {
    if (file.includes("node_modules")) continue;
    const text = await Bun.file(file).text();
    lines += text.split("\n").length;
  }
  return lines;
}

let total = 0;
for (const pattern of patterns) {
  const n = await countLines(pattern);
  console.log(`${pattern.padEnd(40)} ${n}`);
  total += n;
}
console.log(`total: ${total} / ${CEILING}`);
if (total > CEILING) {
  console.error(
    `FAIL: pipeline LOC ${total} exceeds ceiling ${CEILING} (I5) — delete code or stop.`,
  );
  process.exit(1);
}

export {};
