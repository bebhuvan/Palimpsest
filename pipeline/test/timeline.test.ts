// Banded scrubber math (P1 ⑪). Bands come from the pipeline's era partitions —
// the same truth the tiles manifest is built from, so the client scale can never
// drift from the tilesets. The historical calendar has no year 0; the scale must
// never produce or accept one.
import { describe, expect, test } from "bun:test";
import {
  bandForYear,
  chronologyOrdinal,
  formatYear,
  scaleForYear,
  TIMELINE_MAX,
  type TimelineBand,
  validatedBands,
  yearFilter,
  yearForScale,
  yearFromOrdinal,
} from "../../apps/web/src/lib/timeline";
import { eraPartitions } from "../src/publish/tiles";

const bands: TimelineBand[] = validatedBands(
  eraPartitions().map((e) => ({ id: e.id, startYear: e.startYear, endYear: e.endYear })),
);

describe("no-year-zero ordinals", () => {
  test("1 BCE is the ordinal before 1 CE, with nothing between", () => {
    expect(chronologyOrdinal(1)).toBe(0);
    expect(chronologyOrdinal(-1)).toBe(-1);
    expect(yearFromOrdinal(0)).toBe(1);
    expect(yearFromOrdinal(-1)).toBe(-1);
  });

  test("ordinals roundtrip", () => {
    for (const year of [-3400, -101, -2, -1, 1, 2, 499, 1543, 2024]) {
      expect(yearFromOrdinal(chronologyOrdinal(year))).toBe(year);
    }
  });
});

describe("validatedBands", () => {
  test("accepts the pipeline's era partitions unchanged", () => {
    expect(bands).toEqual([
      { id: "ancient", startYear: -3400, endYear: 499 },
      { id: "medieval", startYear: 500, endYear: 1499 },
      { id: "early-modern", startYear: 1500, endYear: 1799 },
      { id: "modern", startYear: 1800, endYear: 2024 },
    ]);
  });

  test("refuses gaps, overlaps, disorder, and empty input", () => {
    expect(() => validatedBands([])).toThrow();
    expect(() =>
      validatedBands([
        { id: "a", startYear: -100, endYear: 100 },
        { id: "b", startYear: 200, endYear: 300 },
      ]),
    ).toThrow(/contiguous/);
    expect(() =>
      validatedBands([
        { id: "a", startYear: -100, endYear: 200 },
        { id: "b", startYear: 150, endYear: 300 },
      ]),
    ).toThrow(/contiguous/);
    expect(() => validatedBands([{ id: "a", startYear: 500, endYear: -100 }])).toThrow();
  });
});

describe("scaleForYear", () => {
  test("maps band edges exactly (each band gets an equal slice of the scale)", () => {
    const quarter = TIMELINE_MAX / 4;
    expect(scaleForYear(bands, -3400)).toBe(0);
    expect(scaleForYear(bands, 499)).toBe(quarter);
    expect(scaleForYear(bands, 500)).toBe(quarter);
    expect(scaleForYear(bands, 1499)).toBe(2 * quarter);
    expect(scaleForYear(bands, 1500)).toBe(2 * quarter);
    expect(scaleForYear(bands, 1799)).toBe(3 * quarter);
    expect(scaleForYear(bands, 1800)).toBe(3 * quarter);
    expect(scaleForYear(bands, 2024)).toBe(TIMELINE_MAX);
  });

  test("clamps out-of-range years into the scale", () => {
    expect(scaleForYear(bands, -9999)).toBe(0);
    expect(scaleForYear(bands, 9999)).toBe(TIMELINE_MAX);
  });
});

describe("yearForScale", () => {
  test("maps scale edges to band edges", () => {
    const quarter = TIMELINE_MAX / 4;
    expect(yearForScale(bands, 0)).toBe(-3400);
    expect(yearForScale(bands, quarter)).toBe(500);
    expect(yearForScale(bands, 2 * quarter)).toBe(1500);
    expect(yearForScale(bands, 3 * quarter)).toBe(1800);
    expect(yearForScale(bands, TIMELINE_MAX)).toBe(2024);
  });

  test("never produces year 0 and is non-decreasing across the whole scale (short bands spend several scale units per year)", () => {
    let previous = -Infinity;
    for (let scale = 0; scale <= TIMELINE_MAX; scale++) {
      const year = yearForScale(bands, scale);
      expect(year).not.toBe(0);
      expect(year).toBeGreaterThanOrEqual(previous);
      previous = year;
    }
  });

  test("roundtrips within the scale's resolution (~band span / quarter)", () => {
    const span = 2024 - -3400 + 1;
    const tolerance = Math.ceil(span / (TIMELINE_MAX / 4)) + 1;
    for (let year = -3400; year <= 2024; year += 7) {
      if (year === 0) continue;
      const back = yearForScale(bands, scaleForYear(bands, year));
      expect(Math.abs(back - year)).toBeLessThanOrEqual(tolerance);
    }
  });
});

describe("formatYear", () => {
  test("negative years read BCE, positive CE, and year 0 does not exist", () => {
    expect(formatYear(-3400)).toBe("3400 BCE");
    expect(formatYear(-1)).toBe("1 BCE");
    expect(formatYear(1)).toBe("1 CE");
    expect(formatYear(1543)).toBe("1543 CE");
    expect(() => formatYear(0)).toThrow(/year 0/);
  });
});

describe("bandForYear", () => {
  test("assigns every in-range year to exactly one band, inclusive edges", () => {
    expect(bandForYear(bands, -3400)?.id).toBe("ancient");
    expect(bandForYear(bands, 499)?.id).toBe("ancient");
    expect(bandForYear(bands, 500)?.id).toBe("medieval");
    expect(bandForYear(bands, 1543)?.id).toBe("early-modern");
    expect(bandForYear(bands, 2024)?.id).toBe("modern");
    expect(bandForYear(bands, -3401)).toBeNull();
    expect(bandForYear(bands, 2025)).toBeNull();
  });
});

describe("yearFilter", () => {
  test("is an inclusive overlap test on the tile feature's validity years", () => {
    expect(yearFilter(1543)).toEqual([
      "all",
      ["<=", ["get", "fromYear"], 1543],
      [">=", ["get", "toYear"], 1543],
    ]);
  });
});
