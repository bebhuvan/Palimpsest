import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { gunzipSync } from "node:zlib";
import {
  ApiManifestSchema,
  ArchivesIndexSchema,
  AtlasIndexSchema,
  buildStaticSearchCorpus,
  cityToPlaceSlug,
  coordsToCell,
  type Dossier,
  DossierSchema,
  EnrichmentDomainSchema,
  EnrichmentPassRecordSchema,
  EnrichmentTargetKindSchema,
  EntityRecordSchema,
  type EntitySummary,
  EvidenceTierSchema,
  formatModelDisplayName,
  GroundManifestSchema,
  GroundTileSchema,
  type HistoricalCity,
  HistoricalDiscoveriesSchema,
  LiteratureArchivesShardSchema,
  MuseumArchivesShardSchema,
  PdBasisSchema,
  PlaceCorePayloadSchema,
  PolitiesIndexSchema,
  PolityBriefOverlaySchema,
  PolityBriefSchema,
  RuntimeCapabilitiesSchema,
  type StoryBeacon,
  SynthesisOverlaySchema,
  THEMATIC_INSIGHT_THEMES,
  ThematicInsightShardSchema,
  VoicesArchivesShardSchema,
  verifyEnrichmentPassRecord,
  WORLD_REGIONS,
} from "@palimpsest/schema";
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  ALMANAC_BATCH_MAX_TOKENS,
  ALMANAC_MAX_TOKENS,
  type AlmanacWorkItem,
  buildAlmanacBatchRequests,
  buildAlmanacRepairPrompt,
  generateAndRepairAlmanac,
  validateAlmanacDraft,
} from "../src/compile/almanac-synthesis.ts";
import { harvestGraphIntoDossiers } from "../src/compile/catalogs/dossiers/harvest-graph.ts";
import { assignCityLiveDoors } from "../src/compile/city-doors.ts";
import {
  ENTITY_PASS_ID,
  ENTITY_PROMPT_VERSION,
  runSynthesizeEntities,
} from "../src/compile/entity-synthesis.ts";
import {
  buildMultiArticleEvidencePacket,
  formatEvidencePacketPrompt,
  toWikiCitationId,
} from "../src/compile/evidence-packet.ts";
import {
  auditCandidateGrounding,
  extractAttestedYears,
  extractClaimedYears,
} from "../src/compile/grounding-gate.ts";
import { runBuild } from "../src/compile/index.ts";
import {
  compileAllThematicInsightShards,
  INSIGHT_PASS_SPECS,
} from "../src/compile/insight-shards.ts";
import { compileLandOutline } from "../src/compile/land-outline.ts";
import {
  computeMissingLensDomains,
  fitsPolityBriefByteBudget,
  makeFillMissingLensSchema,
  mergeDeepLenses,
} from "../src/compile/lens-synthesis.ts";
import { collectCandidatePolities, makeScopedLinksSchema } from "../src/compile/links-synthesis.ts";
import {
  checkDossierV5Prose,
  checkProseStringsHygiene,
  completeOverlayJson,
  createModelSelector,
  createTelemetryState,
  isBannedModel,
  linkFitsChronologySpan,
  parseYearLabelSpan,
  recordUsage,
  resolveAnthropicBatchModelSpec,
  resolveBatchModelSpec,
  resolveCleanWikiArticle,
  runTwoStageAnthropicBatch,
  runTwoStageBatch,
  runVerifiedBatch,
  SPECULATIVE_LINK_RE,
} from "../src/compile/llm-batch.ts";
import {
  buildPlaceUpgradeSchema,
  findSwappedCoordinateError,
  formatPlaceCoordinates,
  formatPlacePrompt,
} from "../src/compile/place-synthesis.ts";
import {
  assignDossierHostPolities,
  assignPolitySlugs,
  buildAllPolityBriefs,
  clampNoDocumentedLinksReason,
  resolvePolityWikiBundle,
  type SlottedPolitySeed,
  scrubMetaLeakProse,
  wikidataEntityFitsSpan,
} from "../src/compile/polity-briefs.ts";
import {
  buildPolityBatchRequests,
  collectPolityAttestedTexts,
  formatPolityLinksSummary,
  formatWikiExcerpts,
  measurePolityEvidenceTier,
  validatePolityCandidate,
} from "../src/compile/polity-synthesis.ts";
import { compilePolityTones } from "../src/compile/polity-tones.ts";
import { extractWikiRabbitHoles } from "../src/compile/rabbit-holes.ts";
import {
  mercatorSourceRow,
  packReliefDirToPmtiles,
  shadePixel,
  zxyToTileId,
} from "../src/compile/relief-tiles.ts";
import { resolveCityWikiTitle } from "../src/compile/seed-data-tables.ts";
import { wireArcDossierDoors } from "../src/compile/serendipity-graph.ts";
import {
  collectMultilingualSectionExcerpt,
  mergeContrastFillOverlay,
  synthesizeDossiers,
  validateDossierCandidate,
  validateParsedOverlay,
} from "../src/compile/synthesis.ts";
import { pruneTrailStopLinks } from "../src/compile/trail-links.ts";
import {
  compileCliopatriaStratigraphy,
  completeJsonObject,
  computeRetryDelayMs,
  estimateMoonshotBatchWorstCaseUsd,
  extractSitelinksFast,
  fetchAnthropicBatchResults,
  harvestQidsIntoVault,
  isBannedTierDWork,
  NIM_MODEL_TUNING,
  parseChandler,
  parseCommonsPage,
  parseGlottolog,
  parseProviderModel,
  parseSseCompletionText,
  parseWikidataEntity,
  parseWikipediaBundle,
  parseWikiquoteBundle,
  parseWikisourceBundle,
  resolveArchivalTable,
  resolveMoonshotBatchRates,
  runAnthropicBatchJson,
  runGeminiBatchJson,
  runMoonshotBatchJson,
  SOURCE_ADAPTERS,
  stripGutenbergBoilerplate,
  stripVictorianPreface,
  summarizeWikidataEntity,
  trimCleanSentences,
  verifyArchiveClearance,
} from "../src/sources/index.ts";
import {
  buildAnthropicMessageParams,
  buildGeminiGenerateParams,
  redactSecret,
} from "../src/sources/llm-client.ts";
import {
  parseAicArtwork,
  parseCmaArtwork,
  parseMetObject,
  parseNomismaJsonLd,
} from "../src/sources/museums.ts";
import { parseEpistolaryYear, readPaperLanternsLetter } from "../src/sources/paper-lanterns.ts";
import { Vault } from "../src/vault/index.ts";

describe("pipeline source hygiene, clearance & vault integrity", () => {
  it("decodes Windows-1252 CSV, sorts BCE/CE samples, and fixes Memphis 1975 outlier", () => {
    const csv = [
      "City,OtherName,Country,Latitude,Longitude,Certainty,AD_1500,AD_1950,AD_1975,BC_500",
      "Coru\xf1a,,Spain,43.37,-8.40,1,12000,,,4000",
      "Memphis,,Egypt,29.84,31.25,2,,,846000,100000",
      "Memphis,,United States of America,35.15,-90.05,1,,406000,,",
    ].join("\r\n");
    const bytes = new Uint8Array([...csv].map((c) => c.charCodeAt(0)));
    const cities = parseChandler(bytes);
    expect(cities[0]?.city).toBe("Coruña");
    expect(cities[0]?.populations).toEqual([
      { year: -500, population: 4000 },
      { year: 1500, population: 12000 },
    ]);
    expect(cities[1]?.populations).toEqual([{ year: -500, population: 100000 }]);
    expect(cities[2]?.populations).toEqual([
      { year: 1950, population: 406000 },
      { year: 1975, population: 846000 },
    ]);
  });

  it("drops umbrellas, maps ToYear 0 -> -1, fixes QIDs, excludes holes, and merges strata", () => {
    const outer = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
      [0, 0],
    ];
    const hole = [
      [1, 1],
      [3, 1],
      [3, 3],
      [1, 3],
      [1, 1],
    ];
    const valid = zipSync({
      "cliopatria_polities_only.geojson": new TextEncoder().encode(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {
                Type: "POLITY",
                Name: "(Umbrella)",
                FromYear: 1500,
                ToYear: 1600,
                Area: 50,
              },
              geometry: { type: "Polygon", coordinates: [outer] },
            },
            {
              type: "Feature",
              properties: {
                Type: "POLITY",
                Name: "Sumerian City-States",
                FromYear: -3400,
                ToYear: -5,
                Wikidata: "Q2345840",
                Area: 100,
              },
              geometry: { type: "Polygon", coordinates: [outer, hole] },
            },
            {
              type: "Feature",
              properties: {
                Type: "POLITY",
                Name: "Sumerian City-States",
                FromYear: -2,
                ToYear: 0,
                Wikidata: "Q2345840",
                Area: 50,
              },
              geometry: { type: "Polygon", coordinates: [outer] },
            },
            {
              type: "Feature",
              properties: {
                Type: "POLITY",
                Name: "Tiny Island",
                FromYear: -10,
                ToYear: 10,
                Area: 1,
              },
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [10.1, 10.1],
                    [10.2, 10.1],
                    [10.2, 10.2],
                    [10.1, 10.2],
                    [10.1, 10.1],
                  ],
                ],
              },
            },
          ],
        }),
      ),
    });
    const strat = compileCliopatriaStratigraphy(valid);
    expect(strat.featureCount).toBe(3);
    expect(strat.polities).toHaveLength(2);
    const sumer = strat.polities[0]!;
    expect(sumer.to).toBe(-1);
    expect(sumer.qid).toBe("Q35355");
    expect(Math.abs(sumer.coords[0] - 2) > 1 || Math.abs(sumer.coords[1] - 2) > 1).toBe(true);
    expect(strat.cells.get(coordsToCell([1.75, 1.75]).cellId)).toEqual([0, -2, -1]);
    expect(strat.cells.get(coordsToCell([0.25, 0.25]).cellId)).toEqual([0, -3400, -1]);
    expect(strat.polities[1]?.peakYear).not.toBe(0);
    expect(strat.cells.get(coordsToCell([10.15, 10.15]).cellId)).toEqual([1, -10, 10]);
  });

  it("puts right the outlines the border file swapped, and files realms where they were ruled from", () => {
    const land = (name: string, from: number, to: number, lon: number, lat: number) => ({
      type: "Feature",
      properties: { Type: "POLITY", Name: name, FromYear: from, ToYear: to, Area: 1000 },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [lon, lat],
            [lon + 3, lat],
            [lon + 3, lat + 3],
            [lon, lat + 3],
            [lon, lat],
          ],
        ],
      },
    });
    const features = [
      land("Qajar Dynasty", 1890, 1894, 53, 33),
      land("Qajar Dynasty", 1895, 1897, 110, -8),
      land("Dutch East Indies", 1895, 1897, 53, 33),
      land("Kingdom of France", 1700, 1789, -16, 14),
    ];
    const strat = compileCliopatriaStratigraphy(
      zipSync({
        "cliopatria_polities_only.geojson": new TextEncoder().encode(
          JSON.stringify({ type: "FeatureCollection", features }),
        ),
      }),
    );
    const realms = new Map(assignPolitySlugs(strat.polities).map((p) => [p.name, p]));
    expect(realms.get("Qajar Dynasty")?.coords[0]).toBeGreaterThan(50);
    expect(realms.get("Qajar Dynasty")?.coords[0]).toBeLessThan(60);
    expect(realms.get("Dutch East Indies")?.region).toBe("southeast-asia-oceania");
    expect(realms.get("Kingdom of France")?.region).toBe("europe");
  });

  it("gives touching, coexisting polities different tones but lets successors share one", () => {
    const at = (lon: number, lat: number) => coordsToCell([lon, lat]).cellId;
    const polities = ["A", "B", "C", "D"].map((name, id) => ({ id, name }));
    const cells = new Map<number, number[]>([
      [at(0.25, 0.25), [0, 100, 200, 3, 300, 400]],
      [at(0.75, 0.25), [1, 150, 250]],
      [at(179.75, 0.25), [2, 100, 200]],
      [at(-179.75, 0.25), [0, 100, 200]],
    ]);
    const toneOf = new Map(
      compilePolityTones(polities, cells).tones.flatMap((names, t) => names.map((n) => [n, t])),
    );
    expect(toneOf.get("A")).not.toBe(toneOf.get("B"));
    expect(toneOf.get("A")).not.toBe(toneOf.get("C"));
    expect(toneOf.get("D")).toBe(0);
  });

  it("reprojects relief rows to Web Mercator and keeps flat ground transparent", () => {
    expect(mercatorSourceRow(511.5, 1024, 512)).toBeCloseTo(255.5, 1);
    const topLat = 90 - ((mercatorSourceRow(0, 1024, 512) + 0.5) / 512) * 180;
    expect(topLat).toBeGreaterThan(84.9);
    expect(topLat).toBeLessThan(85.06);
    expect(shadePixel(206, 206)[3]).toBe(0);
    expect(shadePixel(100, 206).slice(0, 3)).toEqual([22, 29, 51]);
    expect(shadePixel(240, 206).slice(0, 3)).toEqual([255, 255, 255]);
  });

  it("thins land outlines and drops slivers and holes", () => {
    const ring = Array.from({ length: 40 }, (_, i) => [i * 0.25, i % 2 === 0 ? 0 : 0.05]);
    const out = compileLandOutline({
      features: [
        {
          geometry: {
            type: "Polygon",
            coordinates: [
              ring,
              [
                [1, 1],
                [2, 1],
                [2, 2],
                [1, 1],
              ],
            ],
          },
        },
        {
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [0, 0],
                [0.1, 0],
                [0.1, 0.1],
                [0, 0],
              ],
            ],
          },
        },
        { geometry: null },
      ],
    });
    expect(out.rings).toHaveLength(1);
    expect(out.rings[0]?.length).toBeLessThan(ring.length);
  });

  it("drops Glottolog bookkeeping/sign languages and resolves human family names", () => {
    const csv = [
      "ID,Name,Macroarea,Latitude,Longitude,Glottocode,ISO639P3code,Level,Countries,Family_ID,Language_ID,Closest_ISO369P3code,First_Year_Of_Documentation,Last_Year_Of_Documentation,Is_Isolate",
      "indo1319,Indo-European,Eurasia,41.8,33.2,indo1319,,family,,,,,,,",
      "sans1269,Sanskrit,Eurasia,20.0,77.0,sans1269,san,language,IN,indo1319,,san,-1500,-1100,false",
      "book1242,Retired Code,Eurasia,0,0,rret1234,,language,,book1242,,,,,",
      "sign9999,Demo Sign Language,Africa,0,0,demo9999,,language,,sign1238,,,,,",
    ].join("\n");
    const parsed = parseGlottolog(zipSync({ "cldf/languages.csv": new TextEncoder().encode(csv) }));
    expect(parsed.languages).toHaveLength(1);
    expect(parsed.languages[0]?.familyName).toBe("Indo-European");
  });

  it("enforces single-domain archive PD check, strips Commons HTML, and detects vault tamper", async () => {
    expect(
      verifyArchiveClearance({
        id: "akMughal",
        pubYear: 1920,
        authorDeathYear: 1958,
        pdBasis: "pd-india",
      }),
    ).toBe("pd-india");
    expect(() =>
      verifyArchiveClearance({
        id: "modern",
        pubYear: 1985,
        authorDeathYear: 2010,
        pdBasis: "pd-us",
      }),
    ).toThrow("fails pd-us clearance");

    const clean = parseCommonsPage({
      title: "File:Clean.jpg",
      imageinfo: [
        {
          mime: "image/jpeg",
          thumburl: "https://example.org/clean.jpg?width=320",
          thumbwidth: 320,
          thumbheight: 240,
          extmetadata: {
            Artist: {
              value: '<p>Domingo Paes<table class="licensetpl"><tr><td>PD</td></tr></table></p>',
            },
            LicenseShortName: { value: "Public domain" },
          },
        },
      ],
    });
    expect(clean.ok && clean.media.width).toBe(320);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-vault-"));
    try {
      const vault = new Vault(dir);
      const pin = await vault.put(
        { source: "wikidata", key: "Q1", revision: "r1", retrieved: "2026-11-20", licence: "CC0" },
        new TextEncoder().encode("original"),
      );
      writeFileSync(join(dir, "objects", pin.sha256.slice(0, 2), pin.sha256), "tampered");
      await expect(vault.get("wikidata", "Q1")).rejects.toThrow("vault corruption");

      const synthOverlay = SynthesisOverlaySchema.parse({
        schemaVersion: 1,
        slug: "baghdad-house-of-wisdom-830",
        model: "zai/glm-5.3-flash",
        synthesizedAt: "2026-11-20T12:00:00.000Z",
        evidenceSha256: "b".repeat(64),
        promptVersion: "v1.0",
        historianIntro: {
          headline: "Round City libraries linked Baghdad to Samarkand papermakers and India.",
          paragraphs: [
            "Baghdad translators rendered Sanskrit astronomy, Syriac medicine, and Greek geometry.",
            "Papermakers along the Tigris lowered the cost of circulating manuscripts across Afro-Eurasia.",
          ],
          watchFor: [
            "Notice multilingual collaboration across Muslim, Christian, Sabian, and Jewish scholars.",
            "Track Hindu decimal treatises entering Arabic and later Latin counting houses.",
          ],
          citations: ["wpBaghdad"],
        },
      });
      const synthSha = await vault.putSynthesis(synthOverlay);
      expect(await vault.getSynthesis("baghdad-house-of-wisdom-830")).toEqual(synthOverlay);
      expect(await vault.getSynthesis("nonexistent-slug")).toBeUndefined();
      writeFileSync(join(dir, "objects", synthSha.slice(0, 2), synthSha), "corrupt");
      await expect(vault.getSynthesis("baghdad-house-of-wisdom-830")).rejects.toThrow(
        "vault corruption",
      );

      const polityOverlay = PolityBriefOverlaySchema.parse({
        schemaVersion: 1,
        slug: "mughal-empire",
        model: "zai/glm-5.3-flash",
        synthesizedAt: "2026-11-22T12:00:00.000Z",
        evidenceSha256: "c".repeat(64),
        promptVersion: "polity-v1.0",
        headline:
          "South Asian gunpowder empire knitting Indo-Gangetic tax provinces to Surat harbors.",
        overview: [
          "Babur defeated the Lodi sultanate at Panipat in 1526 and Akbar institutionalized mansabdari revenue assessments across northern India.",
        ],
        turningPoints: [
          {
            year: 1526,
            dateLabel: "1526 CE",
            title: "First Battle of Panipat",
            detail: "Field artillery and matchlock infantry won Delhi for Babur.",
            citations: ["cliopatria"],
          },
          {
            year: 1707,
            dateLabel: "1707 CE",
            title: "Death of Aurangzeb",
            detail: "Succession wars weakened imperial tax remittances beyond the core provinces.",
            citations: ["cliopatria"],
          },
        ],
        connectedWorld:
          "Connected Persianate court chancery prose with Deccan and Rajput regional powers.",
        citations: ["cliopatria"],
      });
      const politySha = await vault.putPolitySynthesis(polityOverlay);
      expect(await vault.getPolitySynthesis("mughal-empire")).toEqual(polityOverlay);
      writeFileSync(join(dir, "objects", politySha.slice(0, 2), politySha), "tamper");
      await expect(vault.getPolitySynthesis("mughal-empire")).rejects.toThrow("vault corruption");
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("indexes sitelinks incrementally, resolves Wikidata ranks/calendars, and strips Parsoid footnotes", async () => {
    const wdBytes = new TextEncoder().encode(
      JSON.stringify({
        id: "Q423644",
        lastrevid: 999,
        labels: { mul: { value: "Ali Qushji" }, ar: { value: "علي قوشجي" } },
        sitelinks: { enwiki: { title: "Ali Qushji" } },
        claims: {
          P18: [
            {
              rank: "normal",
              mainsnak: {
                snaktype: "value",
                datatype: "commonsMedia",
                datavalue: { type: "string", value: "Test.jpg" },
              },
            },
          ],
          P569: [
            {
              rank: "deprecated",
              mainsnak: {
                snaktype: "value",
                datatype: "time",
                datavalue: {
                  type: "time",
                  value: {
                    time: "+1399-00-00T00:00:00Z",
                    precision: 9,
                    calendarmodel: "http://www.wikidata.org/entity/Q1985727",
                  },
                },
              },
            },
            {
              rank: "preferred",
              mainsnak: {
                snaktype: "value",
                datatype: "time",
                datavalue: {
                  type: "time",
                  value: {
                    time: "+1403-00-00T00:00:00Z",
                    precision: 9,
                    calendarmodel: "http://www.wikidata.org/entity/Q1985786",
                  },
                },
              },
              qualifiers: {
                P1480: [
                  {
                    snaktype: "value",
                    datatype: "wikibase-item",
                    datavalue: {
                      type: "wikibase-entityid",
                      value: { "entity-type": "item", id: "Q5727902" },
                    },
                  },
                ],
              },
            },
          ],
        },
      }),
    );
    const summary = summarizeWikidataEntity(parseWikidataEntity(wdBytes));
    expect(summary.label).toBe("Ali Qushji");
    expect(summary.imageFileTitle).toBe("File:Test.jpg");
    expect(summary.birthOrStart).toEqual({
      year: 1403,
      precision: "year",
      calendar: "julian",
      qualifier: "circa",
    });

    const html = `<section data-mw-section-id="0"><p>In <a rel="mw:WikiLink" href="./Samarkand">Samarkand</a><sup class="mw-ref">[1]</sup> this mathematician revised astronomy beside <a rel="mw:WikiLink" href="./Missing?redlink=1">Missing</a>.</p></section>`;
    const bundleBytes = new TextEncoder().encode(
      JSON.stringify({ title: "Ali_Qushji", latest: { id: 12345 }, html }),
    );
    const wp = parseWikipediaBundle(bundleBytes, "en");
    expect(wp.url).toBe("https://en.wikipedia.org/w/index.php?title=Ali_Qushji&oldid=12345");
    expect(wp.leadSummary).toBe(
      "In Samarkand this mathematician revised astronomy beside Missing.",
    );
    expect(wp.leadParagraphs[0]?.links.map((l) => l.targetTitle)).toEqual(["Samarkand"]);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-sitelink-"));
    try {
      const vault = new Vault(dir);
      await vault.put(
        {
          source: "wikidata",
          key: "Q423644",
          revision: "999",
          retrieved: "2026-11-20",
          licence: "CC0",
        },
        wdBytes,
      );
      expect(await vault.ensureSitelinkIndex(extractSitelinksFast)).toBe(1);
      expect(await vault.ensureSitelinkIndex(extractSitelinksFast)).toBe(0);
      expect(vault.qidForSitelink("enwiki", "Ali Qushji")).toBe("Q423644");
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("resolves epistolary dual/2-digit dates, enforces CC0 museum clearance, and builds clean-checkout archives", async () => {
    expect(parseEpistolaryYear("Laus Deo the 25th February, 1614 [1615].")).toBe(1615);
    expect(parseEpistolaryYear("Putn, 2d of Byázy, Year Uzl. (17th February 1785.)")).toBe(1785);
    expect(parseEpistolaryYear("On the train, 31-12-’24", undefined, [1924, 1948])).toBe(1924);

    expect(
      parseMetObject({
        objectID: 1,
        isPublicDomain: false,
        primaryImageSmall: "https://images.metmuseum.org/test.jpg",
        title: "Restricted",
      }).ok,
    ).toBe(false);
    expect(
      parseCmaArtwork({
        accession_number: "1.1",
        share_license_status: "Copyrighted",
        title: "Restricted",
        images: { web: { url: "https://openaccess-cdn.clevelandart.org/test.jpg" } },
      }).ok,
    ).toBe(false);
    expect(
      parseAicArtwork({ id: 129884, is_public_domain: false, image_id: "abc", title: "No" }).ok,
    ).toBe(false);
    const aicOk = parseAicArtwork({
      id: 129884,
      is_public_domain: true,
      image_id: "img-uuid",
      title: "Great Wave",
      date_display: "1830",
      date_start: 1830,
      date_end: 1833,
    });
    expect(aicOk.ok && aicOk.media.url).toBe(
      "https://www.artic.edu/iiif/2/img-uuid/full/843,/0/default.jpg",
    );

    const nom = parseNomismaJsonLd(
      {
        "@graph": [
          {
            "@id": "http://nomisma.org/id/rome#this",
            "@type": "geo:SpatialThing",
            "geo:lat": { "@value": "41.9" },
            "geo:long": { "@value": "12.5" },
          },
          {
            "@id": "nm:rome",
            "@type": ["nmo:Mint", "skos:Concept"],
            "skos:prefLabel": [{ "@language": "en", "@value": "Rome" }],
            "skos:closeMatch": [{ "@id": "http://www.wikidata.org/entity/Q220" }],
          },
        ],
      },
      "rome",
    );
    expect(nom.ok && nom.coords).toEqual([12.5, 41.9]);
    expect(nom.ok && nom.qid).toBe("Q220");

    const tempRoot = mkdtempSync(join(tmpdir(), "atlas-s3-ci-"));
    const prevDir = process.env.PALIMPSEST_ARCHIVES_DIR;
    process.env.PALIMPSEST_ARCHIVES_DIR = tempRoot;
    try {
      const stats = await runBuild(tempRoot);
      expect(stats.dossiersCount).toBeGreaterThanOrEqual(188);
      expect(stats.entitiesCount).toBeGreaterThanOrEqual(873);
      expect(stats.beaconsCount).toBeGreaterThanOrEqual(200);
      expect(stats.trailsCount).toBeGreaterThanOrEqual(68);
      expect(stats.museumCount).toBe(195);
      const archivesJson = ArchivesIndexSchema.parse(
        JSON.parse(readFileSync(join(tempRoot, "apps/web/static/api/v1/archives.json"), "utf8")),
      );
      expect(archivesJson.sourceMode).toBe("pinned-fallback");
      expect(archivesJson.sources.length).toBeLessThan(100);
      expect(archivesJson.museumArtifacts.every((a) => a.media === undefined)).toBe(true);
      const museumShard = MuseumArchivesShardSchema.parse(
        JSON.parse(
          readFileSync(join(tempRoot, "apps/web/static/api/v1/archives/museum.json"), "utf8"),
        ),
      );
      expect(museumShard.museumArtifacts.length).toBe(archivesJson.museumArtifacts.length);
      const voicesShard = VoicesArchivesShardSchema.parse(
        JSON.parse(
          readFileSync(join(tempRoot, "apps/web/static/api/v1/archives/voices.json"), "utf8"),
        ),
      );
      expect(voicesShard.postmarkDispatches.length).toBe(archivesJson.postmarkDispatches.length);
      const insightShard = ThematicInsightShardSchema.parse(
        JSON.parse(
          readFileSync(
            join(tempRoot, "apps/web/static/api/v1/insights/multilingual-contrasts.json"),
            "utf8",
          ),
        ),
      );
      expect(insightShard.theme).toBe("multilingual-contrasts");
      for (const theme of THEMATIC_INSIGHT_THEMES) {
        const p = join(tempRoot, `apps/web/static/api/v1/insights/${theme}.json`);
        expect(existsSync(p)).toBe(true);
        expect(readFileSync(p).length).toBeLessThanOrEqual(260 * 1024);
        expect(ThematicInsightShardSchema.parse(JSON.parse(readFileSync(p, "utf8"))).theme).toBe(
          theme,
        );
      }
      expect(() =>
        ThematicInsightShardSchema.parse({
          ...insightShard,
          entries: [
            {
              id: "bad:entry",
              theme: "multilingual-contrasts",
              targetKind: "dossier",
              slug: "bad-entry",
              title: "Invalid Entry",
              region: "africa",
              year: 750,
              dateLabel: "750 CE",
              angle: "Missing citation must fail closed",
              insight:
                "Validating that ThematicInsightShardSchema rejects any entry referencing an absent citation ID.",
              citations: ["missing-cite"],
            },
          ],
          sources: [],
        }),
      ).toThrow(/Dangling citation/);
      const discStemPath = join(tempRoot, "apps/web/static/api/v1/discoveries/stem.json");
      const discHumPath = join(tempRoot, "apps/web/static/api/v1/discoveries/humanities.json");
      expect(readFileSync(discStemPath).length).toBeLessThanOrEqual(260 * 1024);
      expect(readFileSync(discHumPath).length).toBeLessThanOrEqual(260 * 1024);
      const discoveriesJson = [
        ...HistoricalDiscoveriesSchema.parse(JSON.parse(readFileSync(discStemPath, "utf8"))),
        ...HistoricalDiscoveriesSchema.parse(JSON.parse(readFileSync(discHumPath, "utf8"))),
      ];
      expect(discoveriesJson).toHaveLength(208);
      expect(new Set(discoveriesJson.map((d) => d.slug)).size).toBe(208);
      for (const region of WORLD_REGIONS) {
        expect(discoveriesJson.filter((d) => d.region === region)).toHaveLength(26);
      }
      for (const d of discoveriesJson) expect(d.year).not.toBe(0);
      const atlasIndexJson = AtlasIndexSchema.parse(
        JSON.parse(readFileSync(join(tempRoot, "apps/web/static/api/v1/atlas-index.json"), "utf8")),
      );
      expect(atlasIndexJson.sources.length).toBeLessThan(300);
      expect(existsSync(join(tempRoot, "apps/web/static/tiles/land-stub.pmtiles"))).toBe(true);

      const polities = PolitiesIndexSchema.parse(
        JSON.parse(
          readFileSync(join(tempRoot, "apps/web/static/api/v1/polities-index.json"), "utf8"),
        ),
      );
      expect(polities.length).toBeGreaterThanOrEqual(8);
      const firstSlug = polities[0]?.slug;
      expect(firstSlug).toBeDefined();
      PolityBriefSchema.parse(
        JSON.parse(
          readFileSync(join(tempRoot, `apps/web/static/api/v1/polities/${firstSlug}.json`), "utf8"),
        ),
      );
      const groundManifest = GroundManifestSchema.parse(
        JSON.parse(
          readFileSync(join(tempRoot, "apps/web/static/api/v1/ground/manifest.json"), "utf8"),
        ),
      );
      expect(groundManifest.totalCells).toBeGreaterThan(0);
      const firstTile = Object.keys(groundManifest.tiles)[0]!;
      GroundTileSchema.parse(
        JSON.parse(
          readFileSync(join(tempRoot, `apps/web/static/api/v1/ground/${firstTile}.json`), "utf8"),
        ),
      );

      const runtime = RuntimeCapabilitiesSchema.parse(
        JSON.parse(readFileSync(join(tempRoot, "apps/web/static/api/v1/runtime.json"), "utf8")),
      );
      expect(runtime.mode).toBe("static");
      expect(runtime.d1Search).toBe(false);
      expect(runtime.indexedDocs).toBeGreaterThan(0);
      expect(runtime.groundCells).toBe(groundManifest.totalCells);
      expect(existsSync(join(tempRoot, "apps/web/static/api/v1/d1"))).toBe(false);

      const apiManifest = ApiManifestSchema.parse(
        JSON.parse(readFileSync(join(tempRoot, "apps/web/static/api/v1/manifest.json"), "utf8")),
      );
      expect(apiManifest.endpoints.runtime).toBe("/api/v1/runtime.json");
      expect(apiManifest.endpoints.ground).toBe("/api/v1/ground");

      const llmsTxt = readFileSync(join(tempRoot, "apps/web/static/llms.txt"), "utf8");
      // llmstxt.org shape: H1, blockquote summary, and every list item under an H2 is a link.
      expect(llmsTxt.startsWith("# Palimpsest\n\n> ")).toBe(true);
      const sectionItems = llmsTxt
        .split("\n## ")
        .slice(1)
        .flatMap((sec) => sec.split("\n"));
      const listItems = sectionItems.filter((line) => line.startsWith("- "));
      expect(listItems.length).toBeGreaterThan(apiManifest.dossierSlugs.length);
      expect(listItems.filter((item) => !/^- \[[^\]]+\]\(https:\/\/[^)\s]+\)/.test(item))).toEqual(
        [],
      );
      expect(
        apiManifest.dossierSlugs.filter((slug) => !llmsTxt.includes(`/dossier/${slug})`)),
      ).toEqual([]);
      const sitemapXml = readFileSync(join(tempRoot, "apps/web/static/sitemap.xml"), "utf8");
      expect(sitemapXml).toContain("<loc>https://palimpsest.world/polity</loc>");
      expect(sitemapXml).toMatch(/<loc>https:\/\/palimpsest\.world\/polity\/[a-z0-9-]+<\/loc>/);
      const robotsTxt = readFileSync(join(tempRoot, "apps/web/static/robots.txt"), "utf8");
      expect(robotsTxt).toContain("llms.txt");
      expect(robotsTxt).toContain("Sitemap:");
      const edgeHeaders = readFileSync(join(tempRoot, "apps/web/static/_headers"), "utf8");
      expect(edgeHeaders).toContain("/_app/immutable/*");
      expect(edgeHeaders).toContain("Cache-Control: public, max-age=31536000, immutable");
      expect(edgeHeaders).toContain("/llms.txt");
      expect(edgeHeaders).toContain(
        "Strict-Transport-Security: max-age=31536000; includeSubDomains",
      );

      const d1Dir = join(tempRoot, "data/api/v1/d1");
      const d1Manifest = JSON.parse(readFileSync(join(d1Dir, "manifest.json"), "utf8")) as {
        files: string[];
        indexedDocs: number;
        groundCells: number;
      };
      expect(d1Manifest.files.slice(0, 2)).toEqual(["schema.sql", "seed-meta.sql"]);
      const db = new DatabaseSync(":memory:");
      for (const file of d1Manifest.files) {
        const sql = readFileSync(join(d1Dir, file), "utf8");
        expect(sql).not.toMatch(/\b(?:BEGIN TRANSACTION|COMMIT)\b/i);
        db.exec(sql);
      }
      const hits = db
        .prepare(
          "SELECT d.id FROM search_fts f JOIN search_docs d ON d.rowid = f.rowid WHERE search_fts MATCH '\"mughal\"*'",
        )
        .all();
      expect(hits.length).toBeGreaterThan(0);
      db.close();
    } finally {
      if (prevDir === undefined) delete process.env.PALIMPSEST_ARCHIVES_DIR;
      else process.env.PALIMPSEST_ARCHIVES_DIR = prevDir;
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it("routes multi-provider LLM JSON requests, retries 429s, decodes fences, and redacts keys", async () => {
    expect(parseProviderModel("zai/glm-5.3-flash").envVar).toBe("ZAI_API_KEY");
    expect(parseProviderModel("opencode-go/glm-4.7").envVar).toBe("OPENCODE_GO_KEY");
    expect(parseProviderModel("openrouter/google/gemini-2.5-flash").endpoint).toContain(
      "openrouter",
    );
    expect(parseProviderModel("openai/gpt-6-luna").envVar).toBe("OPENAI_API_KEY");
    expect(parseProviderModel("subq/subq-savant-1.4")).toEqual({
      route: "subq",
      model: "subq-savant-1.4",
      endpoint: "https://api.subq.ai/v1/chat/completions",
      envVar: "SUBQ_API_KEY",
    });
    expect(parseProviderModel("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b")).toEqual({
      route: "nvidia",
      model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
      endpoint: "https://integrate.api.nvidia.com/v1/chat/completions",
      envVar: "NVIDIA_API_KEY",
    });
    expect(() => parseProviderModel("unknown/model")).toThrow("Unsupported provider route");

    let calls = 0;
    const seenPayloads: Array<Record<string, unknown>> = [];
    const seenZaiHeaders: Array<HeadersInit | undefined> = [];
    const mockFetch: typeof fetch = async (_url, init) => {
      calls += 1;
      seenZaiHeaders.push(init?.headers);
      seenPayloads.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
      if (calls === 1) {
        return new Response("rate limited", { status: 429 });
      }
      return new Response(
        JSON.stringify({
          usage: {
            prompt_tokens: 1800,
            completion_tokens: 240,
            prompt_tokens_details: { cached_tokens: 1400 },
          },
          choices: [
            {
              message: {
                content:
                  'Here is the output:\n```json\n{"headline":"Grounded in {Baghdad} \\"paper\\" stalls"}\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const zaiRes = await completeJsonObject({
      modelSpec: "zai/glm-5.3-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-zai",
      retryDelayMs: 0,
      fetchImpl: mockFetch,
    });
    expect(calls).toBe(2);
    expect((seenZaiHeaders[0] as Record<string, string>)?.["Accept-Language"]).toBe("en-US,en");
    expect(seenPayloads[0]?.reasoning_effort).toBe("low");
    expect(seenPayloads[0]?.thinking).toBeUndefined();
    expect(zaiRes.usage).toEqual({
      promptTokens: 1800,
      cachedTokens: 1400,
      completionTokens: 240,
    });
    expect(zaiRes.parsed).toEqual({ headline: 'Grounded in {Baghdad} "paper" stalls' });

    let billingCalls = 0;
    await expect(
      completeJsonObject({
        modelSpec: "zai/glm-5.3-flash",
        systemPrompt: "sys",
        userPrompt: "usr",
        apiKey: "sk-test-zai",
        retries: 3,
        retryDelayMs: 0,
        fetchImpl: async () => {
          billingCalls += 1;
          return new Response(JSON.stringify({ error: { code: "1113", message: "No balance" } }), {
            status: 429,
          });
        },
      }),
    ).rejects.toThrow("1113");
    expect(billingCalls).toBe(1);

    const seenOrHeaders: Array<HeadersInit | undefined> = [];
    const orRes = await completeJsonObject({
      modelSpec: "openrouter/google/gemini-2.5-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-or",
      fetchImpl: async (_url, init) => {
        seenOrHeaders.push(init?.headers);
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        expect(body.reasoning).toEqual({ effort: "low" });
        return new Response(
          JSON.stringify({ choices: [{ message: { content: 'Prefix {"ok": true} suffix' } }] }),
          { status: 200 },
        );
      },
    });
    expect((seenOrHeaders[0] as Record<string, string>)?.["X-Title"]).toBe("Palimpsest");
    expect(orRes.parsed).toEqual({ ok: true });

    const openaiRes = await completeJsonObject({
      modelSpec: "openai/gpt-6-luna",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-openai",
      maxTokens: 1200,
      reasoningEffort: "low",
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        expect(body.model).toBe("gpt-6-luna");
        expect(body.max_completion_tokens).toBe(1200);
        expect(body.reasoning_effort).toBe("low");
        expect(body.response_format).toEqual({ type: "json_object" });
        expect(body.temperature).toBeUndefined();
        expect(body.max_tokens).toBeUndefined();
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"luna": true}' } }] }),
          { status: 200 },
        );
      },
    });
    expect(openaiRes.parsed).toEqual({ luna: true });

    const nemotronRes = await completeJsonObject({
      modelSpec: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nvidia",
      reasoningEffort: "medium",
      fetchImpl: async (url, init) => {
        expect(url).toBe("https://integrate.api.nvidia.com/v1/chat/completions");
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        expect(body.model).toBe("nvidia/nemotron-3.5-super-vl-120b-a12b");
        expect(body.response_format).toEqual({ type: "json_object" });
        expect(body.chat_template_kwargs).toEqual({ enable_thinking: false });
        expect(body.reasoning_effort).toBeUndefined();
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"nim": "nemotron"}' } }] }),
          { status: 200 },
        );
      },
    });
    expect(nemotronRes.parsed).toEqual({ nim: "nemotron" });

    let nvidia429Calls = 0;
    const minimaxRes = await completeJsonObject({
      modelSpec: "nvidia/minimaxai/minimax-m3.1-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nvidia",
      reasoningEffort: "medium",
      retryDelayMs: 0,
      fetchImpl: async (_url, init) => {
        nvidia429Calls += 1;
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        expect(body.model).toBe("minimaxai/minimax-m3.1-flash");
        expect(body.response_format).toEqual({ type: "json_object" });
        expect(body.reasoning_effort).toBe("low");
        expect(body.chat_template_kwargs).toBeUndefined();
        if (nvidia429Calls === 1) {
          return new Response("too many requests", {
            status: 429,
            headers: { "Retry-After": "0" },
          });
        }
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"nim": "minimax"}' } }] }),
          { status: 200 },
        );
      },
    });
    expect(nvidia429Calls).toBe(2);
    expect(minimaxRes.parsed).toEqual({ nim: "minimax" });

    await expect(
      completeJsonObject({
        modelSpec: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        systemPrompt: "sys",
        userPrompt: "usr",
        apiKey: "sk-test-nvidia",
        timeoutMs: 250,
        retries: 0,
        fetchImpl: async () => {
          const err = new Error("signal timed out");
          err.name = "TimeoutError";
          throw err;
        },
      }),
    ).rejects.toThrow(
      "LLM request timed out after 250ms for nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
    );

    let authErr = "";
    try {
      await completeJsonObject({
        modelSpec: "zai/glm-5.3-flash",
        systemPrompt: "sys",
        userPrompt: "usr",
        apiKey: "super-secret-xyz",
        retries: 2,
        retryDelayMs: 0,
        fetchImpl: async () =>
          new Response("Invalid header Bearer super-secret-xyz and key super-secret-xyz", {
            status: 401,
          }),
      });
    } catch (error) {
      authErr = error instanceof Error ? error.message : String(error);
    }
    expect(authErr).toContain("HTTP 401");
    expect(authErr).toContain("[REDACTED]");
    expect(authErr).not.toContain("super-secret-xyz");

    const subqRes = await completeJsonObject({
      modelSpec: "subq/subq-savant-1.4",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-proj-fakekey123",
      reasoningEffort: "medium",
      fetchImpl: async (url, init) => {
        expect(url).toBe("https://api.subq.ai/v1/chat/completions");
        const headers = init?.headers as Record<string, string>;
        expect(headers.Authorization).toBe("Bearer sk-proj-fakekey123");
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        expect(body.model).toBe("subq-savant-1.4");
        expect(body.reasoning_effort).toBe("low");
        expect(body.temperature).toBeUndefined();
        expect(body.stream).toBe(true);
        expect(body.max_tokens).toBe(32_000);
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"subq": true}' } }] }),
          { status: 200 },
        );
      },
    });
    expect(subqRes.parsed).toEqual({ subq: true });
    expect(redactSecret("bad sk-proj-secretABC123 token")).toBe("bad [REDACTED] token");
    expect(redactSecret("bad LLM_12345_abcXYZ-9 token")).toBe("bad [REDACTED] token");

    const metaRes = await completeJsonObject({
      modelSpec: "meta/muse-ember-1.1",
      systemPrompt: "sys",
      userPrompt: "describe image",
      imageUrls: [{ url: "data:image/png;base64,AAAA", detail: "high" }],
      apiKey: "LLM_fake_key_123",
      reasoningEffort: "low",
      fetchImpl: async (url, init) => {
        expect(url).toBe("https://api.meta.ai/v1/chat/completions");
        const headers = init?.headers as Record<string, string>;
        expect(headers.Authorization).toBe("Bearer LLM_fake_key_123");
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        expect(body.model).toBe("muse-ember-1.1");
        expect(body.reasoning_effort).toBe("low");
        expect(body.stream).toBe(true);
        expect(body.max_tokens).toBe(32_000);
        const msgs = body.messages as Array<{ role: string; content: unknown }>;
        expect(Array.isArray(msgs[1]?.content)).toBe(true);
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"ember": true}' } }] }),
          { status: 200 },
        );
      },
    });
    expect(metaRes.parsed).toEqual({ ember: true });

    let emptySseAttempts = 0;
    const sseRetryRes = await completeJsonObject({
      modelSpec: "subq/subq-savant-1.4",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-proj-fakekey123",
      retries: 1,
      retryDelayMs: 0,
      fetchImpl: async () => {
        emptySseAttempts += 1;
        const body =
          emptySseAttempts === 1
            ? 'data: {"choices":[{"delta":{"reasoning_content":"thinking"}}]}\n\ndata: [DONE]\n\n'
            : 'data: {"choices":[{"delta":{"content":"{\\"retried\\":true}"}}]}\n\ndata: [DONE]\n\n';
        return new Response(body, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        });
      },
    });
    expect(emptySseAttempts).toBe(2);
    expect(sseRetryRes.parsed).toEqual({ retried: true });
  });

  it("executes opencode-go models via opencode NDJSON CLI, strips Parsoid data-mw HTML, parses Wikisource, and extracts relational Wikidata QIDs", async () => {
    let seenArgs: readonly string[] = [];
    const cliRes = await completeJsonObject({
      modelSpec: "opencode-go/deepseek-v4.1-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      cliRunner: async (args) => {
        seenArgs = args;
        return [
          JSON.stringify({ type: "step_start" }),
          JSON.stringify({ type: "text", part: { text: '```json\n{"headline":"Cyrus"}\n```' } }),
          JSON.stringify({ type: "step_finish" }),
        ].join("\n");
      },
    });
    expect(seenArgs).toEqual([
      "run",
      "--format",
      "json",
      "--archived",
      "-m",
      "opencode-go/deepseek-v4.1-flash",
    ]);
    expect(cliRes.modelSpec).toBe("opencode-go/deepseek-v4.1-flash");
    expect(cliRes.parsed).toEqual({ headline: "Cyrus" });

    const parsoidBundle = new TextEncoder().encode(
      JSON.stringify({
        title: "House_of_Wisdom",
        revision: 42,
        html: [
          '<section data-mw-section-id="0">',
          '<p>The <span data-mw=\'{"attribs":[[{"html":"<span>reigned</span>"}]]}\'>830 CE</span> Abbasid academy in Baghdad translated Greek, Sanskrit, and Syriac science into Arabic.</p>',
          "</section>",
          '<section data-mw-section-id="1"><h2>History</h2>',
          "<p>Under al-Ma'mun, Banu Musa and Hunayn ibn Ishaq directed systematic translation teams working across astronomical, medical, and mathematical manuscripts.</p>",
          "</section>",
          '<section data-mw-section-id="2"><h2>Notes and references</h2>',
          "<p>Footnotes and archival citations that must not be extracted into deep synthesis body sections.</p>",
          "</section>",
        ].join(""),
      }),
    );
    const wp = parseWikipediaBundle(parsoidBundle, "en");
    expect(wp.leadSummary).toContain("830 CE");
    expect(wp.leadSummary).not.toContain("</span>");
    expect(wp.leadSummary).not.toContain('"}]}}');
    expect(wp.sections.map((s) => s.heading)).toEqual(["History"]);

    const wsBundle = new TextEncoder().encode(
      JSON.stringify({
        title: "Cyrus_cylinder",
        revid: 77,
        html: [
          '<div class="ws-noexport">Header template boilerplate that should be excluded completely.</div>',
          "<p>This introductory editorial note mentions excavations in ancient Babylon in 1879 without naming the Persian ruler.</p>",
          "<p>I am Cyrus, king of the world, great king, mighty king, king of Babylon, king of Sumer and Akkad, who entered Babylon in peace.</p>",
        ].join(""),
      }),
    );
    const ws = parseWikisourceBundle(wsBundle, "Sumer and Akkad");
    expect(ws.paragraphs).toHaveLength(2);
    expect(ws.excerpt).toContain("Cyrus, king of the world");
    expect(ws.excerpt).not.toContain("Header template");

    const itemRefClaim = (qid: string) => [
      {
        rank: "normal",
        mainsnak: {
          snaktype: "value",
          datatype: "wikibase-item",
          datavalue: { type: "wikibase-entityid", value: { "entity-type": "item", id: qid } },
        },
      },
    ];
    const relSummary = summarizeWikidataEntity(
      parseWikidataEntity(
        new TextEncoder().encode(
          JSON.stringify({
            id: "Q12548",
            lastrevid: 500,
            labels: { en: { value: "Abbasid Caliphate" } },
            sitelinks: { enwikisource: { title: "Cyrus cylinder" } },
            claims: {
              P36: itemRefClaim("Q1530"),
              P1365: itemRefClaim("Q12536"),
              P1366: itemRefClaim("Q12544"),
            },
          }),
        ),
      ),
    );
    expect(relSummary.capitalQids).toEqual(["Q1530"]);
    expect(relSummary.replacesQids).toEqual(["Q12536"]);
    expect(relSummary.replacedByQids).toEqual(["Q12544"]);
    expect(relSummary.wikisourceTitle).toBe("Cyrus cylinder");
  });

  it("strips IPA/Wikiquote noise preserving body section offsets, protects abbreviations, rejects WS prefaces, and auto-promotes rich entities", async () => {
    const noisyWp = new TextEncoder().encode(
      JSON.stringify({
        title: "Baghdad",
        latest: { id: 88 },
        html: [
          '<section data-mw-section-id="0">',
          '<div class="quotebox"><blockquote>"City of Peace" (more on Wikiquote)</blockquote></div>',
          '<p><span class="ext-phonos">ⓘ</span> Baghdad (<span class="IPA">/ˈbæɡdæd/</span>; Arabic: <span class="IPA">/baɣˈdaːd/</span>) served as the Abbasid capital on the Tigris.</p>',
          "</section>",
          '<section data-mw-section-id="1"><h2>Golden Age</h2>',
          '<p>Scholars from <span class="IPA">/xʊrɑːˈsɑːn/</span> <a rel="mw:WikiLink" href="./Samarkand">Samarkand</a> and <a rel="mw:WikiLink" href="./Cairo">Cairo</a> gathered in its libraries.</p>',
          "</section>",
        ].join(""),
      }),
    );
    const parsedWp = parseWikipediaBundle(noisyWp, "en");
    expect(parsedWp.leadSummary).not.toContain("ⓘ");
    expect(parsedWp.leadSummary).not.toContain("Wikiquote");
    expect(parsedWp.leadSummary).not.toContain("/ˈbæɡdæd/");
    const sec0 = parsedWp.sections[0]!;
    const p0 = sec0.paragraphs[0]!;
    const links0 = sec0.paragraphLinks?.[0] ?? [];
    expect(links0.map((l) => p0.slice(l.start, l.end))).toEqual(["Samarkand", "Cairo"]);

    const abbrevSample =
      "Cyrus (c. 600 B.C. – 530 B.C.) entered Babylon near St. Andrew gate. His cylinder proclaimed tolerance.";
    expect(trimCleanSentences(abbrevSample, 76)).toBe(
      "Cyrus (c. 600 B.C. – 530 B.C.) entered Babylon near St. Andrew gate.",
    );
    expect(
      trimCleanSentences("A long clause with trade, commerce, and tribute across rivers", 30),
    ).toBe("A long clause with trade…");

    const prefaceWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Decameron_Day1",
        revid: 91,
        html: [
          "<p>This translation was made by J. M. Rigg from the critical Italian edition of 1903.</p>",
          "<p>In Florence, c. 1348, the mortality spared neither street nor palace, and magistrates posted watchmen at every gate. Citizens recorded the toll.</p>",
        ].join(""),
      }),
    );
    const parsedWs = parseWikisourceBundle(prefaceWs);
    expect(parsedWs.excerpt).toContain("In Florence, c. 1348");
    expect(parsedWs.excerpt).not.toContain("J. M. Rigg");
    expect(parsedWs.excerpt).toMatch(/[.!?]$/);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-promote-"));
    try {
      const vault = new Vault(dir);
      const qidBytes = new TextEncoder().encode(
        JSON.stringify({
          id: "Q999001",
          lastrevid: 101,
          labels: { en: { value: "Al-Jahiz" }, ar: { value: "الجاحظ" } },
          descriptions: { en: { value: "9th-century Arab prose writer" } },
          sitelinks: {
            enwiki: { title: "Al-Jahiz" },
            zhwiki: { title: "Al-Jahiz Zh" },
            arwiki: { title: "الجاحظ" },
          },
          claims: {
            P31: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "wikibase-item",
                  datavalue: {
                    type: "wikibase-entityid",
                    value: { "entity-type": "item", id: "Q5" },
                  },
                },
              },
            ],
            P276: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "wikibase-item",
                  datavalue: {
                    type: "wikibase-entityid",
                    value: { "entity-type": "item", id: "Q1530" },
                  },
                },
              },
            ],
          },
        }),
      );
      await vault.put(
        {
          source: "wikidata",
          key: "Q999001",
          revision: "101",
          retrieved: "2026-11-20",
          licence: "CC0",
        },
        qidBytes,
      );
      await vault.put(
        {
          source: "wikidata",
          key: "Q1530",
          revision: "102",
          retrieved: "2026-11-20",
          licence: "CC0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            id: "Q1530",
            lastrevid: 102,
            labels: { en: { value: "Baghdad" } },
            sitelinks: { enwiki: { title: "Baghdad" } },
            claims: {},
          }),
        ),
      );
      await vault.put(
        {
          source: "wikipedia",
          key: "en:Al-Jahiz",
          revision: "1",
          retrieved: "2026-11-20",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "Al-Jahiz",
            latest: { id: 1 },
            html: [
              '<section data-mw-section-id="0"><p>Al-Jahiz was an Abbasid prose stylist in Basra and Baghdad who wrote natural history.</p></section>',
              '<section data-mw-section-id="1"><h2>Legacy</h2><p>In <a rel="mw:WikiLink" href="./Baghdad">Baghdad</a> he composed the Book of Animals examining adaptation and environment across species.</p></section>',
            ].join(""),
          }),
        ),
      );
      await vault.put(
        {
          source: "wikipedia",
          key: "zh:Al-Jahiz Zh",
          revision: "1",
          retrieved: "2026-11-20",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "Al-Jahiz Zh",
            latest: { id: 1 },
            html: '<section data-mw-section-id="0"><p>868年</p></section>',
          }),
        ),
      );
      await vault.put(
        {
          source: "wikipedia",
          key: "ar:الجاحظ",
          revision: "1",
          retrieved: "2026-11-20",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "الجاحظ",
            latest: { id: 1 },
            html: '<section data-mw-section-id="0"><p>أبو عثمان عمرو بن بحر الجاحظ من كبار أئمة الأدب في العصر العباسي في البصرة وبغداد.</p></section>',
          }),
        ),
      );
      // Two people the harvest added: one has a live page, the other is new.
      for (const [qid, title] of [
        ["Q9546", "Al-Ghazali"],
        ["Q999004", "Newcomer"],
      ] as const) {
        const pin = { revision: "1", retrieved: "2026-12-13" };
        const claim = (value: unknown, type: string, datatype: string) => [
          { rank: "normal", mainsnak: { snaktype: "value", datatype, datavalue: { type, value } } },
        ];
        await vault.put(
          { ...pin, source: "wikidata", key: qid, licence: "CC0" },
          new TextEncoder().encode(
            JSON.stringify({
              id: qid,
              lastrevid: 1,
              labels: { en: { value: title } },
              descriptions: { en: { value: "11th-century Persian theologian" } },
              sitelinks: { enwiki: { title } },
              claims: {
                P31: claim(
                  { "entity-type": "item", id: "Q5" },
                  "wikibase-entityid",
                  "wikibase-item",
                ),
                P569: claim(
                  {
                    time: "+1058-00-00T00:00:00Z",
                    precision: 9,
                    calendarmodel: "http://www.wikidata.org/entity/Q1985786",
                  },
                  "time",
                  "time",
                ),
              },
            }),
          ),
        );
        const lead = `${title} was a theologian, jurist and philosopher who taught in Baghdad and wrote on the limits of philosophy, the sciences of religion and the inner life of the believer.`;
        await vault.put(
          { ...pin, source: "wikipedia", key: `en:${title}`, licence: "CC-BY-SA-4.0" },
          new TextEncoder().encode(
            JSON.stringify({
              title,
              latest: { id: 1 },
              html: `<section data-mw-section-id="0"><p>${lead}</p></section>`,
            }),
          ),
        );
      }
      await vault.ensureSitelinkIndex(extractSitelinksFast);

      const sampleDossier = DossierSchema.parse({
        schemaVersion: 1,
        slug: "test-baghdad-830",
        kind: "place",
        title: "Test Baghdad",
        subtitle: "Translation movement",
        eraLabel: "830 CE",
        focalYear: 830,
        yearSpan: [813, 861],
        region: "west-asia-north-africa",
        coords: [44.366, 33.315],
        zoom: 5,
        historianIntro: {
          headline: "Abbasid translators synthesized Greek and Sanskrit texts in Baghdad.",
          paragraphs: [
            "Scholars including Al-Jahiz debated natural history and translation methods in 9th-century Baghdad.",
            "Papermakers along the Tigris lowered the cost of copying scholarly manuscripts.",
          ],
          watchFor: [
            "Notice cross-tradition manuscripts circulating along the Tigris.",
            "Track Arabic translations bridging Greek and Sanskrit works.",
          ],
          citations: ["s1"],
        },
        connections: [],
        dynastyTree: [],
        contemporaries: [],
        voices: [],
        entities: [
          {
            id: "al-jahiz-card",
            facet: "craft",
            name: "Al-Jahiz",
            qid: "Q999001",
            kind: "person",
            subtitle: "Abbasid prose master",
            dateLabel: "c. 776 – 868 CE",
            region: "west-asia-north-africa",
            shortBlurb: "Abbasid prose master and naturalist.",
            longBlurb:
              "Al-Jahiz composed works on zoology, rhetoric, and human geography in Basra and Baghdad.",
            citations: ["s1"],
          },
        ],
        relatedCards: [],
        sources: [
          {
            id: "s1",
            source: "wikipedia",
            title: "Baghdad",
            url: "https://en.wikipedia.org/wiki/Baghdad",
            license: "CC-BY-SA-4.0",
            retrieved: "2026-11-20",
          },
        ],
      });

      const { entities } = await harvestGraphIntoDossiers(vault, [sampleDossier]);
      const promoted = entities.find((e) => e.slug === "al-jahiz");
      expect(promoted).toBeDefined();
      expect(promoted?.sections?.length).toBeGreaterThanOrEqual(1);
      expect(promoted?.sections?.[0]?.facet).toBe("craft");
      expect(promoted?.relations?.some((r) => r.label === "Location")).toBe(true);
      expect(promoted?.multilingual.map((m) => m.langLabel)).toEqual(["العربية"]);
      expect(promoted?.multilingual.every((m) => m.summary.length >= 40)).toBe(true);
      // With no room left under the total, the live page stays at its address and the newcomer waits.
      const full = await harvestGraphIntoDossiers(vault, [sampleDossier], {
        targetTotalEntities: 0,
      });
      const slugs = full.entities.map((e) => e.slug);
      expect(slugs).toContain("al-ghazali");
      expect(slugs).not.toContain("newcomer");
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("extracts >8 wiki sections, extended wikidata attributes, and clean wikiquote excerpts", () => {
    const sectionsHtml = Array.from(
      { length: 12 },
      (_, i) =>
        `<section data-mw-section-id="${i + 1}"><h2>Topic ${i + 1}</h2><p>Historical section ${i + 1} describing metallurgy, astronomical calendars, and archival exchange across port cities.</p></section>`,
    ).join("");
    const wp = parseWikipediaBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Sample_City",
          latest: { id: 99 },
          html: `<section data-mw-section-id="0"><p>Sample City linked maritime workshops across continents.</p></section>${sectionsHtml}`,
        }),
      ),
      "en",
    );
    expect(wp.sections.length).toBeGreaterThan(8);

    const claim = (qid: string) => [
      {
        rank: "normal",
        mainsnak: {
          snaktype: "value",
          datatype: "wikibase-item",
          datavalue: { type: "wikibase-entityid", value: { "entity-type": "item", id: qid } },
        },
      },
    ];
    const wd = summarizeWikidataEntity(
      parseWikidataEntity(
        new TextEncoder().encode(
          JSON.stringify({
            id: "Q999002",
            lastrevid: 12,
            labels: {
              en: { value: "Hypatia" },
              fr: { value: "Hypatie" },
              ko: { value: "히파티아" },
            },
            claims: {
              P21: claim("Q6581072"),
              P101: claim("Q333"),
              P186: claim("Q11427"),
            },
          }),
        ),
      ),
    );
    expect(wd.genderQids).toEqual(["Q6581072"]);
    expect(wd.fieldOfWorkQids).toEqual(["Q333"]);
    expect(wd.materialQids).toEqual(["Q11427"]);
    expect(wd.nativeLabels).toEqual({ fr: "Hypatie", ko: "히파티아" });

    const wq = parseWikiquoteBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Hypatia",
          revid: 42,
          html: [
            "<h2>Quotes</h2>",
            "<ul><li>Reserve your right to think, for even to think wrongly is better than not to think at all.<ul><li>Attributed in later biographical traditions and philosophical commentary.</li></ul></li>",
            "<li>Quoted in Synesius Letters XI without verification.</li></ul>",
            "<h2>Quotes about Hypatia</h2>",
            "<ul><li>Third-party commentary about Hypatia that must be skipped entirely by the parser.</li></ul>",
          ].join(""),
        }),
      ),
    );
    expect(wq.quotes).toEqual([
      "Reserve your right to think, for even to think wrongly is better than not to think at all.",
    ]);

    const clioZip = zipSync({
      "cliopatria_polities_only.geojson": new TextEncoder().encode(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {
                Type: "POLITY",
                Name: "Sumerian City-States",
                FromYear: -2900,
                ToYear: -2334,
                Area: 50000,
                Wikidata: "Q35355",
                Wikipedia: "History of Sumer",
                SeshatID: "SumCity",
              },
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [44.5, 30.8],
                    [46.5, 30.8],
                    [46.5, 32.2],
                    [44.5, 32.2],
                    [44.5, 30.8],
                  ],
                ],
              },
            },
          ],
        }),
      ),
    });
    const clio = compileCliopatriaStratigraphy(clioZip);
    expect(clio.polities[0]?.wikipediaTitle).toBe("Sumer");
    expect(clio.polities[0]?.seshatId).toBe("SumCity");
  });

  it("verifies enrichment pass provenance, prose hygiene, and Vault tamper detection", async () => {
    const validRecord = EnrichmentPassRecordSchema.parse({
      schemaVersion: 1,
      targetKind: EnrichmentTargetKindSchema.parse("polity"),
      slug: "maurya-empire",
      passId: "lens.society",
      domain: EnrichmentDomainSchema.parse("society"),
      promptVersion: "society-v1.0",
      model: "zai/glm-5.3-flash",
      synthesizedAt: "2026-11-22T14:00:00.000Z",
      evidenceSha256: "d".repeat(64),
      evidenceTier: EvidenceTierSchema.parse("rich"),
      citations: ["cliopatria", "wp-maurya-empire"],
      payload: {
        laborSummary:
          "Bonded cultivators and village tax boards sustained Magadhan garrison roads.",
      },
    });
    const allowed = new Set(["cliopatria", "wp-maurya-empire"]);
    expect(verifyEnrichmentPassRecord(validRecord, allowed)).toEqual({ ok: true });

    const badCitation = { ...validRecord, citations: ["invented-source"] };
    expect(verifyEnrichmentPassRecord(badCitation, allowed).ok).toBe(false);

    const badProse = {
      ...validRecord,
      payload: { laborSummary: "It was a rich tapestry of Magadhan governance." },
    };
    expect(verifyEnrichmentPassRecord(badProse, allowed).ok).toBe(false);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-enrich-vault-"));
    try {
      const vault = new Vault(dir);
      const sha = await vault.putEnrichmentPass(validRecord);
      expect(await vault.getEnrichmentPass("polity", "maurya-empire", "lens.society")).toEqual(
        validRecord,
      );
      expect(vault.getEnrichmentCounts().passes).toEqual([
        { passId: "lens.society", targetKind: "polity", promptVersion: "society-v1.0", count: 1 },
      ]);
      writeFileSync(join(dir, "objects", sha.slice(0, 2), sha), "corrupted");
      await expect(
        vault.getEnrichmentPass("polity", "maurya-empire", "lens.society"),
      ).rejects.toThrow("vault corruption");
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects meta-prompt leaks and canned contrasts, validates place.core slugs, model pools, and speculative links", async () => {
    for (const phrase of [
      "The evidence packet notes grain quotas in Upper Egypt.",
      "Dates remain sparse in the packet for this dynasty.",
      "The nearby archive confirms three silver mints operated.",
      "A 1520 shipwreck provides physical evidence of Gulf trade.",
      "Merchants gained tax relief, while cultivators bore the cost.",
      "Patan was not merely a fort, nor was it a rich tapestry.",
      "It was not only a port, and Wikipedia states it held forty kilns.",
    ]) {
      const errs: string[] = [];
      checkProseStringsHygiene([phrase], errs);
      expect(errs.length).toBeGreaterThan(0);
    }

    expect(resolveCityWikiTitle("Patan", "India")).toBe("Patan, Gujarat");
    expect(resolveCityWikiTitle("Rabba", "Nigeria")).toBe("");

    const disambigDir = mkdtempSync(join(tmpdir(), "palimpsest-disambig-"));
    try {
      const disambigVault = new Vault(disambigDir);
      await disambigVault.put(
        {
          source: "wikipedia",
          key: "en:Patan",
          revision: "1",
          retrieved: "2026-11-26",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "Patan",
            latest: { id: 1 },
            html: '<section data-mw-section-id="0"><p>Patan may refer to:</p></section><div id="disambigbox"></div>',
          }),
        ),
      );
      expect(await resolveCleanWikiArticle(disambigVault, "Patan")).toBeUndefined();
      disambigVault.close();
    } finally {
      rmSync(disambigDir, { recursive: true, force: true });
    }

    const cleanErrs: string[] = [];
    checkProseStringsHygiene(
      ["Silver dirhams struck in Basra circulated as far north as Novgorod hoards."],
      cleanErrs,
    );
    expect(cleanErrs).toEqual([]);

    expect(cityToPlaceSlug("Córdoba", "Spain")).toBe("cordoba-spain");
    expect(cityToPlaceSlug("Xi'an", "China")).toBe("xi-an-china");

    const ikosoCoords: [number, number] = [3.383, 8.667];
    expect(formatPlaceCoordinates(ikosoCoords)).toContain("8.67°N, 3.38°E");
    expect(formatPlaceCoordinates(ikosoCoords)).not.toContain("(3.38, 8.67)");
    const ikosoPrompt = formatPlacePrompt({
      seed: {
        slug: "ikoso-guinea",
        city: {
          name: "Ikoso",
          country: "Guinea",
          coords: ikosoCoords,
          samples: [
            [1510, 60_000],
            [1850, 40_000],
          ],
        },
        region: "africa",
        wikiCandidate: "Ikoso",
        firstYear: 1510,
        lastYear: 1850,
        peakYear: 1510,
        peakPop: 60_000,
      },
      wp: undefined,
      strata: ["British Africa (1900–1960 CE)", "Federal Republic of Nigeria (1961–2024 CE)"],
      allowedSourceIds: new Set(["chandler", "cliopatria"]),
      evidenceTier: "sparse",
      evidenceSha256: "test",
    });
    expect(ikosoPrompt).toContain("Coordinates: 8.67°N, 3.38°E");
    expect(ikosoPrompt).not.toContain("(3.38, 8.67)");
    expect(ikosoPrompt).toContain("Sparse-city rule:");

    const upgradeSchema = buildPlaceUpgradeSchema("sparse", 1, ikosoCoords);
    const makeIkosoPayload = (coordText: string) => ({
      blurb: `On the inland savanna plains at ${coordText}, Ikoso held 60,000 inhabitants in 1510 CE before falling to 40,000 in 1850 CE across shifting regional rule.`,
      overview: [
        `Situated on the inland plains of western Nigeria near ${coordText}, Ikoso enters the Chandler urban curve at 60,000 inhabitants in 1510 CE and drops to 40,000 inhabitants by 1850 CE, marking a sharp contraction in settlement population across the early modern era and colonial transition.`,
        "From 1900 to 1960 CE, Ikoso lay under British Africa colonial administration and taxation before entering the Federal Republic of Nigeria in 1961 CE, sustaining local trade across three centuries of shifting sovereignty without relying on maritime commerce or coastal ports.",
      ],
      signatureDetail:
        "Chandler records 60,000 residents in 1510 CE declining to 40,000 by 1850 CE before British Africa and Nigerian rule.",
      citations: ["chandler", "cliopatria"],
    });
    const swappedRes = upgradeSchema.safeParse(makeIkosoPayload("3.38°N, 8.67°E"));
    expect(swappedRes.success).toBe(false);
    if (!swappedRes.success) {
      expect(swappedRes.error.issues.map((i) => i.message).join(" ")).toContain(
        "Swapped latitude/longitude coordinates",
      );
    }
    expect(upgradeSchema.safeParse(makeIkosoPayload("8.67°N, 3.38°E")).success).toBe(true);
    expect(findSwappedCoordinateError("Located near 8.67°N, 8.67°W.", [-8.67, 8.67])).toBeNull();

    expect(
      PlaceCorePayloadSchema.safeParse({
        blurb: "Caravan terminus at the edge of the Taklamakan whose looms wove tax silk.",
        overview: [
          "Caravans from Chang'an changed camels here before climbing the Pamir passes toward Samarkand and Merv.",
        ],
      }).success,
    ).toBe(true);
    expect(
      PlaceCorePayloadSchema.safeParse({
        blurb: "Too short.",
        overview: [
          "Caravans from Chang'an changed camels here before climbing the Pamir passes toward Samarkand.",
        ],
      }).success,
    ).toBe(false);
    expect(
      PlaceCorePayloadSchema.safeParse({
        blurb: "x".repeat(285),
        overview: [
          "Caravans from Chang'an changed camels here before climbing the Pamir passes toward Samarkand.",
        ],
      }).success,
    ).toBe(false);

    const links = extractWikiRabbitHoles(
      {
        lang: "en",
        title: "Baghdad",
        revision: 1,
        url: "https://en.wikipedia.org/wiki/Baghdad",
        leadSummary: "Baghdad summary.",
        leadParagraphs: [
          {
            text: "Links",
            links: [
              { text: "1526", targetTitle: "1526", start: 0, end: 4 },
              { text: "9th century", targetTitle: "9th_century", start: 5, end: 16 },
              { text: "Category:Cities", targetTitle: "Category:Cities", start: 17, end: 32 },
              { text: "Baghdad", targetTitle: "Baghdad", start: 33, end: 40 },
              { text: "Samarkand", targetTitle: "Samarkand", start: 41, end: 50 },
              {
                text: "rag paper",
                targetTitle: "History_of_paper#Islamic_world",
                start: 51,
                end: 60,
              },
              { text: "House of Wisdom", targetTitle: "House_of_Wisdom", start: 61, end: 76 },
            ],
          },
        ],
        sections: [
          {
            heading: "Trade",
            paragraphs: ["Coinage"],
            paragraphLinks: [[{ text: "silver dirham", targetTitle: "Dirham", start: 0, end: 13 }]],
          },
        ],
      },
      { excludeLabels: ["House of Wisdom"], maxLinks: 2 },
    );
    expect(links).toEqual([
      { label: "Samarkand", url: "https://en.wikipedia.org/wiki/Samarkand" },
      { label: "rag paper", url: "https://en.wikipedia.org/wiki/History_of_paper" },
    ]);

    const baseV5 = SynthesisOverlaySchema.parse({
      schemaVersion: 1,
      slug: "baghdad-house-of-wisdom-830",
      model: "openai/gpt-6-luna",
      synthesizedAt: "2026-11-23T02:00:00.000Z",
      evidenceSha256: "d".repeat(64),
      promptVersion: "v5.0",
      historianIntro: {
        headline:
          "How cheap linen paper turned Baghdad book stalls into a meeting place for Indian math and Greek medicine",
        paragraphs: [
          "Walk through Suq al-Warraqin in 830 CE and coin changers weigh silver dirhams beside stitched paper quires.",
          "Salaried physicians and astronomers compared Sanskrit tables against Syriac and Greek handbooks inside court clinics.",
        ],
        watchFor: [
          "Watch how rag recyclers supplied raw fiber before printing presses existed.",
          "Trace decimal arithmetic moving from Sanskrit books into Arabic ledgers.",
        ],
        citations: ["wpBaghdad"],
      },
      causalChain: [
        {
          step: 1,
          discipline: "matter-tech",
          title: "Rag paper cuts the cost of copying books",
          detail:
            "Chancery clerks needed duplicate tax rolls cheaper than calfskin parchment, so Baghdad workshops adopted starch-sized rag sheets.",
          citations: ["wpBaghdad"],
        },
        {
          step: 2,
          discipline: "sky-time",
          title: "Astronomical bureaus adopt Indian decimal tables",
          detail:
            "Court calculators worked with Sanskrit planetary manuals and folded zero-place arithmetic into Arabic zij tables.",
          citations: ["wpBaghdad"],
        },
        {
          step: 3,
          discipline: "language-script",
          title: "Syriac glossaries bridge Greek and Arabic medicine",
          detail:
            "Translators around Hunayn ibn Ishaq collated Syriac and Greek manuscripts before polishing Arabic editions for hospital clinics.",
          citations: ["wpBaghdad"],
        },
      ],
      connectionInsights: [],
      entityBlurbs: [],
    });
    expect(checkDossierV5Prose(baseV5)).toEqual([]);

    const shorthandErrors = checkDossierV5Prose({
      ...baseV5,
      causalChain: [
        {
          step: 1,
          discipline: "matter-tech",
          title: "Shorthand test",
          detail: "Trigger: tax ledgers. Mechanism: cheap rag paper lowered costs.",
          citations: ["wpBaghdad"],
        },
      ],
    });
    expect(shorthandErrors.some((e) => e.includes("shorthand label"))).toBe(true);

    const ticErrors = checkDossierV5Prose({
      ...baseV5,
      historianIntro: {
        ...baseV5.historianIntro,
        paragraphs: [
          "Baghdad's paper market was not merely a bazaar for scholars; it was a revolution in literacy.",
          baseV5.historianIntro.paragraphs[1]!,
        ],
      },
    });
    expect(ticErrors.length).toBeGreaterThan(0);

    const pool = createModelSelector(
      {
        modelPool: [
          "opencode-go/hy4-flash-free",
          "opencode-go/hungerg-free",
          "opencode/deepseek-v4.1-flash-free",
        ],
        fallbackModelSpec: "opencode-go/beam-free",
      },
      "opencode-go/hy4-flash-free",
    );
    expect(pool.isOpencodePool).toBe(true);
    expect(pool.pick()).toEqual({
      modelSpec: "opencode-go/hy4-flash-free",
      fallbackModels: [
        "opencode-go/hungerg-free",
        "opencode/deepseek-v4.1-flash-free",
        "opencode-go/beam-free",
      ],
    });
    expect(pool.pick()).toEqual({
      modelSpec: "opencode-go/hungerg-free",
      fallbackModels: [
        "opencode/deepseek-v4.1-flash-free",
        "opencode-go/hy4-flash-free",
        "opencode-go/beam-free",
      ],
    });
    expect(createModelSelector({}, "zai/glm-5.3-flash").isOpencodePool).toBe(false);

    expect(SPECULATIVE_LINK_RE.test("Caravans likely traded silver with nearby courts.")).toBe(
      true,
    );
    expect(SPECULATIVE_LINK_RE.test("Envoys may have influenced bordering kingdoms.")).toBe(true);
    expect(SPECULATIVE_LINK_RE.test("Polities shared the region during the 9th century.")).toBe(
      true,
    );
    expect(
      SPECULATIVE_LINK_RE.test("Envoys delivered silver tribute to Chang'an under the 751 treaty."),
    ).toBe(false);

    const seenModels: string[] = [];
    const failoverRes = await completeOverlayJson(
      {
        modelSpec: "zai/m1",
        systemPrompt: "sys",
        userPrompt: "usr",
        apiKey: "sk-test-failover",
        retries: 0,
        retryDelayMs: 0,
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(String(init?.body ?? "{}")) as { model?: string };
          seenModels.push(String(body.model));
          if (body.model === "m1") return new Response("rate limited", { status: 429 });
          return new Response(
            JSON.stringify({ choices: [{ message: { content: '{"links":[]}' } }] }),
            { status: 200 },
          );
        },
      },
      "test-polity",
      ["zai/m2", "zai/m3"],
    );
    expect(seenModels).toEqual(["m1", "m2"]);
    expect(failoverRes.modelSpec).toBe("zai/m2");

    expect([
      zxyToTileId(0, 0, 0),
      zxyToTileId(1, 0, 0),
      zxyToTileId(1, 0, 1),
      zxyToTileId(1, 1, 1),
      zxyToTileId(1, 1, 0),
    ]).toEqual([0, 1, 2, 3, 4]);

    const reliefTmp = mkdtempSync(join(tmpdir(), "palimpsest-relief-pack-"));
    try {
      const rDir = join(reliefTmp, "relief");
      const outDir = join(reliefTmp, "out");
      mkdirSync(join(rDir, "0/0"), { recursive: true });
      mkdirSync(join(rDir, "1/0"), { recursive: true });
      mkdirSync(join(rDir, "1/1"), { recursive: true });
      writeFileSync(join(rDir, "0/0/0.webp"), new Uint8Array([1, 2, 3, 4]));
      writeFileSync(join(rDir, "1/0/0.webp"), new Uint8Array([9, 9, 9, 9, 9]));
      writeFileSync(join(rDir, "1/1/1.webp"), new Uint8Array([9, 9, 9, 9, 9]));
      const packed = packReliefDirToPmtiles(rDir, outDir);
      expect(packed.tileCount).toBe(3);
      expect(packed.file).toMatch(/^relief-[0-9a-f]{8}\.pmtiles$/);
      const buf = new Uint8Array(readFileSync(join(outDir, packed.file)));
      const dv = new DataView(buf.buffer);
      expect(new TextDecoder().decode(buf.subarray(0, 7))).toBe("PMTiles");
      expect(buf[7]).toBe(3);
      expect(buf[97]).toBe(2);
      expect(buf[98]).toBe(1);
      expect(buf[99]).toBe(4);
      expect(dv.getBigUint64(72, true)).toBe(3n);
      expect(dv.getBigUint64(88, true)).toBe(2n);
      const rootStart = Number(dv.getBigUint64(8, true));
      const rootLen = Number(dv.getBigUint64(16, true));
      const rootRaw = gunzipSync(buf.subarray(rootStart, rootStart + rootLen));
      expect(rootRaw[0]).toBe(3);
    } finally {
      rmSync(reliefTmp, { recursive: true, force: true });
    }

    const summaryTrailDocs = buildStaticSearchCorpus({
      index: {
        schemaVersion: 1,
        generatedAt: "2026-11-24T00:00:00.000Z",
        stats: {
          politiesCount: 1,
          citiesCount: 0,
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
              id: "ancient",
              file: "tiles/ancient.pmtiles",
              startYear: -3400,
              endYear: 499,
              featureCount: 1,
            },
          ],
        },
        beacons: [],
        globalArcs: [],
        trails: [],
        dossiers: [],
        sources: [],
      },
      trails: [
        {
          slug: "coffee-and-sugar",
          title: "Coffee & Sugar",
          everydayItem: "Morning Coffee",
          hook: "Ethiopian wild coffee met Yemeni ports and Javanese terraces.",
          accentColor: "#B45309",
          lenses: ["routes"],
          yearSpan: [1450, 1850],
          stopCount: 5,
        },
      ],
      entities: [],
      polities: [],
      cities: [],
      languages: [],
      archives: null,
    });
    expect(summaryTrailDocs[0]?.subtitle).toContain("5 stops");

    const validBriefWithAlmanac = PolityBriefSchema.parse({
      schemaVersion: 1,
      id: 1,
      slug: "khmer-empire",
      name: "Khmer Empire",
      from: 800,
      to: 1867,
      peakYear: 1190,
      coords: [103.86, 13.44],
      maxAreaKm2: 1_200_000,
      region: "southeast-asia-oceania",
      depth: "dossier",
      headline: "Hydraulic empire of Angkor built on seasonal reservoirs and temple estates.",
      overview: ["Jayavarman II consolidated Angkorian kingship at Phnom Kulen in 802 CE."],
      turningPoints: [],
      facts: [],
      predecessors: [],
      successors: [],
      rulers: [],
      cities: [],
      languages: [],
      archives: [],
      relatedDossiers: [],
      almanac: {
        rulerProfiles: [
          {
            name: "Jayavarman VII",
            role: "Mahayana Buddhist Sovereign",
            reignStart: 1181,
            reignEnd: 1218,
            reignLabel: "r. 1181–1218 CE",
            portrait:
              "Rebuilt Angkor Thom after the Cham sack, raised Bayon, and funded 102 stone hospitals and rest houses along royal roads.",
            citations: ["cliopatria"],
          },
        ],
        warsAndShocks: [
          {
            year: 1177,
            dateLabel: "1177 CE",
            kind: "siege",
            title: "Cham naval sack of Angkor",
            summary:
              "Cham war fleets sailed up the Tonle Sap River and looted Yasodharapura before Jayavarman VII rallied Khmer forces.",
            outcome: "Triggered the fortified walls of Angkor Thom.",
            citations: ["cliopatria"],
          },
        ],
        achievements: [
          {
            title: "Baray hydraulic network",
            detail:
              "Monumental reservoirs and canals captured monsoon floods to buffer rice harvests and city water supplies across Angkor.",
            citations: ["cliopatria"],
          },
        ],
        disachievements: [
          {
            title: "Temple corvee and succession wars",
            detail:
              "Stone monument campaigns mobilized huge village labor drafts while repeated palace coups fractured provincial loyalty.",
            citations: ["cliopatria"],
          },
        ],
        culturalCuts: [
          {
            domain: "art",
            title: "Mount Meru in stepped sandstone and Bayon reliefs",
            essay:
              "Angkorian sculptors carved dense galleries of river battles, cockfights, markets, and royal processions across Bayon and Angkor Wat, turning cosmic sandstone temple mountains into crowded civic chronicles of daily life and naval power.",
            rabbitHoles: [
              { label: "Bayon", url: "https://en.wikipedia.org/wiki/Bayon" },
              { label: "Angkor Wat", entitySlug: "angkor-wat" },
            ],
            citations: ["cliopatria"],
          },
        ],
        strangeTruths: [
          {
            title: "Walls without battlements",
            detail:
              "Envoy Zhou Daguan observed Angkor Thom's ten-kilometer stone circuit fitted so tightly weeds could not grow, yet lacking parapet battlements.",
            citations: ["cliopatria"],
          },
        ],
      },
      almanacMeta: { model: "opencode-go/hy4-flash-free", promptVersion: "almanac-v1.1" },
      sources: [
        {
          id: "cliopatria",
          source: "cliopatria",
          title: "Cliopatria",
          license: "CC BY 4.0",
        },
      ],
    });
    expect(validBriefWithAlmanac.almanac?.rulerProfiles).toHaveLength(1);
    expect(() =>
      PolityBriefSchema.parse({
        ...validBriefWithAlmanac,
        almanac: {
          ...validBriefWithAlmanac.almanac,
          strangeTruths: [
            {
              title: "Dangling citation check",
              detail:
                "Every nested almanac entry must reject unknown source identifiers fail-closed before build emits JSON.",
              citations: ["missing-source"],
            },
          ],
        },
      }),
    ).toThrow(/Dangling citation/);

    const hostCell = coordsToCell([103.86, 13.44]).cellId;
    const placeDossier = DossierSchema.parse({
      schemaVersion: 1,
      kind: "place",
      slug: "angkor-khmer-1190",
      title: "Angkor Thom (1190 CE)",
      subtitle: "Hydraulic capital",
      eraLabel: "1190 CE",
      focalYear: 1190,
      yearSpan: [1181, 1218],
      region: "southeast-asia-oceania",
      coords: [103.86, 13.44],
      zoom: 5,
      historianIntro: {
        headline: "Hydraulic city at Angkor Thom.",
        paragraphs: [
          "Angkor Thom rebuilt the Khmer capital with five stone gates.",
          "Jayavarman VII expanded roads and hospitals across Cambodia.",
        ],
        watchFor: ["Notice the baray reservoirs.", "Track the stone reliefs."],
        citations: ["cliopatria"],
      },
      connections: [],
      dynastyTree: [],
      contemporaries: [],
      voices: [],
      entities: [],
      relatedCards: [],
      sources: [
        { id: "cliopatria", source: "cliopatria", title: "Cliopatria", license: "CC BY 4.0" },
      ],
    });
    const yearDossier = DossierSchema.parse({ ...placeDossier, kind: "year", slug: "year-1190" });
    const assigned = assignDossierHostPolities(
      [placeDossier, yearDossier],
      new Map([[hostCell, [1, 800, 1867]]]),
      [
        {
          id: 1,
          slug: "khmer-empire",
          name: "Khmer Empire",
          from: 800,
          to: 1867,
          peakYear: 1190,
          coords: [103.86, 13.44],
          maxAreaKm2: 1_200_000,
        },
      ],
    );
    expect(assigned).toBe(1);
    expect(placeDossier.hostPolitySlug).toBe("khmer-empire");
    expect(yearDossier.hostPolitySlug).toBeUndefined();

    expect(
      scrubMetaLeakProse("As the palimpsest records, guild ledgers taxed cotton caravans."),
    ).toBe("Guild ledgers taxed cotton caravans.");
    expect(scrubMetaLeakProse("In palimpsest records that survive, silver flowed south.")).toBe(
      "Silver flowed south.",
    );
    expect(
      scrubMetaLeakProse("Satavahana history is a palimpsest: Greek and Syriac palimpsest leaves."),
    ).toBe("Satavahana history is a palimpsest: Greek and Syriac palimpsest leaves.");
    expect(scrubMetaLeakProse("The source packet lists Manisa; no detail in the packet.")).toBe(
      "The surviving record lists Manisa; no detail in available sources.",
    );

    const selector = createModelSelector(
      {
        modelPool: ["opencode-go/hy4-flash-free", "opencode/mimo-v2.6-flash-free"],
        fallbackModelSpec: "opencode-go/beam-free",
      },
      "zai/glm-5.3-flash",
    );
    expect(selector.isOpencodePool).toBe(true);
    expect(selector.pick()).toEqual({
      modelSpec: "opencode-go/hy4-flash-free",
      fallbackModels: ["opencode/mimo-v2.6-flash-free", "opencode-go/beam-free"],
    });
    expect(selector.pick()).toEqual({
      modelSpec: "opencode/mimo-v2.6-flash-free",
      fallbackModels: ["opencode-go/hy4-flash-free", "opencode-go/beam-free"],
    });

    const dryPool = await synthesizeDossiers(
      new Vault(join(tmpdir(), `palimpsest-dry-${Date.now()}`)),
      [],
      {
        modelPool: ["opencode-go/hy4-flash-free", "opencode/mimo-v2.6-flash-free"],
        fallbackModelSpec: "opencode-go/beam-free",
        dryRun: true,
      },
    );
    expect(dryPool).toEqual({ synthesized: 0, skipped: 0, failed: [] });

    const r2Cell = coordsToCell([105.0, 21.0]).cellId;
    const { hostPolitySlug: _ignoredHost, ...basePlace } = placeDossier;
    const dongSon = DossierSchema.parse({
      ...basePlace,
      slug: "ban-chiang-dong-son-300bce",
      focalYear: -300,
      yearSpan: [-1200, 200],
      coords: [104.2, 20.2],
    });
    const curatedOverride = DossierSchema.parse({
      ...basePlace,
      slug: "curated-host",
      hostPolitySlug: "khmer-empire",
      coords: [10.0, 10.0],
    });
    const hostCount = assignDossierHostPolities(
      [dongSon, curatedOverride],
      new Map([[r2Cell, [2, -256, -207, 3, 1885, 1960]]]),
      [
        {
          id: 1,
          slug: "khmer-empire",
          name: "Khmer Empire",
          from: 800,
          to: 1867,
          peakYear: 1190,
          coords: [103.86, 13.44],
          maxAreaKm2: 1_200_000,
        },
        {
          id: 2,
          slug: "au-lac",
          name: "Au Lac",
          from: -256,
          to: -207,
          peakYear: -230,
          coords: [105.0, 21.0],
          maxAreaKm2: 80_000,
        },
        {
          id: 3,
          slug: "late-colony",
          name: "Late Colony",
          from: 1885,
          to: 1960,
          peakYear: 1920,
          coords: [105.0, 21.0],
          maxAreaKm2: 900_000,
        },
      ],
    );
    expect(hostCount).toBe(2);
    expect(dongSon.hostPolitySlug).toBe("au-lac");
    expect(curatedOverride.hostPolitySlug).toBe("khmer-empire");

    const orkhonCell = coordsToCell([102.84, 47.55]).cellId;
    const orkhonSkip = DossierSchema.parse({
      ...basePlace,
      slug: "orkhon-turkic-steppe-732",
      focalYear: 732,
      yearSpan: [682, 744],
      coords: [102.84, 47.55],
    });
    const skippedCount = assignDossierHostPolities(
      [orkhonSkip],
      new Map([[orkhonCell, [4, 692, 749]]]),
      [
        {
          id: 4,
          slug: "turgesh",
          name: "Türgesh",
          from: 692,
          to: 749,
          peakYear: 720,
          coords: [76.0, 43.0],
          maxAreaKm2: 500_000,
        },
      ],
    );
    expect(skippedCount).toBe(0);
    expect(orkhonSkip.hostPolitySlug).toBeUndefined();

    const fallbackTbl = {
      title: "Fallback Trade Table",
      columns: ["Port", "Bales"],
      rows: [["Surat", "1,200"]],
      sourceBookId: "nonexistent-book",
      citationId: "ak-test",
    };
    expect(
      resolveArchivalTable(
        {
          bookId: "nonexistent-book",
          tableId: "tbl-001",
          title: fallbackTbl.title,
          citationId: fallbackTbl.citationId,
          fallback: fallbackTbl,
        },
        join(tmpdir(), "no-such-archives-dir"),
      ),
    ).toEqual(fallbackTbl);

    const akTemp = mkdtempSync(join(tmpdir(), "palimpsest-ak-tbl-"));
    try {
      const dsDir = join(
        akTemp,
        "akshara_new_portable/akshara_library/collections/test/demo/datasets",
      );
      mkdirSync(dsDir, { recursive: true });
      writeFileSync(
        join(dsDir, "tables_manifest.json"),
        JSON.stringify({
          table_count: 1,
          tables: [
            {
              table_id: "tbl-001",
              caption: "Coal",
              csv_file: "t1.csv",
              printed_folio: "12",
              arithmetic_verified: true,
            },
          ],
        }),
      );
      writeFileSync(
        join(dsDir, "t1.csv"),
        "Item,Column 2,Column 3\nSubA,1892,1901\nBengal,1920,5703\n",
      );
      const customTbl = resolveArchivalTable(
        {
          bookId: "demo",
          tableId: "tbl-001",
          title: "Coal Output",
          citationId: "ak-test",
          columns: ["Province", "1892 (Tons)"],
          skipRows: 1,
          fallback: fallbackTbl,
        },
        akTemp,
      );
      expect(customTbl.columns).toEqual(["Province", "1892 (Tons)"]);
      expect(customTbl.rows).toEqual([["Bengal", "1920"]]);
      expect(customTbl.printedFolio).toBe("12");
    } finally {
      rmSync(akTemp, { recursive: true, force: true });
    }

    const noisyWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Test_Poem_And_Dropcap",
        revid: 99,
        html: [
          "<p>English-language translations of this work include several editions.</p>",
          "<p>The object of the Editors of this series is to present eastern classics.</p>",
          "<p>ALL RIGHTS RESERVED. NO PART OF THIS BOOK MAY BE REPRODUCED ANYWHERE.</p>",
          "<p>earnest desire to continue the work without proper capitalization.</p>",
          '<p><span class="dropinitial"><span class="dropinitial-initial"><img alt="I" src="/x.png"/></span></span>n the morning<br />we sailed<br />eastward across the strait. In the evening we anchored safely.</p>',
        ].join(""),
      }),
    );
    const parsedNoisyWs = parseWikisourceBundle(noisyWs);
    expect(parsedNoisyWs.excerpt).toBe(
      "In the morning we sailed eastward across the strait. In the evening we anchored safely.",
    );

    const poemWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Sappho_Test",
        revid: 100,
        html: [
          "<p>This pamphlet, which was written in 1915, introduces the verse below.</p>",
          '<div class="poem"><p>Elders and officers<br />line the returning road;<br />Wine and soup load the table.</p></div>',
        ].join(""),
      }),
    );
    const parsedPoemWs = parseWikisourceBundle(poemWs);
    expect(parsedPoemWs.excerpt).toBe(
      "Elders and officers line the returning road; Wine and soup load the table.",
    );

    const stubWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Stub_Disambig",
        revid: 101,
        html: "<p>English-language translations of Meditations include many versions.</p><p>..........</p>",
      }),
    );
    expect(parseWikisourceBundle(stubWs).excerpt).toBe("");

    const braceWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Shen_Kuo_Test",
        revid: 102,
        html: [
          "<p>Earlier incomplete clause ending with a trailing comma that should not be selected,</p>",
          "<p>}In calligraphy and painting, soul is more important than form in all enduring works.</p>",
        ].join(""),
      }),
    );
    expect(parseWikisourceBundle(braceWs).excerpt).toMatch(/^In calligraphy/);

    const plTemp = mkdtempSync(join(tmpdir(), "palimpsest-pl-"));
    try {
      const lettersDir = join(plTemp, "library/science/faraday-test/letters");
      mkdirSync(lettersDir, { recursive: true });
      writeFileSync(
        join(lettersDir, "letter-0001-faraday.json"),
        JSON.stringify({
          blocks: [
            {
              type: "body",
              plain_text: "",
              tagged_text:
                "Introductory note<fnref>†</fnref>. By the bye<sup>1</sup> the wire is <sup>1</sup>/<sub>16</sub> inch thick and deflects 5<sup>0</sup> cleanly.",
            },
          ],
        }),
      );
      const extracted = readPaperLanternsLetter(
        plTemp,
        "faraday-test",
        "letter-0001",
        240,
        "By the bye",
      );
      expect(extracted?.excerpt).toBe(
        "By the bye the wire is 1/16 inch thick and deflects 5° cleanly.",
      );
    } finally {
      rmSync(plTemp, { recursive: true, force: true });
    }

    expect(
      trimCleanSentences(
        "I will follow the command of one even more worthy than I. And this lord desired me to write a long account stretching well past the limit here.",
        80,
      ),
    ).toBe("I will follow the command of one even more worthy than I.");

    const nestedPoemWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Wheatley_Test",
        revid: 103,
        html: [
          '<div class="mw-content-ltr"><div class="wst-block-center"><div class="poem">',
          '<div class="wst-center"><p>I.</p></div>',
          'Lo! for this dark terrestrial ball<br /><p>Forsakes his hall<br />A prince of birth!<br /></p>What wonders rise <div style="float:right">5</div><br /><p>At his descent to earth!<br /><br /></p>',
          '<div class="wst-center"><p>II.</p></div>',
          "Can Afric's muse forgetful prove?<br /><p>Or can such friendship fail to move<br />A tender human heart?<br /></p>Immortal Friendship laurel-crown'd<br />The smiling Graces all surround <div style=\"float:right\">10</div><br /><p>With ev'ry heav'nly Art.</p>",
          "</div></div></div>",
        ].join(""),
      }),
    );
    expect(parseWikisourceBundle(nestedPoemWs, { keyword: "Afric's muse" }).excerpt).toBe(
      "Can Afric's muse forgetful prove? Or can such friendship fail to move A tender human heart? Immortal Friendship laurel-crown'd The smiling Graces all surround With ev'ry heav'nly Art.",
    );

    const prefaceAndQuoteWs = new TextEncoder().encode(
      JSON.stringify({
        title: "Curie_Richter_UN_Test",
        revid: 104,
        html: [
          "<p>Compared with the mass of manuscript on painting, few sculpture notes survive.</p>",
          "<p>The discovery of radium gave Madame Curie immediate distinction among scientists worldwide.</p>",
          "<p>Editor's note summarizing the text in third person should be skipped cleanly.</p>",
          '<p>"5. Immediate steps shall be taken across Trust Territories to transfer all powers cleanly.</p>',
          "<p>Editor: Passive resistance is a method of securing rights by personal suffering and soul-force.</p>",
          "<p>Teng: Short greeting.</p>",
          "<p>Teng: People are saying in the world that relations between our two nations are chilling a bit, which cannot be taken as accurate.</p>",
        ].join(""),
      }),
    );
    expect(parseWikisourceBundle(prefaceAndQuoteWs).excerpt).toBe(
      "5. Immediate steps shall be taken across Trust Territories to transfer all powers cleanly.",
    );
    expect(
      parseWikisourceBundle(prefaceAndQuoteWs, { keyword: "Passive resistance" }).excerpt,
    ).toBe(
      "Editor: Passive resistance is a method of securing rights by personal suffering and soul-force.",
    );
    expect(
      parseWikisourceBundle(prefaceAndQuoteWs, { keyword: "Teng:", minKeywordChars: 60 }).excerpt,
    ).toContain("relations between our two nations");

    const wqBytes = new TextEncoder().encode(
      JSON.stringify({
        title: "Hygiene_Test",
        revid: 105,
        html: [
          "<h2>Quotes</h2><ul>",
          "<li>abdelnasser says this lowercase graffiti line should be rejected completely.</li>",
          "<li>{translation) Discover the treasures hidden in traditional medicine and science!</li>",
          "</ul>",
        ].join(""),
      }),
    );
    expect(parseWikiquoteBundle(wqBytes).quotes).toEqual([
      "Discover the treasures hidden in traditional medicine and science!",
    ]);
  });

  it("tolerates 404s in harvestQidsIntoVault, extracts diverse Wikiquote blocks, falls back across quotes, and keeps entity.core hash multilingual-invariant", async () => {
    const workSectionWq = new TextEncoder().encode(
      JSON.stringify({
        title: "Herodotus_And_Cao",
        revid: 201,
        html: [
          "<h2>The Histories</h2><ul>",
          "<li>In Major ways this treatise shapes every reader.</li>",
          "<li>I know that human happiness never remains long in the same place. (p. 44)</li>",
          '<li>「寧我負人」<ul><li>Translation: "I\'d rather betray others, than have others betray me."</li><li>Source: Sanguo Zhi.</li></ul></li>',
          "</ul><blockquote>Men trust their ears less than their eyes in daily witness.</blockquote>",
          "<h2>Biography</h2><ul><li>Written by a modern editor about his childhood.</li></ul>",
          "<h2>Quotes about Herodotus</h2><ul><li>Third-party praise that must never be admitted.</li></ul>",
          "<h2>Misattributed</h2><ul><li>Fake quote attributed centuries later.</li></ul>",
        ].join(""),
      }),
    );
    const parsedWq = parseWikiquoteBundle(workSectionWq);
    expect(parsedWq.quotes).toEqual([
      "In Major ways this treatise shapes every reader.",
      "I know that human happiness never remains long in the same place.",
      '"I\'d rather betray others, than have others betray me."',
      "Men trust their ears less than their eyes in daily witness.",
    ]);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-f7-"));
    const origFetch = globalThis.fetch;
    try {
      const vault = new Vault(join(dir, "vault"));
      await vault.put(
        {
          source: "wikidata",
          key: "Q101",
          revision: "1",
          retrieved: "2026-11-25",
          licence: "CC0-1.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            id: "Q101",
            lastrevid: 1,
            labels: { en: { value: "Missing Page" } },
            sitelinks: { zhwiki: { title: "404_Missing" } },
          }),
        ),
      );
      await vault.put(
        {
          source: "wikidata",
          key: "Q102",
          revision: "1",
          retrieved: "2026-11-25",
          licence: "CC0-1.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            id: "Q102",
            lastrevid: 1,
            labels: { en: { value: "Valid Page" } },
            sitelinks: {
              zhwiki: { title: "Valid_Zh" },
              enwikiquote: { title: "Herodotus_And_Cao" },
            },
          }),
        ),
      );
      await vault.put(
        {
          source: "wikiquote",
          key: "Herodotus_And_Cao",
          revision: "201",
          retrieved: "2026-11-25",
          licence: "CC-BY-SA-4.0",
        },
        workSectionWq,
      );
      await vault.ensureSitelinkIndex(extractSitelinksFast);

      globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("404_Missing")) return new Response("Not Found", { status: 404 });
        if (url.endsWith("/bare")) {
          return new Response(JSON.stringify({ title: "Valid_Zh", latest: { id: 7 } }), {
            status: 200,
          });
        }
        return new Response(
          '<section data-mw-section-id="0"><p>一段足够长的中文历史简介，用来验证多语言抓取在遇到单个404页面后依然继续完成。</p></section>',
          { status: 200 },
        );
      }) as typeof fetch;

      expect(await harvestQidsIntoVault(vault, ["Q101", "Q102"], ["zh"])).toBe(1);

      const dossier = DossierSchema.parse({
        schemaVersion: 1,
        slug: "test-quote-fallback",
        kind: "place",
        title: "Test Quote Fallback",
        subtitle: "Multi-quote test",
        eraLabel: "450 BCE",
        focalYear: -450,
        yearSpan: [-484, -425],
        region: "europe",
        coords: [23.7, 37.9],
        zoom: 5,
        historianIntro: {
          headline: "Test dossier for multi-quote resolution across pinned Wikiquote entries.",
          paragraphs: [
            "Herodotus compiled inquiries across Mediterranean and West Asian archives.",
            "Oral testimonies and inscriptions shaped his comparative narrative.",
          ],
          watchFor: [
            "Notice how multiple Wikiquote lines are tested when the first fails.",
            "Track verified citations across dossiers and entities.",
          ],
          citations: ["s1"],
        },
        connections: [],
        dynastyTree: [],
        contemporaries: [],
        voices: [],
        entities: [
          {
            id: "herodotus-card",
            facet: "voices",
            name: "Valid Page",
            qid: "Q102",
            kind: "person",
            subtitle: "Historian",
            dateLabel: "c. 484 – 425 BCE",
            region: "europe",
            shortBlurb: "Ancient Greek historian of the Mediterranean and West Asia.",
            longBlurb: "Compiled comparative inquiries drawing on oral and epigraphic accounts.",
            citations: ["s1"],
          },
        ],
        relatedCards: [],
        sources: [
          {
            id: "s1",
            source: "wikipedia",
            title: "Histories",
            url: "https://en.wikipedia.org/wiki/Histories_(Herodotus)",
            license: "CC-BY-SA-4.0",
            retrieved: "2026-11-25",
          },
        ],
      });
      const { entities } = await harvestGraphIntoDossiers(vault, [dossier]);
      const built = entities.find((e) => e.slug === "valid-page");
      expect(built?.primaryQuote?.text).toBe(
        "I know that human happiness never remains long in the same place.",
      );
      vault.close();

      // Verify entity.core evidenceSha256 ignores non-English Wikipedia citation IDs
      const synthRoot = join(dir, "synth");
      const entDir = join(synthRoot, "data/api/v1/entities");
      mkdirSync(entDir, { recursive: true });
      const baseEntity = EntityRecordSchema.parse({
        schemaVersion: 1,
        slug: "sample-person",
        qid: "Q102",
        kind: "person",
        name: "Sample Person",
        subtitle: "Scholar",
        dateLabel: "1000 CE",
        focalYear: 1000,
        region: "west-asia-north-africa",
        shortBlurb: "Eleventh-century astronomer and chronicler.",
        paragraphs: ["Sample Person measured eclipses and compiled astronomical tables in Cairo."],
        facts: [{ label: "Era", value: "1000 CE" }],
        multilingual: [],
        dossierLinks: [
          { slug: "d1", title: "D1", eraLabel: "1000 CE", roleInStory: "Central scholar" },
        ],
        relatedEntities: [],
        sources: [
          {
            id: "wp-en-sample-1",
            source: "wikipedia",
            title: "Sample",
            url: "https://en.wikipedia.org/wiki/Sample",
            license: "CC-BY-SA-4.0",
          },
        ],
      });
      writeFileSync(join(entDir, "sample-person.json"), JSON.stringify(baseEntity));
      const { createHash } = await import("node:crypto");
      const expectedSha = createHash("sha256")
        .update(
          JSON.stringify({
            v: ENTITY_PROMPT_VERSION,
            slug: baseEntity.slug,
            qid: baseEntity.qid ?? null,
            facts: baseEntity.facts,
            relations: [],
            quote: null,
            sources: ["wp-en-sample-1"],
            wpTitle: null,
            sliceHeadings: [],
          }),
        )
        .digest("hex");
      const synthVault = new Vault(join(synthRoot, "data/vault"));
      await synthVault.putEnrichmentPass({
        schemaVersion: 1,
        targetKind: "entity",
        slug: "sample-person",
        passId: ENTITY_PASS_ID,
        domain: "core",
        model: "opencode-go/beam-free",
        promptVersion: ENTITY_PROMPT_VERSION,
        evidenceSha256: expectedSha,
        evidenceTier: "sparse",
        synthesizedAt: "2026-11-25T00:00:00Z",
        citations: ["wp-en-sample-1"],
        payload: {
          shortBlurb: "Eleventh-century astronomer who charted eclipses across medieval Cairo.",
          paragraphs: [
            "Sample Person measured lunar eclipses and compiled tables used across Mediterranean ports.",
          ],
          citations: ["wp-en-sample-1"],
        },
      });
      synthVault.close();
      expect((await runSynthesizeEntities({ rootDir: synthRoot, dryRun: true })).skipped).toBe(1);
      const withZh = {
        ...baseEntity,
        sources: [
          ...baseEntity.sources,
          {
            id: "wp-zh-sample-9",
            source: "wikipedia",
            title: "样本",
            url: "https://zh.wikipedia.org/wiki/样本",
            license: "CC-BY-SA-4.0",
          },
        ],
      };
      writeFileSync(join(entDir, "sample-person.json"), JSON.stringify(withZh));
      expect((await runSynthesizeEntities({ rootDir: synthRoot, dryRun: true })).skipped).toBe(1);
    } finally {
      globalThis.fetch = origFetch;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects alphabetical/disputed Wikiquote slices, non-English/ellipsis/3rd-person lines, abbreviations, redirects, and not-just clichés", async () => {
    const wqEdge = parseWikiquoteBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Edge_Case_Quotes",
          revid: 301,
          html: [
            "<h2>A</h2><ul><li>Because religion is such an opinion-based topic I had better lay my cards on the table.</li></ul>",
            "<h2>Quotes</h2>",
            "<ul>",
            "<li>Du bist nichts; dein Volk ist alles.<ul><li>You are nothing; your people is everything.</li><li>Adolf Hitler, Reden (1933), p. 403.</li></ul></li>",
            "<li>Quisquis es, rogat te Aldus etiam atque etiam perpetuo.<ul><li>J. B. Bury (2013). History of the Later Empire. Vol. 2. p. 25. ISBN 9780486143392.</li></ul></li>",
            "<li>… The region known as Mesopotamia was the home of many civilizations. …</li>",
            "<li>The Pandyan kings performed a thousand *velvi* sacrifices in ancient times.</li>",
            "<li>Mr. Richard Arkwright, after many years study, brought his spinning machinery to bear about 1768.</li>",
            "<li>The slaughter was immense, “none was spared except women and children,”29 Who were enslaved.</li>",
            "<li>“More than a thousand scholars reside there and read their books day and night.</li>",
            "</ul>",
            "<h3>Disputed</h3><ul><li>This disputed attribution must be stripped completely from quotes.</li></ul>",
            "<h3>Misattributed about</h3><ul><li>This misattributed commentary must also be stripped cleanly.</li></ul>",
          ].join(""),
        }),
      ),
    );
    expect(wqEdge.quotes).toEqual(["You are nothing; your people is everything."]);

    expect(
      trimCleanSentences(
        "Liberia was an American colony in everything but name. The U.S.A. supposedly aided the Liberian government with loans across coastal ports.",
        118,
      ),
    ).toBe("Liberia was an American colony in everything but name.");
    expect(
      trimCleanSentences(
        "In 1350 the ruler took his name from Ayodhya. King U-Thong (Skt. Uttunga) built a new capital beside the Chao Phraya river.",
        100,
      ),
    ).toBe("In 1350 the ruler took his name from Ayodhya.");

    const clichéErrs: string[] = [];
    checkProseStringsHygiene(["He inherited not just a throne but a fractured court."], clichéErrs);
    expect(clichéErrs.length).toBeGreaterThan(0);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-wq-redir-"));
    try {
      const vault = new Vault(join(dir, "vault"));
      await vault.put(
        {
          source: "wikidata",
          key: "Q909",
          revision: "1",
          retrieved: "2026-11-25",
          licence: "CC0-1.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            id: "Q909",
            lastrevid: 1,
            labels: { en: { value: "Mitanni" } },
            sitelinks: { enwikiquote: { title: "Mitanni" } },
          }),
        ),
      );
      await vault.put(
        {
          source: "wikiquote",
          key: "Mitanni",
          revision: "2",
          retrieved: "2026-11-25",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "Syria",
            revid: 2,
            html: "<h2>Quotes</h2><ul><li>Syria is a melting pot with multifarious cultures for centuries before Christianity.</li></ul>",
          }),
        ),
      );
      await vault.ensureSitelinkIndex(extractSitelinksFast);
      const dossier = DossierSchema.parse({
        schemaVersion: 1,
        slug: "test-redirect-guard",
        kind: "place",
        title: "Mitanni Test",
        subtitle: "Redirect check",
        eraLabel: "1500 BCE",
        focalYear: -1500,
        yearSpan: [-1650, -1260],
        region: "west-asia-north-africa",
        coords: [39.0, 36.5],
        zoom: 5,
        historianIntro: {
          headline: "Test dossier verifying Wikiquote redirect title mismatch rejection.",
          paragraphs: [
            "Mitanni united Hurrian-speaking polities across northern Mesopotamia and Syria.",
            "Amarna letters record diplomatic marriages and chariot gifts with Egypt.",
          ],
          watchFor: [
            "Reject mismatched Wikiquote redirects from Mitanni to Syria.",
            "Keep only verified primary sources matching the entity.",
          ],
          citations: ["s1"],
        },
        connections: [],
        dynastyTree: [],
        contemporaries: [],
        voices: [],
        entities: [
          {
            id: "mitanni-card",
            facet: "rulers",
            name: "Mitanni",
            qid: "Q909",
            kind: "event",
            subtitle: "Hurrian kingdom",
            dateLabel: "1650–1260 BCE",
            region: "west-asia-north-africa",
            shortBlurb: "Bronze Age Hurrian kingdom of northern Mesopotamia.",
            longBlurb:
              "Maintained chariot treaties and royal correspondence with New Kingdom Egypt.",
            citations: ["s1"],
          },
        ],
        relatedCards: [],
        sources: [
          {
            id: "s1",
            source: "wikipedia",
            title: "Mitanni",
            url: "https://en.wikipedia.org/wiki/Mitanni",
            license: "CC-BY-SA-4.0",
            retrieved: "2026-11-25",
          },
        ],
      });
      const { entities } = await harvestGraphIntoDossiers(vault, [dossier]);
      expect(entities.find((e) => e.slug === "mitanni")?.primaryQuote).toBeUndefined();
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects mid-word OCR I-for-l typos, unquoted script dialogue, and pop-culture lyric/wire noise on polities", async () => {
    const wqOcr = parseWikiquoteBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Ellora_Caves_Test",
          revid: 401,
          html: [
            "<h2>Quotes</h2><ul>",
            "<li>A hoIlowed-out space in living rock is a totally dIfferent environment from quarried stone.</li>",
            "<li>McIntosh and MacIntyre noted how the Kailash temple was carved out of living rock.</li>",
            "</ul>",
          ].join(""),
        }),
      ),
    );
    expect(wqOcr.quotes).toEqual([
      "McIntosh and MacIntyre noted how the Kailash temple was carved out of living rock.",
    ]);

    const dir = mkdtempSync(join(tmpdir(), "palimpsest-wq-noise-"));
    try {
      const vault = new Vault(join(dir, "vault"));
      for (const [qid, label, desc, title, html] of [
        [
          "Q31",
          "Belgium",
          "country in Western Europe",
          "Belgium",
          [
            "<h2>Quotes</h2><ul>",
            "<li>Ray: I do know a Belgium joke! Okay, what's Belgium famous for today?</li>",
            '<li>"Belgium" is the rudest word in the universe, banned in all parts of the Galaxy.</li>',
            "<li>The years of slavery are past, The Belgian rejoices once more for liberty.</li>",
            "</ul>",
          ].join(""),
        ],
        [
          "Q869",
          "Thailand",
          "country in Southeast Asia",
          "Thailand",
          [
            "<h2>Quotes</h2><ul>",
            "<li>If we couldn't see the sun rising off the shore of Thailand, would you ride then?</li>",
            "<li>The Teqball Association of Thailand was established not too long ago for athletes.</li>",
            "<li>Thailand has repressed exiles across the border, [Human Rights Watch (HRW)] said in a report Thursday.</li>",
            "</ul>",
          ].join(""),
        ],
      ] as const) {
        await vault.put(
          {
            source: "wikidata",
            key: qid,
            revision: "1",
            retrieved: "2026-11-26",
            licence: "CC0-1.0",
          },
          new TextEncoder().encode(
            JSON.stringify({
              id: qid,
              lastrevid: 1,
              labels: { en: { value: label } },
              descriptions: { en: { value: desc } },
              sitelinks: { enwikiquote: { title } },
            }),
          ),
        );
        await vault.put(
          {
            source: "wikiquote",
            key: title,
            revision: "2",
            retrieved: "2026-11-26",
            licence: "CC-BY-SA-4.0",
          },
          new TextEncoder().encode(JSON.stringify({ title, revid: 2, html })),
        );
      }
      await vault.ensureSitelinkIndex(extractSitelinksFast);
      const dossier = DossierSchema.parse({
        schemaVersion: 1,
        slug: "test-polity-quote-filters",
        kind: "place",
        title: "Polity Quote Filters",
        subtitle: "Script dialogue and pop lyric rejection",
        eraLabel: "1830 CE",
        focalYear: 1830,
        yearSpan: [1768, 1830],
        region: "europe",
        coords: [4.35, 50.85],
        zoom: 5,
        historianIntro: {
          headline: "Test dossier verifying script dialogue and pop-culture quote filters.",
          paragraphs: [
            "Modern polity Wikiquote pages mix historical anthems with modern screenplay jokes.",
            "Deterministic filters exclude script dialogue and pop-culture lyrics while keeping attested lines.",
          ],
          watchFor: [
            "Reject unquoted screenplay dialogue and Hitchhiker jokes.",
            "Reject modern pop lyrics and NGO news-wire summaries.",
          ],
          citations: ["s1"],
        },
        connections: [],
        dynastyTree: [],
        contemporaries: [],
        voices: [],
        entities: [
          {
            id: "belgium-card",
            facet: "rulers",
            name: "Belgium",
            qid: "Q31",
            kind: "artifact",
            subtitle: "European polity",
            dateLabel: "1830 CE",
            region: "europe",
            shortBlurb: "Constitutional monarchy established after the 1830 revolution.",
            longBlurb: "Industrializing European state linking Antwerp ports to Rhine trade.",
            citations: ["s1"],
          },
          {
            id: "thailand-card",
            facet: "rulers",
            name: "Thailand",
            qid: "Q869",
            kind: "artifact",
            subtitle: "Southeast Asian polity",
            dateLabel: "1768 CE",
            region: "southeast-asia-oceania",
            shortBlurb: "Mainland Southeast Asian kingdom centered on the Chao Phraya basin.",
            longBlurb: "Connected Gulf of Siam maritime trade with mainland river valleys.",
            citations: ["s1"],
          },
        ],
        relatedCards: [],
        sources: [
          {
            id: "s1",
            source: "wikipedia",
            title: "Belgium",
            url: "https://en.wikipedia.org/wiki/Belgium",
            license: "CC-BY-SA-4.0",
            retrieved: "2026-11-26",
          },
        ],
      });
      const { entities } = await harvestGraphIntoDossiers(vault, [dossier]);
      expect(entities.find((e) => e.slug === "belgium")?.primaryQuote?.text).toBe(
        "The years of slavery are past, The Belgian rejoices once more for liberty.",
      );
      expect(entities.find((e) => e.slug === "thailand")?.primaryQuote).toBeUndefined();
      vault.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

function makeMinimalDoorDossier(
  overrides: Partial<Dossier> & Pick<Dossier, "slug" | "title" | "focalYear" | "coords">,
): Dossier {
  return {
    schemaVersion: 1,
    kind: "place",
    subtitle: "Boundary fixture",
    eraLabel: `${overrides.focalYear} CE`,
    yearSpan: [overrides.focalYear - 20, overrides.focalYear + 20],
    region: "west-asia-north-africa",
    zoom: 4,
    historianIntro: {
      headline: "Fixture",
      paragraphs: ["Paragraph one for boundary test.", "Paragraph two for boundary test."],
      watchFor: ["Watch one.", "Watch two."],
      citations: ["s1"],
    },
    connections: [],
    dynastyTree: [],
    contemporaries: [],
    voices: [],
    entities: [],
    relatedCards: [],
    sources: [
      {
        id: "s1",
        source: "wikidata",
        title: "Fixture Source",
        url: "https://www.wikidata.org/wiki/Q1",
        license: "CC0-1.0",
      },
    ],
    ...overrides,
  };
}

describe("deterministic live doors", () => {
  it("separates homonym cities across continents and excludes satellites and split-era outliers", () => {
    const dossiers: Dossier[] = [
      makeMinimalDoorDossier({
        slug: "alexandria-maurya-250bce",
        title: "Alexandria & Pataliputra (250 BCE)",
        focalYear: -250,
        yearSpan: [-320, -200],
        coords: [29.92, 31.2],
      }),
      makeMinimalDoorDossier({
        slug: "cordoba-al-andalus-965",
        title: "Cordoba of Al-Andalus (965 CE)",
        focalYear: 965,
        yearSpan: [929, 1009],
        region: "europe",
        coords: [-4.78, 37.88],
      }),
      makeMinimalDoorDossier({
        slug: "palermo-toledo-translations-1150",
        title: "Palermo & Toledo Translations (1150 CE)",
        focalYear: 1150,
        yearSpan: [1100, 1200],
        region: "europe",
        coords: [-4.02, 39.86],
      }),
    ];
    const entities: EntitySummary[] = [
      {
        slug: "library-of-alexandria",
        kind: "place",
        name: "Library of Alexandria",
        subtitle: "Ptolemaic universal library",
        dateLabel: "250 BCE",
        focalYear: -250,
        region: "west-asia-north-africa",
        coords: [29.91, 31.2],
        shortBlurb: "Ancient Mediterranean center of scholarship.",
        primaryDossierSlug: "alexandria-maurya-250bce",
      },
      {
        slug: "mosque-cathedral-of-cordoba",
        kind: "place",
        name: "Mosque-Cathedral of Cordoba",
        subtitle: "Umayyad monument",
        dateLabel: "965 CE",
        focalYear: 965,
        region: "europe",
        coords: [-4.78, 37.88],
        shortBlurb: "Monumental prayer hall of Al-Andalus.",
        primaryDossierSlug: "cordoba-al-andalus-965",
      },
      {
        slug: "gerard-of-cremona-toledo",
        kind: "person",
        name: "Gerard of Cremona",
        subtitle: "Toledo translator",
        dateLabel: "1150 CE",
        focalYear: 1150,
        region: "europe",
        coords: [-4.02, 39.86],
        shortBlurb: "Translated Arabic scientific treatises into Latin in Toledo.",
        primaryDossierSlug: "palermo-toledo-translations-1150",
      },
      {
        slug: "alexander-von-humboldt",
        kind: "person",
        name: "Alexander von Humboldt",
        subtitle: "Berlin naturalist",
        dateLabel: "1859 CE",
        focalYear: 1859,
        region: "europe",
        coords: [13.4, 52.52],
        shortBlurb: "Nineteenth-century Prussian geographer.",
        primaryDossierSlug: "darwin-pasteur-science-1859",
      },
    ];
    const beacons: StoryBeacon[] = [];
    const cities: HistoricalCity[] = [
      { name: "Alexandria", country: "Egypt", coords: [29.92, 31.2], samples: [[-200, 300000]] },
      {
        name: "Alexandria",
        country: "United States of America",
        coords: [-77.05, 38.8],
        samples: [[1950, 62000]],
      },
      { name: "Cordoba", country: "Spain", coords: [-4.78, 37.88], samples: [[950, 200000]] },
      {
        name: "Cordoba",
        country: "Argentina",
        coords: [-64.18, -31.42],
        samples: [[1950, 400000]],
      },
      { name: "Toledo", country: "Spain", coords: [-4.02, 39.86], samples: [[1150, 35000]] },
      {
        name: "Toledo",
        country: "United States of America",
        coords: [-83.54, 41.65],
        samples: [[1950, 303000]],
      },
      { name: "Fua", country: "Egypt", coords: [30.55, 31.2], samples: [[1500, 20000]] },
      { name: "Tunis", country: "Tunisia", coords: [10.18, 36.8], samples: [[1300, 80000]] },
      {
        name: "East Berlin",
        country: "Germany",
        coords: [13.4, 52.52],
        samples: [[1975, 1094000]],
      },
    ];

    assignCityLiveDoors(cities, dossiers, entities, beacons);

    expect(cities[0]?.dossierSlug).toBe("alexandria-maurya-250bce");
    expect(cities[0]?.entitySlug).toBe("library-of-alexandria");
    expect(cities[1]?.dossierSlug).toBeUndefined();
    expect(cities[1]?.entitySlug).toBeUndefined();
    expect(cities[2]?.dossierSlug).toBe("cordoba-al-andalus-965");
    expect(cities[2]?.entitySlug).toBe("mosque-cathedral-of-cordoba");
    expect(cities[3]?.dossierSlug).toBeUndefined();
    expect(cities[4]?.dossierSlug).toBe("palermo-toledo-translations-1150");
    expect(cities[4]?.entitySlug).toBe("gerard-of-cremona-toledo");
    expect(cities[5]?.dossierSlug).toBeUndefined();
    expect(cities[6]?.dossierSlug).toBeUndefined();
    expect(cities[7]?.dossierSlug).toBeUndefined();
    expect(cities[8]?.entitySlug).toBeUndefined();
  });

  it("assigns explicit hostPolitySlug on year dossiers while leaving unset year dossiers undefined", () => {
    const ottomanYear = makeMinimalDoorDossier({
      slug: "year-1453",
      kind: "year",
      title: "1453 CE",
      focalYear: 1453,
      coords: [28.97, 41.01],
      hostPolitySlug: "ottoman-empire",
    });
    const unsetYear = makeMinimalDoorDossier({
      slug: "black-death-1348",
      kind: "year",
      title: "1348 CE",
      focalYear: 1348,
      coords: [33.9, 45.0],
    });
    const assigned = assignDossierHostPolities([ottomanYear, unsetYear], new Map(), [
      {
        id: 1,
        name: "Ottoman Empire",
        from: 1299,
        to: 1922,
        peakYear: 1550,
        coords: [28.97, 41.01],
        maxAreaKm2: 5000000,
        slug: "ottoman-empire",
      },
    ]);
    expect(assigned).toBe(1);
    expect(ottomanYear.hostPolitySlug).toBe("ottoman-empire");
    expect(unsetYear.hostPolitySlug).toBeUndefined();
  });

  it("enforces strict 450-year ceiling in wireArcDossierDoors and matches alias doors cleanly", () => {
    const alexandriaOld = makeMinimalDoorDossier({
      slug: "alexandria-maurya-250bce",
      title: "Alexandria & Maurya (250 BCE)",
      focalYear: -250,
      yearSpan: [-320, -200],
      coords: [29.92, 31.2],
    });
    const changanTang = makeMinimalDoorDossier({
      slug: "changan-sogdiana-750",
      title: "Chang'an Tang Cosmopolis (750 CE)",
      focalYear: 750,
      yearSpan: [700, 780],
      region: "east-asia",
      coords: [108.94, 34.26],
    });
    const baghdadSource = makeMinimalDoorDossier({
      slug: "baghdad-house-of-wisdom-830",
      title: "Baghdad House of Wisdom (830 CE)",
      focalYear: 830,
      yearSpan: [780, 870],
      coords: [44.37, 33.31],
      connections: [
        {
          id: "arc-ancient-alexandria",
          kind: "script",
          lenses: ["beliefs"],
          from: { name: "Baghdad", coords: [44.37, 33.31] },
          to: { name: "Alexandria", coords: [29.92, 31.2] },
          yearSpan: [-250, 830],
          label: "Alexandria Manuscripts to Baghdad",
          summary: "Greek manuscripts translated in Baghdad.",
          citations: ["s1"],
        },
        {
          id: "arc-xian-alias",
          kind: "trade",
          lenses: ["routes"],
          from: { name: "Baghdad", coords: [44.37, 33.31] },
          to: { name: "Xi'an (Sian)", coords: [108.94, 34.26] },
          yearSpan: [750, 830],
          label: "Baghdad to Xian Silk Caravan",
          summary: "Co-era Silk Road link via alias matching.",
          citations: ["s1"],
        },
      ],
    });

    wireArcDossierDoors([baghdadSource, alexandriaOld, changanTang]);

    expect(baghdadSource.connections[0]?.dossierSlug).toBeUndefined();
    expect(baghdadSource.connections[1]?.dossierSlug).toBe("changan-sogdiana-750");
  });

  it("rejects proximity-only arc snaps without topical word match and leaves unattested city overrides unlinked", () => {
    const ww1 = makeMinimalDoorDossier({
      slug: "world-war-one-1914",
      kind: "year",
      title: "The Great War: Trenches, Empires & Global Mobilization (1914–1918)",
      subtitle: "Global conflict across Europe and empires.",
      focalYear: 1914,
      region: "europe",
      coords: [3.2, 49.8],
    });
    const chemistrySource = makeMinimalDoorDossier({
      slug: "calcutta-dhaka-physics-1924",
      title: "Calcutta & Dhaka Quantum Science (1924 CE)",
      focalYear: 1924,
      region: "south-asia",
      coords: [88.36, 22.57],
      connections: [
        {
          id: "arc-kolkata-bengal-chemistry",
          kind: "science",
          lenses: ["craft"],
          from: { name: "IACS Bowbazar Lab, Kolkata", coords: [88.36, 22.57] },
          to: { name: "Presidency & Paris Curie Labs", coords: [2.35, 48.84] },
          yearSpan: [1905, 1938],
          label: "Calcutta Swadeshi Chemistry & Optics",
          summary: "Bengali chemists collaborated with Curie labs.",
          citations: ["s1"],
        },
      ],
    });
    const cambridge1692 = makeMinimalDoorDossier({
      slug: "cambridge-1692",
      title: "Cambridge -> Westminster: Newton's Correspondence",
      subtitle: "Four letters probing gravity across 17th-century England.",
      focalYear: 1692,
      region: "europe",
      coords: [0.12, 52.21],
    });
    const anzSource = makeMinimalDoorDossier({
      slug: "anz-florey-blackburn-1940",
      title: "Antipodean Science (1940 CE)",
      focalYear: 1940,
      region: "southeast-asia-oceania",
      coords: [138.6, -34.93],
      connections: [
        {
          id: "arc-nelson-manchester-nucleus",
          kind: "science",
          lenses: ["craft"],
          from: { name: "Brightwater & Christchurch, NZ", coords: [173.1, -41.38] },
          to: { name: "Montreal, Manchester & Cambridge", coords: [-0.12, 51.51] },
          yearSpan: [1900, 1986],
          label: "Antipodean Physics & Immunology Corridor",
          summary:
            "Rutherford, Oliphant, Bragg, Burnet, and Blackburn in Cambridge and Manchester.",
          citations: ["s1"],
        },
      ],
    });
    const ottawaTimeSource = makeMinimalDoorDossier({
      slug: "bern-greenwich-standard-time-1884",
      title: "Bern & Greenwich: Global Postal Union & Planetary Standard Time (1884 CE)",
      focalYear: 1884,
      region: "europe",
      coords: [7.45, 46.95],
      connections: [
        {
          id: "arc-greenwich-ottawa-time",
          kind: "science",
          lenses: ["craft"],
          from: { name: "Greenwich Observatory (0°)", coords: [0.0, 51.48] },
          to: { name: "Ottawa & Tokyo Meridian Zones", coords: [-75.7, 45.42] },
          yearSpan: [1870, 1914],
          label: "Twenty-Four Global Hourly Time Belts",
          summary: "Greenwich pulses synced chronometers.",
          citations: ["s1"],
        },
      ],
    });
    const baghdad830 = makeMinimalDoorDossier({
      slug: "baghdad-house-of-wisdom-830",
      title: "Abbasid Baghdad & the House of Wisdom (830 CE)",
      subtitle: "Eurasian translation movement on the Tigris.",
      focalYear: 830,
      coords: [44.37, 33.31],
    });
    const nara740 = makeMinimalDoorDossier({
      slug: "nara-tang-sea-corridor-740",
      title: "Nara, Shosoin & the Japan-Tang-Silk Road Treasury (740 CE)",
      focalYear: 740,
      region: "east-asia",
      coords: [135.84, 34.69],
      connections: [
        {
          id: "arc-nara-persia-shosoin",
          kind: "trade",
          lenses: ["routes"],
          from: { name: "Ctesiphon & Sogdia", coords: [44.58, 33.09] },
          to: { name: "Shosoin Treasury, Nara", coords: [135.84, 34.69] },
          yearSpan: [710, 756],
          label: "Eurasian Glass & Oud End-of-Road",
          summary: "Ctesiphon workshops made faceted glass before Baghdad.",
          citations: ["s1"],
        },
      ],
    });
    const vijayanagara1520 = makeMinimalDoorDossier({
      slug: "vijayanagara-1520",
      title: "Vijayanagara at Its Zenith",
      subtitle: "Deccan stone capital in 1520.",
      focalYear: 1520,
      region: "south-asia",
      coords: [76.46, 15.335],
    });
    const surat1665 = makeMinimalDoorDossier({
      slug: "deccan-surat-1665",
      title: "Aurangzeb, Shivaji & the Port of Surat (1665)",
      focalYear: 1665,
      region: "south-asia",
      coords: [72.83, 21.17],
      connections: [
        {
          id: "arc-rajgad-surat-1664",
          kind: "conflict",
          lenses: ["shocks"],
          from: { name: "Rajgad Fort", coords: [73.68, 18.25] },
          to: { name: "Surat Port (Gujarat)", coords: [72.83, 21.17] },
          yearSpan: [1664, 1665],
          label: "Shivaji's 1664 Surat Expedition & Purandar Frontier",
          summary: "Maratha cavalry raided Surat in 1664.",
          citations: ["s1"],
        },
      ],
    });
    wireArcDossierDoors([
      chemistrySource,
      ww1,
      anzSource,
      cambridge1692,
      ottawaTimeSource,
      baghdad830,
      nara740,
      vijayanagara1520,
      surat1665,
    ]);
    expect(chemistrySource.connections[0]?.dossierSlug).toBeUndefined();
    expect(anzSource.connections[0]?.dossierSlug).toBeUndefined();
    expect(ottawaTimeSource.connections[0]?.dossierSlug).toBeUndefined();
    expect(nara740.connections[0]?.dossierSlug).toBeUndefined();
    expect(surat1665.connections[0]?.dossierSlug).toBeUndefined();

    const changan = makeMinimalDoorDossier({
      slug: "changan-silk-road-126bce",
      title: "Chang'an & the Silk Road (126 BCE)",
      focalYear: -126,
      yearSpan: [-141, -87],
      region: "east-asia",
      coords: [108.94, 34.26],
    });
    const viennaRoman: EntitySummary = {
      slug: "vienna",
      kind: "polity",
      name: "Vienna",
      subtitle: "Roman Vindobona frontier camp",
      dateLabel: "100 BCE",
      focalYear: -100,
      region: "europe",
      coords: [16.372, 48.208],
      shortBlurb: "Roman garrison on the Danube.",
      primaryDossierSlug: "rome-kushan-han-150",
    };
    const outlierCities: HistoricalCity[] = [
      {
        name: "Marghilon",
        country: "Uzbekistan",
        coords: [71.718, 40.471],
        samples: [[1900, 42000]],
      },
      {
        name: "Vienna",
        country: "Austria",
        coords: [16.372, 48.208],
        samples: [
          [1200, 12000],
          [1975, 1615000],
        ],
      },
    ];
    assignCityLiveDoors(outlierCities, [changan], [viennaRoman], []);
    expect(outlierCities[0]?.dossierSlug).toBeUndefined();
    expect(outlierCities[1]?.entitySlug).toBeUndefined();
  });

  it("rejects spanGap > 75 and separates dadu/khanbaliq from beijing/peking in wireArcDossierDoors", () => {
    const beijingObs = makeMinimalDoorDossier({
      slug: "beijing-observatory-1674",
      title: "Beijing Imperial Observatory (1674 CE)",
      focalYear: 1674,
      yearSpan: [1644, 1720],
      region: "east-asia",
      coords: [116.4, 39.9],
    });
    const khanbaliqYuan = makeMinimalDoorDossier({
      slug: "khanbaliq-yuan-1290",
      title: "Khanbaliq Postal Hub (1290 CE)",
      focalYear: 1290,
      yearSpan: [1271, 1320],
      region: "east-asia",
      coords: [116.4, 39.9],
    });
    const spanBoundSource = makeMinimalDoorDossier({
      slug: "samarkand-test-1445",
      title: "Samarkand & Herat (1445 CE)",
      focalYear: 1445,
      yearSpan: [1405, 1475],
      region: "central-asia-steppe",
      coords: [66.96, 39.65],
      connections: [
        {
          id: "arc-span-76-reject",
          kind: "diplomacy",
          lenses: ["routes"],
          from: { name: "Herat", coords: [62.2, 34.35] },
          to: { name: "Beijing", coords: [116.4, 39.9] },
          yearSpan: [1420, 1568], // spanGap vs [1644, 1720] = 76 > 75
          label: "Herat to Beijing Embassy",
          summary: "76-year span gap should be rejected.",
          citations: ["s1"],
        },
        {
          id: "arc-span-75-accept",
          kind: "diplomacy",
          lenses: ["routes"],
          from: { name: "Herat", coords: [62.2, 34.35] },
          to: { name: "Beijing", coords: [116.4, 39.9] },
          yearSpan: [1420, 1569], // spanGap vs [1644, 1720] = 75 <= 75
          label: "Herat to Beijing Boundary",
          summary: "75-year span gap sits inside threshold.",
          citations: ["s1"],
        },
      ],
    });
    const daduSource = makeMinimalDoorDossier({
      slug: "karakorum-test-1280",
      title: "Karakorum Steppe Relay (1280 CE)",
      focalYear: 1280,
      yearSpan: [1250, 1310],
      region: "central-asia-steppe",
      coords: [102.84, 47.2],
      connections: [
        {
          id: "arc-dadu-no-beijing",
          kind: "trade",
          lenses: ["routes"],
          from: { name: "Karakorum", coords: [102.84, 47.2] },
          to: { name: "Dadu", coords: [116.4, 39.9] },
          yearSpan: [1275, 1305],
          label: "Karakorum to Dadu Relay",
          summary: "Should match Khanbaliq, never Beijing.",
          citations: ["s1"],
        },
      ],
    });

    const beijingEarly = makeMinimalDoorDossier({
      slug: "beijing-ming-test",
      title: "Beijing Ming Depot (1330 CE)",
      focalYear: 1330,
      yearSpan: [1300, 1360],
      region: "east-asia",
      coords: [116.4, 39.9],
    });

    wireArcDossierDoors([spanBoundSource, beijingObs]);
    expect(spanBoundSource.connections[0]?.dossierSlug).toBeUndefined();
    expect(spanBoundSource.connections[1]?.dossierSlug).toBe("beijing-observatory-1674");

    wireArcDossierDoors([daduSource, beijingEarly]);
    expect(daduSource.connections[0]?.dossierSlug).toBeUndefined();

    wireArcDossierDoors([daduSource, beijingEarly, khanbaliqYuan]);
    expect(daduSource.connections[0]?.dossierSlug).toBe("khanbaliq-yuan-1290");
  });

  const S3_ENRICH_FN_TO_SLUG: Readonly<Record<string, string>> = {
    enrichMuziris: "muziris-red-sea-60",
    enrichYear1857: "year-1857",
  };

  function arcHasExplicitSlug(lines: readonly string[], startIndex: number): boolean {
    const limit = Math.min(startIndex + 15, lines.length);
    for (let j = startIndex + 1; j < limit; j++) {
      const line = lines[j] ?? "";
      if (/^\s*\},?\s*$/.test(line)) return false;
      if (/^\s*dossierSlug:\s*"/.test(line)) return true;
    }
    return false;
  }

  function collectCatalogArcStates(pairedArcs: Map<string, boolean>, filePath: string): void {
    const lines = readFileSync(filePath, "utf8").split("\n");
    let curSlug = "";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? "";
      const fnMatch = line.match(/^function (enrich\w+)\(/);
      if (fnMatch?.[1]) curSlug = S3_ENRICH_FN_TO_SLUG[fnMatch[1]] ?? "";
      const slugMatch = line.match(/^ {2,4}slug:\s*"([a-z0-9-]+)"/);
      if (slugMatch?.[1]) curSlug = slugMatch[1];
      const arcMatch = line.match(/^\s*id:\s*"(arc-[a-z0-9-]+)"/);
      if (arcMatch?.[1] && curSlug) {
        pairedArcs.set(`${curSlug}::${arcMatch[1]}`, arcHasExplicitSlug(lines, i));
      }
    }
  }

  it("keeps SKIP_AUTO_DOOR_ARCS paired with live unlinked catalog arcs (0 dead or already-explicit)", () => {
    const sgSrc = readFileSync(
      join(process.cwd(), "pipeline/src/compile/serendipity-graph.ts"),
      "utf8",
    );
    const skipBlock =
      sgSrc.match(/const SKIP_AUTO_DOOR_ARCS = new Set\(\[([\s\S]*?)\]\);/)?.[1] ?? "";
    const skipKeys = [...skipBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1] ?? "").filter(Boolean);
    expect(skipKeys.length).toBeGreaterThan(0);

    const pairedArcs = new Map<string, boolean>();
    for (const sub of ["core", "dossiers"]) {
      const dir = join(process.cwd(), "pipeline/src/compile/catalogs", sub);
      for (const f of readdirSync(dir).filter((name) => name.endsWith(".ts"))) {
        collectCatalogArcStates(pairedArcs, join(dir, f));
      }
    }
    for (const key of skipKeys) {
      expect(pairedArcs.has(key)).toBe(true);
      expect(pairedArcs.get(key)).toBe(false);
    }
  });

  it("extracts h4/h5 sections, skips disambig bundles, clamps post-scrub link reasons, and falls back deterministically", async () => {
    const h4Html = new TextEncoder().encode(
      JSON.stringify({
        title: "Crown_of_Castile",
        latest: { id: 77 },
        html: [
          '<section data-mw-section-id="0"><p>The Crown of Castile united Castile and León under shared royal institutions and cortes assemblies.</p></section>',
          '<section data-mw-section-id="1"><h2>History</h2></section>',
          '<section data-mw-section-id="2"><h4>Late medieval consolidation</h4><p>Royal wool guilds, municipal fueros, and silver levies financed campaigns across Andalusia and Granada.</p></section>',
          '<section data-mw-section-id="3"><h2>See also</h2></section>',
          '<section data-mw-section-id="4"><h4>Related dynasties</h4><p>This boilerplate subsection must still be skipped under See also.</p></section>',
        ].join(""),
      }),
    );
    const parsedH4 = parseWikipediaBundle(h4Html, "en");
    expect(parsedH4.sections.map((s) => s.heading)).toEqual(["Late medieval consolidation"]);

    const seed: SlottedPolitySeed = {
      id: 901,
      slug: "test-cao",
      name: "Cao",
      from: -750,
      to: -451,
      peakYear: -600,
      coords: [115.4, 35.2],
      maxAreaKm2: 12000,
      region: "east-asia",
      wikipediaTitle: "Cao (state)",
    };
    expect(
      wikidataEntityFitsSpan(
        {
          qid: "Q204077",
          kind: "person",
          label: "Cao Cao",
          birthOrStart: { year: 155, precision: "year", calendar: "gregorian" },
          nativeLabels: {},
          sitelinks: {},
          sitelinkCount: 0,
        },
        seed,
      ),
    ).toBe(false);
    expect(
      wikidataEntityFitsSpan(
        {
          qid: "Q284964",
          kind: "polity",
          label: "Cao",
          birthOrStart: { year: -750, precision: "year", calendar: "gregorian" },
          nativeLabels: {},
          sitelinks: {},
          sitelinkCount: 0,
        },
        seed,
      ),
    ).toBe(true);

    const tmpVaultDir = mkdtempSync(join(tmpdir(), "palimpsest-m33-"));
    try {
      const vault = new Vault(tmpVaultDir);
      await vault.put(
        {
          source: "wikipedia",
          key: "en:Cao (disambig)",
          revision: "1",
          retrieved: "2026-11-20",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "Cao",
            latest: { id: 1 },
            html: '<section data-mw-section-id="0"><div id="disambigbox"></div><p>Cao may refer to several places.</p></section>',
          }),
        ),
      );
      await vault.put(
        {
          source: "wikipedia",
          key: "en:Cao (state)",
          revision: "2",
          retrieved: "2026-11-20",
          licence: "CC-BY-SA-4.0",
        },
        new TextEncoder().encode(
          JSON.stringify({
            title: "Cao (state)",
            latest: { id: 2 },
            html: `<section data-mw-section-id="0"><p>${"Zhou vassal state centered on Dingtao. ".repeat(36)}</p></section>`,
          }),
        ),
      );

      const skippedDisambig = await resolvePolityWikiBundle(
        vault,
        { wikipediaTitle: "Cao (disambig)" },
        {
          qid: "Q284964",
          kind: "polity",
          label: "Cao",
          nativeLabels: {},
          sitelinks: { enwiki: "Cao (state)" },
          sitelinkCount: 1,
        },
      );
      expect(skippedDisambig.article?.title).toBe("Cao (state)");

      const medLeadOnly = measurePolityEvidenceTier({
        seed,
        wp: skippedDisambig.article,
        facts: [],
        predecessors: [],
        successors: [],
        rulers: [],
        cities: [],
        languages: [],
        archives: [],
        relatedDossiers: [],
        sources: [],
        allowedSourceIds: new Set(["cliopatria"]),
      });
      expect(medLeadOnly.tier).toBe("medium");

      const longReason = `In the packet, ${"chroniclers record local succession struggles without foreign embassies. ".repeat(4)}End.`;
      const clamped = clampNoDocumentedLinksReason(longReason);
      expect(clamped).toBeDefined();
      expect(clamped?.length).toBeLessThanOrEqual(280);
      expect(clamped).not.toContain("the packet");

      // M3.3 R2 boundary checks: prompt-container leaks, disambig QIDs without dates, legacy scrub
      const leakSamples = [
        "No embassy with listed contemporaries appears in the chronicle.",
        "Supplied notes omit foreign treaties.",
        "The supplied record focuses on internal taxation.",
        "The supplied attested notes record local coups only.",
        "The supplied account omits foreign embassies.",
        "None appear in the candidate list for this century.",
        "Surviving notes document only local succession.",
        "No partner is named in this list for 561–586 CE.",
        "No records in this packet document its internal taxes.",
        "Assertions cannot be made from the supplied evidence.",
        "The allowed sources record no direct interstate contact.",
        "The provided historical notes offer no attested interstate contact.",
      ];
      for (const sample of leakSamples) {
        const errs: string[] = [];
        checkProseStringsHygiene([sample], errs);
        expect(errs.length).toBeGreaterThan(0);
      }
      const validWritingErrs: string[] = [];
      checkProseStringsHygiene(
        ["Writing supplied records, coinage defined value, and accountancy tracked revenue."],
        validWritingErrs,
      );
      expect(validWritingErrs).toEqual([]);

      expect(
        clampNoDocumentedLinksReason(
          "Surviving records do not attest direct contact with any of the listed contemporary polities.",
        ),
      ).toBeUndefined();
      expect(
        clampNoDocumentedLinksReason(
          "Surviving chronicles chronicle predecessor kingdoms without foreign embassies.",
        ),
      ).toBeUndefined();
      expect(
        clampNoDocumentedLinksReason(
          "Surviving notes chronicle predecessor kingdoms without foreign embassies.",
        ),
      ).toBe("Surviving records chronicle predecessor kingdoms without foreign embassies.");
      expect(
        scrubMetaLeakProse("No records in this packet or the supplied evidence document taxes."),
      ).toBe("No records in available sources or the surviving evidence document taxes.");

      // M3.3 R4 boundary checks: container/roster/notes leaks, zero-FP historical prose, disambig Set
      const r4Leaks = [
        "The excerpt and conflict notes document warfare against Russia.",
        "Empires absent from the eligible targets are omitted.",
        "Conflicts with empires absent from the roster go unlinked.",
        "U.S. support for the regime is outside that set.",
        "No ties with contemporary states under consideration appear.",
        "Attested ties run mostly to the United States, not among these peers.",
        "None appears among the named contemporaries.",
        "None of the named steppe and South Asian polities appears.",
        "The notes give no detail on coinage or taxes.",
        "Ctesiphon Mint appears in the notes as an imperial mint.",
      ];
      for (const sample of r4Leaks) {
        const errs: string[] = [];
        checkProseStringsHygiene([sample], errs);
        expect(errs.length, sample).toBeGreaterThan(0);
      }
      const r4LegitProse = [
        "By 1956 the roster settled at fifteen union republics.",
        "An invoice appears in the notes of a Swedish tailor from 1712.",
        "Seventeen named states ratified the customs compact.",
        "Coastal farms supplied butter and salted fish to Bergen.",
      ];
      const r4LegitErrs: string[] = [];
      checkProseStringsHygiene(r4LegitProse, r4LegitErrs);
      expect(r4LegitErrs).toEqual([]);

      // Multi-candidate disambig guard: miss on candidates[0] + disambig on candidates[1] keeps candidates[0]
      const keptFallback = await resolvePolityWikiBundle(
        vault,
        { wikipediaTitle: "Unpinned Primary Title" },
        {
          qid: "Q999999",
          kind: "polity",
          label: "Test",
          nativeLabels: {},
          sitelinks: { enwiki: "Cao (disambig)" },
          sitelinkCount: 1,
        },
      );
      expect(keptFallback.title).toBe("Unpinned Primary Title");

      const allDisambig = await resolvePolityWikiBundle(
        vault,
        { wikipediaTitle: "Cao (disambig)" },
        undefined,
      );
      expect(allDisambig).toEqual({});

      expect(
        wikidataEntityFitsSpan(
          {
            qid: "Q4186404",
            kind: "polity",
            label: "Western Liang",
            description: "Wikimedia disambiguation page",
            nativeLabels: {},
            sitelinks: {},
            sitelinkCount: 0,
          },
          { from: 561, to: 586 },
        ),
      ).toBe(false);

      const scrubbedLegacy = clampNoDocumentedLinksReason(
        "The supplied notes record dealings with Spain and Britain, none of them candidates, and no contact with listed contemporaries.",
      );
      expect(scrubbedLegacy).toBeDefined();
      expect(scrubbedLegacy?.length).toBeLessThanOrEqual(280);
      expect(scrubbedLegacy).not.toMatch(/supplied notes|candidates|listed contemporaries/i);

      // M3.3 R4 candidate recovery + <=20y chronological span boundary tests
      const polesSeed: SlottedPolitySeed = {
        id: 20,
        slug: "poles",
        name: "Poles",
        from: 1830,
        to: 1833,
        peakYear: 1831,
        coords: [20.75, 52.75],
        maxAreaKm2: 120_000,
        region: "europe",
      };
      const russiaSeed: SlottedPolitySeed = {
        id: 21,
        slug: "russian-empire",
        name: "Russian Empire",
        from: 1721,
        to: 1916,
        peakYear: 1895,
        coords: [98.75, 56.25],
        maxAreaKm2: 23_000_000,
        region: "central-asia-steppe",
      };
      const panamaSeed: SlottedPolitySeed = {
        id: 22,
        slug: "republic-of-panama",
        name: "Republic of Panama",
        from: 1905,
        to: 2024,
        peakYear: 1990,
        coords: [-80.0, 9.0],
        maxAreaKm2: 75_000,
        region: "americas",
      };
      const usaSeed: SlottedPolitySeed = {
        id: 23,
        slug: "united-states-of-america",
        name: "United States of America",
        from: 1776,
        to: 2024,
        peakYear: 1960,
        coords: [10.25, 47.75],
        maxAreaKm2: 12_000_000,
        region: "americas",
      };
      const baliSeed: SlottedPolitySeed = {
        id: 24,
        slug: "bali",
        name: "Bali",
        from: 1687,
        to: 1907,
        peakYear: 1800,
        coords: [115.2, -8.4],
        maxAreaKm2: 5_000,
        region: "southeast-asia-oceania",
      };
      const europeanFillers: SlottedPolitySeed[] = Array.from({ length: 24 }, (_, idx) => ({
        id: 100 + idx,
        slug: `filler-${idx}`,
        name: `Filler Duchy ${idx}`,
        from: 1815,
        to: 1870,
        peakYear: 1835,
        coords: [14 + (idx % 6), 49 + Math.floor(idx / 6)],
        maxAreaKm2: 90_000,
        region: "europe",
      }));
      const polesCands = collectCandidatePolities(
        polesSeed,
        [polesSeed, russiaSeed, baliSeed, ...europeanFillers],
        "November Uprising: Russian Empire vs. Polish insurgent army in Sambaliung chronicles.",
        new Set(),
      );
      expect(polesCands.some((c) => c.seed.slug === "russian-empire")).toBe(true);
      expect(polesCands.some((c) => c.seed.slug === "bali")).toBe(false);

      const panamaCands = collectCandidatePolities(
        panamaSeed,
        [panamaSeed, usaSeed, ...europeanFillers],
        "Torrijos-Carter Treaties between Panama and the United States in 1977.",
        new Set(),
      );
      expect(panamaCands.some((c) => c.seed.slug === "united-states-of-america")).toBe(true);

      expect(parseYearLabelSpan("c. 1076–77 CE")).toEqual([1076, 1077]);
      expect(parseYearLabelSpan("328–286 BCE")).toEqual([-328, -286]);
      expect(parseYearLabelSpan("Late Bronze Age")).toBeNull();
      expect(parseYearLabelSpan("mid-16th century CE")).toEqual([1531, 1570]);
      expect(parseYearLabelSpan("from mid-13th c. CE")).toEqual([1231, 1270]);
      expect(parseYearLabelSpan("early-19th century CE")).toEqual([1801, 1840]);
      expect(parseYearLabelSpan("late-12th century BCE")).toEqual([-1140, -1101]);
      expect(parseYearLabelSpan("late eighth century CE")).toEqual([761, 800]);
      expect(parseYearLabelSpan("mid-tenth century CE")).toEqual([931, 970]);
      expect(parseYearLabelSpan("second half of 16th century CE")).toEqual([1501, 1600]);
      expect(
        linkFitsChronologySpan(
          "mid-16th century CE",
          { from: 1547, to: 1699 },
          { from: 1619, to: 1676 },
        ),
      ).toBe(false);
      expect(
        linkFitsChronologySpan(
          "mid-13th century CE",
          { from: 1305, to: 1467 },
          { from: 1094, to: 1313 },
        ),
      ).toBe(false);
      expect(
        linkFitsChronologySpan(
          "mid-16th century CE",
          { from: 1547, to: 1699 },
          { from: 1375, to: 1644 },
        ),
      ).toBe(true);

      const mingSeed: SlottedPolitySeed = {
        id: 30,
        slug: "ming-dynasty",
        name: "Ming Dynasty",
        from: 1375,
        to: 1644,
        peakYear: 1500,
        coords: [114, 34],
        maxAreaKm2: 6_500_000,
        region: "east-asia",
      };
      const qingSeed: SlottedPolitySeed = {
        id: 31,
        slug: "qing-dynasty",
        name: "Qing Dynasty",
        from: 1645,
        to: 1911,
        peakYear: 1790,
        coords: [116, 40],
        maxAreaKm2: 14_700_000,
        region: "east-asia",
      };
      const qingSchema = makeScopedLinksSchema(
        qingSeed,
        new Map([[mingSeed.slug, mingSeed]]),
        new Set(["cliopatria"]),
      );
      expect(
        qingSchema.safeParse({
          links: [
            {
              targetSlug: "ming-dynasty",
              targetName: "Ming Dynasty",
              relation: "war",
              yearLabel: "1644 CE",
              summary: "Qing forces breached Shanhai Pass and seized Beijing in 1644.",
              citations: ["cliopatria"],
            },
          ],
          citations: ["cliopatria"],
        }).success,
      ).toBe(true);

      const songSeed: SlottedPolitySeed = {
        id: 32,
        slug: "song",
        name: "Song",
        from: -750,
        to: -285,
        peakYear: -500,
        coords: [115.6, 34.4],
        maxAreaKm2: 90_000,
        region: "east-asia",
      };
      const tengSeed: SlottedPolitySeed = {
        id: 33,
        slug: "teng",
        name: "Teng",
        from: -750,
        to: -451,
        peakYear: -600,
        coords: [117.1, 35.1],
        maxAreaKm2: 20_000,
        region: "east-asia",
      };
      const songSchema = makeScopedLinksSchema(
        songSeed,
        new Map([[tengSeed.slug, tengSeed]]),
        new Set(["cliopatria"]),
      );
      expect(
        songSchema.safeParse({
          links: [
            {
              targetSlug: "teng",
              targetName: "Teng",
              relation: "war",
              yearLabel: "328–286 BCE",
              summary: "King Kang of Song marched into Teng territory and annexed its lands.",
              citations: ["cliopatria"],
            },
          ],
          citations: ["cliopatria"],
        }).success,
      ).toBe(false);
      expect(
        songSchema.safeParse({
          links: [],
          noDocumentedLinksReason: "Song fought Teng here, outside that set of peers.",
          citations: ["cliopatria"],
        }).success,
      ).toBe(false);
      for (const badReason of [
        "Saint Kitts documents domestic transport without contact with these contemporary states.",
        "Chernigov records no direct contact with the other contemporary polities.",
        "Dominica records no direct interstate contact with the contemporary polities.",
        "For Yogyakarta during 1744–1829 CE, the available article gives no attested treaty.",
      ]) {
        expect(
          songSchema.safeParse({
            links: [],
            noDocumentedLinksReason: badReason,
            citations: ["cliopatria"],
          }).success,
          badReason,
        ).toBe(false);
        expect(clampNoDocumentedLinksReason(badReason), badReason).toBeUndefined();
      }
      expect(
        clampNoDocumentedLinksReason(
          "The surviving attested record for these Thuringian states documents no direct interstate contact with any contemporary polity.",
        ),
      ).toBeDefined();

      // Compile-time filter strips >20y targetGap edges (e.g. zululand->swaziland 33y) and falls back cleanly
      const zululandSeed: SlottedPolitySeed = {
        id: 34,
        slug: "zululand",
        name: "Zululand",
        from: 1820,
        to: 1897,
        peakYear: 1850,
        coords: [31.4, -28.3],
        maxAreaKm2: 50_000,
        region: "africa",
      };
      const swaziSeed: SlottedPolitySeed = {
        id: 35,
        slug: "swaziland",
        name: "Swaziland",
        from: 1885,
        to: 1907,
        peakYear: 1895,
        coords: [31.5, -26.5],
        maxAreaKm2: 17_000,
        region: "africa",
      };
      await vault.putEnrichmentPass({
        schemaVersion: 1,
        targetKind: "polity",
        slug: "zululand",
        passId: "links.graph",
        domain: "links",
        promptVersion: "links-v2.0",
        model: "test",
        synthesizedAt: new Date().toISOString(),
        evidenceSha256: "a".repeat(64),
        evidenceTier: "medium",
        citations: ["cliopatria"],
        payload: {
          links: [
            {
              targetSlug: "swaziland",
              targetName: "Swaziland",
              relation: "war",
              yearLabel: "1852 CE",
              summary: "Zulu regiments raided Swazi valleys along the Pongola frontier in 1852.",
              citations: ["cliopatria"],
            },
          ],
        },
      });

      const compiled = await buildAllPolityBriefs({
        rawPolities: [seed, zululandSeed, swaziSeed],
        cells: new Map(),
        vault,
        dossiers: [],
        entitySummaries: [],
        cities: [],
        languages: [],
        archivesIndex: null,
      });
      const brief = compiled.briefs[0];
      const zuluBrief = compiled.briefs.find((b) => b.slug === "zululand");
      expect(brief?.graphLinks).toBeUndefined();
      expect(brief?.noDocumentedLinksReason?.length).toBeGreaterThanOrEqual(20);
      expect(brief?.noDocumentedLinksReason?.length).toBeLessThanOrEqual(280);
      expect(zuluBrief?.graphLinks).toBeUndefined();
      expect(zuluBrief?.noDocumentedLinksReason).toContain("Zululand");
      vault.close();
    } finally {
      rmSync(tmpVaultDir, { recursive: true, force: true });
    }
  });

  it("enforces complete englishContrast, historiographicalNote, prose limits, and surgical contrast merge", async () => {
    const baseDossier = DossierSchema.parse({
      schemaVersion: 1,
      slug: "test-contrast-1050",
      kind: "place",
      title: "Test Coastal Corridor",
      subtitle: "Maritime trade and agricultural exchange",
      eraLabel: "1000–1200 CE",
      focalYear: 1050,
      yearSpan: [1000, 1200],
      region: "southeast-asia-oceania",
      coords: [108.1, 15.7],
      zoom: 4,
      historianIntro: {
        headline: "Coastal ports linked rice basins and ocean kilns",
        paragraphs: [
          "Coastal traders carried upland rice varieties and glazed jars between river mouths during the eleventh century.",
          "Stone inscriptions and kiln debris trace how inland rulers taxed port traffic while sailors followed seasonal winds.",
        ],
        watchFor: [
          "Track upland rice strains alongside maritime stoneware.",
          "Compare stone steles with foreign merchant reports.",
        ],
        citations: ["wdSpine"],
      },
      multilingualPerspectives: [
        {
          lang: "zh",
          langLabel: "中文",
          nativeTitle: "占婆",
          summary:
            "Chinese annals emphasized tribute missions and drought-hardy Champa rice sent to Fujian.",
          url: "https://zh.wikipedia.org/wiki/%E5%8D%A0%E5%A9%86",
          citationId: "wdSpine",
        },
        {
          lang: "ja",
          langLabel: "日本語",
          nativeTitle: "チャンパ王国",
          summary:
            "Japanese scholarship tracks Cham ceramic exports and Southeast Asian maritime trade networks.",
          url: "https://ja.wikipedia.org/wiki/%E3%83%81%E3%83%A3%E3%83%B3%E3%83%91%E7%8E%8B%E5%9B%BD",
          citationId: "wdSpine",
        },
      ],
      connections: [],
      dynastyTree: [],
      contemporaries: [],
      voices: [],
      entities: [],
      relatedCards: [],
      sources: [
        {
          id: "wdSpine",
          source: "wikidata",
          title: "Wikidata Backbone",
          license: "CC0-1.0",
          pdBasis: "cc0",
        },
      ],
    });

    const sha = "b".repeat(64);
    const validBody = {
      historianIntro: baseDossier.historianIntro,
      historiographicalNote:
        "Chinese and Japanese accounts prioritize maritime tribute and ceramic cargoes, whereas Vietnamese chronicles trace borderland campaigns.",
      multilingualContrasts: [
        {
          lang: "zh",
          englishContrast:
            "Chinese records center on Song tribute ledgers and the 1012 CE agricultural diffusion of fast-ripening rice.",
        },
        {
          lang: "ja",
          englishContrast:
            "Japanese scholarship highlights maritime ceramic stratigraphy linking Cham harbors to East Asian sea lanes.",
        },
      ],
      archivalSilences:
        "Royal Sanskrit stone stelae and Song court tribute lists survive in state collections, while the palm-leaf ledgers of coastal boatbuilders, kiln potters, seasonal sailors, and women market brokers dissolved in tropical monsoon humidity or burned in port fires.",
      mythVsEvidence: [
        {
          myth: "Medieval Southeast Asian ports operated solely as passive stops for Chinese junks.",
          evidence:
            "Excavated shipwrecks, Cham brick kilns, terracotta rice-storage jars, and bilingual Sanskrit-Cham port inscriptions demonstrate active local shipbuilding, agricultural innovation, and autonomous tax treaties across coastal bays.",
          citations: ["wdSpine"],
        },
      ],
      connectionInsights: [],
      entityBlurbs: [],
    };

    const good = validateParsedOverlay(validBody, baseDossier, "opencode-go/hy4-flash-free", sha);
    expect(good).toMatchObject({ ok: true });

    const missingContrast = validateParsedOverlay(
      { ...validBody, multilingualContrasts: [validBody.multilingualContrasts[0]] },
      baseDossier,
      "opencode-go/hy4-flash-free",
      sha,
    );
    expect(missingContrast.ok).toBe(false);
    if (!missingContrast.ok) {
      expect(missingContrast.errors.some((e) => e.includes('"ja"'))).toBe(true);
    }

    const withAiSlop = validateParsedOverlay(
      {
        ...validBody,
        archivalSilences: `${validBody.archivalSilences} This port stands as a rich tapestry of maritime commerce.`,
      },
      baseDossier,
      "opencode-go/hy4-flash-free",
      sha,
    );
    expect(withAiSlop.ok).toBe(false);

    const firstContrast = good.ok ? good.overlay.multilingualContrasts?.[0] : undefined;
    if (good.ok && firstContrast) {
      const partialOverlay = {
        ...good.overlay,
        multilingualContrasts: [firstContrast],
      };
      const merged = mergeContrastFillOverlay(partialOverlay, baseDossier, {
        multilingualContrasts: [
          {
            lang: "ja",
            englishContrast:
              "Japanese archaeology emphasizes ceramic trade cargoes linking Cham anchorages with Okinawa and Kyushu.",
          },
        ],
      });
      expect(merged.historianIntro).toEqual(partialOverlay.historianIntro);
      expect(merged.evidenceSha256).toBe(sha);
      expect(merged.multilingualContrasts?.map((c) => c.lang)).toEqual(["zh", "ja"]);

      const tmpVaultDir = mkdtempSync(join(tmpdir(), "palimpsest-fill-"));
      try {
        const vault = new Vault(tmpVaultDir);
        await vault.putSynthesis(partialOverlay);
        const dryFill = await synthesizeDossiers(vault, [baseDossier], {
          fillContrasts: true,
          modelPool: ["opencode-go/hy4-flash-free"],
          dryRun: true,
        });
        expect(dryFill).toEqual({ synthesized: 0, skipped: 0, failed: [] });
        vault.close();
      } finally {
        rmSync(tmpVaultDir, { recursive: true, force: true });
      }
    }

    const attested = new Set([1012, 1009]);
    const groundedOk = validateDossierCandidate(
      validBody,
      baseDossier,
      "anthropic/claude-haiku-5-5",
      sha,
      attested,
      64_000,
    );
    expect(groundedOk.ok).toBe(true);
    if (groundedOk.ok) {
      expect(groundedOk.compiledBytes).toBeLessThan(64_000);
      const tooBig = validateDossierCandidate(
        validBody,
        baseDossier,
        "anthropic/claude-haiku-5-5",
        sha,
        attested,
        groundedOk.compiledBytes - 10,
      );
      expect(tooBig.ok).toBe(false);
    }

    const badYear = validateDossierCandidate(
      {
        ...validBody,
        historiographicalNote:
          "Japanese archaeology in 1492 shifted focus across maritime ceramic stratigraphy.",
      },
      baseDossier,
      "anthropic/claude-haiku-5-5",
      sha,
      attested,
      64_000,
    );
    expect(badYear.ok).toBe(false);
    if (!badYear.ok) {
      expect(badYear.errors.some((e) => e.includes("1492"))).toBe(true);
    }

    const mlHtml = [
      '<section data-mw-section-id="1"><h2>Bibliographie</h2><p>Ouvrage de référence sur les ports maritimes anciens et leurs archives.</p></section>',
      '<section data-mw-section-id="2"><h2>Étymologie</h2><p>Le nom ancien provient des chroniques côtières médiévales et des inscriptions.</p></section>',
      '<section data-mw-section-id="3"><h2>Histoire et commerce maritime</h2><p>Les marchands chams exportaient céramiques, bois aromatique et riz précoce vers la Chine Song dès le XIe siècle.</p></section>',
      '<section data-mw-section-id="4"><h2>Société et artisanat</h2><p>Les potiers côtiers cuisaient des jarres de stockage pour les traversées de mousson.</p></section>',
    ].join("");
    const mlBytes = new TextEncoder().encode(
      JSON.stringify({ title: "Champa", latest: { id: 1 }, html: mlHtml }),
    );
    const mlExcerpt = collectMultilingualSectionExcerpt(mlBytes, "fr");
    expect(mlExcerpt).toBeDefined();
    expect(mlExcerpt).not.toContain("Bibliographie");
    expect(mlExcerpt?.indexOf("Histoire et commerce maritime")).toBeLessThan(
      mlExcerpt?.indexOf("Étymologie") ?? 9999,
    );
  });

  it("fills missing lens.deep domains without overwriting existing ones and guards 56 KB brief cap", () => {
    const existing = [
      {
        domain: "mind" as const,
        title: "Latin Chronicles at Monkwearmouth-Jarrow",
        summary:
          "Bede completed his Ecclesiastical History in 731 CE using monastery archives gathered across Northumbria and Rome.",
        citations: ["wp-northumbria"],
      },
      {
        domain: "material" as const,
        title: "Timber Halls at Yeavering and Lindisfarne Scriptoria",
        summary:
          "Excavations at Yeavering revealed timber feasting halls alongside seventh-century shrine enclosures and Northumbrian metalwork.",
        citations: ["wp-northumbria"],
      },
    ];
    const missing = computeMissingLensDomains(existing);
    expect(missing).toEqual(["society", "exchange"]);
    expect(fitsPolityBriefByteBudget(54_000, 1)).toBe(true);
    expect(fitsPolityBriefByteBudget(55_000, 1)).toBe(false);
    expect(fitsPolityBriefByteBudget(null, 3)).toBe(true);

    const fillSchema = makeFillMissingLensSchema(missing);
    expect(
      fillSchema.safeParse({
        lenses: [
          {
            domain: "mind",
            title: "Duplicate Domain Should Fail",
            summary:
              "Re-emitting an already covered domain must be rejected by missing-domain schema validation.",
            citations: ["wp-northumbria"],
          },
        ],
        citations: ["wp-northumbria"],
      }).success,
    ).toBe(false);

    const added = [
      {
        domain: "society" as const,
        title: "Monastic Estates and Unfree Agricultural Labor",
        summary:
          "Charters transferred whole peasant villages to northern abbeys, binding cultivators to grain and timber dues.",
        citations: ["wp-northumbria"],
      },
      {
        domain: "mind" as const,
        title: "Ignored Duplicate Mind Lens",
        summary:
          "Should be deduplicated if passed directly to mergeDeepLenses alongside existing domains.",
        citations: ["wp-northumbria"],
      },
    ];
    const merged = mergeDeepLenses(existing, added);
    expect(merged.map((l) => l.domain)).toEqual(["mind", "material", "society"]);
    expect(merged[0]?.title).toBe("Latin Chronicles at Monkwearmouth-Jarrow");
  });

  it("extracts Wikipedia infobox facts + up to 48 sections, strips <think> blocks, guards relatedDossiers, and enforces extended prose hygiene", async () => {
    const manySections = Array.from(
      { length: 30 },
      (_, i) =>
        `<section data-mw-section-id="${i + 1}"><h2>Chapter ${i + 1}</h2><p>Recorded section ${i + 1} detailing tax ledgers, irrigation works, and diplomatic treaties across provinces.</p></section>`,
    ).join("");
    const wp = parseWikipediaBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Inca_Empire",
          latest: { id: 777 },
          html: [
            '<section data-mw-section-id="0">',
            '<table class="infobox ib-country vcard"><tbody>',
            '<tr><td colspan="2" class="infobox-subheader">1438–1533/1572</td></tr>',
            '<tr><td colspan="2" class="infobox-full-data"><img alt="thumb|180px|Map" /></td></tr>',
            '<tr><th scope="row" class="infobox-label">Capital</th><td class="infobox-data">Cusco</td></tr>',
            '<tr><th scope="row" class="infobox-label">Sapa Inca</th><td class="infobox-data"></td></tr>',
            '<tr><th scope="row" class="infobox-label">• 1525–1532</th><td class="infobox-data">Huascar<sup class="mw-ref">[1]</sup></td></tr>',
            "</tbody></table>",
            "<p>Tawantinsuyu consolidated highland valleys and coastal irrigation states across the Andes.</p>",
            "</section>",
            manySections,
          ].join(""),
        }),
      ),
      "en",
    );
    expect(wp.infoboxFacts).toEqual([
      "Span/Subtitle: 1438–1533/1572",
      "Capital: Cusco",
      "Sapa Inca (1525–1532): Huascar",
    ]);
    expect(wp.leadSummary).not.toContain("Huascar");
    expect(wp.sections.length).toBe(30);

    const thinkRes = await completeJsonObject({
      modelSpec: "nvidia/minimaxai/minimax-m3.1-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nvidia",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content:
                    '<think>Draft candidate: {"draft": true}</think>\n```json\n{"ok": "verified"}\n```',
                },
              },
            ],
          }),
          { status: 200 },
        ),
    });
    expect(thinkRes.parsed).toEqual({ ok: "verified" });

    const linksSummary = formatPolityLinksSummary({
      seed: {
        id: 1,
        name: "Abbasid Caliphate",
        slug: "abbasid-caliphate",
        from: 750,
        to: 1258,
        peakYear: 850,
        coords: [44.4, 33.3],
        maxAreaKm2: 1000000,
        region: "west-asia-north-africa",
      },
      wp,
      facts: [],
      predecessors: [],
      successors: [],
      rulers: [],
      cities: [],
      languages: [],
      archives: [],
      relatedDossiers: [
        {
          slug: "merv-khayyam-observatory-1118",
          title: "Merv Observatory",
          subtitle: "Seljuk Khorasan",
          eraLabel: "1118 CE",
          focalYear: 1118,
          region: "central-asia-steppe",
          coords: [62.1, 37.6],
          distanceKm: 1200,
        },
        {
          slug: "far-future-1900",
          title: "Far Future Dossier",
          subtitle: "Out of span",
          eraLabel: "1900 CE",
          focalYear: 1900,
          region: "west-asia-north-africa",
          coords: [44.4, 33.3],
          distanceKm: 10,
        },
      ],
      sources: [],
      allowedSourceIds: new Set(["cliopatria"]),
    });
    expect(linksSummary.join("\n")).toContain("Neighboring dossiers (DIFFERENT polities/eras");
    expect(linksSummary.join("\n")).toContain("Merv Observatory (1118 CE)");
    expect(linksSummary.join("\n")).not.toContain("Far Future Dossier");
    expect(
      formatWikiExcerpts({
        seed: {
          id: 1,
          name: "Inca Empire",
          slug: "inca-empire",
          from: 1438,
          to: 1533,
          peakYear: 1525,
          coords: [-71.9, -13.5],
          maxAreaKm2: 1000000,
          region: "americas",
        },
        wp,
        facts: [],
        predecessors: [],
        successors: [],
        rulers: [],
        cities: [],
        languages: [],
        archives: [],
        relatedDossiers: [],
        sources: [],
        allowedSourceIds: new Set(["cliopatria"]),
      }).join("\n"),
    ).toContain("Sapa Inca (1525–1532): Huascar");

    for (const bad of [
      "No encyclopedic excerpt survives for this bowl.",
      "Trade was not merely coastal; it was an indelible mark on history.",
      "The Atlas of When records Chimor's mapped lifespan.",
      "In this atlas, the polity's mapped boundary closes in 1501 CE.",
      "Founded in 0 BCE along the Corinthian gulf.",
    ]) {
      const errs: string[] = [];
      checkProseStringsHygiene([bad], errs);
      expect(errs.length, bad).toBeGreaterThan(0);
    }
    const cleanAtlasErrs: string[] = [];
    checkProseStringsHygiene(
      [
        "Masmuda Berbers of the Atlas Mountains rallied behind Ibn Tumart.",
        "In the Atlas, Almohad garrisons controlled mountain passes above Marrakech.",
        "Vesalius published this atlas with more than two hundred anatomical woodcuts.",
        "Excavations in what is now southern Peru revealed not only canal locks, but stone reservoirs.",
      ],
      cleanAtlasErrs,
    );
    expect(cleanAtlasErrs).toEqual([]);
  });

  it("strips Template:Coord geo spans from Wikipedia sections/infoboxes and validates SOURCE_ADAPTERS registry", () => {
    const wp = parseWikipediaBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Aleppo",
          latest: { id: 901 },
          html: [
            '<table class="infobox"><tbody>',
            '<tr><th scope="row">Coordinates</th><td><span class="geo-inline"><span class="geo-dms">36°13′N 37°10′E</span><span class="geo">36.217; 37.167</span></span></td></tr>',
            '<tr><th scope="row">Region</th><td><span class="geography">Northern Syria</span></td></tr>',
            "</tbody></table>",
            '<section data-mw-section-id="0">',
            '<p>Aleppo stood at a crossroads of caravan routes <span class="geo-inline-hidden"><span class="geo">36.217; 37.167</span></span> between the Mediterranean and the Euphrates.</p>',
            "</section>",
            '<section data-mw-section-id="1"><h2>Citadel</h2>',
            '<p>Stone ramparts <span class="geo-default"><span class="geo-dec">36.199; 37.162</span></span> crown the central tell above the <span class="geography">limestone plateau</span>.</p>',
            "</section>",
          ].join(""),
        }),
      ),
      "en",
    );
    expect(wp.leadSummary).toBe(
      "Aleppo stood at a crossroads of caravan routes between the Mediterranean and the Euphrates.",
    );
    expect(wp.sections[0]?.paragraphs[0]).toBe(
      "Stone ramparts crown the central tell above the limestone plateau.",
    );
    expect(wp.infoboxFacts).toEqual(["Region: Northern Syria"]);

    const ids = new Set<string>();
    for (const adapter of SOURCE_ADAPTERS) {
      expect(adapter.id.length).toBeGreaterThan(0);
      expect(ids.has(adapter.id)).toBe(false);
      ids.add(adapter.id);
      expect(PdBasisSchema.safeParse(adapter.pdBasis).success).toBe(true);
      expect(adapter.entrypoint).toMatch(/^pipeline\/src\/sources\/[a-z0-9-]+\.ts$/);
    }
    expect(ids.has("wikipedia")).toBe(true);
    expect(ids.has("allmaps")).toBe(true);
  });

  it("supports Anthropic sync & Message Batches API, cache usage mapping, secret redaction, and display names", async () => {
    expect(formatModelDisplayName("anthropic/claude-haiku-5-5")).toBe("Claude Haiku 5.5");
    expect(formatModelDisplayName("anthropic/claude-haiku-4-5-20251001")).toBe("Claude Haiku 4.5");
    expect(formatModelDisplayName("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b")).toBe(
      "Nemotron 3.5 Super VL",
    );
    expect(formatModelDisplayName("nvidia/minimaxai/minimax-m3.1-flash")).toBe(
      "MiniMax M3.1 Flash",
    );

    const route = parseProviderModel("anthropic/claude-haiku-5-5");
    expect(route).toEqual({
      route: "anthropic",
      model: "claude-haiku-5-5",
      endpoint: "https://api.anthropic.com/v1/messages",
      envVar: "ANTHROPIC_API_KEY",
    });

    const redacted = redactSecret(
      "Failed with x-api-key: sk-ant-api03-secretToken123 and Bearer br-token",
      "sk-ant-api03-secretToken123",
    );
    expect(redacted).not.toContain("sk-ant-");
    expect(redacted).not.toContain("secretToken123");
    expect(redacted).not.toContain("br-token");

    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> = {};
    const syncRes = await completeJsonObject({
      modelSpec: "anthropic/claude-haiku-5-5",
      systemPrompt: "System prompt for caching",
      userPrompt: "User prompt",
      temperature: 0.2,
      maxTokens: 900,
      apiKey: "sk-ant-mock-key-123",
      fetchImpl: async (url, init) => {
        capturedUrl = String(url);
        capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
        capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            content: [
              { type: "thinking", thinking: "ignored" },
              {
                type: "text",
                text: '<think>scratch</think>\n```json\n{"headline":"Baghdad Mints","ok":true}\n```',
              },
            ],
            usage: {
              input_tokens: 120,
              cache_creation_input_tokens: 400,
              cache_read_input_tokens: 1000,
              output_tokens: 85,
            },
          }),
          { status: 200 },
        );
      },
    });
    expect(capturedUrl).toBe("https://api.anthropic.com/v1/messages");
    expect(capturedHeaders["x-api-key"]).toBe("sk-ant-mock-key-123");
    expect(capturedHeaders["anthropic-version"]).toBe("2023-06-01");
    expect(capturedHeaders["content-type"]).toBe("application/json");
    expect(capturedBody.thinking).toEqual({ type: "disabled" });
    expect(capturedBody.temperature).toBeUndefined();
    expect(capturedBody.system).toEqual([
      {
        type: "text",
        text: "System prompt for caching",
        cache_control: { type: "ephemeral" },
      },
    ]);
    expect(capturedBody.messages).toEqual([{ role: "user", content: "User prompt" }]);
    expect(syncRes.parsed).toEqual({ headline: "Baghdad Mints", ok: true });
    expect(syncRes.usage).toEqual({
      promptTokens: 1520,
      cachedTokens: 1000,
      completionTokens: 85,
    });

    const jsonl = [
      JSON.stringify({
        custom_id: "item-1",
        result: {
          type: "succeeded",
          message: {
            content: [{ type: "text", text: '{"year": 762, "city": "Baghdad"}' }],
            usage: {
              input_tokens: 1_000_000,
              cache_creation_input_tokens: 1_000_000,
              cache_read_input_tokens: 1_000_000,
              output_tokens: 1_000_000,
            },
          },
        },
      }),
      JSON.stringify({
        custom_id: "item-2",
        result: { type: "errored", error: { message: "Overloaded" } },
      }),
    ].join("\n");
    const parsedLines = await fetchAnthropicBatchResults(
      "https://api.anthropic.com/v1/messages/batches/msgbatch_0/results",
      {
        apiKey: "sk-ant-mock-fetch",
        fetchImpl: async () => new Response(jsonl, { status: 200 }),
      },
    );
    expect(parsedLines).toHaveLength(2);
    expect(parsedLines[0]?.ok).toBe(true);
    expect(parsedLines[0]?.data).toEqual({ year: 762, city: "Baghdad" });
    expect(parsedLines[1]).toEqual({ customId: "item-2", ok: false, error: "Overloaded" });

    let pollCount = 0;
    let submittedSystemCacheControl: unknown;
    const batchOut = await runAnthropicBatchJson(
      [
        {
          customId: "item-1",
          model: "anthropic/claude-haiku-5-5",
          systemPrompt: "sys",
          userPrompt: "usr",
          maxTokens: 400,
        },
      ],
      {
        apiKey: "sk-ant-mock-batch",
        maxUsd: 1,
        pollIntervalMs: 0,
        fetchImpl: async (url, init) => {
          const target = String(url);
          if (target.endsWith("/v1/messages/batches") && init?.method === "POST") {
            const payload = JSON.parse(String(init.body ?? "{}")) as {
              requests?: Array<{ params?: { system?: Array<{ cache_control?: unknown }> } }>;
            };
            submittedSystemCacheControl = payload.requests?.[0]?.params?.system?.[0]?.cache_control;
            return new Response(
              JSON.stringify({ id: "msgbatch_1", processing_status: "in_progress" }),
              { status: 200 },
            );
          }
          if (target.endsWith("/v1/messages/batches/msgbatch_1")) {
            pollCount += 1;
            return new Response(
              JSON.stringify({
                id: "msgbatch_1",
                processing_status: "ended",
                results_url: "https://api.anthropic.com/v1/messages/batches/msgbatch_1/results",
              }),
              { status: 200 },
            );
          }
          return new Response(jsonl.split("\n")[0], { status: 200 });
        },
      },
    );
    expect(pollCount).toBe(1);
    expect(submittedSystemCacheControl).toEqual({ type: "ephemeral", ttl: "1h" });
    expect(batchOut.totalUsd).toBeCloseTo(0.05 + 0.005 + 0.1 + 0.25, 6);
    expect(batchOut.budgetHalted).toBe(false);

    await expect(
      runAnthropicBatchJson(
        [
          {
            customId: "over-budget",
            model: "anthropic/claude-haiku-4-5-20251001",
            systemPrompt: "sys",
            userPrompt: "usr",
            maxTokens: 4000,
          },
        ],
        { apiKey: "sk-ant-mock", maxUsd: 0.001 },
      ),
    ).rejects.toThrow(/preflight estimate/i);
  });

  it("unwraps nested Wikipedia infobox subtables recursively while skipping succession boxes", () => {
    const wp = parseWikipediaBundle(
      new TextEncoder().encode(
        JSON.stringify({
          title: "Sasanian_Empire",
          latest: { id: 888 },
          html: [
            '<section data-mw-section-id="0">',
            '<table class="infobox ib-country"><tbody>',
            '<tr><th scope="row">Capital</th><td>Ctesiphon</td></tr>',
            '<tr><td colspan="2"><table class="infobox-subbox"><tbody>',
            '<tr><th scope="row">Shahanshah</th><td></td></tr>',
            '<tr><th scope="row">• 224–242</th><td>Ardashir I</td></tr>',
            '<tr><th scope="row">• 531–579</th><td>Khosrow I</td></tr>',
            "</tbody></table></td></tr>",
            '<tr><td colspan="2"><table class="infobox-subbox"><tbody>',
            '<tr><th colspan="2">Preceded by</th><th colspan="2">Succeeded by</th></tr>',
            "<tr><td>← Parthian Empire</td><td>Rashidun Caliphate →</td></tr>",
            "</tbody></table></td></tr>",
            '<tr><td colspan="2"><table class="navbox"><tbody>',
            '<tr><th scope="row">NavLink</th><td>Ignored Nav</td></tr>',
            "</tbody></table></td></tr>",
            "</tbody></table>",
            "<p>The Sasanian Empire ruled Iran and Mesopotamia from Ctesiphon across four centuries.</p>",
            "</section>",
          ].join(""),
        }),
      ),
      "en",
    );
    expect(wp.infoboxFacts).toEqual([
      "Capital: Ctesiphon",
      "Shahanshah (224–242): Ardashir I",
      "Shahanshah (531–579): Khosrow I",
    ]);
  });

  it("extracts attested years with abbreviated ranges and catches ungrounded synthesis years", () => {
    const attested = extractAttestedYears([
      "Napoleon crowned himself in 1804–08; later wars spanned 1914-18 and treaties ran 2024–25.",
      "The Maurya Empire lasted 322–185 BC after Alexander died in 323 BCE, while Pliny wrote in AD 79.",
      "Napata foi construída por volta de 1450 a.C. (see also 1200 av. J.-C. and 1069 to 945 BCE).",
      "Carved as fortifications between 600 and 800, during Aksum, by between 500 and 700 artisans.",
      "Ignore URL years https://en.wikipedia.org/wiki/1999_war and QIDs Q1776.",
    ]);
    for (const y of [
      1804, 1808, 1914, 1918, 2024, 2025, 600, 800, -322, -185, -323, -1450, -1200, -1069, -945, 79,
    ]) {
      expect(attested.has(y), `expected attested year ${y}`).toBe(true);
    }
    expect(attested.has(500)).toBe(false);
    expect(attested.has(700)).toBe(false);
    expect(attested.has(1069)).toBe(false);
    expect(attested.has(1450)).toBe(false);
    expect(attested.has(1999)).toBe(false);
    expect(attested.has(1776)).toBe(false);

    const goodPayload = {
      step: 1,
      population: 1850,
      reignStart: -322,
      reignEnd: -185,
      entityId: "e-cma-1917.1043",
      arcId: "arc-hattusa-ugarit-nile-1177",
      blurb: "Consolidated territory in 322–185 BC (Q1776, see https://example.org/1984).",
      citations: ["wp-maurya-1995"],
    };
    expect(extractClaimedYears(goodPayload)).toEqual([-322, -185]);
    expect(auditCandidateGrounding(goodPayload, attested)).toEqual({
      ok: true,
      ungroundedYears: [],
      totalYears: 2,
    });

    const badPayload = {
      reignStart: 1526,
      blurb: "Reigned during 1804–08 and died in 1821.",
      citations: ["wp-test"],
    };
    expect(auditCandidateGrounding(badPayload, attested)).toEqual({
      ok: false,
      ungroundedYears: [1526, 1821],
      totalYears: 4,
    });
  });

  it("parses multilingual BCE ranges, bare between-year clauses, and Claude 5.x model variants", async () => {
    const mlAttested = extractAttestedYears([
      "Fundada em 1450–1400 a.C. em Napata.",
      "Échanges entre 1200–1150 av. J.-C. et 1050–900 v. Chr., puis 1069 to 945 a.C.",
      "The workshop employed between 500 and 700, during peak harvest, and between 500 and 700 artisans.",
      "Counted between 500 and 700, artisans working 500-700 hours (pp. 120-145).",
      "Ceremonial vessel dated 770–890 (radiocarbon date, 95% probability).",
      "Lalibela flourished in 1201 CE.",
    ]);
    for (const y of [-1450, -1400, -1200, -1150, -1050, -900, -1069, -945, 770, 890, 1201]) {
      expect(mlAttested.has(y), `expected attested year ${y}`).toBe(true);
    }
    for (const y of [1450, 1400, 1200, 1150, 1050, 900, 1069, 945, 500, 700, 120, 145]) {
      expect(mlAttested.has(y), `unexpected year ${y}`).toBe(false);
    }

    expect(
      auditCandidateGrounding(
        { summary: "Founded around 1450 BCE and active by 1400 BCE." },
        mlAttested,
      ),
    ).toEqual({ ok: true, ungroundedYears: [], totalYears: 2 });
    expect(auditCandidateGrounding({ summary: "Rebuilt in 1450 CE." }, mlAttested)).toEqual({
      ok: false,
      ungroundedYears: [1450],
      totalYears: 1,
    });
    expect(
      auditCandidateGrounding({ summary: "Churches were carved between 600 and 800." }, mlAttested),
    ).toEqual({ ok: false, ungroundedYears: [600, 800], totalYears: 2 });
    expect(
      auditCandidateGrounding(
        { summary: "Churches were carved between 600 and 800 by local masons." },
        mlAttested,
      ),
    ).toEqual({ ok: false, ungroundedYears: [600, 800], totalYears: 2 });

    const claudeCases: Array<[string, { type: string }]> = [
      ["claude-haiku-5-5", { type: "disabled" }],
      ["claude-sonnet-5-5", { type: "between_tools" }],
      ["claude-opus-5-5", { type: "between_tools" }],
      ["claude-fable-5-2", { type: "adaptive" }],
    ];
    for (const [model5, expectedThinking] of claudeCases) {
      const params = buildAnthropicMessageParams({
        model: model5,
        systemPrompt: "sys",
        userPrompt: "usr",
        temperature: 0.4,
      });
      expect(params.thinking).toEqual(expectedThinking);
      expect("temperature" in params).toBe(false);
    }

    const sanitizedBatch = await runAnthropicBatchJson(
      [
        {
          customId: `culture:ia-ocr-${"a".repeat(60)}`,
          model: "anthropic/claude-sonnet-5-5",
          systemPrompt: "sys",
          userPrompt: "usr",
          maxTokens: 200,
        },
      ],
      {
        apiKey: "sk-ant-mock-batch",
        maxUsd: 1,
        pollIntervalMs: 0,
        fetchImpl: async (url, init) => {
          const target = String(url);
          if (target.endsWith("/v1/messages/batches") && init?.method === "POST") {
            const payload = JSON.parse(String(init.body ?? "{}")) as {
              requests: Array<{ custom_id: string }>;
            };
            const submittedId = payload.requests[0]?.custom_id ?? "";
            expect(submittedId).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
            return new Response(
              JSON.stringify({
                id: "msgbatch_sanitized",
                processing_status: "ended",
                results_url: `https://api.anthropic.com/v1/messages/batches/msgbatch_sanitized/results?id=${encodeURIComponent(submittedId)}`,
              }),
              { status: 200 },
            );
          }
          const submittedId = new URL(target).searchParams.get("id") ?? "";
          return new Response(
            JSON.stringify({
              custom_id: submittedId,
              result: {
                type: "succeeded",
                message: {
                  content: [{ type: "text", text: '{"ok":true}' }],
                  usage: { input_tokens: 10, output_tokens: 5 },
                },
              },
            }),
            { status: 200 },
          );
        },
      },
    );
    expect(sanitizedBatch.results[0]?.customId).toBe(`culture:ia-ocr-${"a".repeat(60)}`);
    expect(sanitizedBatch.results[0]?.ok).toBe(true);

    const claude4 = buildAnthropicMessageParams({
      model: "claude-haiku-4-5-20251001",
      systemPrompt: "sys",
      userPrompt: "usr",
      temperature: 0.4,
    });
    expect("thinking" in claude4).toBe(false);
    expect(claude4.temperature).toBe(0.4);
  });

  it("handles multilingual BCE connectors, prefix word boundaries, and quantity/numeric guards", () => {
    const mlConnectors = extractAttestedYears([
      "Ocupado entre 1500 y 300 a.C., y reconstruido 1479 a 1458 a.C.",
      "Olmèques 1450 à 400 av. J.-C. et 1200 et 1150 av. J.-C.",
      "Zwischen 1050 und 900 v. Chr. sowie von 1050 bis 900 v. Chr.",
      "Compact 1450–400 a.C. and 322–15 BC.",
    ]);
    for (const y of [
      -1500, -300, -1479, -1458, -1450, -400, -1200, -1150, -1050, -900, -322, -15,
    ]) {
      expect(mlConnectors.has(y), `expected attested year ${y}`).toBe(true);
    }
    for (const bad of [-1400, -315, 1500, 1479, 1450, 1200, 1050]) {
      expect(mlConnectors.has(bad), `unexpected year ${bad}`).toBe(false);
    }

    for (const sentence of [
      "Buddhist realms 700–800 flourished.",
      "Tang poems 700–800 circulated.",
      "Medieval pilgrims 700–800 traveled.",
      "Imported guano 700–800 arrived.",
      "Active 700–800 in coastal cities.",
    ]) {
      expect(extractClaimedYears({ summary: sentence })).toEqual([700, 800]);
    }

    for (const nonYear of [
      "See folios 120-145 and plates 120-145 (inv. 120-145, pp. 120-145).",
      "Employed between 500 and 700 during peak harvest and between 500 and 700 in the harvest.",
      "Employed between 500 and 700, skilled artisans shaped 300–400 bronze vessels and 500–700 skilled artisans.",
      "Catalog IDs 199-200-450, population 500-700,000, ratio 100-200.5.",
    ]) {
      expect(extractClaimedYears({ summary: nonYear }), nonYear).toEqual([]);
    }

    expect(extractClaimedYears({ summary: "Built between 500 and 700 during the reign." })).toEqual(
      [500, 700],
    );
    expect(
      extractClaimedYears({ summary: "Carved between 600 and 800 in the dry season." }),
    ).toEqual([600, 800]);
  });

  it("extracts 2030-4000 BCE and av.J.-C., closes ADJ_MODIFIER_RE verb/prep bypasses, and guards % and ABBR_CE_RANGE_RE", () => {
    const oldKingdomAttested = extractAttestedYears([
      "Old Kingdom spanned 2686–2181 BCE, 2686 y 2181 a. C., and Djoser reigned 2686–2667 BCE.",
      "En Syrie, période 2500 à 2400 av.J.-C.",
    ]);
    for (const y of [-2686, -2181, -2667, -2500, -2400]) {
      expect(oldKingdomAttested.has(y), `expected attested year ${y}`).toBe(true);
    }
    expect(
      auditCandidateGrounding(
        { rulerProfiles: [{ name: "Djoser", reignStart: -2686, reignEnd: -2667 }] },
        oldKingdomAttested,
      ),
    ).toEqual({ ok: true, ungroundedYears: [], totalYears: 2 });

    for (const verbOrPrep of [
      "The dynasty flourished 700–800 minting gold coins.",
      "The period 700–800 saw coastal cities expand.",
      "Active 700–800 under local cities.",
      "Fought 700–800 against nomadic troops.",
      "Thrived 700–800 within walled cities.",
      "Ruled 700–800 over coastal villages.",
    ]) {
      expect(extractClaimedYears({ summary: verbOrPrep }), verbOrPrep).toEqual([700, 800]);
    }

    for (const nonYear of [
      "Found 300–400 hand-carved vessels and between 500 and 700, highly skilled artisans.",
      "Grew 500–700% over the decade and rose 500–700 % later.",
      "Index 1910-20.5 rose.",
      "See pp. 1910-20.",
      "Catalog 1910-20-30.",
      "Population 1000-1200,000.",
    ]) {
      expect(extractClaimedYears({ summary: nonYear }), nonYear).toEqual([]);
    }

    expect(extractClaimedYears({ summary: "Crowned 1804–08 and rebuilt 1910–20." })).toEqual([
      1804, 1808, 1910, 1920,
    ]);
    expect(extractClaimedYears({ summary: "Occupied 1000–1460s in pre-1914 records." })).toEqual([
      1000, 1914,
    ]);

    for (const [sample, expected] of [
      ["entre los años 185 a 73 a. C.", [-185, -73]],
      ["around 187 to 75 BCE", [-187, -75]],
      ["185–73 BCE", [-185, -73]],
      ["280–64 BC", [-280, -64]],
      ["281 – 63 BC", [-281, -63]],
      ["332-30 a. C.", [-332, -30]],
      ["2686–81 BCE", [-2686, -2681]],
      ["1804–08 CE", [1804, 1808]],
      ["lower elevations (1300-1400m)", []],
      ["Size 1910-20m.", []],
    ] as const) {
      expect([...extractAttestedYears([sample])], sample).toEqual(expected);
      expect(extractClaimedYears({ summary: sample }), sample).toEqual(expected);
    }
  });

  it("streams NIM MiniMax SSE responses, aborts stalled streams, and enforces 4s 429/503 backoff", async () => {
    expect(NIM_MODEL_TUNING["minimaxai/minimax-m3.1-flash"].streamIdleTimeoutMs).toBe(45_000);

    const parsedSse = parseSseCompletionText(
      [
        ": keep-alive",
        'data: {"choices":[{"delta":{"reasoning_content":"hidden"}}]}',
        'data: {"choices":[{"delta":{"content":"{\\"ok\\": "}}]}',
        'data: {"choices":[{"delta":{"content":"true}"},"finish_reason":"stop"}],"usage":{"prompt_tokens":120,"completion_tokens":14,"prompt_tokens_details":{"cached_tokens":80}}}',
        "data: [DONE]",
      ].join("\n"),
      "nvidia/minimaxai/minimax-m3.1-flash",
      "sk-test",
    );
    expect(parsedSse).toEqual({
      content: '{"ok": true}',
      usage: { promptTokens: 120, cachedTokens: 80, completionTokens: 14 },
    });

    const sseBodyParts = [
      'data: {"choices":[{"delta":{"reasoning_content":"skip"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"{\\"city\\":"}}]}\n',
      '\ndata: {"choices":[{"delta":{"content":" \\"Chang\'an\\"}"}}]}\n\ndata: {"choices":[],"usage":{"prompt_tokens":50,"completion_tokens":8}}\n\ndata: [DONE]\n',
    ];
    let seenMiniMaxBody: Record<string, unknown> = {};
    const sseRes = await completeJsonObject({
      modelSpec: "nvidia/minimaxai/minimax-m3.1-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nim",
      fetchImpl: async (_url, init) => {
        seenMiniMaxBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        const enc = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            for (const part of sseBodyParts) controller.enqueue(enc.encode(part));
            controller.close();
          },
        });
        return new Response(stream, {
          status: 200,
          headers: { "Content-Type": "text/event-stream" },
        });
      },
    });
    expect(seenMiniMaxBody.stream).toBe(true);
    expect(seenMiniMaxBody.stream_options).toEqual({ include_usage: true });
    expect(seenMiniMaxBody.reasoning_effort).toBe("low");
    expect(seenMiniMaxBody.response_format).toEqual({ type: "json_object" });
    expect(seenMiniMaxBody.reasoning_split).toBeUndefined();
    expect(seenMiniMaxBody.thinking).toBeUndefined();
    expect(seenMiniMaxBody.extra_body).toBeUndefined();
    expect(sseRes.parsed).toEqual({ city: "Chang'an" });
    expect(sseRes.usage).toEqual({ promptTokens: 50, cachedTokens: 0, completionTokens: 8 });

    let seenNemotronBody: Record<string, unknown> = {};
    await completeJsonObject({
      modelSpec: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nim",
      fetchImpl: async (_url, init) => {
        seenNemotronBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"fast":true}' } }] }),
          { status: 200 },
        );
      },
    });
    expect(seenNemotronBody.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(seenNemotronBody.stream).toBeUndefined();

    let stallCalls = 0;
    const stallRes = await completeJsonObject({
      modelSpec: "nvidia/minimaxai/minimax-m3.1-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nim",
      retries: 1,
      retryDelayMs: 0,
      streamIdleTimeoutMs: 40,
      fetchImpl: async () => {
        stallCalls += 1;
        const enc = new TextEncoder();
        if (stallCalls === 1) {
          const stalled = new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"{"}}]}\n\n'));
            },
          });
          return new Response(stalled, {
            status: 200,
            headers: { "Content-Type": "text/event-stream" },
          });
        }
        return new Response(
          'data: {"choices":[{"delta":{"content":"{\\"recovered\\":true}"}}]}\ndata: [DONE]\n',
          { status: 200, headers: { "Content-Type": "text/event-stream" } },
        );
      },
    });
    expect(stallCalls).toBe(2);
    expect(stallRes.parsed).toEqual({ recovered: true });

    expect(computeRetryDelayMs({ status: 429, attempt: 0, randomFn: () => 0.5 })).toBe(4500);
    expect(computeRetryDelayMs({ status: 429, attempt: 1, randomFn: () => 0 })).toBe(8000);
    expect(computeRetryDelayMs({ status: 503, attempt: 2, randomFn: () => 0 })).toBe(16000);
    expect(
      computeRetryDelayMs({ status: 429, attempt: 0, retryAfterMs: 12000, randomFn: () => 0 }),
    ).toBe(12000);
    expect(computeRetryDelayMs({ status: 500, attempt: 0, randomFn: () => 0 })).toBe(1200);
    expect(computeRetryDelayMs({ status: 429, attempt: 0, retryDelayMs: 0 })).toBe(0);

    let calls503 = 0;
    const res503 = await completeJsonObject({
      modelSpec: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-test-nim",
      retryDelayMs: 0,
      fetchImpl: async () => {
        calls503 += 1;
        if (calls503 === 1) {
          return new Response("busy", { status: 503, headers: { "Retry-After": "0" } });
        }
        return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":503}' } }] }), {
          status: 200,
        });
      },
    });
    expect(calls503).toBe(2);
    expect(res503.parsed).toEqual({ ok: 503 });
  });

  it("extracts contextual 3-digit attested years while excluding unit counts and claimed bare 3-digit numbers", () => {
    const attested = extractAttestedYears([
      "Battle of Nahrawan in 658 settled succession.",
      "Reforms began in May 686 after the drought.",
      "By 780, the old grain tax collapsed; plague struck around 541; withdrawal about 410.",
      "From 835 to 844, Sunyer I ruled; earliest ruler Oriol (807).",
      "By the end of the year 851, forces withdrew after the 843 Treaty of Verdun.",
      "In 25 B.C., Aelius Gallus marched south.",
      "Shang dynasty in 1046/45 BC and Hugh I 989/91–1040.",
      "History (Unification): c. 965",
      "Established: 872",
      "Tributary to Franks: 745",
      "The town counted in 500 artisans and between 500 and 700 artisans.",
    ]);
    for (const y of [
      658, 686, 780, 541, 410, 835, 844, 807, 851, 843, -25, -1046, -1045, 989, 991, 1040, 965, 872,
      745,
    ]) {
      expect(attested.has(y), `expected attested year ${y}`).toBe(true);
    }
    expect(attested.has(500)).toBe(false);
    expect(attested.has(700)).toBe(false);
    expect(attested.has(-45)).toBe(false);
    expect(extractClaimedYears({ summary: "By 780, the city counted in 500 artisans." })).toEqual(
      [],
    );
  });

  const makeMinyueCtx = () => ({
    seed: {
      id: 77,
      name: "Minyue",
      slug: "minyue",
      from: -334,
      to: -110,
      peakYear: -202,
      coords: [119.3, 26.1] as [number, number],
      maxAreaKm2: 120_000,
      region: "east-asia" as const,
    },
    wp: {
      title: "Minyue",
      url: "https://en.wikipedia.org/wiki/Minyue",
      revision: 1,
      lang: "en",
      leadSummary: "Minyue emerged in 334 BCE and was annexed by Han in 111 BCE.",
      infoboxFacts: ["Established: 334 BCE", "Disestablished: 111 BCE"],
      leadParagraphs: [
        {
          text: "Wuzhu ruled as king from 202 BCE after supporting Liu Bang, while Yingchuan troops arrived in 138 BCE.",
          links: [],
        },
      ],
      sections: [
        {
          heading: "History",
          paragraphs: [
            "King Zou Ying reigned 190–160 BCE and fought maritime campaigns in 138 BCE.",
          ],
        },
      ],
    },
    facts: [{ label: "Lifespan", value: "334–110 BCE" }],
    predecessors: [],
    successors: [],
    rulers: [],
    cities: [],
    languages: [],
    archives: [],
    relatedDossiers: [
      {
        slug: "alexandria-maurya-250bce",
        title: "Alexandria & Maurya",
        subtitle: "Ashoka",
        eraLabel: "250 BCE",
        focalYear: -250,
        region: "south-asia" as const,
        coords: [85.1, 25.6] as [number, number],
        distanceKm: 3500,
      },
    ],
    sources: [],
    allowedSourceIds: new Set(["wp-minyue", "cliopatria"]),
  });

  it("normalizes BCE signs, rejects ungrounded/neighbor-bleed years, and enforces 56 KB cap on polities", () => {
    const ctx = makeMinyueCtx();
    const attestedYears = extractAttestedYears(collectPolityAttestedTexts(ctx));
    expect(attestedYears.has(-250)).toBe(false);
    const tier = measurePolityEvidenceTier(ctx);

    const validPolityDraft = {
      headline: "Coastal Yue kingdom of Fujian that balanced Han alliances with maritime autonomy.",
      overview: [
        "Founded along the Min River basin after 334 BCE, Minyue united coastal Yue towns around Ye and fortified mountain passes.",
        "Bronze foundries, river shipyards, and ceramic kilns supplied coastal trade while kings negotiated tribute terms with Han envoys.",
      ],
      turningPoints: [
        {
          year: 334,
          dateLabel: "334 BCE",
          title: "Foundation of Minyue",
          detail: "Yue nobles established an autonomous kingdom along the Fujian coast in 334 BCE.",
          citations: ["wp-minyue"],
        },
        {
          year: 111,
          dateLabel: "111 BCE",
          title: "Han annexation",
          detail:
            "Han naval and overland columns dissolved the kingdom and resettled households in 111 BCE.",
          citations: ["wp-minyue", "cliopatria"],
        },
      ],
      connectedWorld: "Linked Fujian coastal shipyards to Nanyue ports and Han frontier garrisons.",
      citations: ["wp-minyue", "cliopatria"],
    };
    const okPolity = validatePolityCandidate(
      validPolityDraft,
      ctx,
      "nvidia/minimaxai/minimax-m3.1-flash",
      "a".repeat(64),
      tier,
      { attestedYears },
    );
    expect(okPolity.ok).toBe(true);
    if (okPolity.ok) {
      expect(okPolity.overlay.turningPoints.map((t) => t.year)).toEqual([-334, -111]);
    }

    const bleedPolity = validatePolityCandidate(
      {
        ...validPolityDraft,
        turningPoints: [
          ...validPolityDraft.turningPoints,
          {
            year: 250,
            dateLabel: "250 BCE",
            title: "Mauryan neighbor bleed",
            detail: "Borrowed neighbor dossier year 250 BCE.",
            citations: ["wp-minyue"],
          },
        ],
      },
      ctx,
      "nvidia/minimaxai/minimax-m3.1-flash",
      "a".repeat(64),
      tier,
      { attestedYears },
    );
    expect(bleedPolity.ok).toBe(false);
    if (!bleedPolity.ok) expect(bleedPolity.error).toContain("-250");

    const tmpRoot = mkdtempSync(join(tmpdir(), "palimpsest-brief-cap-"));
    try {
      mkdirSync(join(tmpRoot, "data/api/v1/polities"), { recursive: true });
      writeFileSync(
        join(tmpRoot, "data/api/v1/polities/minyue.json"),
        JSON.stringify({ slug: "minyue", pad: "x".repeat(56_500) }),
      );
      const overCapPolity = validatePolityCandidate(
        validPolityDraft,
        ctx,
        "nvidia/minimaxai/minimax-m3.1-flash",
        "a".repeat(64),
        tier,
        { rootDir: tmpRoot, attestedYears },
      );
      expect(overCapPolity.ok).toBe(false);
      if (!overCapPolity.ok) expect(overCapPolity.error).toContain("56 KB cap");
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("validates almanac BCE signs, grounding, 56 KB cap, and 12k tokens with MiniMax streaming", async () => {
    expect(ALMANAC_MAX_TOKENS).toBe(12_000);
    const ctx = makeMinyueCtx();
    const attestedYears = extractAttestedYears(collectPolityAttestedTexts(ctx));
    const tmpRoot = mkdtempSync(join(tmpdir(), "palimpsest-almanac-cap-"));
    try {
      mkdirSync(join(tmpRoot, "data/api/v1/polities"), { recursive: true });
      writeFileSync(
        join(tmpRoot, "data/api/v1/polities/minyue.json"),
        JSON.stringify({ slug: "minyue", pad: "x".repeat(55_500) }),
      );

      const work: AlmanacWorkItem = {
        item: { ctx, evidenceSha256: "b".repeat(64) },
        rootDir: tmpRoot,
        evidenceTier: "medium",
        isDossierHost: false,
        verifiedUrls: new Set(["https://en.wikipedia.org/wiki/Han_dynasty"]),
        attestedYears,
        userPrompt: "almanac prompt",
      };
      const goodAlmanac = {
        rulerProfiles: [
          {
            name: "Zou Ying",
            role: "King of Minyue",
            reignStart: 190,
            reignEnd: 160,
            reignLabel: "r. 190–160 BCE",
            portrait:
              "Consolidated coastal Min River shipyards and mountain forts while managing diplomatic friction with neighboring Han commanderies.",
            citations: ["wp-minyue"],
          },
        ],
        warsAndShocks: [
          {
            year: 138,
            dateLabel: "138 BCE",
            kind: "war",
            title: "Intervention in Dongou",
            summary:
              "Minyue troops besieged Dongou along the Zhejiang coast, prompting Han naval intervention in 138 BCE.",
            outcome: "Han fleet relieved Dongou and forced Minyue forces to withdraw south.",
            citations: ["wp-minyue"],
          },
        ],
        achievements: [
          {
            title: "Coastal shipyard networks",
            detail:
              "Timbered river ports along the Min estuary built oared coastal galleys linking Fujian harbors with southern Yue markets.",
            citations: ["wp-minyue"],
          },
        ],
        disachievements: [
          {
            title: "Forced Han resettlement",
            detail:
              "Dynastic factionalism and repeated raids triggered Han armies to annex the valley and deport Yue populations north.",
            citations: ["cliopatria"],
          },
        ],
        culturalCuts: [
          {
            domain: "trade",
            title: "Maritime Yue pottery and timber routes",
            essay:
              "Coastal towns along the Min estuary traded stamped stoneware, bamboo timber, and dried marine goods along sheltered shoals between Zhejiang and Nanyue, sustaining multilingual port neighborhoods that later Han garrisons struggled to tax directly.",
            citations: ["wp-minyue"],
          },
        ],
        strangeTruths: [
          {
            title: "Relocated kingdom population",
            detail:
              "After the 111 BCE conquest, Han commanders ordered mass migration of Minyue households to the Huai and Yangtze valleys.",
            citations: ["wp-minyue"],
          },
        ],
        citations: ["wp-minyue", "cliopatria"],
      };
      const overCapAlmanac = validateAlmanacDraft(
        goodAlmanac,
        work,
        "nvidia/minimaxai/minimax-m3.1-flash",
      );
      expect(overCapAlmanac.ok).toBe(false);
      if (!overCapAlmanac.ok) expect(overCapAlmanac.error).toContain("56 KB cap");

      rmSync(join(tmpRoot, "data/api/v1/polities/minyue.json"));
      const okAlmanac = validateAlmanacDraft(
        goodAlmanac,
        work,
        "nvidia/minimaxai/minimax-m3.1-flash",
      );
      expect(okAlmanac.ok).toBe(true);
      if (okAlmanac.ok) {
        const payload = okAlmanac.record.payload as {
          rulerProfiles: Array<{ reignStart?: number; reignEnd?: number }>;
          warsAndShocks: Array<{ year: number }>;
        };
        expect(payload.rulerProfiles[0]?.reignStart).toBe(-190);
        expect(payload.rulerProfiles[0]?.reignEnd).toBe(-160);
        expect(payload.warsAndShocks[0]?.year).toBe(-138);
      }

      const badYearAlmanac = validateAlmanacDraft(
        {
          ...goodAlmanac,
          warsAndShocks: [
            {
              ...goodAlmanac.warsAndShocks[0],
              year: 777,
              dateLabel: "777 CE",
            },
          ],
        },
        work,
        "nvidia/minimaxai/minimax-m3.1-flash",
      );
      expect(badYearAlmanac.ok).toBe(false);
      if (!badYearAlmanac.ok) expect(badYearAlmanac.error).toContain("777");

      const sanitizedAlmanac = validateAlmanacDraft(
        {
          ...goodAlmanac,
          rulerProfiles: [
            {
              ...goodAlmanac.rulerProfiles[0],
              reignStart: -190,
              reignEnd: -160,
              reignLabel: undefined,
              humanDetail: "Too short",
            },
          ],
          warsAndShocks: Array.from({ length: 10 }, () => ({
            ...goodAlmanac.warsAndShocks[0],
            kind: "battle",
          })),
          culturalCuts: [
            {
              ...goodAlmanac.culturalCuts[0],
              domain: "architecture",
              signatureDetail: "Tiny note",
            },
            {
              ...goodAlmanac.culturalCuts[0],
              domain: "art",
              title: "Duplicate art entry",
            },
          ],
        },
        work,
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
      );
      expect(sanitizedAlmanac.ok).toBe(true);
      if (sanitizedAlmanac.ok) {
        const p = sanitizedAlmanac.record.payload as {
          rulerProfiles: Array<{ reignLabel: string; humanDetail?: string }>;
          warsAndShocks: Array<{ kind: string }>;
          culturalCuts: Array<{ domain: string; signatureDetail?: string }>;
        };
        expect(p.rulerProfiles[0]?.reignLabel).toBe("r. 190–160 BCE");
        expect(p.rulerProfiles[0]?.humanDetail).toBeUndefined();
        expect(p.warsAndShocks).toHaveLength(8);
        expect(p.warsAndShocks[0]?.kind).toBe("war");
        expect(p.culturalCuts).toHaveLength(1);
        expect(p.culturalCuts[0]?.domain).toBe("art");
        expect(p.culturalCuts[0]?.signatureDetail).toBeUndefined();
      }

      const prevFetch = globalThis.fetch;
      let capturedMaxTokens = 0;
      let capturedStream: unknown;
      const seenRepairModels: string[] = [];
      globalThis.fetch = (async (_url, init) => {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        seenRepairModels.push(String(body.model));
        capturedMaxTokens = Number(body.max_tokens);
        capturedStream = body.stream;
        if (seenRepairModels.length === 1 && String(body.model).includes("nemotron")) {
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      ...goodAlmanac,
                      warsAndShocks: [{ ...goodAlmanac.warsAndShocks[0], year: 777 }],
                    }),
                  },
                },
              ],
            }),
            { status: 200 },
          );
        }
        return new Response(
          `data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify(goodAlmanac) } }] })}\ndata: [DONE]\n`,
          { status: 200, headers: { "Content-Type": "text/event-stream" } },
        );
      }) as typeof fetch;
      const prevNimKey = process.env.NVIDIA_API_KEY;
      process.env.NVIDIA_API_KEY = "sk-test-almanac";
      try {
        const gen = await generateAndRepairAlmanac(
          work,
          () => ({
            modelSpec: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
            fallbackModels: ["nvidia/minimaxai/minimax-m3.1-flash"],
          }),
          createTelemetryState(),
          "low",
        );
        expect(seenRepairModels).toEqual([
          "nvidia/nemotron-3.5-super-vl-120b-a12b",
          "minimaxai/minimax-m3.1-flash",
        ]);
        expect(capturedMaxTokens).toBe(12_000);
        expect(capturedStream).toBe(true);
        expect(gen.model).toBe("nvidia/minimaxai/minimax-m3.1-flash");
        expect(gen.slug).toBe("minyue");
      } finally {
        globalThis.fetch = prevFetch;
        if (prevNimKey === undefined) delete process.env.NVIDIA_API_KEY;
        else process.env.NVIDIA_API_KEY = prevNimKey;
      }
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("routes Fireworks Nexus requests, redacts fw_/nvapi- keys, resolves display names and $0 rates", async () => {
    expect(formatModelDisplayName("fireworks/firerouter")).toBe("Fireworks Firerouter");
    expect(formatModelDisplayName("fireworks/nexus")).toBe("Fireworks Nexus");
    expect(formatModelDisplayName("fireworks/auto")).toBe("Fireworks Auto");

    expect(parseProviderModel("fireworks/firerouter")).toEqual({
      route: "fireworks",
      model: "firerouter",
      endpoint: "https://api.fireworks.ai/inference/v1/chat/completions",
      envVar: "FIREWORKS_API_KEY",
    });

    const scrubbed = redactSecret("Error fw_secret12345 and nvapi-secret67890 failed");
    expect(scrubbed).not.toContain("fw_secret12345");
    expect(scrubbed).not.toContain("nvapi-secret67890");
    expect(scrubbed).toContain("[REDACTED]");

    let fwBody: Record<string, unknown> = {};
    let fwUrl = "";
    const fwRes = await completeJsonObject({
      modelSpec: "fireworks/firerouter",
      systemPrompt: "sys",
      userPrompt: "usr",
      maxTokens: 6000,
      apiKey: "fw_test_secret_abc",
      fetchImpl: async (url, init) => {
        fwUrl = String(url);
        fwBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"routed":"firerouter"}' } }],
            usage: { prompt_tokens: 400, completion_tokens: 120 },
          }),
          { status: 200 },
        );
      },
    });
    expect(fwUrl).toBe("https://api.fireworks.ai/inference/v1/chat/completions");
    expect(fwBody.model).toBe("firerouter");
    expect(fwBody.response_format).toEqual({ type: "json_object" });
    expect(fwBody.max_tokens).toBe(6000);
    expect(fwBody.reasoning_effort).toBeUndefined();
    expect(fwRes.parsed).toEqual({ routed: "firerouter" });

    const state = createTelemetryState();
    const usd = recordUsage(state, fwRes.usage, "fireworks/firerouter");
    expect(usd).toBe(0);
    expect(state.totalUsd).toBe(0);
  });

  it("builds cached Haiku batch requests, validates pre-commit, and runs targeted repair batches", async () => {
    expect(resolveAnthropicBatchModelSpec(undefined, 1.6)).toEqual({
      modelSpec: "anthropic/claude-sonnet-5-5",
      maxUsd: 1.6,
    });
    expect(() => resolveAnthropicBatchModelSpec("fireworks/firerouter", 1.6)).toThrow(
      /anthropic\/\* model/i,
    );
    expect(() => resolveAnthropicBatchModelSpec("anthropic/claude-haiku-5-5", 0)).toThrow(
      /positive maxUsd/i,
    );

    const almanacReqs = buildAlmanacBatchRequests(
      [{ slug: "minyue", userPrompt: "EVIDENCE A" }],
      "anthropic/claude-haiku-5-5",
    );
    expect(almanacReqs[0]?.customId).toBe("minyue");
    expect(almanacReqs[0]?.maxTokens).toBe(ALMANAC_BATCH_MAX_TOKENS);
    const polityReqs = buildPolityBatchRequests(
      [{ slug: "minyue", userPrompt: "EVIDENCE B" }],
      "anthropic/claude-haiku-5-5",
    );
    expect(polityReqs[0]?.customId).toBe("minyue");
    expect(polityReqs[0]?.maxTokens).toBe(4096);

    const haikuPayload = buildAnthropicMessageParams({
      model: "claude-haiku-5-5",
      systemPrompt: "sys",
      userPrompt: "usr",
      temperature: 0.45,
      cacheTtl: "1h",
    });
    expect(haikuPayload.thinking).toEqual({ type: "disabled" });
    expect("temperature" in haikuPayload).toBe(false);
    expect(haikuPayload.system[0]?.cache_control).toEqual({ type: "ephemeral", ttl: "1h" });

    const committed: string[] = [];
    const seenBatchBodies: string[] = [];
    const prevFetch = globalThis.fetch;
    const prevKey = process.env.ANTHROPIC_API_KEY;
    process.env.ANTHROPIC_API_KEY = "sk-ant-unit-test";
    let batchSeq = 0;
    globalThis.fetch = (async (url, init) => {
      const target = String(url);
      if (target.endsWith("/v1/messages/batches") && init?.method === "POST") {
        batchSeq += 1;
        seenBatchBodies.push(String(init.body ?? ""));
        return new Response(
          JSON.stringify({
            id: `msgbatch_test_${batchSeq}`,
            processing_status: "ended",
            results_url: `https://api.anthropic.com/v1/messages/batches/msgbatch_test_${batchSeq}/results`,
          }),
          { status: 200 },
        );
      }
      if (target.includes("/msgbatch_test_1/results")) {
        return new Response(
          [
            JSON.stringify({
              custom_id: "good-slug",
              result: {
                type: "succeeded",
                message: {
                  content: [{ type: "text", text: '{"valid":true}' }],
                  usage: {
                    input_tokens: 1000,
                    cache_creation_input_tokens: 2000,
                    cache_read_input_tokens: 0,
                    output_tokens: 300,
                  },
                },
              },
            }),
            JSON.stringify({
              custom_id: "needs-repair",
              result: {
                type: "succeeded",
                message: {
                  content: [{ type: "text", text: '{"valid":false,"year":9999}' }],
                  usage: {
                    input_tokens: 1000,
                    cache_creation_input_tokens: 0,
                    cache_read_input_tokens: 2000,
                    output_tokens: 200,
                  },
                },
              },
            }),
          ].join("\n"),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          custom_id: "needs-repair",
          result: {
            type: "succeeded",
            message: {
              content: [{ type: "text", text: '{"valid":true,"year":1200}' }],
              usage: {
                input_tokens: 1200,
                cache_creation_input_tokens: 0,
                cache_read_input_tokens: 2000,
                output_tokens: 250,
              },
            },
          },
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    try {
      const outcome = await runTwoStageAnthropicBatch({
        label: "polity.almanac",
        items: [
          { slug: "good-slug", userPrompt: "EVIDENCE GOOD" },
          { slug: "needs-repair", userPrompt: "EVIDENCE REPAIR" },
        ],
        skipped: 5,
        modelSpec: "anthropic/claude-haiku-5-5",
        maxUsd: 1.6,
        systemPrompt: "STATIC SYSTEM",
        maxTokens: ALMANAC_BATCH_MAX_TOKENS,
        temperature: 0.45,
        repairTemperature: 0.25,
        getSlug: (item) => item.slug,
        getUserPrompt: (item) => item.userPrompt,
        buildRepairPrompt: (item, prev, err) =>
          buildAlmanacRepairPrompt(item.userPrompt, prev, err),
        validateAndCommit: async (item, rawParsed) => {
          const obj = rawParsed as { valid?: boolean } | null;
          if (!obj?.valid) return { ok: false, error: "Ungrounded year 9999" };
          committed.push(item.slug);
          return { ok: true };
        },
      });
      expect(committed).toEqual(["good-slug", "needs-repair"]);
      expect(outcome.synthesized).toBe(2);
      expect(outcome.skipped).toBe(5);
      expect(outcome.failed).toEqual([]);
      expect(outcome.batchIds).toEqual(["pass1:msgbatch_test_1", "repair:msgbatch_test_2"]);
      expect(seenBatchBodies).toHaveLength(2);
      expect(seenBatchBodies[1]).toContain("Ungrounded year 9999");
      expect(outcome.totals.cacheWrite).toBe(2000);
      expect(outcome.totals.cacheRead).toBe(4000);
      expect(outcome.totals.usd).toBeCloseTo(
        (3200 * 0.05 + 2000 * 0.1 + 4000 * 0.005 + 750 * 0.25) / 1_000_000,
        8,
      );
    } finally {
      globalThis.fetch = prevFetch;
      if (prevKey === undefined) delete process.env.ANTHROPIC_API_KEY;
      else process.env.ANTHROPIC_API_KEY = prevKey;
    }
  });

  it("enforces M3 Anti-Bastardization Tier D ban, boilerplate/preface stripping, and LiteratureArchivesShard citations", () => {
    const rawPg =
      "Project Gutenberg Header\n*** START OF THE PROJECT GUTENBERG EBOOK TEST ***\nProduced by Volunteers\n\nChapter 1. Real primary opening sentence.\n*** END OF THE PROJECT GUTENBERG EBOOK TEST ***\nEnd trademark";
    expect(stripGutenbergBoilerplate(rawPg)).toBe("Chapter 1. Real primary opening sentence.");

    expect(isBannedTierDWork("The History of British India", "James Mill")).toBe(true);
    expect(isBannedTierDWork("Early History of India", "Vincent A. Smith")).toBe(true);
    expect(isBannedTierDWork("Castes and Tribes of Southern India", "Edgar Thurston")).toBe(true);
    expect(isBannedTierDWork("Ain-i-Akbari", "Abu'l-Fazl")).toBe(false);

    const rawIa =
      "TRANSLATOR'S PREFACE\n\nThis translation was printed in 1899 for the colonial office.\n\nCHAPTER I\n\nWhen the caravans reached Samarkand in autumn, the silk scales stood in the square.";
    expect(stripVictorianPreface(rawIa)).toContain("When the caravans reached Samarkand");
    expect(stripVictorianPreface(rawIa)).not.toContain("TRANSLATOR'S PREFACE");

    const invalidLit = LiteratureArchivesShardSchema.safeParse({
      schemaVersion: 1,
      generatedAt: "2026-11-28T00:00:00Z",
      sourceMode: "pinned-fallback",
      totals: { works: 1, repositories: 1, regions: 1 },
      works: [
        {
          id: "sample-work",
          title: "Sample Treatise",
          author: "Zera Yacob",
          year: 1667,
          dateLabel: "1667 CE",
          region: "africa",
          kind: "treatise",
          repository: "wikisource",
          lang: "en",
          excerpt: "Reason examines every inherited rule across customs and faiths.",
          editorialHook: "17th-century Ge'ez philosophical inquiry on reason.",
          url: "https://en.wikisource.org/wiki/Sample",
          pdBasis: "cc-by-sa",
          citationId: "missing-citation",
        },
      ],
      sources: [
        {
          id: "lit-wikisource",
          source: "wikisource",
          title: "Wikisource",
          license: "CC BY-SA 4.0",
        },
      ],
    });
    expect(invalidLit.success).toBe(false);
  });

  it("supports moonshot routing, Anthropic output_config + 2nd cache breakpoint, and Blocks A-F evidence packets", async () => {
    expect(formatModelDisplayName("moonshot/kimi-k2.6")).toBe("Kimi K2.6");
    expect(parseProviderModel("moonshot/kimi-k2.6")).toEqual({
      route: "moonshot",
      model: "kimi-k2.6",
      endpoint: "https://api.moonshot.ai/v1/chat/completions",
      envVar: "MOONSHOT_API_KEY",
    });
    expect(redactSecret("Auth failed with sk-ms-secret9876")).not.toContain("sk-ms-secret9876");

    let msUrl = "";
    let msBody: Record<string, unknown> = {};
    const msRes = await completeJsonObject({
      modelSpec: "moonshot/kimi-k2.6",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-ms-unit-test",
      fetchImpl: async (url, init) => {
        msUrl = String(url);
        msBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"extracted":true}' } }],
            usage: { prompt_tokens: 1000, completion_tokens: 200 },
          }),
          { status: 200 },
        );
      },
    });
    expect(msUrl).toBe("https://api.moonshot.ai/v1/chat/completions");
    expect(msBody.thinking).toEqual({ type: "disabled" });
    expect(msBody.temperature).toBeUndefined();
    expect(msBody.stream).toBe(true);
    expect(msBody.stream_options).toEqual({ include_usage: true });
    expect(msBody.reasoning_effort).toBeUndefined();
    expect(msRes.parsed).toEqual({ extracted: true });

    let k3Body: Record<string, unknown> = {};
    await completeJsonObject({
      modelSpec: "moonshot/kimi-k3.1-pro-highspeed",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "sk-ms-unit-test",
      fetchImpl: async (_url, init) => {
        k3Body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"extracted":true}' } }],
            usage: { prompt_tokens: 100, completion_tokens: 20 },
          }),
          { status: 200 },
        );
      },
    });
    expect(k3Body.reasoning_effort).toBe("low");
    expect(k3Body.temperature).toBeUndefined();
    expect(k3Body.thinking).toBeUndefined();
    expect(k3Body.stream).toBe(true);

    const batchPayload = buildAnthropicMessageParams({
      model: "claude-haiku-5-5",
      systemPrompt: "SYS_RULES",
      cachedContextBlock: "SHARED_CORPUS_INDEX",
      userPrompt: "ITEM_1",
      cacheTtl: "1h",
      outputSchema: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false,
      },
    });
    expect(batchPayload.system).toHaveLength(2);
    expect(batchPayload.system[1]).toEqual({
      type: "text",
      text: "SHARED_CORPUS_INDEX",
      cache_control: { type: "ephemeral", ttl: "1h" },
    });
    expect(batchPayload.output_config).toEqual({
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: { ok: { type: "boolean" } },
          required: ["ok"],
          additionalProperties: false,
        },
      },
    });

    const tmpRoot = mkdtempSync(join(tmpdir(), "palimpsest-pkt-"));
    const vault = new Vault(tmpRoot);
    try {
      await vault.put(
        {
          source: "gutenberg",
          key: "pg:42",
          revision: "1",
          retrieved: "2026-11-28T00:00:00Z",
          licence: "pd-us",
        },
        Buffer.from(
          JSON.stringify({
            title: "Accounts of Pepper & Indigo",
            url: "https://www.gutenberg.org/ebooks/42",
            excerpt:
              "Caravan merchants weighed Malabar pepper against bronze weights and silver coin before monsoon sails departed Calicut harbor every winter.",
          }),
        ),
      );
      const thinPkt = await buildMultiArticleEvidencePacket(vault, {
        gutenbergIds: [42],
        minWords: 200,
      });
      expect(thinPkt.blockF.ok).toBe(false);
      expect(thinPkt.blockF.blocksPresent).toContain("D");

      const okPkt = await buildMultiArticleEvidencePacket(vault, {
        gutenbergIds: [42],
        extraLinks: [{ label: "Calicut", url: "https://en.wikipedia.org/wiki/Kozhikode" }],
        minWords: 10,
        minSources: 1,
      });
      expect(okPkt.blockF.ok).toBe(true);
      expect(formatEvidencePacketPrompt(okPkt)).toContain("BLOCK D — PRIMARY ARCHIVE EXCERPTS");
    } finally {
      vault.close();
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("compiles the 3 new thematic insight shards with real citations and byte caps from Vault passes", async () => {
    expect(INSIGHT_PASS_SPECS.map((s) => s.theme)).toEqual([...THEMATIC_INSIGHT_THEMES]);
    const tmpRoot = mkdtempSync(join(tmpdir(), "palimpsest-insights-"));
    const vault = new Vault(tmpRoot);
    try {
      await vault.putEnrichmentPass({
        schemaVersion: 1,
        targetKind: "entity",
        slug: "tulip-mania-1637",
        passId: "insights.follies-satire-absurdities",
        domain: "critique",
        promptVersion: "insight-v1.0",
        model: "anthropic/claude-haiku-5-5",
        synthesizedAt: "2026-11-29T00:00:00.000Z",
        evidenceSha256: "a".repeat(64),
        evidenceTier: "rich",
        citations: ["wd-q219217"],
        payload: {
          angle: "Haarlem tavern futures collapsed before bulbs bloomed",
          insight:
            "Contract books in Haarlem taverns priced single Semper Augustus bulbs above canal houses until February 1637 buyers simply declined to appear.",
          primaryHook: "1637 Haarlem guild pamphlet dialogues (Waermondt ende Gaergoedt)",
        },
      });
      await vault.putEnrichmentPass({
        schemaVersion: 1,
        targetKind: "discovery",
        slug: "epicurus-garden-athens",
        passId: "insights.great-minds-philosophy",
        domain: "mind",
        promptVersion: "insight-v1.0",
        model: "anthropic/claude-haiku-5-5",
        synthesizedAt: "2026-11-29T00:00:00.000Z",
        evidenceSha256: "b".repeat(64),
        evidenceTier: "rich",
        citations: ["wd-q43216"],
        payload: {
          angle: "Atomist physics dissolved civic fear of afterlife torment",
          insight:
            "Epicurus grounded ethics in sensory pleasure and mortal atoms, admitting women and enslaved students into his Athenian walled garden.",
          primaryHook: "Letter to Menoeceus preserved in Diogenes Laertius",
        },
      });
      await vault.putEnrichmentPass({
        schemaVersion: 1,
        targetKind: "conflict",
        slug: "congo-free-state-1885",
        passId: "insights.frightful-wars-reckonings",
        domain: "society",
        promptVersion: "insight-v1.0",
        model: "anthropic/claude-haiku-5-5",
        synthesizedAt: "2026-11-29T00:00:00.000Z",
        evidenceSha256: "c".repeat(64),
        evidenceTier: "rich",
        citations: ["wd-q76048"],
        payload: {
          angle: "Force Publique rubber quotas enforced village hostage-taking",
          insight:
            "Leopold II's concession companies extracted wild rubber through armed hostage compounds until Roger Casement and E. D. Morel published consular depositions.",
          primaryHook: "1904 Casement Report to the British Foreign Office",
        },
      });

      const shards = await compileAllThematicInsightShards({
        vault,
        generatedAt: "2026-11-29T00:00:00.000Z",
        sourceMode: "pinned-fallback",
        dossiers: [],
        entities: [],
        conflicts: [],
        beliefs: [],
        discoveries: [],
        voices: [],
      });

      expect(shards.size).toBe(11);
      const follies = shards.get("follies-satire-absurdities");
      const philosophy = shards.get("great-minds-philosophy");
      const reckonings = shards.get("frightful-wars-reckonings");
      expect(follies?.entries).toHaveLength(1);
      expect(follies?.entries[0]?.citations).toEqual(["wd-q219217"]);
      expect(philosophy?.entries).toHaveLength(1);
      expect(philosophy?.entries[0]?.citations).toEqual(["wd-q43216"]);
      expect(reckonings?.entries).toHaveLength(1);
      expect(reckonings?.entries[0]?.citations).toEqual(["wd-q76048"]);
      for (const shard of shards.values()) {
        expect(Buffer.byteLength(JSON.stringify(shard), "utf8")).toBeLessThanOrEqual(260 * 1024);
      }
    } finally {
      vault.close();
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("supports Gemini direct routing, Batch API inline submit/poll/parse, display names, and --replace-banned model check", async () => {
    expect(formatModelDisplayName("gemini/gemini-3.8-flash")).toBe("Gemini 3.8 Flash");
    expect(formatModelDisplayName("gemini/gemini-4-hydrogen")).toBe("Gemini 4 Hydrogen");
    expect(formatModelDisplayName("anthropic/claude-sonnet-5-5")).toBe("Claude Sonnet 5.5");
    expect(formatModelDisplayName("anthropic/claude-opus-5-5")).toBe("Claude Opus 5.5");
    expect(isBannedModel("anthropic/claude-haiku-5-5")).toBe(true);
    expect(isBannedModel("gemini/gemini-3.8-flash")).toBe(false);
    expect(resolveBatchModelSpec("gemini/gemini-3.8-flash", 1.5)).toEqual({
      modelSpec: "gemini/gemini-3.8-flash",
      maxUsd: 1.5,
    });
    const scrubbed = redactSecret("Fail x-goog-api-key: AIzaSyMockKey_12345 in url");
    expect(scrubbed).not.toContain("AIzaSyMockKey_12345");
    expect(scrubbed).toContain("x-goog-api-key: [REDACTED]");
    const gemParams = buildGeminiGenerateParams({
      model: "gemini-3.8-flash",
      systemPrompt: "SYS",
      userPrompt: "USR",
      temperature: 0.4,
      reasoningEffort: "max",
      outputSchema: { type: "object", properties: { ok: { type: "boolean" } } },
    });
    expect(gemParams.generationConfig.temperature).toBeUndefined();
    expect(gemParams.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "high" });
    expect(gemParams.generationConfig.responseJsonSchema).toBeDefined();

    let syncUrl = "";
    let syncHdrs: Record<string, string> = {};
    const syncRes = await completeJsonObject({
      modelSpec: "gemini/gemini-3.8-flash",
      systemPrompt: "sys",
      userPrompt: "usr",
      apiKey: "AIzaSyTestSyncKey",
      fetchImpl: async (url, init) => {
        syncUrl = String(url);
        syncHdrs = (init?.headers ?? {}) as Record<string, string>;
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    { text: "internal reasoning", thought: true },
                    { text: '{"city":"Quanzhou"}' },
                  ],
                },
              },
            ],
            usageMetadata: {
              promptTokenCount: 1200,
              cachedContentTokenCount: 1000,
              candidatesTokenCount: 100,
              thoughtsTokenCount: 50,
            },
          }),
          { status: 200 },
        );
      },
    });
    expect(syncUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
    );
    expect(syncHdrs["x-goog-api-key"]).toBe("AIzaSyTestSyncKey");
    expect(syncRes.parsed).toEqual({ city: "Quanzhou" });
    expect(syncRes.usage).toEqual({
      promptTokens: 1200,
      cachedTokens: 1000,
      completionTokens: 150,
    });
    const state = createTelemetryState();
    expect(recordUsage(state, syncRes.usage, "gemini/gemini-3.8-flash")).toBeCloseTo(
      (200 * 0.75 + 1000 * 0.075 + 150 * 3.75) / 1_000_000,
      8,
    );

    let polls = 0;
    let submittedKey = "";
    const batchOut = await runGeminiBatchJson(
      [
        {
          customId: "slug:alpha",
          model: "gemini/gemini-3.8-flash",
          systemPrompt: "s",
          userPrompt: "u",
          maxTokens: 500,
        },
      ],
      {
        apiKey: "AIzaSyBatchKey",
        maxUsd: 1,
        pollIntervalMs: 0,
        fetchImpl: async (url, init) => {
          if (String(url).endsWith(":batchGenerateContent") && init?.method === "POST") {
            const sent = JSON.parse(String(init.body ?? "{}")) as {
              batch?: {
                input_config?: { requests?: { requests?: Array<{ metadata?: { key?: string } }> } };
              };
            };
            submittedKey = sent.batch?.input_config?.requests?.requests?.[0]?.metadata?.key ?? "";
            return new Response(
              JSON.stringify({ name: "batches/gem_1", metadata: { state: "JOB_STATE_RUNNING" } }),
              { status: 200 },
            );
          }
          polls += 1;
          return new Response(
            JSON.stringify({
              name: "batches/gem_1",
              done: true,
              metadata: { state: "JOB_STATE_SUCCEEDED" },
              response: {
                inlinedResponses: {
                  inlinedResponses: [
                    {
                      metadata: { key: submittedKey },
                      response: {
                        candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
                        usageMetadata: {
                          promptTokenCount: 1_000_000,
                          cachedContentTokenCount: 0,
                          candidatesTokenCount: 1_000_000,
                        },
                      },
                    },
                  ],
                },
              },
            }),
            { status: 200 },
          );
        },
      },
    );
    expect(polls).toBe(1);
    expect(batchOut.results[0]?.customId).toBe("slug:alpha");
    expect(batchOut.results[0]?.data).toEqual({ ok: true });
    expect(batchOut.totalUsd).toBeCloseTo(0.375 + 1.875, 6);
    await expect(
      runGeminiBatchJson(
        [
          {
            customId: "over",
            model: "gemini/gemini-4-neon",
            systemPrompt: "s",
            userPrompt: "u",
            maxTokens: 4000,
          },
        ],
        { apiKey: "AIzaSyBudget", maxUsd: 0.001 },
      ),
    ).rejects.toThrow(/preflight estimate/i);
    await runVerifiedBatch([], 1, state, async () => {});
    const emptyTwoStage = await runTwoStageBatch({
      label: "gemini.empty",
      modelSpec: "gemini/gemini-3.8-flash",
      maxUsd: 1,
      systemPrompt: "s",
      maxTokens: 500,
      items: [],
      skipped: 2,
      temperature: 0.3,
      repairTemperature: 0.2,
      getSlug: () => "x",
      getUserPrompt: () => "u",
      buildRepairPrompt: () => "r",
      validateAndCommit: async () => ({ ok: true }),
    });
    expect(emptyTwoStage.skipped).toBe(2);
  });

  it("supports Moonshot kimi-k3.1-pro Batch API upload/poll/download/rates and keeps kimi-k2 banned", async () => {
    expect(isBannedModel("moonshot/kimi-k2.6")).toBe(true);
    expect(isBannedModel("moonshot/kimi-k3.1-pro")).toBe(false);
    expect(resolveMoonshotBatchRates("moonshot/kimi-k3.1-pro")).toEqual({
      freshIn: 1.2,
      cachedRead: 0.12,
      out: 6.0,
    });
    expect(resolveBatchModelSpec("moonshot/kimi-k3.1-pro", 2.0)).toEqual({
      modelSpec: "moonshot/kimi-k3.1-pro",
      maxUsd: 2.0,
    });
    const worstCase = estimateMoonshotBatchWorstCaseUsd([
      {
        customId: "s1",
        model: "moonshot/kimi-k3.1-pro",
        systemPrompt: "SYS",
        userPrompt: "USR",
        maxTokens: 1000,
      },
    ]);
    expect(worstCase).toBeGreaterThan(0);

    let uploadedPurpose = "";
    let submittedJsonl = "";
    const out = await runMoonshotBatchJson(
      [
        {
          customId: "zeitgeist:1526",
          model: "moonshot/kimi-k3.1-pro",
          systemPrompt: "Return JSON",
          userPrompt: "Test",
          maxTokens: 900,
          reasoningEffort: "low",
        },
      ],
      {
        apiKey: "sk-kimi-mock-secret-999",
        maxUsd: 1.0,
        pollIntervalMs: 1,
        fetchImpl: async (url, init) => {
          const u = String(url);
          if (u.endsWith("/files")) {
            const fd = init?.body as FormData;
            uploadedPurpose = String(fd.get("purpose") ?? "");
            const file = fd.get("file") as Blob;
            submittedJsonl = await file.text();
            return new Response(JSON.stringify({ id: "file_ms_1" }), { status: 200 });
          }
          if (u.endsWith("/batches") && init?.method === "POST") {
            return new Response(JSON.stringify({ id: "batch_ms_1", status: "validating" }), {
              status: 200,
            });
          }
          if (u.endsWith("/batches/batch_ms_1")) {
            return new Response(
              JSON.stringify({
                id: "batch_ms_1",
                status: "completed",
                output_file_id: "file_out_1",
              }),
              { status: 200 },
            );
          }
          if (u.endsWith("/files/file_out_1/content")) {
            const row = JSON.stringify({
              custom_id: "zeitgeist:1526",
              response: {
                status_code: 200,
                body: {
                  choices: [{ message: { content: '{"ok":true}' } }],
                  usage: { prompt_tokens: 1_000_000, cached_tokens: 0, completion_tokens: 500_000 },
                },
              },
            });
            return new Response(`${row}\n`, { status: 200 });
          }
          return new Response("not found", { status: 404 });
        },
      },
    );

    expect(uploadedPurpose).toBe("batch");
    const bodyObj = JSON.parse(submittedJsonl.trim()) as {
      body: Record<string, unknown>;
    };
    expect(bodyObj.body.temperature).toBeUndefined();
    expect(bodyObj.body.reasoning_effort).toBe("low");
    expect(bodyObj.body.response_format).toEqual({ type: "json_object" });
    expect(out.results[0]?.data).toEqual({ ok: true });
    expect(out.totalUsd).toBeCloseTo(1.2 + 3.0, 6);
  });

  it("hashes non-Latin Wikipedia citation IDs deterministically without colliding on generic -article", () => {
    expect(toWikiCitationId("en", "Hatshepsut")).toBe("wp-en-hatshepsut");
    const zhBabylon = toWikiCitationId("zh", "巴比伦");
    const zhMedicine = toWikiCitationId("zh", "藏医");
    const arBabylon = toWikiCitationId("ar", "بابل");
    const faCyrus = toWikiCitationId("fa", "کوروش بزرگ");
    const hiAthens = toWikiCitationId("hi", "एथेंस");

    for (const id of [zhBabylon, zhMedicine, arBabylon, faCyrus, hiAthens]) {
      expect(id).not.toMatch(/-article$/);
      expect(id).toMatch(/^wp-[a-z]{2}-[0-9a-f]{10}$/);
    }
    expect(zhBabylon).toBe(toWikiCitationId("zh", "巴比伦"));
    expect(new Set([zhBabylon, zhMedicine, arBabylon, faCyrus, hiAthens]).size).toBe(5);
  });
});

describe("pruneTrailStopLinks", () => {
  it("drops and reports links to pages the build does not produce, keeping the rest", () => {
    const stop = (dossierSlug: string, entitySlug: string) => ({ dossierSlug, entitySlug });
    const trails = [
      {
        slug: "paper-and-print",
        stops: [stop("rome-kushan-han-150", "cai-lun"), stop("kept-d", "kept-e")],
      },
    ] as unknown as Parameters<typeof pruneTrailStopLinks>[0];
    const dropped = pruneTrailStopLinks(trails, new Set(["kept-d"]), new Set(["kept-e"]));
    expect(dropped).toEqual([
      "paper-and-print → dossier/rome-kushan-han-150",
      "paper-and-print → entity/cai-lun",
    ]);
    expect(trails[0]?.stops[0]).toEqual({});
    expect(trails[0]?.stops[1]).toEqual({ dossierSlug: "kept-d", entitySlug: "kept-e" });
  });
});
