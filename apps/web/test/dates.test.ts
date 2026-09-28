import { describe, expect, test } from "bun:test";
import { formatDate } from "../src/lib/dates";

describe("formatDate", () => {
  test("day precision keeps the day", () => {
    expect(
      formatDate({ year: 1543, precision: "day", month: 5, day: 24, calendar: "gregorian" }),
    ).toBe("24 May 1543");
  });

  test("month precision keeps the month", () => {
    expect(formatDate({ year: 1543, precision: "month", month: 5, calendar: "gregorian" })).toBe(
      "May 1543",
    );
  });

  test("year precision prints the year (never widened)", () => {
    expect(formatDate({ year: 1543, precision: "year", calendar: "gregorian" })).toBe("1543");
  });

  test("decade precision prints the decade", () => {
    expect(formatDate({ year: 1540, precision: "decade", calendar: "gregorian" })).toBe("1540s");
  });

  test("century precision prints the century", () => {
    expect(formatDate({ year: 1600, precision: "century", calendar: "gregorian" })).toBe(
      "16th century",
    );
  });

  test("millennium precision prints the millennium", () => {
    expect(formatDate({ year: 1000, precision: "millennium", calendar: "gregorian" })).toBe(
      "1st millennium",
    );
  });

  test("BCE years carry the era", () => {
    expect(formatDate({ year: -300, precision: "year", calendar: "gregorian" })).toBe("300 BCE");
  });

  test("BCE decade and century carry the era", () => {
    expect(formatDate({ year: -300, precision: "decade", calendar: "gregorian" })).toBe("300s BCE");
    expect(formatDate({ year: -300, precision: "century", calendar: "gregorian" })).toBe(
      "3rd century BCE",
    );
  });

  test("julian calendar is marked at day and year precision", () => {
    expect(
      formatDate({ year: 1543, precision: "day", month: 5, day: 24, calendar: "julian" }),
    ).toBe("24 May 1543 (Julian)");
    expect(formatDate({ year: 1543, precision: "year", calendar: "julian" })).toBe("1543 (Julian)");
  });

  test("circa prefixes c.", () => {
    expect(
      formatDate({ year: 1543, precision: "year", calendar: "gregorian", qualifier: "circa" }),
    ).toBe("c. 1543");
  });

  test("disputed suffixes the qualifier", () => {
    expect(
      formatDate({ year: 1543, precision: "year", calendar: "gregorian", qualifier: "disputed" }),
    ).toBe("1543 (disputed)");
  });

  test("before and after wrap the date", () => {
    expect(
      formatDate({ year: 1543, precision: "year", calendar: "gregorian", qualifier: "before" }),
    ).toBe("before 1543");
    expect(
      formatDate({ year: 1543, precision: "year", calendar: "gregorian", qualifier: "after" }),
    ).toBe("after 1543");
  });

  test("between prints the range and never widens the stored precision", () => {
    expect(
      formatDate({
        year: -428,
        precision: "decade",
        calendar: "gregorian",
        between: { earliest: -428, latest: -427 },
      }),
    ).toBe("428–427 BCE");
  });

  test("between crosses the era boundary honestly", () => {
    expect(
      formatDate({
        year: -100,
        precision: "century",
        calendar: "gregorian",
        between: { earliest: -100, latest: 50 },
      }),
    ).toBe("100 BCE–50 CE");
  });

  test("qualifier composes with julian", () => {
    expect(
      formatDate({
        year: 1543,
        precision: "day",
        month: 5,
        day: 24,
        calendar: "julian",
        qualifier: "circa",
      }),
    ).toBe("c. 24 May 1543 (Julian)");
  });
});
