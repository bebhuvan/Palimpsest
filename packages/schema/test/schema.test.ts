import { describe, expect, it } from "vitest";
import {
  ArchiveContextPayloadSchema,
  ArchivesIndexSchema,
  addYears,
  archiveNoteShard,
  arcMidpointAndZoom,
  assembleGroundDrill,
  BeliefCorePayloadSchema,
  buildStaticSearchCorpus,
  ConflictCorePayloadSchema,
  cellToCenterCoords,
  cellToTileKey,
  coordsToCell,
  DiscoveryCorePayloadSchema,
  DossierSchema,
  DotNotesShardSchema,
  EnrichmentPassRecordSchema,
  EntityCorePayloadSchema,
  EntityRecordSchema,
  formatHistoricalDate,
  formatModelDisplayName,
  greatCircleSegments,
  HistoricalBeliefSiteSchema,
  HistoricalBeliefSitesSchema,
  HistoricalCitiesSchema,
  HistoricalCitySchema,
  type HistoricalConflict,
  HistoricalConflictSchema,
  HistoricalConflictsSchema,
  HistoricalDiscoveriesSchema,
  HistoricalDiscoverySchema,
  HistoricalVoiceSchema,
  HistoricalVoicesSchema,
  haversineKm,
  interpolateCityPopulation,
  isComparisonArc,
  LanguageCorePayloadSchema,
  LinksGraphPayloadSchema,
  languageNoteShard,
  libraryBookLine,
  MuseumArtifactSchema,
  nearestWorldYear,
  neighborCellIds,
  OriginTrailSchema,
  ownName,
  type PolityBrief,
  type PolityBriefOverlay,
  PolityBriefOverlaySchema,
  PolityBriefSchema,
  placeNoteShard,
  rankStaticSearch,
  readSearchTime,
  type StaticSearchDoc,
  type SynthesisOverlay,
  SynthesisOverlaySchema,
  sanitizeFtsQuery,
  segmentTextWithDoors,
  THEMATIC_INSIGHT_META,
  THEMATIC_INSIGHT_THEMES,
  ThematicInsightShardSchema,
  toPassSlug,
  unpackGroundStrata,
  VoiceCorePayloadSchema,
  verifyEnrichmentPassRecord,
  verifyPolityBriefOverlay,
  verifySynthesisOverlay,
  warpedSliderToYear,
  warsNaming,
  worldYearSlug,
  worldYearWindow,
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
    const wikiPool = [{ label: "Tungabhadra", url: "https://en.wikipedia.org/wiki/Tungabhadra" }];
    const p1 = segmentTextWithDoors(
      "A wide panorama never hides Rama Raya in Hampi beside the [[Tungabhadra|Tungabhadra river]].",
      doors,
      linked,
      wikiPool,
    );
    const matches = p1.filter((s) => s.kind === "door");
    expect(matches).toEqual([{ kind: "door", text: "Rama Raya", slug: "rama-raya" }]);
    expect(p1.filter((s) => s.kind === "wiki")).toEqual([
      { kind: "wiki", text: "Tungabhadra river", url: "https://en.wikipedia.org/wiki/Tungabhadra" },
    ]);
    const p2 = segmentTextWithDoors("Later Rama returned to Tungabhadra.", doors, linked, wikiPool);
    expect(p2).toEqual([{ kind: "text", text: "Later Rama returned to Tungabhadra." }]);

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
    // Letters inside a word are not a match, and a date is answered by nearness, not by its digits.
    expect(rankStaticSearch(docs, { query: "sum" }).total).toBe(0);
    expect(rankStaticSearch(docs, { query: "1800" }).hits.map((h) => h.id)).toEqual(["l:1"]);
    expect(rankStaticSearch(docs, { query: "9th century" }).hits.map((h) => h.id)).toEqual([
      "p:aksum",
    ]);
  });

  it("reads dates and named periods out of a search, and leaves other text alone", () => {
    const span = (q: string) => {
      const t = readSearchTime(q);
      return t && [t.from, t.to, t.exact];
    };
    expect(span("1500")).toEqual([1500, 1500, true]);
    expect(span("c. 300 B.C.E.")).toEqual([-300, -300, true]);
    expect(span("1500s")).toEqual([1500, 1599, true]);
    expect(span("1920s")).toEqual([1920, 1929, true]);
    expect(span("21st century")).toEqual([2001, 2024, true]);
    expect(span("5th century BCE")).toEqual([-500, -401, true]);
    expect(span("the Renaissance")).toEqual([1400, 1600, false]);
    for (const q of ["12", "0", "9999", "1001 Nights", "Harlem Renaissance"]) {
      expect(span(q)).toBeNull();
    }
  });

  it("gives every year a nearby side-by-side page whose window holds it", () => {
    expect(worldYearSlug(-500)).toBe("500-bce");
    expect(nearestWorldYear(1543)).toBe(1550);
    expect(worldYearWindow(-500)).toEqual([-550, -450]);
    expect(isComparisonArc({ id: "arc-p6-nanmadol-hangzhou" })).toBe(true);
    expect(isComparisonArc({ id: "arc-baghdad-cordoba" })).toBe(false);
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

    const withAddedSources = SynthesisOverlaySchema.parse({
      ...valid,
      historianIntro: { ...valid.historianIntro, citations: ["wpBaghdad", "wp-en-extra-99"] },
      addedSources: [
        {
          id: "wp-en-extra-99",
          source: "wikipedia",
          title: "Wikipedia — Paper mill (rev 99)",
          url: "https://en.wikipedia.org/wiki/Paper_mill",
          license: "CC-BY-SA-4.0",
          pdBasis: "cc-by-sa",
        },
      ],
    });
    expect(verifySynthesisOverlay(withAddedSources, allowed)).toEqual({ ok: true });
    expect(
      verifySynthesisOverlay(
        {
          ...withAddedSources,
          historianIntro: { ...withAddedSources.historianIntro, citations: ["missing-id"] },
        },
        allowed,
      ).ok,
    ).toBe(false);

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

  it("enforces PolityBrief citation integrity and rejects AI slop or dangling citations in verifyPolityBriefOverlay", () => {
    const src = {
      id: "cliopatria",
      source: "cliopatria",
      title: "Cliopatria v0.2.0",
      url: "https://seshatdatabank.info/",
      license: "CC-BY-4.0",
      pdBasis: "cc-by-4.0",
    } as const;

    const danglingBrief = PolityBriefSchema.safeParse({
      schemaVersion: 1,
      id: 1,
      slug: "gupta-empire",
      name: "Gupta Empire",
      from: 320,
      to: 550,
      peakYear: 415,
      coords: [85.14, 25.61],
      maxAreaKm2: 3500000,
      region: "south-asia",
      depth: "synthesized",
      headline: "North Indian imperial dynasty centered on Magadha.",
      overview: ["Ruled across the Ganges plains between Pataliputra and Ujjain."],
      turningPoints: [
        {
          year: 320,
          dateLabel: "320 CE",
          title: "Accession of Chandragupta I",
          detail: "Consolidated the Ganges basin core territory.",
          citations: ["missing-source"],
        },
      ],
      facts: [{ label: "Lifespan", value: "320–550 CE" }],
      predecessors: [],
      successors: [],
      rulers: [],
      cities: [],
      languages: [],
      archives: [],
      relatedDossiers: [],
      sources: [src],
    });
    expect(danglingBrief.success).toBe(false);

    const validOverlay: PolityBriefOverlay = PolityBriefOverlaySchema.parse({
      schemaVersion: 1,
      slug: "gupta-empire",
      model: "zai/glm-5.3-flash",
      synthesizedAt: "2026-11-22T12:00:00.000Z",
      evidenceSha256: "a".repeat(64),
      promptVersion: "polity-v1.0",
      headline:
        "North Indian imperial dynasty linking Ganges floodplain cities and Sanskrit letters.",
      overview: [
        "Centered in Magadha at Pataliputra, emperors taxed irrigated Ganges rice harvests and issued gold dinars.",
      ],
      turningPoints: [
        {
          year: 320,
          dateLabel: "320 CE",
          title: "Accession of Chandragupta I",
          detail: "Married a Licchavi princess and anchored imperial chronology in northern India.",
          citations: ["cliopatria"],
        },
        {
          year: 550,
          dateLabel: "550 CE",
          title: "Breakup of central authority",
          detail: "Repeated Hunnic incursions left regional houses governing the former provinces.",
          citations: ["cliopatria"],
        },
      ],
      connectedWorld:
        "Inherited trade roads from the Kushans and shaped northern administration before Harsha.",
      citations: ["cliopatria"],
    });
    expect(verifyPolityBriefOverlay(validOverlay, new Set(["cliopatria"])).ok).toBe(true);

    const slopCheck = verifyPolityBriefOverlay(
      {
        ...validOverlay,
        overview: [
          "The empire stands as a vibrant testament to a complex tapestry woven into South Asian trade routes.",
        ],
        citations: ["cliopatria", "invented-source"],
      },
      new Set(["cliopatria"]),
    );
    expect(slopCheck.ok).toBe(false);
    if (!slopCheck.ok) expect(slopCheck.errors.length).toBeGreaterThanOrEqual(2);

    expect(formatModelDisplayName("openai/gpt-6-luna")).toBe("GPT-6 Luna");
    expect(formatModelDisplayName("opencode-go/hy4-flash-free")).toBe("HY4 Flash");
    expect(formatModelDisplayName("opencode-go/deepseek-v4.1-flash")).toBe("DeepSeek v4.1 Flash");
    expect(formatModelDisplayName("zai/glm-5.3-flash")).toBe("GLM-5.3 Flash");
    expect(formatModelDisplayName("custom/nova-v2.0-free")).toBe("Nova v2.0");
  });

  it("validates sharded dot-note schemas, ASCII slug helpers, and rejects slop/dangling citations in new pass targets", () => {
    expect(toPassSlug("São_Paulo (1822)")).toBe("sao-paulo-1822");
    expect(toPassSlug("---")).toBe("item");
    expect(placeNoteShard("delhi-india")).toMatch(/^places-[0-9a-f]{1,2}$/);
    expect(placeNoteShard("delhi-india")).toBe(placeNoteShard("delhi-india"));
    expect(languageNoteShard("fam-indo1319")).toMatch(/^languages-[0-9a-f]$/);
    expect(archiveNoteShard("artifact:met-123")).toMatch(/^archives-[0-3]$/);
    const placeBuckets = new Set(
      [
        "london-united-kingdom",
        "delhi-india",
        "cairo-egypt",
        "kyoto-japan",
        "cusco-peru",
        "timbuktu-mali",
        "changan-china",
        "rome-italy",
        "venice-italy",
        "baghdad-iraq",
        "samarkand-uzbekistan",
        "tenochtitlan-mexico",
      ].map(placeNoteShard),
    );
    expect(placeBuckets.size).toBeGreaterThanOrEqual(4);

    const archivePayload = ArchiveContextPayloadSchema.parse({
      blurb:
        "Struck in Kutaisi silver workshops, this dirham linked Caucasus mountain mines with Tigris merchants.",
      detail:
        "Die wear on the reverse suggests heavy bazaar circulation across northern Mesopotamia.",
    });
    expect(ArchiveContextPayloadSchema.safeParse({ blurb: "Too short" }).success).toBe(false);

    const entityPayload = EntityCorePayloadSchema.parse({
      shortBlurb:
        "Trained as a lens grinder in seventeenth-century Delft, he turned river-water microbes into public letters.",
      paragraphs: [
        "Living off fabric inspection wages and civic posts, Antony van Leeuwenhoek ground single glass beads smaller than millet seeds to inspect rainwater and blood.",
      ],
      weirdFact:
        "When London scholars doubted his tiny creatures, Dutch townsmen signed sworn legal affidavits peering through his brass plates.",
    });
    expect(
      EntityCorePayloadSchema.safeParse({ ...entityPayload, paragraphs: ["Too brief."] }).success,
    ).toBe(false);

    const langPayload = LanguageCorePayloadSchema.parse({
      blurb:
        "Written in flowing cursive across palm-leaf grants and river pillars from southern coastal kingdoms.",
    });
    expect(LanguageCorePayloadSchema.safeParse({ blurb: "Tiny" }).success).toBe(false);

    const shard = DotNotesShardSchema.parse({
      "artifact:coin-1": {
        blurb: archivePayload.blurb,
        detail: archivePayload.detail,
        wikipediaUrl: "https://en.wikipedia.org/wiki/Dirham",
        wikiLinks: [{ label: "Dirham", url: "https://en.wikipedia.org/wiki/Dirham" }],
        modelMeta: { model: "opencode-go/hy4-flash-free", promptVersion: "archive-v1.0" },
      },
      sume1241: {
        blurb: langPayload.blurb,
        modelMeta: { model: "opencode-go/hy4-flash-free", promptVersion: "language-v1.0" },
      },
    });
    expect(shard["artifact:coin-1"]?.modelMeta?.model).toBe("opencode-go/hy4-flash-free");
    expect(
      DotNotesShardSchema.safeParse({
        bad: { blurb: archivePayload.blurb, wikipediaUrl: "javascript:alert(1)" },
      }).success,
    ).toBe(false);

    const okRecord = EnrichmentPassRecordSchema.parse({
      schemaVersion: 1,
      targetKind: "entity",
      slug: "ibn-al-haytham",
      passId: "entity.core",
      domain: "core",
      promptVersion: "entity-v1.0",
      model: "openai/gpt-6-luna",
      synthesizedAt: "2026-11-23T00:00:00.000Z",
      evidenceSha256: "b".repeat(64),
      evidenceTier: "rich",
      citations: ["wp-en-ibn-al-haytham"],
      payload: entityPayload,
    });
    expect(verifyEnrichmentPassRecord(okRecord, new Set(["wp-en-ibn-al-haytham"])).ok).toBe(true);

    for (const targetKind of ["archive", "belief", "conflict", "entity", "language"] as const) {
      const badRecord = EnrichmentPassRecordSchema.parse({
        schemaVersion: 1,
        targetKind,
        slug: "bad-sample",
        passId: `${targetKind}.core`,
        domain: "core",
        promptVersion: "v1.0",
        model: "opencode-go/hy4-flash-free",
        synthesizedAt: "2026-11-23T00:00:00.000Z",
        evidenceSha256: "c".repeat(64),
        evidenceTier: "medium",
        citations: ["missing-cite"],
        payload: {
          blurb: "A vibrant testament to an enduring legacy woven into global history.",
        },
      });
      const res = verifyEnrichmentPassRecord(badRecord, new Set(["allowed-cite"]));
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errors.length).toBeGreaterThanOrEqual(2);
    }

    const conflictPayload = ConflictCorePayloadSchema.parse({
      belligerents: "Confederated Pueblo nations vs. Spanish colonists in New Mexico",
      outcome: "Spanish expulsion for twelve years and permanent end to forced mission labor.",
      blurb:
        "Pueblo runners carried knotted deerskin cords across desert towns so every village rose on the same August morning, cutting Santa Fe's water ditch and driving surviving garrisons south.",
      detail:
        "When Spanish columns returned twelve years later, authorities dropped forced labor tribute to prevent another coordinated revolt.",
    });
    expect(
      ConflictCorePayloadSchema.safeParse({
        belligerents: "A v B",
        outcome: "short",
        blurb: "too short",
      }).success,
    ).toBe(false);

    const compiledConflict = HistoricalConflictSchema.parse({
      id: "conflict:pueblo-revolt-1680",
      slug: "pueblo-revolt-1680",
      name: "Pueblo Revolt",
      kind: "rebellion",
      year: 1680,
      yearSpan: [1680, 1692],
      coords: [-105.94, 35.69],
      region: "americas",
      ...conflictPayload,
      wikipediaUrl: "https://en.wikipedia.org/wiki/Pueblo_Revolt",
      wikiLinks: [
        {
          label: "Popé",
          url: "https://en.wikipedia.org/wiki/Pop%C3%A9",
          description: "Tewa religious leader",
        },
      ],
      modelMeta: {
        model: "openai/gpt-6-luna",
        promptVersion: "conflict-v1.0",
        synthesizedAt: "2026-11-23T00:00:00.000Z",
      },
    });
    expect(HistoricalConflictsSchema.parse([compiledConflict])).toHaveLength(1);
    expect(
      HistoricalConflictSchema.safeParse({
        ...compiledConflict,
        slug: "BAD SLUG",
      }).success,
    ).toBe(false);
    expect(
      HistoricalConflictSchema.safeParse({
        ...compiledConflict,
        wikipediaUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    const beliefPayload = BeliefCorePayloadSchema.parse({
      tradition: "Mahayana Buddhist monastic university and logic curriculum",
      legacy: "Trained visiting scholars from East, Central, and Southeast Asia in Sanskrit logic.",
      blurb:
        "Endowed with revenue from hundreds of nearby villages, Nalanda housed lecture halls and brick monasteries where debates drew students from Korea, Tibet, and Sumatra.",
    });
    const compiledBelief = HistoricalBeliefSiteSchema.parse({
      id: "belief:nalanda-mahavihara",
      slug: "nalanda-mahavihara",
      name: "Nalanda Mahavihara",
      kind: "learning",
      year: 427,
      yearSpan: [427, 1200],
      coords: [85.44, 25.14],
      region: "south-asia",
      ...beliefPayload,
    });
    expect(HistoricalBeliefSitesSchema.parse([compiledBelief])).toHaveLength(1);
    expect(
      HistoricalBeliefSiteSchema.safeParse({ ...compiledBelief, kind: "unknown" }).success,
    ).toBe(false);

    const voicePayload = VoiceCorePayloadSchema.parse({
      author: "Enheduanna, High Priestess of Nanna at Ur",
      work: "Exaltation of Inanna (Sumerian temple hymns)",
      blurb:
        "Appointed by Sargon of Akkad, Enheduanna signed Sumerian temple hymns in the first person, leaving the earliest named literary voice in surviving clay archives.",
    });
    const compiledVoice = HistoricalVoiceSchema.parse({
      id: "voice:enheduanna-ur",
      slug: "enheduanna-ur",
      name: "Enheduanna's Hymns at Ur",
      kind: "chronicle",
      year: -2250,
      yearSpan: [-2285, -2250],
      coords: [46.103, 30.963],
      region: "west-asia-north-africa",
      ...voicePayload,
    });
    expect(HistoricalVoicesSchema.parse([compiledVoice])).toHaveLength(1);
    expect(HistoricalVoiceSchema.safeParse({ ...compiledVoice, kind: "tweet" }).success).toBe(
      false,
    );

    const discoveryPayload = DiscoveryCorePayloadSchema.parse({
      creator: "Aryabhata of Kusumapura",
      breakthrough:
        "Half-chord sine tables and Earth axial rotation geometry explaining daily star transit",
      blurb:
        "Composed in Sanskrit verse around 499 CE, the Aryabhatiya used place-value consonant numerals to compute sine differences and eclipse geometry.",
    });
    const compiledDiscovery = HistoricalDiscoverySchema.parse({
      id: "discovery:aryabhata-rotation-sine",
      slug: "aryabhata-rotation-sine",
      name: "Aryabhatiya & Earth's Axial Rotation",
      kind: "science",
      year: 499,
      yearSpan: [450, 750],
      coords: [85.14, 25.61],
      region: "south-asia",
      ...discoveryPayload,
    });
    expect(HistoricalDiscoveriesSchema.parse([compiledDiscovery])).toHaveLength(1);
    expect(HistoricalDiscoverySchema.safeParse({ ...compiledDiscovery, year: 0 }).success).toBe(
      false,
    );
    expect(
      HistoricalDiscoverySchema.safeParse({ ...compiledDiscovery, kind: "rumor" }).success,
    ).toBe(false);

    expect(
      LinksGraphPayloadSchema.safeParse({
        links: [
          {
            targetSlug: "tang-dynasty",
            targetName: "Tang Dynasty",
            relation: "trade",
            yearLabel: "8th–10th c. CE",
            summary:
              "Caravans and diplomatic missions linked Bukhara's silver coinage with Tang Chang'an.",
            citations: ["wp-en"],
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      LinksGraphPayloadSchema.safeParse({
        links: [{ targetSlug: "BAD SLUG", targetName: "X", relation: "war", summary: "short" }],
      }).success,
    ).toBe(false);
    expect(
      LinksGraphPayloadSchema.safeParse({
        links: [],
        noDocumentedLinksReason:
          "Surviving inscriptions record local chiefdom rule without attested diplomatic or trade contact with listed neighbors.",
      }).success,
    ).toBe(true);
    expect(LinksGraphPayloadSchema.safeParse({ links: [] }).success).toBe(false);
  });

  it("validates city/trail live-door slugs and PolityBrief noDocumentedLinksReason exclusivity", () => {
    const city = HistoricalCitySchema.parse({
      name: "Samarkand",
      country: "Uzbekistan",
      coords: [66.96, 39.65],
      samples: [[1400, 150000]],
      dossierSlug: "samarkand-herat-1445",
      entitySlug: "ulugh-beg",
    });
    expect(HistoricalCitiesSchema.safeParse([{ ...city, dossierSlug: "BAD SLUG" }]).success).toBe(
      false,
    );
    expect(HistoricalCitiesSchema.safeParse([{ ...city, entitySlug: "Bad_Slug" }]).success).toBe(
      false,
    );

    const stopBase = {
      step: 1,
      placeName: "Samarkand",
      coords: [66.96, 39.65] as [number, number],
      year: 1445,
      eraLabel: "Timurid",
      headline: "Observatory quadrant",
      detail: "Ulugh Beg calibrated the meridian arc.",
      dossierSlug: "samarkand-herat-1445",
      entitySlug: "ulugh-beg",
      citations: ["src-1"],
    };
    const trail = OriginTrailSchema.parse({
      schemaVersion: 1,
      slug: "meridian-tables",
      title: "Meridian Tables",
      everydayItem: "star table",
      hook: "Astronomical zij tables crossed Eurasia.",
      accentColor: "#0F62FE",
      lenses: ["craft"],
      yearSpan: [1250, 1500],
      summary: "Tables traveled from Maragheh to Samarkand.",
      stops: [stopBase, { ...stopBase, step: 2, year: 1450 }, { ...stopBase, step: 3, year: 1460 }],
      sources: [{ id: "src-1", source: "wikidata", title: "Wikidata", license: "CC0-1.0" }],
    });
    expect(
      OriginTrailSchema.safeParse({
        ...trail,
        stops: [{ ...stopBase, entitySlug: "BAD ENTITY" }, stopBase, stopBase],
      }).success,
    ).toBe(false);

    const drill = assembleGroundDrill({
      coords: [66.96, 39.65],
      cellCoords: [66.75, 39.75],
      year: 1445,
      source: "static",
      snappedKm: 0,
      strata: [],
      cities: [city],
      languages: [],
      postmarks: [],
      books: [],
      artifacts: [],
      dossiers: [],
    });
    expect(drill.nearbyCities[0]?.dossierSlug).toBe("samarkand-herat-1445");
    expect(drill.nearbyCities[0]?.entitySlug).toBe("ulugh-beg");

    const docs = buildStaticSearchCorpus({
      index: {
        schemaVersion: 1,
        generatedAt: "2026-11-25T00:00:00.000Z",
        stats: {
          politiesCount: 0,
          citiesCount: 1,
          languagesCount: 0,
          dossiersCount: 0,
          beaconsCount: 0,
          trailsCount: 1,
          entitiesCount: 0,
          lettersCount: 0,
          aksharaBooksCount: 0,
          aksharaTablesCount: 0,
          museumCount: 0,
        },
        tiles: {
          landFile: "tiles/land.pmtiles",
          eras: [
            {
              id: "medieval",
              file: "tiles/medieval.pmtiles",
              startYear: 500,
              endYear: 1499,
              featureCount: 1,
            },
          ],
        },
        beacons: [],
        globalArcs: [],
        trails: [{ ...trail, stopCount: trail.stops.length }],
        dossiers: [],
        sources: trail.sources,
      },
      trails: [trail],
      entities: [],
      polities: [],
      cities: [city],
      languages: [],
      archives: null,
    });
    const cityHits = rankStaticSearch(docs, { query: "Samarkand", kind: "city" }).hits;
    expect(cityHits[0]?.dossierSlug).toBe("samarkand-herat-1445");
    expect(cityHits[0]?.entitySlug).toBe("ulugh-beg");

    const baseBrief = {
      schemaVersion: 1 as const,
      id: 9,
      slug: "isolated-chiefdom",
      name: "Isolated Chiefdom",
      from: 800,
      to: 1000,
      peakYear: 900,
      coords: [10, 10] as [number, number],
      maxAreaKm2: 12000,
      region: "africa" as const,
      depth: "palimpsest-spine" as const,
      headline: "Regional chiefdom attested in archaeological strata.",
      overview: ["Archaeological survey documents sedentary ironworking settlements."],
      turningPoints: [],
      facts: [],
      predecessors: [],
      successors: [],
      rulers: [],
      cities: [],
      languages: [],
      archives: [],
      relatedDossiers: [],
      graphLinksMeta: {
        model: "opencode-go/hy4-flash-free",
        promptVersion: "links-v2.0",
        synthesizedAt: "2026-11-25T00:00:00.000Z",
      },
      sources: [
        { id: "src-1", source: "cliopatria" as const, title: "Clio", license: "CC BY 4.0" },
      ],
    };
    const validIsolated = PolityBriefSchema.parse({
      ...baseBrief,
      noDocumentedLinksReason:
        "Surviving archaeology records local exchange without attested diplomatic links to mapped neighbors.",
    });
    expect(validIsolated.noDocumentedLinksReason).toContain("Surviving archaeology");
    expect(
      PolityBriefSchema.safeParse({ ...baseBrief, noDocumentedLinksReason: "Too short" }).success,
    ).toBe(false);
    expect(
      PolityBriefSchema.safeParse({
        ...baseBrief,
        noDocumentedLinksReason: "x".repeat(281),
      }).success,
    ).toBe(false);
    expect(
      PolityBriefSchema.safeParse({
        ...validIsolated,
        graphLinks: [
          {
            targetSlug: "tang-dynasty",
            targetName: "Tang Dynasty",
            relation: "trade",
            yearLabel: "900 CE",
            summary: "Direct trade contact attested in surviving chronicles.",
            citations: ["src-1"],
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("registers all 11 thematic insight themes and fails closed on dangling shard citations", () => {
    expect(THEMATIC_INSIGHT_THEMES).toHaveLength(11);
    expect(THEMATIC_INSIGHT_THEMES).toContain("love-grief-private-life");
    expect(THEMATIC_INSIGHT_THEMES).toContain("food-medicine-chemistry");
    expect(THEMATIC_INSIGHT_THEMES).toContain("laws-trials-dissent");
    expect(THEMATIC_INSIGHT_THEMES).toContain("inventions-everyday-objects");
    for (const theme of THEMATIC_INSIGHT_THEMES) {
      const meta = THEMATIC_INSIGHT_META[theme];
      expect(meta.label.length).toBeGreaterThan(5);
      expect(meta.subtitle.length).toBeGreaterThan(20);
      expect(meta.lens.length).toBeGreaterThan(3);
    }
    const valid = ThematicInsightShardSchema.parse({
      schemaVersion: 1,
      generatedAt: "2026-11-29T00:00:00.000Z",
      theme: "follies-satire-absurdities",
      label: THEMATIC_INSIGHT_META["follies-satire-absurdities"].label,
      subtitle: THEMATIC_INSIGHT_META["follies-satire-absurdities"].subtitle,
      sourceMode: "pinned-fallback",
      totals: { entries: 1, regions: 1 },
      entries: [
        {
          id: "follies-satire-absurdities:tulip-mania-1637",
          theme: "follies-satire-absurdities",
          targetKind: "entity",
          slug: "tulip-mania-1637",
          title: "Dutch Tulip Mania",
          region: "europe",
          year: 1637,
          dateLabel: "1637 CE",
          angle: "Haarlem tavern futures collapsed without delivery",
          insight:
            "Winter futures traded in Haarlem taverns peaked in February 1637 before buyers walked out of non-binding contracts.",
          dossierSlug: "amsterdam-finance-1602",
          citations: ["wd-q219217"],
        },
      ],
      sources: [
        {
          id: "wd-q219217",
          source: "wikidata",
          title: "Wikidata — Dutch Tulip Mania (Q219217)",
          url: "https://www.wikidata.org/wiki/Q219217",
          license: "CC0 1.0 Public Domain",
          pdBasis: "cc0",
        },
      ],
    });
    expect(valid.entries[0]?.theme).toBe("follies-satire-absurdities");
    expect(() => ThematicInsightShardSchema.parse({ ...valid, sources: [] })).toThrow(
      /Dangling citation/,
    );
  });
});

describe("library book line", () => {
  it("writes language and subjects from the catalogue only, without dating headings", () => {
    expect(
      libraryBookLine({
        lang: "lat",
        subjects: ["Alchemy -- Early works to 1800.", "Emblems -- Early works to 1800", "Alchemy"],
      }),
    ).toBe("In Latin · Subjects: Alchemy; Emblems");
    expect(libraryBookLine({ lang: "english", subjects: [] })).toBe("In English");
    expect(libraryBookLine({ lang: "und", subjects: [] })).toBeUndefined();
    expect(libraryBookLine({ subjects: ["Engraving -- Germany -- History -- 19th century"] })).toBe(
      "Subjects: Engraving — Germany — History — 19th century",
    );
  });
});

describe("a people's own name", () => {
  it("is shown only in a script that was theirs", () => {
    const own = (region: "africa" | "east-asia" | "europe", nativeLabel: string) =>
      ownName({ name: "A name", region, nativeLabel });
    expect(own("africa", "贝宁青铜器")).toBeUndefined();
    expect(own("europe", "アムステルダム銀行")).toBeUndefined();
    expect(own("east-asia", "琉球國")).toBe("琉球國");
    expect(own("europe", "Βασιλεία Ῥωμαίων")).toBe("Βασιλεία Ῥωμαίων");
    expect(own("africa", "Manden Kurufaba")).toBe("Manden Kurufaba");
  });
});

describe("the wars that name a realm", () => {
  it("leaves out other realms' wars, other centuries', and those its own account tells", () => {
    const war = (name: string, year: number, belligerents = "Ottoman Empire and Venice") => ({
      name,
      year,
      belligerents,
      outcome: "Peace",
    });
    const brief = {
      name: "Ottoman Empire",
      from: 1299,
      to: 1922,
      almanac: { warsAndShocks: [{ title: "The Siege of Candia", year: 1648 }] },
    } as unknown as PolityBrief;
    const found = warsNaming(brief, [
      war("Siege of Candia", 1648),
      war("Battle of Preveza", 1538),
      war("Battle of Grunwald", 1410, "Poland and the Teutonic Order"),
      war("An older war", 1100),
    ] as unknown as HistoricalConflict[]);
    expect(found.map((c) => c.name)).toEqual(["Battle of Preveza"]);
  });
});
