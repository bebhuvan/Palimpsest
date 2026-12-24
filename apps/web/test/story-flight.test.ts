import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** Opening a story narrows the map; refitting the globe at once stopped the flight at its first step. */
it("lets a flight to a story finish before the globe is refitted to a narrower pane", () => {
  const stage = readFileSync(
    new URL("../src/lib/components/GlobeStage.svelte", import.meta.url),
    "utf8",
  );
  const onResize = stage.match(/new ResizeObserver\(\(\) => \{([\s\S]*?)\n {4}\}\);/)?.[1] ?? "";
  expect(onResize.indexOf("if (flying) refitAfterFlight = true")).toBeGreaterThan(-1);
  for (const refit of ["frameGlobe(m)", "keepGlobeInside(m)"]) {
    expect(onResize.indexOf("if (flying)"), refit).toBeLessThan(onResize.indexOf(refit));
  }
});
