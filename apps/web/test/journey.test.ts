import type { Coords } from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import { distanceKm, EARTH_KM, frontAngle, unproject } from "../src/lib/journey/globe.ts";
import { checkJourney, JOURNEYS } from "../src/lib/journey/journeys.ts";
import { greenwich, passages } from "../src/lib/journey/wave.ts";

const KRAKATOA: Coords = [105.423, -6.102];

describe("journeys", () => {
  it("cites a listed source for every scene and counts every district", () => {
    for (const journey of JOURNEYS) expect(checkJourney(journey)).toBe(journey);
    const [first] = JOURNEYS;
    if (!first) throw new Error("no journeys");
    expect(() => checkJourney({ ...first, sources: first.sources.slice(1) })).toThrow(/no source/);
    expect(() => checkJourney({ ...first, toll: { ...first.toll, total: 36000 } })).toThrow(
      /36417/,
    );
  });

  it("puts the wave where the barographs of 1883 recorded it, to within an hour and a half", () => {
    const recorded: [Coords, number][] = [
      [[88.36, 22.57], 4],
      [[139.75, 35.69], 6],
      [[16.37, 48.21], 10],
      [[-4.25, 55.86], 11],
      [[-74.0, 40.7], 15],
    ];
    for (const [place, hours] of recorded) {
      expect(Math.abs(passages(KRAKATOA, place).out - hours)).toBeLessThan(1.5);
    }
    expect(greenwich(0)).toBe("03.00 on 27 August");
    expect(greenwich(22)).toBe("01.00 on 28 August");
  });

  it("closes the front on the far side of the earth and brings it home", () => {
    const half = Math.PI * EARTH_KM;
    expect(frontAngle(half / 2)).toBeCloseTo(Math.PI / 2);
    expect(frontAngle(half)).toBeCloseTo(Math.PI);
    expect(frontAngle(half * 1.5)).toBeCloseTo(Math.PI / 2);
    expect(frontAngle(half * 2)).toBeCloseTo(0);
  });

  it("agrees with the report's distance to Rodrigues, and reads a touch back as a place", () => {
    expect(Math.abs(distanceKm(KRAKATOA, [63.42, -19.71]) - 4777)).toBeLessThan(60);
    const view = { centre: [77, 12] as Coords, radius: 100, x: 100, y: 100 };
    const middle = unproject(view, 100, 100);
    expect(middle?.[0]).toBeCloseTo(77);
    expect(middle?.[1]).toBeCloseTo(12);
    expect(unproject(view, 5, 5)).toBeNull();
  });
});
