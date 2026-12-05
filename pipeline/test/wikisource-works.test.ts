import { describe, expect, it } from "vitest";
import { compileWikisourceWorks } from "../src/compile/index.ts";
import type { WikisourceWorkRow } from "../src/sources/index.ts";

const analects: WikisourceWorkRow = {
  qid: "Q193784",
  lang: "en",
  pageUrl: "https://en.wikisource.org/wiki/The_Analects",
  type: "Q7725634",
  labelEn: "Analects",
  date: "-0475-01-01T00:00:00Z",
  sitelinks: 80,
  coords: [],
};

describe("Wikisource works catalogue", () => {
  it("keeps the edition from the work's own part of the world, then English", () => {
    const zh: WikisourceWorkRow = {
      ...analects,
      lang: "zh",
      pageUrl: "https://zh.wikisource.org/wiki/論語",
      labelNative: "論語",
      coords: ["Point(117 35.6)"],
    };
    const fr: WikisourceWorkRow = {
      ...analects,
      lang: "fr",
      pageUrl: "https://fr.wikisource.org/wiki/Entretiens",
    };
    const { works } = compileWikisourceWorks([fr, analects, zh]);
    expect(works).toHaveLength(1);
    expect(works[0]).toMatchObject({
      id: "wsw:Q193784",
      lang: "zh",
      region: "east-asia",
      year: -475,
    });
    expect(works[0]?.description).toBe("Original title: 論語");
    expect(
      compileWikisourceWorks([fr, { ...analects, coords: ["Point(117 35.6)"] }]).works[0]?.lang,
    ).toBe("en");
  });

  it("dates an undated work from its author's life and says so", () => {
    const poem: WikisourceWorkRow = {
      qid: "Q1",
      lang: "ar",
      pageUrl: "https://ar.wikisource.org/wiki/قصيدة",
      type: "Q5185279",
      labelNative: "قصيدة",
      authorBorn: "0915-01-01T00:00:00Z",
      authorDied: "0965-01-01T00:00:00Z",
      sitelinks: 0,
      coords: [],
    };
    const [work] = compileWikisourceWorks([poem]).works;
    expect(work?.region).toBe("west-asia-north-africa");
    expect(work?.medium).toBe("poem-essay-speech");
    expect(work?.dateLabel).toMatch(/in the author's lifetime$/);
    expect(work?.year).toBeGreaterThan(915);
    expect(work?.year).toBeLessThan(965);
  });

  it("leaves out works it cannot date or place, and counts them", () => {
    const undated: WikisourceWorkRow = { ...analects, qid: "Q2" };
    delete undated.date;
    const unplaced: WikisourceWorkRow = { ...analects, qid: "Q3", lang: "de" };
    const { works, rejected } = compileWikisourceWorks([undated, unplaced]);
    expect(works).toEqual([]);
    expect(rejected).toEqual({ undated: 1, unplaced: 1 });
  });
});
