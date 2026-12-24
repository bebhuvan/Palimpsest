import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** The first version of each browser that reads light-dark() itself (MDN). */
const FIRST = { chrome: 123, edge: 123, firefox: 120, safari: 17.5, ios: 17.5 };

/** Built for anything older, light-dark() settles at the page's root: black text on the Zong's black sea. */
it("builds only for browsers that read light-dark(), so a cover keeps its own day or night", () => {
  const config = readFileSync(new URL("../vite.config.ts", import.meta.url), "utf8");
  const targets = [
    ...(config.match(/cssTarget: \[([^\]]*)\]/)?.[1] ?? "").matchAll(/([a-z]+)([\d.]+)/g),
  ];
  expect(targets.map((t) => t[1]).sort()).toEqual(Object.keys(FIRST).sort());
  for (const [, name, version] of targets) {
    expect(Number(version), name).toBeGreaterThanOrEqual(FIRST[name as keyof typeof FIRST]);
  }
});
