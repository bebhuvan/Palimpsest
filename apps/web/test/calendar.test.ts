import { describe, expect, test } from "bun:test";
import type { Dossier, HistoricalDate, Paragraph } from "@palimpsest/contracts";
import {
  axisX,
  calendarItems,
  dayMark,
  dayOfYear,
  monthBar,
  regionLedger,
  roundHalfEven,
  softHyphens,
  whenLabel,
  yearOnly,
} from "../src/lib/calendar";

type Entry = Dossier["register"][number];

function para(text: string): Paragraph {
  return { text, doors: [], origin: "curated", evidence: [] };
}

function atDay(year: number, month: number, dayOfMonth: number): HistoricalDate {
  return { year, precision: "day", month, day: dayOfMonth, calendar: "gregorian" };
}

function atMonth(year: number, month: number): HistoricalDate {
  return { year, precision: "month", month, calendar: "gregorian" };
}

function entry(record: string, extra: Partial<Entry> = {}): Entry {
  return {
    record,
    heading: record,
    kind: "event",
    dimension: "war",
    notes: [para(`${record} note`)],
    ...extra,
  };
}

describe("dayOfYear and axis positions", () => {
  test("day of year is zero-based from 1 January: 1 Jan, 21 Feb, 31 Dec", () => {
    expect(dayOfYear(1, 1)).toBe(0);
    expect(dayOfYear(2, 21)).toBe(51);
    expect(dayOfYear(12, 31)).toBe(364);
  });

  test("x positions sit on a 365-day axis at the design width", () => {
    expect(axisX(1, 1)).toBe(0);
    expect(axisX(2, 21)).toBe(157.05205479452056);
    expect(axisX(12, 31)).toBe(1120.9205479452055);
  });

  test("a day mark centres its glyph on the axis, rounded as the generator rounds", () => {
    expect(dayMark(2, 21, "person")).toEqual({ mark: "person", x: 154, y: 11, size: 6 });
    expect(dayMark(2, 21, "event")).toEqual({ mark: "event", x: 153, y: 11, size: 7 });
  });

  test("a month mark is a bar across the month, single character rounding kept", () => {
    expect(monthBar(5, "work")).toEqual({ mark: "work", x: 372, y: 13, width: 79 });
  });

  test("halves go to the even neighbour, like Python's format rounding", () => {
    expect(roundHalfEven(437.5)).toBe(438);
    expect(roundHalfEven(438.5)).toBe(438);
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(11.4)).toBe(11);
  });
});

describe("whenLabel", () => {
  test("a day alone reads as its number", () => {
    expect(whenLabel({ day: 21 })).toBe("21");
  });

  test("a role word rides after a middot, lower-cased", () => {
    expect(whenLabel({ day: 22, role: "began" })).toBe("22 · began");
    expect(whenLabel({ role: "died" })).toBe("month only · died");
  });

  test("a month without a day reads as month only", () => {
    expect(whenLabel({})).toBe("month only");
  });

  test("roles outside the four said words stay off the label", () => {
    expect(whenLabel({ role: "founded" })).toBe("month only");
    expect(whenLabel({ day: 3, role: "published" })).toBe("3");
  });
});

describe("softHyphens", () => {
  test("a very long name offers a break after the first vowel past its middle", () => {
    expect(softHyphens("Székesfehérvár")).toBe("Székesfe\u00ADhérvár");
  });

  test("a short word is left whole", () => {
    expect(softHyphens("Elba")).toBe("Elba");
  });

  test("only the long word breaks; ordinary words keep their spacing", () => {
    expect(softHyphens("Battle of Székesfehérvár and Elba")).toBe(
      "Battle of Székesfe\u00ADhérvár and Elba",
    );
  });
});

describe("calendarItems and yearOnly", () => {
  const register: Entry[] = [
    entry("copernicus", {
      kind: "person",
      heading: "Nicolaus Copernicus",
      dateRole: "died",
      date: atDay(1543, 5, 24),
    }),
    entry("fabrica", {
      kind: "work",
      heading: "De humani corporis fabrica",
      date: { year: 1543, precision: "year", calendar: "gregorian" },
    }),
    entry("landrecies", {
      heading: "Siege of Landrecies",
      dateRole: "began",
      date: atMonth(1543, 5),
    }),
    entry("alliance", {
      kind: "polity",
      heading: "Franco-Ottoman alliance",
      date: atDay(1543, 7, 1),
    }),
    entry("cabrillo", {
      kind: "person",
      heading: "Juan Rodríguez Cabrillo",
      date: atDay(1542, 3, 10),
    }),
  ];

  test("calendar keeps this year's day and month records, dropping other precisions and years", () => {
    const items = calendarItems(register, 1543);
    expect(items.map((item) => item.record)).toEqual(["copernicus", "landrecies", "alliance"]);
    expect(items[0]).toEqual({
      record: "copernicus",
      mark: "person",
      text: "Nicolaus Copernicus",
      month: 5,
      day: 24,
      role: "died",
      dated: "Died 24 May",
    });
    expect(items[1]).toEqual({
      record: "landrecies",
      mark: "event",
      text: "Siege of Landrecies",
      month: 5,
      role: "began",
      dated: "Began May",
    });
    expect(items[2]).toEqual({
      record: "alliance",
      mark: "place",
      text: "Franco-Ottoman alliance",
      month: 7,
      day: 1,
      dated: "1 July",
    });
  });

  test("year-only keeps exactly the records dated to the year as a whole", () => {
    expect(yearOnly(register, 1543).map((entry) => entry.record)).toEqual(["fabrica"]);
  });
});

describe("regionLedger", () => {
  function withRegion(region: string, record: string): Entry {
    return entry(record, { region: region as Dossier["register"][number]["region"] });
  }

  test("regions count in the taxonomy's order; entries without a region stay uncounted", () => {
    const ledger = regionLedger([
      withRegion("europe", "england"),
      withRegion("europe", "france"),
      withRegion("americas", "mexico"),
      withRegion("sub-saharan-africa", "sennar"),
    ]);
    expect(ledger.uncounted).toBe(0);
    expect(ledger.max).toBe(2);
    const counted = ledger.rows.filter((row) => row.count > 0);
    expect(counted).toEqual([
      { region: "sub-saharan-africa", count: 1 },
      { region: "europe", count: 2 },
      { region: "americas", count: 1 },
    ]);
  });

  test("every region keeps its row, and empty regions count zero", () => {
    const ledger = regionLedger([withRegion("europe", "england")]);
    expect(ledger.rows.map((row) => `${row.region} ${row.count}`)).toEqual([
      "sub-saharan-africa 0",
      "west-asia-north-africa 0",
      "south-asia 0",
      "east-asia 0",
      "southeast-asia-oceania 0",
      "central-asia-steppe 0",
      "europe 1",
      "americas 0",
    ]);
  });

  test("a register with no regions counts everything as uncounted and stays at a zero scale", () => {
    const ledger = regionLedger([entry("one"), entry("two")]);
    expect(ledger.uncounted).toBe(2);
    expect(ledger.max).toBe(0);
    expect(ledger.rows.every((row) => row.count === 0)).toBe(true);
  });
});
