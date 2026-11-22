import { describe, expect, it } from "vitest";
import {
  ArchivesIndexSchema,
  addYears,
  arcMidpointAndZoom,
  assembleGroundDrill,
  cellToCenterCoords,
  cellToTileKey,
  coordsToCell,
  DossierSchema,
  EntityRecordSchema,
  formatHistoricalDate,
  greatCircleSegments,
  haversineKm,
  interpolateCityPopulation,
  MuseumArtifactSchema,
  neighborCellIds,
  rankStaticSearch,
  type StaticSearchDoc,
  type SynthesisOverlay,
  SynthesisOverlaySchema,
  sanitizeFtsQuery,
  segmentTextWithDoors,
  unpackGroundStrata,
  verifySynthesisOverlay,
  warpedSliderToYear,
  YearSchema,
  yearsBetween,
  yearToWarpedSlider,
} from "../src/index.ts";
import { HttpUrlSchema } from "../src/provenance.ts";

describe("historical time, spherical geo & schema invariants", () => {
  it("accepts only http(s) links, so a harvested javascript: URL fails closed", () => {
    expect(HttpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(HttpUrlSchema.safeParse("data:text/html,x").success).toBe(false);
    expect(HttpUrlSchema.safeParse("https://commons.wikimedia.org/x").success).toBe(true);
  });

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
    expect(
      DossierSchema.safeParse({
        ...base,
        contemporaries: [],
        lineageKind: "intellectual",
        historiographicalNote:
          "Regional chronicles weigh court rituals differently from travelers.",
        facetBriefings: {
          craft: {
            headline: "Stone guilds and water tanks",
            summary:
              "Temple masons and hydraulic engineers expanded canals across the granite plateau.",
            citations: ["real-src"],
          },
        },
      }).success,
    ).toBe(true);
    expect(
      DossierSchema.safeParse({
        ...base,
        contemporaries: [],
        facetBriefings: {
          craft: {
            headline: "Stone guilds and water tanks",
            summary:
              "Temple masons and hydraulic engineers expanded canals across the granite plateau.",
            citations: ["dangling-src"],
          },
        },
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
        sections: [
          {
            heading: "Diplomacy",
            facet: "exchange",
            paragraphs: ["Balanced Deccan sultanates through shifting alliances."],
            links: [{ text: "Vijayanagara", targetSlug: "vijayanagara" }],
          },
        ],
        relations: [{ label: "Polity", items: [{ name: "Vijayanagara Empire", qid: "Q167639" }] }],
        primaryQuote: {
          text: "The kingdom stands on the strength of its irrigation tanks and cavalry.",
          sourceTitle: "Chronicles of Fernão Nunes",
          sourceUrl: "https://en.wikisource.org/wiki/A_Forgotten_Empire",
          archive: "wikisource",
        },
        facts: [],
        multilingual: [
          {
            lang: "es",
            langLabel: "Español",
            nativeTitle: "Rama Raya",
            summary: "Regente del imperio Vijayanagara durante el siglo XVI.",
            englishContrast: "Spanish accounts emphasize Portuguese horse trade ties in Goa.",
            citationId: "wqCite",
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
        sources: [
          { id: "wqCite", source: "wikiquote", title: "Wikiquote", license: "CC-BY-SA-4.0" },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects reversed museum artifact yearSpan and dangling archive citationIds", () => {
    const baseArtifact = {
      id: "met-24490",
      provider: "met" as const,
      objectId: "24490",
      kind: "arms" as const,
      title: "Flintlock Blunderbuss",
      creatorOrCulture: "Mysore",
      dateLabel: "1793–94",
      yearSpan: [1793, 1794] as [number, number],
      focalYear: 1793,
      origin: { name: "Seringapatam", coords: [76.68, 12.42] as [number, number] },
      region: "south-asia" as const,
      medium: "Steel and silver",
      repository: "The Metropolitan Museum of Art",
      museumUrl: "https://www.metmuseum.org/art/collection/search/24490",
      description: "Tiger-striped Mysorean firearm.",
      citationId: "metCc0",
    };
    expect(
      MuseumArtifactSchema.safeParse({ ...baseArtifact, yearSpan: [1800, 1790] }).success,
    ).toBe(false);

    expect(
      ArchivesIndexSchema.safeParse({
        schemaVersion: 1,
        generatedAt: "2026-11-20T00:00:00.000Z",
        sourceMode: "pinned-fallback",
        totals: {
          paperLanternsVolumes: 1,
          paperLanternsLetters: 1,
          postmarkDispatches: 1,
          aksharaBooks: 1,
          aksharaTables: 1,
          museumArtifacts: 1,
        },
        paperLanternsVolumes: [
          {
            bookId: "tipu-sultan-select-letters-1811",
            collection: "indian-epistolary-heritage",
            title: "Select Letters of Tippoo Sultan",
            authorOrEditor: "Tipu Sultan",
            publicationYear: 1811,
            letterCount: 1,
            datedLetterCount: 1,
            geolocatedLetterCount: 1,
            region: "south-asia",
            rubricScore: 100,
            pdBasis: "pd-worldwide",
            sampleSenders: ["Tipu Sultan"],
          },
        ],
        postmarkDispatches: [
          {
            id: "tipu-1",
            bookId: "tipu-sultan-select-letters-1811",
            volumeTitle: "Select Letters of Tippoo Sultan",
            sender: "Tipu Sultan",
            dateline: "17th February 1785",
            year: 1785,
            origin: { name: "Seringapatam", coords: [76.68, 12.42] },
            incipit: "Propose to the merchants of Muscat to bring horses.",
            citationId: "missing-pl-src",
          },
        ],
        aksharaBooks: [
          {
            bookId: "from-akbar-to-aurangzeb",
            collection: "indian-economic-history",
            title: "From Akbar to Aurangzeb",
            authors: ["W. H. Moreland"],
            publicationYear: 1923,
            pages: 394,
            tablesCount: 27,
            verifiedTablesCount: 11,
            rubricScore: 96,
            focalYear: 1623,
            region: "south-asia",
            coords: [78.008, 27.177],
            pdBasis: "cc0",
            sampleTableCaptions: ["Conspectus of Indian Export Trade"],
          },
        ],
        museumArtifacts: [baseArtifact],
        sources: [{ id: "metCc0", source: "museum-cc0", title: "Met", license: "CC0-1.0" }],
      }).success,
    ).toBe(false);
  });

  it("wraps ground cells across ±180°, unpacks stratigraphy, sanitizes FTS5 queries, and ranks facets", () => {
    expect(haversineKm([77.2, 28.6], [77.2, 28.6])).toBe(0);
    expect(haversineKm([0, 0], [1, 0])).toBeCloseTo(111.2, 0);

    const edge = coordsToCell([-179.8, 10.2]);
    const neighbors = neighborCellIds([-179.8, 10.2], 1);
    expect(neighbors[0]).toBe(edge.cellId);
    expect(neighbors).toHaveLength(9);
    const wrappedWest = coordsToCell([179.8, 10.2]);
    expect(neighbors).toContain(wrappedWest.cellId);
    expect(cellToTileKey(edge.cellId)).toBe("0_3");
    expect(cellToCenterCoords(edge.cellId)[0]).toBe(-179.75);

    const polities = new Map([
      [
        7,
        {
          id: 7,
          name: "Mughal Empire",
          from: 1526 as const,
          to: 1857 as const,
          peakYear: 1690 as const,
          coords: [77.2, 28.6] as [number, number],
          maxAreaKm2: 4000000,
          qid: "Q33296" as const,
        },
      ],
    ]);
    const strata = unpackGroundStrata([7, 1526, 1761], polities, 1556);
    expect(strata[0]?.activeAtYear).toBe(true);
    const drill = assembleGroundDrill({
      coords: [77.2, 28.6],
      cellCoords: [77.25, 28.75],
      year: 1556,
      source: "static",
      snappedKm: 0,
      strata,
      cities: [],
      languages: [],
      postmarks: [],
      books: [],
      artifacts: [],
      dossiers: [],
    });
    expect(drill.isOcean).toBe(false);
    expect(drill.activeStrata).toHaveLength(1);

    expect(sanitizeFtsQuery(`"Tipu's" OR (1785-1799): *`)).toBe('"Tipu"* "s"* "1785"* "1799"*');
    expect(sanitizeFtsQuery("AND OR NOT ***")).toBe("");

    const docs: StaticSearchDoc[] = [
      {
        id: "p:aksum",
        kind: "polity",
        title: "Kingdom of Aksum",
        subtitle: "Polity · 100–940 CE",
        year: 100,
        yearEnd: 940,
        body: "Red Sea gold coinage Aksum",
        weight: 2.4,
      },
      {
        id: "l:1",
        kind: "letter",
        title: "Tipu Sultan → Muscat",
        subtitle: "1785",
        year: 1785,
        body: "Aksum reference in trade",
        weight: 2.1,
      },
    ];
    const res = rankStaticSearch(docs, { query: "Aksum", kind: "polity" });
    expect(res.total).toBe(1);
    expect(res.facets).toEqual({ polity: 1, letter: 1 });
    expect(res.hits[0]?.id).toBe("p:aksum");
  });

  it("verifies grounded synthesis overlays and rejects dangling citations, bad IDs, or AI-meta leaks", () => {
    const allowed = {
      sourceIds: new Set(["wpBaghdad", "nomismaCc0"]),
      arcIds: new Set(["arc-baghdad-cordoba"]),
      entityIds: new Set(["e-khwarizmi"]),
    };
    const valid: SynthesisOverlay = SynthesisOverlaySchema.parse({
      schemaVersion: 1,
      slug: "baghdad-house-of-wisdom-830",
      model: "zai/glm-5.3-flash",
      synthesizedAt: "2026-11-20T12:00:00.000Z",
      evidenceSha256: "a".repeat(64),
      promptVersion: "v1.0",
      historianIntro: {
        headline: "Where Sanskrit calculation tables met Syriac physicians on the Tigris.",
        paragraphs: [
          "Walk through ninth-century Karkh paper stalls and translators turn Greek geometry into Arabic.",
          "Across the round city, al-Khwarizmi sets Hindu positional numerals alongside algebraic problems.",
        ],
        watchFor: [
          "Notice Hunayn ibn Ishaq comparing multiple Greek manuscripts before rendering Galen.",
          "Paper from Samarkand replaced scarce parchment and lowered book copying costs.",
        ],
        citations: ["wpBaghdad", "nomismaCc0"],
      },
      connectionInsights: [
        {
          arcId: "arc-baghdad-cordoba",
          summary: "Scholars carried al-Khwarizmi astronomical tables west to Andalusi courts.",
          citations: ["wpBaghdad"],
        },
      ],
      entityBlurbs: [
        {
          entityId: "e-khwarizmi",
          shortBlurb: "Astronomer and mathematician working inside Abbasid Baghdad.",
          longBlurb: "Compiled treatises on algebraic balancing and Indian decimal reckoning.",
          citations: ["wpBaghdad"],
        },
      ],
    });
    expect(verifySynthesisOverlay(valid, allowed)).toEqual({ ok: true });

    const badCitation = verifySynthesisOverlay(
      {
        ...valid,
        historianIntro: { ...valid.historianIntro, citations: ["inventedSrc"] },
      },
      allowed,
    );
    expect(badCitation.ok).toBe(false);

    const badArcAndEntity = verifySynthesisOverlay(
      {
        ...valid,
        connectionInsights: [
          ...valid.connectionInsights,
          {
            arcId: "arc-baghdad-cordoba",
            summary: "Duplicate arc entry test.",
            citations: ["wpBaghdad"],
          },
          {
            arcId: "arc-missing",
            summary: "Unknown arc entry should fail.",
            citations: ["wpBaghdad"],
          },
        ],
        entityBlurbs: [
          {
            entityId: "e-unknown",
            shortBlurb: "Unknown entity entry fails.",
            longBlurb: "Long blurb on an entity not present in dossier.",
            citations: ["wpBaghdad"],
          },
        ],
      },
      allowed,
    );
    expect(badArcAndEntity.ok).toBe(false);
    if (!badArcAndEntity.ok) expect(badArcAndEntity.errors.length).toBeGreaterThanOrEqual(3);

    const aiLeak = verifySynthesisOverlay(
      {
        ...valid,
        historianIntro: {
          ...valid.historianIntro,
          paragraphs: [
            "As an AI language model, here is a summary of Abbasid Baghdad translations.",
            "Wikipedia states that Baghdad had many libraries around 830 CE.",
          ],
        },
      },
      allowed,
    );
    expect(aiLeak.ok).toBe(false);

    const richValid = SynthesisOverlaySchema.parse({
      ...valid,
      historiographicalNote:
        "Arabic chronicles emphasize patronage while Syriac notes monasteries.",
      multilingualContrasts: [
        {
          lang: "ar",
          englishContrast: "Arabic accounts foreground House of Wisdom translation craft.",
        },
      ],
      facetBriefings: [
        {
          facet: "craft",
          headline: "Paper mills and astronomical tables",
          summary:
            "Samarkand papermakers lowered copying costs for mathematical manuals in Baghdad.",
          citations: ["wpBaghdad"],
        },
      ],
    });
    expect(verifySynthesisOverlay(richValid, allowed)).toEqual({ ok: true });

    const badOptional = verifySynthesisOverlay(
      {
        ...richValid,
        historiographicalNote: "According to the provided JSON, scholars worked in Baghdad.",
        multilingualContrasts: [
          {
            lang: "ar",
            englishContrast: "Wikipedia states Arabic scholarship thrived in Baghdad.",
          },
        ],
        facetBriefings: [
          ...(richValid.facetBriefings ?? []),
          {
            facet: "craft",
            headline: "Duplicate craft briefing",
            summary: "Duplicate facet with an unknown citation must fail verification.",
            citations: ["missingSrc"],
          },
        ],
      },
      allowed,
    );
    expect(badOptional.ok).toBe(false);
    if (!badOptional.ok) expect(badOptional.errors.length).toBeGreaterThanOrEqual(4);

    const v4Valid = SynthesisOverlaySchema.parse({
      ...richValid,
      causalChain: [
        {
          step: 1,
          discipline: "matter-tech",
          title: "Samarkand rag paper",
          detail: "Linen paper mills lowered book unit cost below parchment.",
          citations: ["wpBaghdad"],
        },
        {
          step: 2,
          discipline: "sky-time",
          title: "Siddhanta zij tables",
          detail: "Sanskrit planetary tables entered Abbasid astronomical bureaus.",
          citations: ["wpBaghdad"],
        },
        {
          step: 3,
          discipline: "economy-law",
          title: "Waqf endowment stipends",
          detail: "Salaried translation circles institutionalized technical vocabulary.",
          citations: ["wpBaghdad"],
        },
      ],
      deepInsights: [
        {
          discipline: "language-script",
          headline: "Syriac intermediary lexicons bridged Greek and Arabic",
          mechanism: "Bilingual Hunayn workshops standardized medical terminology.",
          insight:
            "Hunayn ibn Ishaq collated multiple Syriac and Greek witnesses before drafting Arabic medical treatises.",
          citations: ["wpBaghdad"],
        },
        {
          discipline: "sky-time",
          headline: "Meridian survey tested Ptolemaic geography",
          mechanism: "Sinjar plain geodesy measured one degree of terrestrial arc.",
          insight:
            "Survey teams checked Greek earth-circumference figures by direct measurement across Mesopotamia.",
          citations: ["wpBaghdad"],
        },
      ],
      mythVsEvidence: [
        {
          myth: "Baghdad simply stored Greek books passively",
          evidence: "Astronomers actively revised Ptolemaic parameters with live observations.",
          citations: ["wpBaghdad"],
        },
      ],
      archivalSilences:
        "Court patron rosters survive far better than anonymous Syriac copyists and paper-mill laborers.",
    });
    expect(verifySynthesisOverlay(v4Valid, allowed)).toEqual({ ok: true });

    const badInsights = verifySynthesisOverlay(
      {
        ...v4Valid,
        causalChain: [
          {
            step: 1,
            discipline: "ecology-body",
            title: "Dangling step",
            detail: "Unknown citation in causalChain step must be rejected.",
            citations: ["missingSrc"],
          },
          ...(v4Valid.causalChain?.slice(1) ?? []),
        ],
        deepInsights: [
          ...(v4Valid.deepInsights ?? []),
          {
            discipline: "sky-time",
            headline: "Duplicate sky-time discipline",
            mechanism: "Tests duplicate discipline and glued non-Latin rejection.",
            insight: "Reporting world死亡 counts without spaces must fail prose hygiene checks.",
            citations: ["wpBaghdad"],
          },
        ],
        mythVsEvidence: [
          {
            myth: "Unverified myth check",
            evidence: "Unknown source in mythVsEvidence must fail verification.",
            citations: ["missingSrc"],
          },
        ],
      },
      allowed,
    );
    expect(badInsights.ok).toBe(false);
    if (!badInsights.ok) expect(badInsights.errors.length).toBeGreaterThanOrEqual(4);
  });
});
