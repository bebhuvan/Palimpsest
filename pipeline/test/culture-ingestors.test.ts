import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CultureWorkSchema, type Qid } from "@palimpsest/schema";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanArchiveOcrText,
  harvestArchiveOcrBookIntoVault,
  harvestCultureArtArchitectureIntoVault,
  harvestCultureCatalogsIntoVault,
  harvestCultureGutenbergIntoVault,
  harvestCultureLibriVoxIntoVault,
  harvestCultureMusicCinemaScienceIntoVault,
  harvestCultureStandardEbooksIntoVault,
  harvestCultureWikisourceIntoVault,
  readCultureCatalog,
  scoreOcrReadability,
  sliceOcrChapters,
} from "../src/sources/index.ts";
import { Vault } from "../src/vault/index.ts";

const ENCODER = new TextEncoder();
const tempDirs: string[] = [];

function createTempEnv(): { vault: Vault; rawDir: string } {
  const dir = mkdtempSync(join(tmpdir(), "palimpsest-culture-test-"));
  tempDirs.push(dir);
  const vault = new Vault(join(dir, "vault"));
  return { vault, rawDir: join(dir, "raw") };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("culture-wikisource", () => {
  it("extracts poem stanzas, strips ws-noexport, restores drop caps, and falls back when SPARQL rate-limits", async () => {
    const { vault } = createTempEnv();
    const qid: Qid = "Q424242";
    await vault.put(
      {
        source: "wikidata",
        key: qid,
        revision: "1",
        retrieved: "2026-11-29",
        licence: "CC0-1.0",
      },
      ENCODER.encode(
        JSON.stringify({
          id: qid,
          lastrevid: 10,
          labels: { en: { value: "Gitanjali" } },
          descriptions: { en: { value: "collection of poems by Rabindranath Tagore" } },
          sitelinks: { enwikisource: { title: "Gitanjali" } },
          claims: {
            P31: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "wikibase-item",
                  datavalue: {
                    type: "wikibase-entityid",
                    value: { "entity-type": "item", id: "Q7725634" },
                  },
                },
              },
            ],
            P577: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "time",
                  datavalue: {
                    type: "time",
                    value: {
                      time: "+1912-01-01T00:00:00Z",
                      precision: 9,
                      calendarmodel: "http://www.wikidata.org/entity/Q1985727",
                    },
                  },
                },
              },
            ],
          },
        }),
      ),
    );

    const poemHtml = `
      <div class="ws-noexport">Edited by W. B. Yeats. All rights reserved.</div>
      <div class="poem">
        <span class="dropcap"><img alt="W" src="/w.png"></span>here the mind is without fear and the head is held high;<br/>
        Where knowledge is free;<br/><br/>
        Where the world has not been broken up into fragments<br/>
        By narrow domestic walls.
      </div>
    `;

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("query.wikidata.org/sparql")) {
        return new Response("Too Many Requests", { status: 429, headers: { "Retry-After": "0" } });
      }
      if (url.includes("list=categorymembers")) {
        return jsonResponse({
          query: { categorymembers: [{ pageid: 99, title: "Sonnet 18 (1609)" }] },
        });
      }
      if (url.includes("action=parse")) {
        return jsonResponse({
          parse: { title: "Sonnet 18 (1609)", revid: 77, text: { "*": poemHtml } },
        });
      }
      return new Response("Not Found", { status: 404 });
    };

    const res = await harvestCultureWikisourceIntoVault(vault, {
      fetchImpl: mockFetch,
      categories: ["Category:1609 works"],
      requestGapMs: 0,
    });
    expect(res.total).toBe(2);
    expect(res.flagshipBundles).toBe(1);

    const works = await readCultureCatalog(vault, "wikisource", "culture:wikisource-catalog");
    expect(works.length).toBe(2);
    const sonnet = works.find((w) => w.title.includes("Sonnet 18"));
    expect(sonnet?.year).toBe(1609);
    expect(sonnet?.medium).toBe("poem-essay-speech");
    expect(sonnet?.stanzas?.[0]).toContain("Where the mind is without fear");
    expect(sonnet?.stanzas?.join(" ")).not.toContain("W. B. Yeats");
    expect((await vault.get("wikisource", "Sonnet 18 (1609)")).status).toBe("hit");
    vault.close();
  });
});

describe("culture-gutenberg & culture-standard-ebooks & culture-librivox", () => {
  it("rejects Gutenberg Issued upload dates, enforces Tier D ban, and joins LibriVox onto Gutenberg", async () => {
    const { vault, rawDir } = createTempEnv();

    const pgQid: Qid = "Q170583";
    await vault.put(
      {
        source: "wikidata",
        key: pgQid,
        revision: "1",
        retrieved: "2026-11-29",
        licence: "CC0-1.0",
      },
      ENCODER.encode(
        JSON.stringify({
          id: pgQid,
          lastrevid: 5,
          labels: { en: { value: "Pride and Prejudice" } },
          sitelinks: { enwiki: { title: "Pride and Prejudice" } },
          claims: {
            P2034: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "string",
                  datavalue: { type: "string", value: "1342" },
                },
              },
            ],
            P577: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "time",
                  datavalue: {
                    type: "time",
                    value: {
                      time: "+1813-01-28T00:00:00Z",
                      precision: 11,
                      calendarmodel: "http://www.wikidata.org/entity/Q1985727",
                    },
                  },
                },
              },
            ],
          },
        }),
      ),
    );

    const csv = [
      "Text#,Type,Issued,Title,Language,Authors,Subjects,LoCC,Bookshelves",
      '1342,Text,1998-06-01,"Pride and Prejudice\nA Novel",en,"Austen, Jane, 1775-1817","Courtship -- Fiction",PR,"Best Books"',
      '5555,Text,2004-06-01,"Songs of Innocence",en,"Blake, William, 1757-1827","Poetry",PR,"Poetry"',
      '7777,Text,2008-03-10,"History of British India",en,"Mill, James, 1773-1836","India -- History",DS,"History"',
      '8888,Text,2009-01-01,"Undated Anonymous Pamphlet",en,"Anonymous","Pamphlets",PR,""',
      '9999,Text,2005-05-01,"Frankenstein",en,"Shelley, Mary Wollstonecraft, 1797-1851","Gothic",PR,""',
    ].join("\n");

    const opfXml = `<package><metadata>
      <dc:title>Frankenstein</dc:title>
      <dc:creator>Mary Wollstonecraft Shelley</dc:creator>
      <dc:date>1818</dc:date>
      <dc:language>en</dc:language>
      <dc:source>https://www.gutenberg.org/ebooks/9999</dc:source>
    </metadata></package>`;

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("standardebooks.org")) return new Response("Unauthorized", { status: 401 });
      if (url.includes("api.github.com/orgs/standardebooks/repos")) {
        return jsonResponse([
          {
            name: "mary-shelley_frankenstein",
            description: "Gothic novel first published in 1818.",
            html_url: "https://github.com/standardebooks/mary-shelley_frankenstein",
          },
          {
            name: "james-mill_history-of-british-india",
            description: "Published in 1817.",
            html_url: "https://github.com/standardebooks/james-mill_history-of-british-india",
          },
        ]);
      }
      if (url.includes("content.opf")) return new Response(opfXml, { status: 200 });
      if (url.includes("pg_catalog.csv")) return new Response(csv, { status: 200 });
      if (url.includes("librivox.org/api/feed/audiobooks")) {
        return jsonResponse({
          books: [
            {
              id: "101",
              title: "Pride and Prejudice",
              language: "English",
              url_text_source: "https://www.gutenberg.org/ebooks/1342",
              url_librivox: "https://librivox.org/pride-and-prejudice-by-jane-austen/",
              url_iarchive: "https://archive.org/details/pride_prejudice_1342",
              authors: [{ first_name: "Jane", last_name: "Austen", dob: "1775", dod: "1817" }],
              sections: [
                { listen_url: "https://archive.org/download/pride_prejudice_1342/pp_01.mp3" },
              ],
            },
            {
              id: "102",
              title: "History of British India",
              language: "English",
              url_librivox: "https://librivox.org/british-india/",
              authors: [{ first_name: "James", last_name: "Mill", dob: "1773", dod: "1836" }],
              sections: [{ listen_url: "https://archive.org/download/bi/bi_01.mp3" }],
            },
          ],
        });
      }
      return new Response("Not Found", { status: 404 });
    };

    const seRes = await harvestCultureStandardEbooksIntoVault(vault, {
      fetchImpl: mockFetch,
      requestGapMs: 0,
    });
    expect(seRes.channel).toBe("github");
    expect(seRes.total).toBe(1);

    const pgRes = await harvestCultureGutenbergIntoVault(vault, rawDir, {
      fetchImpl: mockFetch,
      skipSparql: true,
    });
    expect(pgRes.skippedNoHistoricalYear).toBe(1);
    const pgWorks = await readCultureCatalog(vault, "gutenberg", "culture:gutenberg-catalog");
    expect(pgWorks.map((w) => w.gutenbergId)).toEqual([1342, 5555, 9999]);

    const pride = pgWorks.find((w) => w.gutenbergId === 1342);
    expect(pride?.year).toBe(1813);
    expect(pride?.datePrecision).toBe("exact");
    expect(pride?.year).not.toBe(1998);

    const songs = pgWorks.find((w) => w.gutenbergId === 5555);
    expect(songs?.datePrecision).toBe("circa");
    expect(songs?.year).toBeGreaterThanOrEqual(1757);
    expect(songs?.year).toBeLessThanOrEqual(1827);

    const frank = pgWorks.find((w) => w.gutenbergId === 9999);
    expect(frank?.year).toBe(1818);
    expect(pgWorks.some((w) => w.title.includes("British India"))).toBe(false);
    expect(pgWorks.some((w) => w.title.includes("Undated"))).toBe(false);

    const lvRes = await harvestCultureLibriVoxIntoVault(vault, {
      fetchImpl: mockFetch,
      requestGapMs: 0,
    });
    expect(lvRes.total).toBe(1);
    expect(lvRes.joinedGutenberg).toBe(1);
    expect(lvRes.withAudio).toBe(1);
    const lvWorks = await readCultureCatalog(vault, "librivox", "culture:librivox-catalog");
    expect(lvWorks[0]?.gutenbergId).toBe(1342);
    expect(lvWorks[0]?.year).toBe(1813);
    expect(lvWorks[0]?.audioUrl).toBe(
      "https://archive.org/download/pride_prejudice_1342/pp_01.mp3",
    );
    expect(() => CultureWorkSchema.parse(lvWorks[0])).not.toThrow();
    vault.close();
  });
});

describe("culture-media & culture-ocr", () => {
  it("isolates Cloudflare 403 on AIC and harvests Met, CMA, Commons, and IA audio/cinema", async () => {
    const { vault, rawDir } = createTempEnv();
    const routes: ReadonlyArray<[string, (url: string) => Response]> = [
      ["api.artic.edu", () => new Response("Cloudflare", { status: 403 })],
      [
        "metmuseum.org/public/collection/v1.1/search",
        (url) => jsonResponse(url.includes("ukiyo-e") ? { objectIDs: [45434] } : { objectIDs: [] }),
      ],
      [
        "metmuseum.org/public/collection/v1/objects/45434",
        () =>
          jsonResponse({
            objectID: 45434,
            isPublicDomain: true,
            primaryImageSmall: "https://images.metmuseum.org/CRDImages/as/web-large/DP130155.jpg",
            title: "The Great Wave off Kanagawa",
            objectDate: "ca. 1831",
            objectBeginDate: 1831,
            objectEndDate: 1831,
            medium: "Polychrome woodblock print",
            culture: "Japan",
            artistDisplayName: "Katsushika Hokusai",
            objectURL: "https://www.metmuseum.org/art/collection/search/45434",
          }),
      ],
      [
        "openaccess-api.clevelandart.org",
        () =>
          jsonResponse({
            data: [
              {
                id: 94979,
                share_license_status: "CC0",
                title: "Bronze Head of an Oba",
                creation_date: "1500s",
                creation_date_earliest: 1500,
                creation_date_latest: 1599,
                technique: "Brass",
                culture: ["Nigeria, Edo, Kingdom of Benin"],
                url: "https://clevelandart.org/art/1952.177",
                images: {
                  web: { url: "https://openaccess-cdn.clevelandart.org/1952.177/1952.177_web.jpg" },
                },
              },
            ],
          }),
      ],
      [
        "mediatype:audio",
        () =>
          jsonResponse({
            response: {
              docs: [
                {
                  identifier: "78_sample_1921",
                  title: "Ragtime 1921",
                  creator: "Jazz Band",
                  year: 1921,
                },
              ],
            },
          }),
      ],
      [
        "archive.org/advancedsearch.php",
        () =>
          jsonResponse({
            response: {
              docs: [
                {
                  identifier: "melies_1902",
                  title: "A Trip to the Moon",
                  creator: "Georges Méliès",
                  year: 1902,
                },
              ],
            },
          }),
      ],
      [
        "archive.org/metadata/78_sample_1921",
        () => jsonResponse({ files: [{ name: "ragtime.mp3" }] }),
      ],
      ["archive.org/metadata/melies_1902", () => jsonResponse({ files: [{ name: "moon.mp4" }] })],
    ];
    const mockFetch: typeof fetch = async (input) => {
      const url = decodeURIComponent(String(input));
      const hit = routes.find(([pattern]) => url.includes(pattern));
      return hit ? hit[1](url) : new Response("Not Found", { status: 404 });
    };

    const art = await harvestCultureArtArchitectureIntoVault(vault, {
      fetchImpl: mockFetch,
      requestGapMs: 0,
    });
    expect(art.met).toBe(1);
    expect(art.cma).toBe(1);
    expect(art.aic).toBe(0);
    expect(art.total).toBe(2);

    const media = await harvestCultureMusicCinemaScienceIntoVault(vault, {
      fetchImpl: mockFetch,
      requestGapMs: 0,
    });
    expect(media.audio).toBe(1);
    expect(media.cinema).toBe(1);

    const iso = await harvestCultureCatalogsIntoVault(vault, rawDir, {
      fetchImpl: async (u) => {
        if (String(u).includes("librivox")) throw new Error("Simulated outage");
        return mockFetch(u);
      },
      requestGapMs: 0,
    });
    expect(iso.results["art-architecture"]).toBeDefined();
    vault.close();
  });

  it("cleans OCR scanner noise, slices chapters, and rejects gibberish & Tier D works", async () => {
    const { vault } = createTempEnv();
    const rawOcr = [
      "Digitized by Google",
      "Harvard College Library",
      "Preface",
      "This translation was prepared for the convenience of the reader.",
      "CHAPTER I",
      "Page 1",
      "THE HISTORY OF ANCIENT ARTS",
      "It was a bright dawn over the river valley when the merchants un-\nloaded indigo crates along the stone quay and recorded every bale.",
      "THE HISTORY OF ANCIENT ARTS",
      "THE HISTORY OF ANCIENT ARTS",
      "CHAPTER II",
      "[p. 12]",
      "Astronomers measured the eclipse across three observatories with copper astrolabes and water clocks.",
    ].join("\n\n");

    const cleaned = cleanArchiveOcrText(rawOcr);
    expect(cleaned).not.toContain("Digitized by Google");
    expect(cleaned).not.toContain("THE HISTORY OF ANCIENT ARTS");
    expect(cleaned).toContain("unloaded indigo crates");
    expect(scoreOcrReadability(cleaned)).toBeGreaterThanOrEqual(0.72);
    expect(scoreOcrReadability("xkq 883 ## @@ ^^ !! ~~ 12345 $$$ *** ###")).toBeLessThan(0.72);

    const chapters = sliceOcrChapters(cleaned);
    expect(chapters.length).toBe(2);
    expect(chapters[0]?.heading).toBe("CHAPTER I");
    expect(chapters[1]?.pageHint).toBe("p. 12");

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("/metadata/bad_ocr")) {
        return jsonResponse({
          metadata: { mediatype: "texts", title: "Garbled Scan", creator: "Anon", year: 1900 },
          files: [{ name: "bad_djvu.txt" }],
        });
      }
      if (url.includes("/download/bad_ocr/bad_djvu.txt")) {
        return new Response("888 ### @@@ $$$ %%% ^^^ &&& *** 12345 67890 !!! ??? ~~~", {
          status: 200,
        });
      }
      if (url.includes("/metadata/good_ocr")) {
        return jsonResponse({
          metadata: { mediatype: "texts", title: "Ancient Arts", creator: "Al-Biruni", year: 1905 },
          files: [{ name: "good_djvu.txt" }],
        });
      }
      if (url.includes("/download/good_ocr/good_djvu.txt")) {
        return new Response(rawOcr, { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    };

    const bad = await harvestArchiveOcrBookIntoVault(vault, "bad_ocr", { fetchImpl: mockFetch });
    expect(bad.status).toBe("rejected");
    expect((await vault.get("internet-archive", "ocr:bad_ocr")).status).toBe("unpinned");

    const good = await harvestArchiveOcrBookIntoVault(vault, "good_ocr", { fetchImpl: mockFetch });
    expect(good.status).toBe("pinned");
    expect(good.payload?.chapters.length).toBe(2);
    expect((await vault.get("internet-archive", "ocr:good_ocr")).status).toBe("hit");
    vault.close();
  });

  it("parses GUTINDEX.ALL fallback, preserves negative BCE lifespans, and strips MARC $b", async () => {
    const { vault, rawDir } = createTempEnv();
    const gutindex = [
      "Header text before listings",
      "<===LISTINGS===>",
      "TITLE and AUTHOR                                                     EBOOK NO.",
      "",
      "The Republic $b On Justice, by Plato                                      1497",
      "  [Language: English]",
      "Analects of Confucius, by Confucius                                       3330",
      "Copyrighted Contemporary Text, by Modern Author                           9999C",
      "<===End of listings===>",
    ].join("\n");

    await vault.put(
      {
        source: "wikidata",
        key: "Q859",
        revision: "1",
        retrieved: "2026-11-29",
        licence: "CC0-1.0",
      },
      ENCODER.encode(
        JSON.stringify({
          id: "Q859",
          lastrevid: 10,
          labels: { en: { value: "Plato" } },
          descriptions: { en: { value: "classical Greek philosopher" } },
          sitelinks: { enwiki: { title: "Plato" } },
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
            P569: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "time",
                  datavalue: {
                    type: "time",
                    value: {
                      time: "-0428-00-00T00:00:00Z",
                      precision: 9,
                      calendarmodel: "http://www.wikidata.org/entity/Q1985727",
                    },
                  },
                },
              },
            ],
            P570: [
              {
                rank: "normal",
                mainsnak: {
                  snaktype: "value",
                  datatype: "time",
                  datavalue: {
                    type: "time",
                    value: {
                      time: "-0348-00-00T00:00:00Z",
                      precision: 9,
                      calendarmodel: "http://www.wikidata.org/entity/Q1985727",
                    },
                  },
                },
              },
            ],
          },
        }),
      ),
    );

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("query.wikidata.org")) return jsonResponse({ results: { bindings: [] } });
      if (url.includes("GUTINDEX.ALL")) return new Response(gutindex, { status: 200 });
      if (url.includes("gutendex.com/books")) {
        return jsonResponse({
          next: null,
          results: [
            {
              id: 3330,
              title: "Analects",
              languages: ["en"],
              authors: [{ name: "Confucius", birth_year: -551, death_year: -479 }],
              subjects: ["Philosophy"],
              bookshelves: [],
            },
          ],
        });
      }
      return new Response("Not Found", { status: 404 });
    };

    const res = await harvestCultureGutenbergIntoVault(vault, rawDir, {
      fetchImpl: mockFetch,
      extraQids: ["Q859"],
    });
    expect(res.total).toBe(2);
    const works = await readCultureCatalog(vault, "gutenberg", "culture:gutenberg-catalog");
    const republic = works.find((w) => w.gutenbergId === 1497);
    const analects = works.find((w) => w.gutenbergId === 3330);
    expect(republic?.title).toBe("The Republic On Justice");
    expect(republic?.year).toBeLessThan(0);
    expect(republic?.year).toBeGreaterThanOrEqual(-428);
    expect(analects?.year).toBeLessThan(0);
    expect(analects?.year).toBeGreaterThanOrEqual(-551);
    expect(works.some((w) => w.gutenbergId === 9999)).toBe(false);
    vault.close();
  });
});
