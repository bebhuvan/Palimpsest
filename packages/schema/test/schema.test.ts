import { describe, expect, it } from "vitest";
import {
  addYears,
  DossierSchema,
  formatHistoricalDate,
  YearSchema,
  yearsBetween,
} from "../src/index.ts";

describe("historical time & schema invariants", () => {
  it("rejects year zero and skips year zero across BCE/CE arithmetic", () => {
    expect(YearSchema.safeParse(0).success).toBe(false);
    expect(yearsBetween(-1, 1)).toBe(1);
    expect(addYears(-1, 1)).toBe(1);
    expect(addYears(1, -1)).toBe(-1);
  });

  it("preserves date precision and Julian calendar markers", () => {
    expect(
      formatHistoricalDate({
        year: -428,
        precision: "decade",
        calendar: "julian",
        between: { earliest: -428, latest: -427 },
      }),
    ).toBe("428–427 BCE");
    expect(
      formatHistoricalDate({
        year: 1692,
        month: 12,
        day: 10,
        precision: "day",
        calendar: "julian",
      }),
    ).toBe("10 December 1692 CE (Julian)");
  });

  it("fails closed when a dossier claim cites a missing source id", () => {
    const invalid = {
      slug: "test-1543",
      kind: "year",
      title: "1543",
      subtitle: "Test",
      eraLabel: "Early Modern",
      focalYear: 1543,
      yearSpan: [1543, 1543],
      region: "europe",
      coords: [11, 49],
      zoom: 4,
      historianIntro: {
        headline: "Sky and body",
        paragraphs: ["Paragraph one with substance.", "Paragraph two with substance."],
        watchFor: ["Point one", "Point two"],
        citations: ["missing-src"],
      },
      connections: [],
      dynastyTree: [],
      contemporaries: [],
      voices: [],
      entities: [],
      relatedSlugs: [],
      sources: [{ id: "real-src", source: "wikipedia", title: "1543", license: "CC-BY-SA-4.0" }],
    };
    expect(DossierSchema.safeParse(invalid).success).toBe(false);
  });
});
