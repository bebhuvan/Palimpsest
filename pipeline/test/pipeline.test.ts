import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ArchivesIndexSchema } from "@atlas/schema";
import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { runBuild } from "../src/compile/index.ts";
import {
  extractSitelinksFast,
  parseChandler,
  parseCliopatria,
  parseCommonsPage,
  parseGlottolog,
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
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

  it("drops parenthesized Cliopatria umbrellas, maps ToYear 0 -> -1, and fixes QIDs", () => {
    const poly = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    };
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
              geometry: poly,
            },
            {
              type: "Feature",
              properties: {
                Type: "POLITY",
                Name: "Sumerian City-States",
                FromYear: -3400,
                ToYear: 0,
                Wikidata: "Q2345840",
                Area: 100,
              },
              geometry: poly,
            },
          ],
        }),
      ),
    });
    const rows = parseCliopatria(valid);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.to).toBe(-1);
    expect(rows[0]?.wikidata).toBe("Q35355");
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

    const dir = mkdtempSync(join(tmpdir(), "atlas-vault-"));
    try {
      const vault = new Vault(dir);
      const pin = await vault.put(
        { source: "wikidata", key: "Q1", revision: "r1", retrieved: "2026-11-20", licence: "CC0" },
        new TextEncoder().encode("original"),
      );
      writeFileSync(join(dir, "objects", pin.sha256.slice(0, 2), pin.sha256), "tampered");
      await expect(vault.get("wikidata", "Q1")).rejects.toThrow("vault corruption");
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

    const dir = mkdtempSync(join(tmpdir(), "atlas-sitelink-"));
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
    const prevDir = process.env.ATLAS_ARCHIVES_DIR;
    process.env.ATLAS_ARCHIVES_DIR = tempRoot;
    try {
      const stats = await runBuild(tempRoot);
      expect(stats.dossiersCount).toBe(20);
      expect(stats.entitiesCount).toBe(64);
      expect(stats.beaconsCount).toBe(30);
      expect(stats.trailsCount).toBe(4);
      expect(stats.museumCount).toBe(32);
      const archivesJson = ArchivesIndexSchema.parse(
        JSON.parse(readFileSync(join(tempRoot, "apps/web/static/api/v1/archives.json"), "utf8")),
      );
      expect(archivesJson.sourceMode).toBe("pinned-fallback");
      expect(existsSync(join(tempRoot, "apps/web/static/tiles/land-stub.pmtiles"))).toBe(true);
    } finally {
      if (prevDir === undefined) delete process.env.ATLAS_ARCHIVES_DIR;
      else process.env.ATLAS_ARCHIVES_DIR = prevDir;
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
