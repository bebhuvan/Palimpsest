// I5: pipeline LOC ceiling 8,000 — CI-checked. Growth beyond it requires deleting code.
const CEILING = 8000;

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
