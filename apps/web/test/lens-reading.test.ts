import type { OriginTrailSummary } from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import { readLens } from "../src/lib/lens-reading.ts";
import { readingData as data, shock } from "./lens-fixtures.ts";

describe("Lens readings", () => {
  it("does not count a battle in the years of the war recorded around it", () => {
    const chaldiran = shock({
      slug: "c",
      name: "Chaldiran",
      kind: "battle",
      year: 1514,
      yearSpan: [1514, 1555],
    });
    expect(readLens("shocks", 1543, data({ conflicts: [chaldiran] }), null)).toMatchObject({
      items: [],
      previous: { year: 1514 },
    });
    expect(readLens("shocks", 1514, data({ conflicts: [chaldiran] }), null).items[0]?.now).toBe(
      true,
    );
  });

  it("counts years across the missing year zero", () => {
    const after = shock({ year: 5, yearSpan: [5, 6] });
    expect(readLens("shocks", -5, data({ conflicts: [after] }), null).items[0]?.when).toBe(
      "9 years later",
    );
  });

  it("speaks for the place in view and points further out when it is empty", () => {
    const far = shock({ name: "Far war", coords: [60, 30] });
    const seen = readLens("shocks", 1505, data({ conflicts: [far] }), {
      center: [40, 30],
      radiusKm: 600,
    });
    expect(seen.place).toBe("West Asia & N. Africa");
    expect(seen.lead).toContain("Further out, about 1,900 km away, is Far war.");
  });

  it("puts a thing between the stops either side of the year, even when the trail tells them out of order", () => {
    const trail = {
      slug: "ledger",
      title: "Ledger",
      everydayItem: "Ledger",
      hook: "h",
      accentColor: "#000",
      lenses: ["routes"],
      yearSpan: [1331, 1450],
      stopCount: 3,
      stopCoords: [
        [39, -9],
        [75, 11],
        [112, -7],
      ],
      stopMarks: [
        { year: 1331, place: "Kilwa" },
        { year: 1450, place: "Calicut" },
        { year: 1365, place: "Trowulan" },
      ],
    } satisfies OriginTrailSummary;
    expect(readLens("routes", 1400, data({ trails: [trail] }), null).cargo[0]).toMatchObject({
      stepIdx: 2,
      line: "Trowulan, 1365; next Calicut, 1450",
    });
    expect(readLens("routes", 1500, data({ trails: [trail] }), null).cargo).toEqual([]);
  });
});
