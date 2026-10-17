import { expect, test } from "bun:test";
import { datedLine, firstSentence, markOf, type RegisterEntry } from "../src/lib/records";

const entry = (extra: Partial<RegisterEntry>): RegisterEntry =>
  ({
    record: "x",
    heading: "X",
    kind: "person",
    dimension: "war",
    notes: [],
    ...extra,
  }) as RegisterEntry;

test("a dated line says what the date marks, at the date's own precision", () => {
  const date = { year: 1543, precision: "day", month: 5, day: 24, calendar: "julian" } as const;
  expect(datedLine(entry({ date, dateRole: "died" }))).toBe("Died 24 May 1543 (Julian)");
  expect(datedLine(entry({ date, dateRole: "happened" }))).toBe("24 May 1543 (Julian)");
  expect(datedLine(entry({}))).toBe("");
});

test("every record kind draws as one of the four shapes", () => {
  expect([markOf("polity"), markOf("conflict"), markOf("language"), markOf("group")]).toEqual([
    "place",
    "event",
    "work",
    "person",
  ]);
});

test("a card's first sentence is cut at a word when too long", () => {
  expect(firstSentence("Short one. Then more.")).toBe("Short one.");
  expect(firstSentence(`${"word ".repeat(40)}end.`, 30)).toBe("word word word word word word…");
});
