import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** The Met redirects every picture to a second address; allowing only the first shows an empty frame. */
it("allows both addresses the Met's pictures travel through", () => {
  const config = readFileSync(new URL("../vite.config.ts", import.meta.url), "utf8");
  const images = config.match(/"img-src": \[([\s\S]*?)\n\s+\]/)?.[1];
  expect(images).toContain('"https://images.metmuseum.org"');
  expect(images).toContain('"https://images2.metmuseum.org"');
});
