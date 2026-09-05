// I5: pipeline LOC ceiling 9,500. History: 8,000→8,600 (P2 ⑱, owner-approved),
// 8,600→9,200 (ship pass, owner-delegated "you decide" 2026-09-04), and
// 9,200→9,500 (same delegation, ship pass part 2): the record-universe
// extension to place-evidence people is the breadth machinery P5 campaigns
// run on — accounted: part 2 ≈ +210, ㉓ point layers ≈ +60, ㉕ OHM ≈ +80.
const CEILING = 9500;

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
