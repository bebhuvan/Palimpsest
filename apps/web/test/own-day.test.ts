import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** Without `.own-day`, a built page keeps the reader's inks: black text on the Zong's black sea. */
it("works the colours out again wherever a component sets its own day or night", () => {
  const src = new URL("../src/", import.meta.url).pathname.replaceAll("%20", " ");
  const own = globSync("**/*.svelte", { cwd: src }).filter((f) =>
    /^\s+color-scheme:/m.test(readFileSync(src + f, "utf8")),
  );
  expect(own.length).toBeGreaterThan(0);
  for (const f of own) expect(readFileSync(src + f, "utf8"), f).toMatch(/class[:="][^>]*own-day/);
});
