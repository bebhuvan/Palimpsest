import { describe, expect, test } from "bun:test";
import {
  addYears,
  formatHistoricalDate,
  type HistoricalDate,
  HistoricalDateSchema,
  YearSchema,
  yearsBetween,
} from "../src/index";

describe("historical years", () => {
  test("there is no year zero", () => {
    expect(YearSchema.safeParse(0).success).toBe(false);
    expect(YearSchema.safeParse(-1).success).toBe(true);
    expect(YearSchema.safeParse(1).success).toBe(true);
  });

  test("arithmetic crosses the era boundary without inventing year zero", () => {
    expect(yearsBetween(-1, 1)).toBe(1);
    expect(yearsBetween(-44, 14)).toBe(57);
    expect(yearsBetween(1066, 1453)).toBe(387);
    expect(addYears(-1, 1)).toBe(1);
    expect(addYears(1, -1)).toBe(-1);
    expect(addYears(-5, 10)).toBe(6);
    expect(addYears(1453, -50)).toBe(1403);
  });
});

describe("historical dates", () => {
  const date = (fields: Partial<HistoricalDate>): HistoricalDate =>
    HistoricalDateSchema.parse({ year: 1453, precision: "year", calendar: "gregorian", ...fields });

  test("render at exactly the precision the evidence carries", () => {
    expect(formatHistoricalDate(date({ year: 1350, precision: "decade" }))).toBe("1350s");
    expect(formatHistoricalDate(date({ year: 1453, precision: "century" }))).toBe("15th century");
    expect(formatHistoricalDate(date({ year: -44, precision: "century" }))).toBe("1st century BCE");
    expect(formatHistoricalDate(date({ year: 1212, precision: "century" }))).toBe("13th century");
    expect(formatHistoricalDate(date({ year: -2500, precision: "millennium" }))).toBe(
      "3rd millennium BCE",
    );
  });

  test("full dates name their calendar when it is Julian", () => {
    expect(
      formatHistoricalDate(date({ precision: "day", month: 5, day: 29, calendar: "julian" })),
    ).toBe("29 May 1453 (Julian)");
    expect(formatHistoricalDate(date({ precision: "day", month: 5, day: 29 }))).toBe("29 May 1453");
  });

  test("year bounds are the sharper truth than a coarse precision", () => {
    const plato = date({ year: -428, precision: "decade", calendar: "julian" });
    expect(formatHistoricalDate({ ...plato, between: { earliest: -428, latest: -427 } })).toBe(
      "428–427 BCE",
    );
    expect(formatHistoricalDate({ ...plato, between: { earliest: -2, latest: 3 } })).toBe(
      "2 BCE–3 CE",
    );
    const inverted = { ...plato, between: { earliest: -427, latest: -428 } };
    expect(HistoricalDateSchema.safeParse(inverted).success).toBe(false);
  });

  test("qualifiers become hedges", () => {
    expect(formatHistoricalDate(date({ qualifier: "circa", year: -470 }))).toBe("c. 470 BCE");
    expect(formatHistoricalDate(date({ qualifier: "disputed" }))).toBe("1453 (disputed)");
  });

  test("month and day must agree with precision", () => {
    const base = { year: 1453, calendar: "gregorian" };
    expect(HistoricalDateSchema.safeParse({ ...base, precision: "year", month: 5 }).success).toBe(
      false,
    );
    expect(HistoricalDateSchema.safeParse({ ...base, precision: "day", month: 5 }).success).toBe(
      false,
    );
    expect(HistoricalDateSchema.safeParse({ ...base, precision: "month" }).success).toBe(false);
  });
});
