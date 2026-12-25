import { describe, expect, it } from "vitest";
import { byAge, readYear, sifter } from "../src/lib/sift.ts";

describe("narrowing a long list", () => {
  it("finds words in any order, whatever their accents, in the chosen part of the world", () => {
    const fits = sifter("empire champ", "southeast-asia-oceania");
    expect(fits("southeast-asia-oceania", "The Chámpa Empire")).toBe(true);
    expect(fits("southeast-asia-oceania", "Khmer Empire")).toBe(false);
    expect(fits("europe", "The Chámpa Empire")).toBe(false);
    expect(sifter("  ", "all")("europe", "anything")).toBe(true);
  });

  it("reads a year the way people write one, and ignores the rest", () => {
    expect(["1500", "500 BCE", "-500", " 44 bc ", "800 CE"].map(readYear)).toEqual([
      1500, -500, -500, -44, 800,
    ]);
    expect(["", "15th", "0", "99999", "abc"].map(readYear)).toEqual([null, null, null, null, null]);
  });

  it("puts each thing in one age, oldest first, and drops empty ages", () => {
    const ages = byAge([1449, -2000, 1450, 1, -1], (y) => y);
    expect(ages.map((a) => a.items)).toEqual([[-2000, -1], [1], [1449], [1450]]);
  });
});
