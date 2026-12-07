import { describe, expect, it } from "vitest";
import {
  ageFor,
  ageProgress,
  binMax,
  coverage,
  FIRST_YEAR,
  windowAround,
} from "../src/lib/time-bar.ts";

describe("time bar arithmetic", () => {
  it("puts a boundary year in the age it opens, BCE years in the ancient world", () => {
    expect(ageFor(1450).id).toBe("early-modern");
    expect(ageFor(1449).id).toBe("medieval");
    expect(ageFor(-44).id).toBe("ancient");
    expect(ageFor(-9000).id).toBe("ancient");
    expect(ageProgress(1625)).toBeCloseTo(0.5);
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
    expect(binMax(c, -4, 4, 4)).toEqual([1, 2]);
  });

  it("slides the window instead of running past the ends of history", () => {
    const end = windowAround(2024, 1100);
    expect(end.to).toBe(2024);
    expect(end.to - end.from).toBe(110);
    expect(windowAround(-3400, 1100).from).toBe(-3400);
  });
});
