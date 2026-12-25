import { describe, expect, it } from "vitest";
import { ageFor, coverage, FIRST_YEAR, placeOnLine, yearOnLine } from "../src/lib/time-bar.ts";

describe("time bar arithmetic", () => {
  it("puts a boundary year in the age it opens, BCE years in the ancient world", () => {
    expect(ageFor(1450).id).toBe("early-modern");
    expect(ageFor(1449).id).toBe("medieval");
    expect(ageFor(-44).id).toBe("ancient");
    expect(ageFor(-9000).id).toBe("ancient");
  });

  it("counts a span in every year it covers, across the BCE/CE line and the ends of history", () => {
    const c = coverage([
      [-3, 2],
      [1, 1],
      [-9000, -3399],
      [2020, 2100],
    ]);
    const at = (y: number) => c[y - FIRST_YEAR];
    expect([at(-4), at(-3), at(-1), at(1), at(2), at(3)]).toEqual([0, 1, 1, 2, 1, 0]);
    expect([at(-3400), at(-3399), at(-3398)]).toEqual([1, 1, 0]);
    expect(at(2024)).toBe(1);
  });

  it("reads back the year it was set at, all along the line, and never a year 0", () => {
    for (const y of [-3400, -1200, 1, 999, 1400, 1543, 1799, 2024])
      expect(yearOnLine(placeOnLine(y))).toBe(y);
    expect(placeOnLine(-3400)).toBe(0);
    expect(placeOnLine(2024)).toBe(1);
    const years = Array.from({ length: 2000 }, (_, i) => yearOnLine(i / 1999));
    expect(years).not.toContain(0);
    expect(years).toEqual(years.toSorted((a, b) => a - b));
  });
});
