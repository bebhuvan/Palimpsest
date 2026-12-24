import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** The map pane already ends above the time bar: counting the bar again pushed the card's top off a phone. */
it("stands an origin trail's card on the map's foot, not a second time bar above it", () => {
  const page = readFileSync(new URL("../src/routes/atlas/+page.svelte", import.meta.url), "utf8");
  const cards = [...page.matchAll(/\.trail-runner \{([^}]*)\}/g)].map((m) => m[1]);
  expect(cards.length).toBeGreaterThan(1);
  for (const card of cards) expect(card).not.toMatch(/bottom:[^;]*--dock-h/);
});
