import { describe, expect, test } from "bun:test";
import {
  BANDS,
  bandById,
  bandOf,
  ERAS,
  eraOf,
  formatBand,
  HISTORY_END,
  HISTORY_START,
} from "../src/index";

describe("bands", () => {
  test("tile the whole history span with no gaps, overlaps, or year zero", () => {
    expect(BANDS[0]?.start).toBe(HISTORY_START);
    expect(BANDS.at(-1)?.end).toBe(HISTORY_END);
    for (let i = 1; i < BANDS.length; i++) {
      const previous = BANDS[i - 1]!;
      const current = BANDS[i]!;
      const expectedStart = previous.end === -1 ? 1 : previous.end + 1;
      expect(current.start).toBe(expectedStart);
    }
    expect(BANDS.some((band) => band.start === 0 || band.end === 0)).toBe(false);
    expect(BANDS.every((band) => Math.sign(band.start) === Math.sign(band.end))).toBe(true);
  });

  test("widths follow the plan: 250, 100, 50, then 25 years", () => {
    expect(bandOf(-1000)).toMatchObject({ start: -1000, end: -751 });
    expect(bandOf(-44)).toMatchObject({ id: "100-1-bce", start: -100, end: -1 });
    expect(bandOf(1)).toMatchObject({ id: "1-100" });
    expect(bandOf(1453)).toMatchObject({ id: "1451-1500" });
    expect(bandOf(1947)).toMatchObject({ id: "1926-1950" });
  });

  test("ids round-trip and are unique", () => {
    expect(new Set(BANDS.map((band) => band.id)).size).toBe(BANDS.length);
    for (const band of BANDS) expect(bandById(band.id)).toBe(band);
    expect(() => bandById("1450-1500")).toThrow();
  });
});

describe("eras", () => {
  test("cover the span contiguously and classify boundary years", () => {
    for (let i = 1; i < ERAS.length; i++) {
      const previousEnd: number = ERAS[i - 1]!.end;
      const start: number = ERAS[i]!.start;
      expect(start).toBe(previousEnd === -1 ? 1 : previousEnd + 1);
    }
    expect(eraOf(-501)).toBe("before-500-bce");
    expect(eraOf(-500)).toBe("classical");
    expect(eraOf(500)).toBe("classical");
    expect(eraOf(1500)).toBe("late-medieval");
    expect(eraOf(1501)).toBe("early-modern");
  });
});

describe("formatBand", () => {
  test("renders CE bands as a plain en-dash range", () => {
    expect(formatBand(bandOf(1453))).toBe("1451–1500");
    expect(formatBand(bandById("1-100"))).toBe("1–100");
    expect(formatBand(bandOf(2025))).toBe("2001–2025");
  });

  test("renders BCE bands as magnitudes with a BCE suffix", () => {
    expect(formatBand(bandById("500-401-bce"))).toBe("500–401 BCE");
    expect(formatBand(bandOf(-44))).toBe("100–1 BCE");
    expect(formatBand(bandById("3500-3251-bce"))).toBe("3500–3251 BCE");
  });

  test("every band formats to an en-dash range with an optional BCE suffix", () => {
    for (const band of BANDS) expect(formatBand(band)).toMatch(/^\d+–\d+( BCE)?$/);
  });
});
