import { describe, expect, test } from "bun:test";
import { parseCsv } from "../src/sources/csv";

describe("parseCsv", () => {
  test("treats a quote inside an unquoted field as literal text", () => {
    // A `"` that is not at the start of a field must not open quoting, or the rest of the
    // file collapses into one quoted field and the two rows are lost.
    const rows = parseCsv('Foo"bar,Spain\nX"y,Zambia');
    expect(rows).toEqual([
      ['Foo"bar', "Spain"],
      ['X"y', "Zambia"],
    ]);
  });

  test("unquotes a field that opens with a quote", () => {
    expect(parseCsv('"a,b",c')).toEqual([["a,b", "c"]]);
  });

  test("unescapes doubled quotes inside a quoted field", () => {
    expect(parseCsv('"a""b",c')).toEqual([['a"b', "c"]]);
  });

  test("refuses an unterminated quote that opens a field", () => {
    expect(() => parseCsv('"abc')).toThrow(/quote/);
  });
});
