import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Year } from "@palimpsest/contracts";
import {
  type Candidate,
  harvestYear,
  type Mention,
  POOL_LIMIT,
  type YearHarvest,
} from "../src/graph";
import { createHttpClient, type HttpClient, HttpError } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";
const SPARQL = "https://query.wikidata.org/sparql";
const WIKIDATA = "https://www.wikidata.org/w/api.php";

interface DiscoveredRow {
  qid: string;
  sitelinks: number;
}

interface ArticleFixture {
  title: string;
  revision: number;
  html: string;
}

interface Scenario {
  /** SPARQL results keyed by the property in the query: P585 "happened", P569 "born", etc. */
  discovered?: Record<string, DiscoveredRow[]>;
  /** Raw wbgetentities objects keyed by QID; every fetched QID needs one. */
  entities: Record<string, unknown>;
  /** The year article per language, served by the REST endpoint of the sitelink title. */
  articles?: Record<string, ArticleFixture>;
  /** Page title → QID per language, served by the MediaWiki resolveTitles query. */
  links?: Record<string, Record<string, string>>;
}

interface EntityOptions {
  label?: string;
  p31?: string[];
  p585?: string;
  p569?: string;
  p570?: string;
  p19?: string;
  p20?: string;
  p276?: string;
  p625?: [number, number];
  sitelinks?: Record<string, string>;
}

function itemValue(qid: string): unknown {
  return { type: "wikibase-entityid", value: { "entity-type": "item", id: qid } };
}

function timeValue(time: string, precision: number): unknown {
  return {
    type: "time",
    value: {
      time,
      precision,
      calendarmodel: "http://www.wikidata.org/entity/Q1985727",
      timezone: 0,
      before: 0,
      after: 0,
    },
  };
}

function claim(datatype: string, datavalue: unknown): unknown {
  return { rank: "normal", mainsnak: { snaktype: "value", datatype, datavalue }, qualifiers: {} };
}

/**
 * A raw wbgetentities object shaped like the API's, carrying only what `parseEntity` reads.
 * Dates are day precision where a month is present; year precision for P585 year items.
 */
function entityJson(id: string, options: EntityOptions = {}): Record<string, unknown> {
  const claims: Record<string, unknown[]> = {};
  const add = (property: string, datatype: string, datavalue: unknown): void => {
    const existing = claims[property] ?? [];
    existing.push(claim(datatype, datavalue));
    claims[property] = existing;
  };
  for (const qid of options.p31 ?? []) add("P31", "wikibase-item", itemValue(qid));
  if (options.p585 !== undefined) add("P585", "time", timeValue(options.p585, 9));
  if (options.p569 !== undefined) add("P569", "time", timeValue(options.p569, 11));
  if (options.p570 !== undefined) add("P570", "time", timeValue(options.p570, 11));
  if (options.p19 !== undefined) add("P19", "wikibase-item", itemValue(options.p19));
  if (options.p20 !== undefined) add("P20", "wikibase-item", itemValue(options.p20));
  if (options.p276 !== undefined) add("P276", "wikibase-item", itemValue(options.p276));
  if (options.p625 !== undefined) {
    const [latitude, longitude] = options.p625;
    add("P625", "globe-coordinate", { type: "globecoordinate", value: { latitude, longitude } });
  }
  const entity: Record<string, unknown> = { id, lastrevid: 1 };
  if (options.label !== undefined) entity.labels = { en: { value: options.label } };
  if (options.sitelinks !== undefined) {
    entity.sitelinks = Object.fromEntries(
      Object.entries(options.sitelinks).map(([site, title]) => [site, { title }]),
    );
  }
  if (Object.keys(claims).length > 0) entity.claims = claims;
  return entity;
}

interface FakeHttp extends HttpClient {
  requests: string[];
}

function propertyOf(query: string): string {
  const match = /p:(P\d+)\/psv:/.exec(query);
  return match?.[1] ?? "";
}

function languageOf(url: string): string {
  return new URL(url).hostname.split(".")[0] ?? "";
}

async function bytesOf(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

function sparqlResponse(scenario: Scenario, url: string): Response {
  const query = new URL(url).searchParams.get("query") ?? "";
  const rows = scenario.discovered?.[propertyOf(query)] ?? [];
  return Response.json({
    results: {
      bindings: rows.map((row) => ({
        item: { type: "uri", value: `http://www.wikidata.org/entity/${row.qid}` },
        sitelinks: { type: "literal", value: String(row.sitelinks) },
      })),
    },
  });
}

function wikidataResponse(scenario: Scenario, url: string): Response {
  const ids = (new URL(url).searchParams.get("ids") ?? "").split("|");
  const entities: Record<string, unknown> = {};
  for (const id of ids) {
    const entity = scenario.entities[id];
    if (entity === undefined) throw new Error(`test scenario has no entity ${id}`);
    entities[id] = entity;
  }
  return Response.json({ entities });
}

function restResponse(scenario: Scenario, url: string): Response {
  const lang = languageOf(url);
  const article = scenario.articles?.[lang];
  if (article === undefined) throw new Error(`test scenario has no ${lang} article`);
  return Response.json({
    key: article.title,
    title: article.title,
    latest: { id: article.revision, timestamp: "2026-01-01T00:00:00Z" },
    license: {
      url: "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
      title: "Creative Commons Attribution-Share Alike 4.0",
    },
    html: article.html,
  });
}

function queryResponse(scenario: Scenario, url: string): Response {
  const lang = languageOf(url);
  const titles = (new URL(url).searchParams.get("titles") ?? "").split("|");
  const links = scenario.links?.[lang] ?? {};
  return Response.json({
    batchcomplete: "",
    query: {
      pages: titles.map((title) => {
        const qid = links[title];
        return {
          title,
          pageid: 1,
          lastrevid: 2,
          length: 10,
          ...(qid === undefined ? {} : { pageprops: { wikibase_item: qid } }),
        };
      }),
    },
  });
}

function fakeHttp(scenario: Scenario): FakeHttp {
  const requests: string[] = [];
  const resolve = (url: string): Response => {
    if (url.startsWith(SPARQL)) return sparqlResponse(scenario, url);
    if (url.startsWith(WIKIDATA)) return wikidataResponse(scenario, url);
    if (url.includes(".wikipedia.org/w/rest.php/v1/page/")) return restResponse(scenario, url);
    if (url.includes(".wikipedia.org/w/api.php")) return queryResponse(scenario, url);
    throw new HttpError(404, url);
  };
  return {
    requests,
    maxAttempts: 3,
    async sleep() {},
    async getBytes(url) {
      requests.push(url);
      return bytesOf(resolve(url));
    },
  };
}

const vaults: Vault[] = [];
const roots: string[] = [];

async function run(scenario: Scenario, year: Year): Promise<YearHarvest> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-harvest-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  return harvestYear({ vault, http: fakeHttp(scenario), today: TODAY }, year);
}

afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

function candidate(harvest: YearHarvest, qid: string): Candidate {
  const found = harvest.candidates.find((entry) => entry.qid === qid);
  if (found === undefined) throw new Error(`no candidate ${qid}`);
  return found;
}

function yearItem(id = "Q100", options: EntityOptions = {}): Record<string, unknown> {
  return entityJson(id, { label: id, p31: ["Q577"], p585: "+1543-01-01T00:00:00Z", ...options });
}

describe("harvestYear", () => {
  test("finds the year item by P31 + P585 and ignores a P585 decoy and an out-of-year year item", async () => {
    const { yearItem: found } = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q101", sitelinks: 5 },
            { qid: "Q102", sitelinks: 4 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          // P31 = number: an item dated 1543 that is not the year.
          Q101: entityJson("Q101", { p31: ["Q11563"], p585: "+1543-01-01T00:00:00Z" }),
          // A year item, but its P585 is 1542.
          Q102: yearItem("Q102", { p585: "+1542-01-01T00:00:00Z" }),
        },
      },
      1543,
    );

    expect(found).toBe("Q100");
  });

  test("throws when no discovered item is the year", async () => {
    await expect(
      run(
        {
          discovered: { P585: [{ qid: "Q101", sitelinks: 5 }] },
          entities: {
            Q101: entityJson("Q101", { p31: ["Q11563"], p585: "+1543-01-01T00:00:00Z" }),
          },
        },
        1543,
      ),
    ).rejects.toThrow(/year 1543/);
  });

  test("mentions carry lang, section, offsets and outermost-first item context", async () => {
    const html =
      "<html><body>" +
      "<section><h2>Events</h2><ul>" +
      "<li>March 7 – <ul><li>probable<ul>" +
      '<li><a rel="mw:WikiLink" href="./Copernicus">Copernicus</a> dies.</li>' +
      "</ul></li></ul></li>" +
      '<li><a rel="mw:WikiLink" href="./1542">1542</a></li>' +
      "</ul></section>" +
      '<section><p>Text with <a rel="mw:WikiLink" href="./Nuremberg">Nuremberg</a> link.</p></section>' +
      "</body></html>";
    const harvest = await run(
      {
        discovered: { P585: [{ qid: "Q100", sitelinks: 200 }] },
        entities: {
          Q100: yearItem("Q100", { sitelinks: { enwiki: "1543" } }),
          Q619: entityJson("Q619", { label: "Copernicus", p31: ["Q5"] }),
          Q1542: yearItem("Q1542", { p585: "+1542-01-01T00:00:00Z" }),
          Q1234: entityJson("Q1234", { label: "Nuremberg", p31: ["Q515"] }),
        },
        articles: { en: { title: "1543", revision: 7, html } },
        links: { en: { Copernicus: "Q619", "1542": "Q1542", Nuremberg: "Q1234" } },
      },
      1543,
    );

    expect(harvest.articles).toEqual([{ lang: "en", title: "1543", revision: 7 }]);
    const copernicusMentions: Mention[] = candidate(harvest, "Q619").mentions;
    expect(copernicusMentions).toEqual([
      {
        lang: "en",
        section: "Events",
        text: "Copernicus dies.",
        start: 0,
        end: 10,
        context: ["March 7 –", "probable"],
      },
    ]);
    expect(candidate(harvest, "Q1234").mentions).toEqual([
      {
        lang: "en",
        section: null,
        text: "Text with Nuremberg link.",
        start: 10,
        end: 19,
        context: [],
      },
    ]);
  });

  test("drops year, decade and calendar-day links as navigation", async () => {
    const html =
      "<html><body>" +
      "<section><h2>Events</h2><ul>" +
      '<li><a rel="mw:WikiLink" href="./1542">1542</a></li>' +
      '<li><a rel="mw:WikiLink" href="./1540s">1540s</a></li>' +
      '<li><a rel="mw:WikiLink" href="./March_7">March 7</a></li>' +
      '<li><a rel="mw:WikiLink" href="./Copernicus">Copernicus</a></li>' +
      "</ul></section></body></html>";
    const harvest = await run(
      {
        discovered: { P585: [{ qid: "Q100", sitelinks: 200 }] },
        entities: {
          Q100: yearItem("Q100", { sitelinks: { enwiki: "1543" } }),
          Q1542: yearItem("Q1542", { p585: "+1542-01-01T00:00:00Z" }),
          Q1540: entityJson("Q1540", { p31: ["Q39911"] }),
          Q7000: entityJson("Q7000", { p31: ["Q14795564"] }),
          Q619: entityJson("Q619", { label: "Copernicus", p31: ["Q5"] }),
        },
        articles: { en: { title: "1543", revision: 7, html } },
        links: {
          en: { "1542": "Q1542", "1540s": "Q1540", "March 7": "Q7000", Copernicus: "Q619" },
        },
      },
      1543,
    );

    expect(harvest.candidates.map((entry) => entry.qid)).toEqual(["Q619"]);
    expect(harvest.dropped.navigation).toBe(4);
  });

  test("drops a discovered item whose only via date is out of year and counts it", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q200", sitelinks: 10 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q200: entityJson("Q200", { p31: ["Q5"], p585: "+1542-01-01T00:00:00Z" }),
        },
      },
      1543,
    );

    expect(harvest.candidates.map((entry) => entry.qid)).not.toContain("Q200");
    expect(harvest.dropped.outOfYear).toBe(1);
  });

  test("caps discovered-only items at POOL_LIMIT, keeps mentioned ones, and reports the cut", async () => {
    const discovered: DiscoveredRow[] = [{ qid: "Q100", sitelinks: 9999 }];
    const entities: Record<string, unknown> = {
      Q100: yearItem("Q100", { sitelinks: { enwiki: "1543" } }),
    };
    const others = 1004;
    for (let index = 0; index < others; index += 1) {
      const qid = `Q${1000 + index}`;
      discovered.push({ qid, sitelinks: others - index });
      entities[qid] = entityJson(qid, { p31: ["Q5"], p585: "+1543-01-01T00:00:00Z" });
    }
    entities.Q900 = entityJson("Q900", { label: "Mentioned", p31: ["Q5"] });

    const html =
      '<html><body><section><p>See <a rel="mw:WikiLink" href="./Mentioned">Mentioned</a>.</p></section></body></html>';
    const harvest = await run(
      {
        discovered: { P585: discovered },
        entities,
        articles: { en: { title: "1543", revision: 7, html } },
        links: { en: { Mentioned: "Q900" } },
      },
      1543,
    );

    expect(harvest.dropped.overPoolLimit).toBe(5);
    expect(harvest.candidates).toHaveLength(1000);
    expect(harvest.candidates.map((entry) => entry.qid)).toContain("Q900");
    // The five lowest sitelinks (1..5) are the last five generated QIDs.
    for (const qid of ["Q1999", "Q2000", "Q2001", "Q2002", "Q2003"]) {
      expect(harvest.candidates.map((entry) => entry.qid)).not.toContain(qid);
    }
    expect(POOL_LIMIT).toBe(1000);
  }, 30_000);

  test("coordinates fall back P625 → person P19/P20 → P276", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q10", sitelinks: 10 },
            { qid: "Q12", sitelinks: 8 },
          ],
          P569: [{ qid: "Q11", sitelinks: 9 }],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q10: entityJson("Q10", { p31: ["Q515"], p585: "+1543-06-01T00:00:00Z", p625: [10, 20] }),
          Q11: entityJson("Q11", {
            label: "Person",
            p31: ["Q5"],
            p569: "+1543-05-24T00:00:00Z",
            p19: "Q20",
          }),
          Q12: entityJson("Q12", { p31: ["Q515"], p585: "+1543-07-01T00:00:00Z", p276: "Q21" }),
          Q20: entityJson("Q20", { p625: [1, 2] }),
          Q21: entityJson("Q21", { p625: [3, 4] }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q10").coordinates).toEqual({ latitude: 10, longitude: 20 });
    expect(candidate(harvest, "Q11").coordinates).toEqual({ latitude: 1, longitude: 2 });
    expect(candidate(harvest, "Q12").coordinates).toEqual({ latitude: 3, longitude: 4 });
  });

  test("keeps a candidate's own P625 when no candidate needs a place fetched", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q10", sitelinks: 10 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q10: entityJson("Q10", { p31: ["Q515"], p585: "+1543-06-01T00:00:00Z", p625: [10, 20] }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q10").coordinates).toEqual({ latitude: 10, longitude: 20 });
  });

  test("places a person discovered by death at their P20", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [{ qid: "Q100", sitelinks: 200 }],
          P570: [{ qid: "Q11", sitelinks: 9 }],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q11: entityJson("Q11", {
            p31: ["Q5"],
            p570: "+1543-05-24T00:00:00Z",
            p19: "Q20",
            p20: "Q21",
          }),
          Q20: entityJson("Q20", { p625: [1, 2] }),
          Q21: entityJson("Q21", { p625: [3, 4] }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q11").coordinates).toEqual({ latitude: 3, longitude: 4 });
  });

  test("skips and counts a deleted item instead of failing the year", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q13", sitelinks: 3 },
          ],
        },
        entities: { Q100: yearItem("Q100"), Q13: { id: "Q13", missing: "" } },
      },
      1543,
    );

    expect(harvest.dropped.missing).toBe(1);
    expect(harvest.candidates.map((entry) => entry.qid)).not.toContain("Q13");
  });

  test("checks the year item's own date and precision, even ahead of it in prominence", async () => {
    const { yearItem: found } = await run(
      {
        discovered: {
          P585: [
            { qid: "Q102", sitelinks: 300 },
            { qid: "Q100", sitelinks: 200 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q102: yearItem("Q102", { p585: "+1542-01-01T00:00:00Z" }),
        },
      },
      1543,
    );

    expect(found).toBe("Q100");
  });

  test("orders by mentioned languages, then sitelinks, then QID number", async () => {
    const html =
      '<html><body><section><p>See <a rel="mw:WikiLink" href="./Thing">Thing</a>.</p></section></body></html>';
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q31", sitelinks: 3 },
            { qid: "Q32", sitelinks: 3 },
            { qid: "Q100", sitelinks: 2 },
          ],
        },
        entities: {
          Q30: entityJson("Q30", { label: "Thing" }),
          Q31: entityJson("Q31", {
            p31: ["Q5"],
            p585: "+1543-01-01T00:00:00Z",
            sitelinks: { enwiki: "A", dewiki: "A", frwiki: "A" },
          }),
          Q32: entityJson("Q32", {
            p31: ["Q5"],
            p585: "+1543-01-01T00:00:00Z",
            sitelinks: { enwiki: "B", dewiki: "B", frwiki: "B" },
          }),
          Q100: yearItem("Q100", { sitelinks: { enwiki: "1543", zhwiki: "1543年" } }),
        },
        articles: {
          en: { title: "1543", revision: 7, html },
          zh: { title: "1543年", revision: 8, html },
        },
        links: { en: { Thing: "Q30" }, zh: { Thing: "Q30" } },
      },
      1543,
    );

    expect(harvest.candidates.map((entry) => entry.qid)).toEqual(["Q30", "Q31", "Q32"]);
  });
});

describe.skipIf(!process.env.LIVE)("harvestYear live", () => {
  test("1543: year item Q6523, all four languages, Copernicus with a died via and an en mention", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-harvest-live-"));
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      const harvest = await harvestYear({ vault, http, today: TODAY }, 1543);

      expect(harvest.yearItem).toBe("Q6523");
      expect(harvest.articles.map((article) => article.lang).sort()).toEqual([
        "ar",
        "en",
        "es",
        "zh",
      ]);
      const copernicus = harvest.candidates.find((entry) => entry.qid === "Q619");
      expect(copernicus?.via).toContain("died");
      expect(copernicus?.mentions.some((mention) => mention.lang === "en")).toBe(true);
    } finally {
      vault.close();
      await rm(root, { recursive: true, force: true });
    }
  }, 600_000);
});
