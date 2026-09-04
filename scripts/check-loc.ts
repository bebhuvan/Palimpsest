// I5: pipeline LOC ceiling 8,600 (raised from 8,000 at P2 ⑱, owner-approved:
// the evidence spine is load-bearing, not ceremony; the ship-pass slice must
// delete the retired dream-place path in the same session it lands).
const CEILING = 8600;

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
