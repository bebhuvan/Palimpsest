import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  DossierSchema,
  EnrichmentDomainSchema,
  EnrichmentPassRecordSchema,
  EnrichmentTargetKindSchema,
  EvidenceTierSchema,
  GroundManifestSchema,
  GroundTileSchema,
  HistoricalDiscoveriesSchema,
  MuseumArchivesShardSchema,
  PlaceCorePayloadSchema,
  PolitiesIndexSchema,
  PolityBriefOverlaySchema,
  PolityBriefSchema,
  RuntimeCapabilitiesSchema,
  SynthesisOverlaySchema,
  VoicesArchivesShardSchema,
  verifyEnrichmentPassRecord,
  WORLD_REGIONS,
} from "@palimpsest/schema";
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { harvestGraphIntoDossiers } from "../src/compile/catalogs/dossiers/harvest-graph.ts";
import { runBuild } from "../src/compile/index.ts";
import { compileLandOutline } from "../src/compile/land-outline.ts";
import {
  checkDossierV5Prose,
  checkProseStringsHygiene,
  completeOverlayJson,
  createModelSelector,
  SPECULATIVE_LINK_RE,
} from "../src/compile/llm-batch.ts";
import { assignDossierHostPolities } from "../src/compile/polity-briefs.ts";
import { compilePolityTones } from "../src/compile/polity-tones.ts";
import { extractWikiRabbitHoles } from "../src/compile/rabbit-holes.ts";
import {
  mercatorSourceRow,
  packReliefDirToPmtiles,
  shadePixel,
  zxyToTileId,
} from "../src/compile/relief-tiles.ts";
import {
  compileCliopatriaStratigraphy,
  completeJsonObject,
  extractSitelinksFast,
  parseChandler,
  parseCommonsPage,
  parseGlottolog,
  parseProviderModel,
  parseWikidataEntity,
  parseWikipediaBundle,
  parseWikiquoteBundle,
  parseWikisourceBundle,
  summarizeWikidataEntity,
  trimCleanSentences,
  verifyArchiveClearance,
} from "../src/sources/index.ts";
import {
  parseAicArtwork,
  parseCmaArtwork,
  parseMetObject,
  parseNomismaJsonLd,
} from "../src/sources/museums.ts";
import { parseEpistolaryYear } from "../src/sources/paper-lanterns.ts";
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
      expect(stats.dossiersCount).toBe(142);
      expect(stats.entitiesCount).toBe(646);
      expect(stats.beaconsCount).toBe(154);
      expect(stats.trailsCount).toBe(40);
      expect(stats.museumCount).toBe(132);
      const archivesJson = ArchivesIndexSchema.parse(
        JSON.parse(readFileSync(join(tempRoot, "apps/web/static/api/v1/archives.json"), "utf8")),
      );
      expect(archivesJson.sourceMode).toBe("pinned-fallback");
      expect(archivesJson.sources.length).toBeLessThan(100);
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
    ]) {
      const errs: string[] = [];
      checkProseStringsHygiene([phrase], errs);
      expect(errs.length).toBeGreaterThan(0);
    }

    const cleanErrs: string[] = [];
    checkProseStringsHygiene(
      ["Silver dirhams struck in Basra circulated as far north as Novgorod hoards."],
      cleanErrs,
    );
    expect(cleanErrs).toEqual([]);

    expect(cityToPlaceSlug("Córdoba", "Spain")).toBe("cordoba-spain");
    expect(cityToPlaceSlug("Xi'an", "China")).toBe("xi-an-china");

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
        blurb: "x".repeat(245),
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
  });
});
