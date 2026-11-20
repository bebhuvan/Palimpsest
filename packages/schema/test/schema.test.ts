import { describe, expect, it } from "vitest";
import {
  addYears,
  arcMidpointAndZoom,
  DossierSchema,
  EntityRecordSchema,
  formatHistoricalDate,
  greatCircleSegments,
  interpolateCityPopulation,
  segmentTextWithDoors,
  warpedSliderToYear,
  YearSchema,
  yearsBetween,
  yearToWarpedSlider,
} from "../src/index.ts";

describe("historical time, spherical geo & schema invariants", () => {
  it("skips year zero, formats single-digit decades, and roundtrips warped scrubber", () => {
    expect(YearSchema.safeParse(0).success).toBe(false);
    expect(yearsBetween(-1, 1)).toBe(1);
    expect(yearsBetween(1, -1)).toBe(-1);
    expect(addYears(-1, 1)).toBe(1);
    expect(addYears(1, -1)).toBe(-1);
    expect(formatHistoricalDate({ year: 5, precision: "decade", calendar: "gregorian" })).toBe(
      "1–9 CE",
    );
    for (const y of [-3400, -500, -1, 1, 60, 1543, 2024] as const) {
      expect(warpedSliderToYear(yearToWarpedSlider(y))).toBe(y);
    }
  });

  it("handles antipodal & Pacific great circles and respects city endedYear caps", () => {
    const antipodal = greatCircleSegments([0, 0], [180, 0]);
    expect(antipodal.length).toBeGreaterThan(0);
    expect(
      antipodal.flat().every(([lon, lat]) => Number.isFinite(lon) && Number.isFinite(lat)),
    ).toBe(true);

    const pacific = greatCircleSegments([170, 10], [-170, 10]);
    expect(pacific).toHaveLength(2);
    expect(Math.abs(pacific[0]?.at(-1)?.[0] ?? 0)).toBe(180);
    expect(Math.abs(arcMidpointAndZoom([170, 10], [-170, 10]).coords[0])).toBeGreaterThan(170);

    const vijayanagar = {
      samples: [
        [1500, 500000],
        [1550, 480000],
      ] as const,
      endedYear: 1565 as const,
    };
    expect(interpolateCityPopulation(vijayanagar, 1525)).toBe(490000);
    expect(interpolateCityPopulation(vijayanagar, 1607)).toBeNull();
  });

  it("preserves date precision and fails closed on missing citations or non-overlapping contemporaries", () => {
    expect(
      formatHistoricalDate({
        year: 1692,
        month: 12,
        day: 10,
        precision: "day",
        calendar: "julian",
      }),
    ).toBe("10 December 1692 CE (Julian)");

    const base = {
      schemaVersion: 1 as const,
      slug: "test-1520",
      kind: "place" as const,
      title: "1520",
      subtitle: "Test",
      eraLabel: "Early Modern",
      focalYear: 1520,
      yearSpan: [1500, 1520] as [number, number],
      region: "south-asia" as const,
      coords: [76, 15] as [number, number],
      zoom: 4,
      historianIntro: {
        headline: "Sky and body",
        paragraphs: ["Paragraph one with substance.", "Paragraph two with substance."],
        watchFor: ["Point one", "Point two"],
        citations: ["real-src"],
      },
      connections: [],
      dynastyTree: [],
      contemporaries: [
        {
          id: "c-akbar",
          name: "Akbar",
          role: "Emperor",
          place: "Agra",
          region: "south-asia" as const,
          birthYear: 1542,
          deathYear: 1605,
          blurb: "Born after 1520.",
          citations: ["real-src"],
        },
      ],
      voices: [],
      entities: [],
      relatedCards: [],
      sources: [
        { id: "real-src", source: "wikipedia" as const, title: "1520", license: "CC-BY-SA-4.0" },
      ],
    };
    expect(DossierSchema.safeParse(base).success).toBe(false);
    expect(
      DossierSchema.safeParse({
        ...base,
        contemporaries: [],
        historianIntro: { ...base.historianIntro, citations: ["missing-src"] },
      }).success,
    ).toBe(false);
  });

  it("matches whole-word prose doors once by longest alias and fails closed on dangling entity citations", () => {
    const doors = [
      {
        slug: "rama-raya",
        kind: "person" as const,
        name: "Aliya Rama Raya",
        subtitle: "Vijayanagara Regent",
        dateLabel: "1484–1565",
        focalYear: 1543,
        region: "south-asia" as const,
        shortBlurb: "Statesman.",
        primaryDossierSlug: "vijayanagara-1520",
        aliases: ["Rama", "Rama Raya"],
      },
    ];
    const linked = new Set<string>();
    const p1 = segmentTextWithDoors(
      "A wide panorama never hides Rama Raya in Hampi.",
      doors,
      linked,
    );
    const matches = p1.filter((s) => s.kind === "door");
    expect(matches).toEqual([{ kind: "door", text: "Rama Raya", slug: "rama-raya" }]);
    const p2 = segmentTextWithDoors("Later Rama returned.", doors, linked);
    expect(p2).toEqual([{ kind: "text", text: "Later Rama returned." }]);

    expect(
      EntityRecordSchema.safeParse({
        schemaVersion: 1,
        slug: "rama-raya",
        kind: "person",
        name: "Aliya Rama Raya",
        subtitle: "Regent",
        dateLabel: "1484–1565",
        focalYear: 1543,
        region: "south-asia",
        shortBlurb: "Regent.",
        paragraphs: ["Historical overview."],
        facts: [],
        multilingual: [
          {
            lang: "es",
            langLabel: "Español",
            nativeTitle: "Rama Raya",
            summary: "Regente.",
            citationId: "missing-wp",
          },
        ],
        dossierLinks: [
          {
            slug: "vijayanagara-1520",
            title: "Vijayanagara",
            eraLabel: "1520",
            roleInStory: "Lead",
          },
        ],
        relatedEntities: [],
        sources: [{ id: "wdSpine", source: "wikidata", title: "Wikidata", license: "CC0-1.0" }],
      }).success,
    ).toBe(false);
  });
});
