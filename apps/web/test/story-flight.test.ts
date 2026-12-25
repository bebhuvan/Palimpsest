import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const stage = readFileSync(
  new URL("../src/lib/components/GlobeStage.svelte", import.meta.url),
  "utf8",
);

/** Names placed while the map flew stood over the wrong countries until every tile had arrived. */
it("places no names on a map that is still moving", () => {
  const refresh = stage.match(/function refreshLabels\(\) \{([\s\S]*?)\n\}/)?.[1] ?? "";
  const guard = refresh.indexOf("if (map.isMoving()) return;");
  expect(guard).toBeGreaterThan(-1);
  expect(guard).toBeLessThan(refresh.indexOf("map.project("));
});

/** Reframing the globe while it flew stopped the flight to a story at its first step. */
it("never reframes the globe while it is flying, or once the reader has moved it", () => {
  const onResize = stage.match(/new ResizeObserver\(\(\) => \{([\s\S]*?)\n {4}\}\);/)?.[1] ?? "";
  expect(onResize).toMatch(/if \(!flying && !readerMoved && !activeDossier\) frameGlobe\(m\)/);
  expect(onResize.match(/frameGlobe/g)).toHaveLength(1);
});
