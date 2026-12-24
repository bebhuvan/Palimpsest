import { yearToWarpedSlider } from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import { drawnRouteToGeoJson } from "../src/lib/geo-arcs.ts";
import { chronicle, journey } from "../src/lib/lens-chronicle.ts";
import { isOnLand } from "../src/lib/seas.ts";
import { readingData, shock } from "./lens-fixtures.ts";

describe("The whole record of a lens", () => {
  it("runs from first to last and keeps to the place in view", () => {
    const data = readingData({
      conflicts: [
        shock({ slug: "late", year: 1900 }),
        shock({ slug: "early", year: -500 }),
        shock({ slug: "far", year: 1000, coords: [-70, -10] }),
      ],
    });
    const keys = (view: Parameters<typeof chronicle>[2]) =>
      chronicle("shocks", data, view).map((e) => e.item.key);
    expect(keys(null)).toEqual(["early", "far", "late"]);
    expect(keys({ center: [40, 30], radiusKm: 1000 })).toEqual(["early", "late"]);
  });

  it("stops once in each stretch of time, always moving forward", () => {
    const conflicts = Array.from({ length: 200 }, (_, i) =>
      shock({ slug: `s${i}`, year: 1000 + i * 5 }),
    );
    const stops = journey(chronicle("shocks", readingData({ conflicts }), null));
    expect(stops.length).toBeLessThan(45);
    expect(stops.length).toBeGreaterThan(10);
    const at = stops.map((s) => yearToWarpedSlider(s.year));
    expect(at.every((x, i) => i === 0 || x > (at[i - 1] ?? 0))).toBe(true);
    const famine = shock({ slug: "great-bengal-famine-1770", year: 1770 });
    const withLandmark = readingData({ conflicts: [...conflicts, famine] });
    expect(
      journey(chronicle("shocks", withLandmark, null)).some((s) => s.item.key === famine.slug),
    ).toBe(true);
  });

  it("draws a route over the date line in full", () => {
    const { coordinates } = drawnRouteToGeoJson([170, 10], [-170, 10], 1).geometry;
    expect(coordinates.length).toBe(2);
    expect(coordinates.at(-1)?.at(-1)?.[0]).toBeCloseTo(-170, 3);
  });
});

describe("Land and sea under a click", () => {
  it("tells ground from water, and leaves a lake out", () => {
    const land: [number, number][] = [
      [0, 0],
      [20, 0],
      [20, 20],
      [0, 20],
    ];
    const lake: [number, number][] = [
      [8, 8],
      [12, 8],
      [12, 12],
      [8, 12],
    ];
    expect(isOnLand([5, 5], [land, lake])).toBe(true);
    expect(isOnLand([10, 10], [land, lake])).toBe(false);
    expect(isOnLand([30, 10], [land, lake])).toBe(false);
  });
});
