import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { HistoricalDate, Year } from "@palimpsest/contracts";
import {
  type Candidate,
  createRegionLocator,
  harvestYear,
  type LocatedBy,
  type Mention,
  POOL_LIMIT,
  type YearHarvest,
} from "../src/graph";
import { allocatePoolBudget, matchesSpan } from "../src/graph/harvest";
import type { RegionLocator } from "../src/graph/regions";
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
  /** Regions a located point falls in, for the pool budget; absent means everything is unplaced. */
  locator?: RegionLocator;
}

interface EntityOptions {
  label?: string;
  p31?: string[];
  p585?: string;
  p569?: string;
  p570?: string;
  p585Precision?: number;
  p569Precision?: number;
  p570Precision?: number;
  p19?: string;
  p20?: string;
  p1071?: string;
  p170?: string;
  p50?: string;
  p276?: string;
  p131?: string;
  p17?: string;
  p495?: string;
  p27?: string;
  p36?: string;
  p625?: [number, number];
  sitelinks?: Record<string, string>;
  /** Raw statements merged last, for rank and duplicate-claim cases the typed options can't state. */
  raw?: Record<string, unknown[]>;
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

type Rank = "preferred" | "normal" | "deprecated";

function claim(datatype: string, datavalue: unknown, rank: Rank = "normal"): unknown {
  return { rank, mainsnak: { snaktype: "value", datatype, datavalue }, qualifiers: {} };
}

type ItemProperty =
  | "p19"
  | "p20"
  | "p1071"
  | "p170"
  | "p50"
  | "p276"
  | "p131"
  | "p17"
  | "p495"
  | "p27"
  | "p36";

const ITEM_PROPERTIES: Readonly<Record<ItemProperty, string>> = {
  p19: "P19",
  p20: "P20",
  p1071: "P1071",
  p170: "P170",
  p50: "P50",
  p276: "P276",
  p131: "P131",
  p17: "P17",
  p495: "P495",
  p27: "P27",
  p36: "P36",
};

const TIME_PROPERTIES = {
  p585: { id: "P585", precision: 9 },
  p569: { id: "P569", precision: 11 },
  p570: { id: "P570", precision: 11 },
} as const;

/** The option that overrides each time property's default precision (8 = decade, Wikidata's scale). */
const PRECISION_OPTIONS = {
  p585: "p585Precision",
  p569: "p569Precision",
  p570: "p570Precision",
} as const;

/** The time claims an entity option set declares, with per-property precision overrides applied. */
function timeClaims(options: EntityOptions): Array<{ property: string; value: unknown }> {
  const claims: Array<{ property: string; value: unknown }> = [];
  for (const key of Object.keys(TIME_PROPERTIES) as (keyof typeof TIME_PROPERTIES)[]) {
    const time = options[key];
    if (time === undefined) continue;
    const precision = options[PRECISION_OPTIONS[key]] ?? TIME_PROPERTIES[key].precision;
    claims.push({ property: TIME_PROPERTIES[key].id, value: timeValue(time, precision) });
  }
  return claims;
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
  for (const claim of timeClaims(options)) add(claim.property, "time", claim.value);
  for (const [key, property] of Object.entries(ITEM_PROPERTIES)) {
    const qid = options[key as ItemProperty];
    if (qid !== undefined) add(property, "wikibase-item", itemValue(qid));
  }
  if (options.p625 !== undefined) {
    const [latitude, longitude] = options.p625;
    add("P625", "globe-coordinate", { type: "globecoordinate", value: { latitude, longitude } });
  }
  for (const [property, statements] of Object.entries(options.raw ?? {})) {
    claims[property] = [...(claims[property] ?? []), ...statements];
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

async function runWithRequests(
  scenario: Scenario,
  year: Year,
): Promise<{ harvest: YearHarvest; requests: string[] }> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-harvest-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  const http = fakeHttp(scenario);
  // A locator is required; a scenario without one places nothing (every item unplaced).
  const deps = { vault, http, today: TODAY, locator: scenario.locator ?? createRegionLocator([]) };
  const harvest = await harvestYear(deps, year);
  return { harvest, requests: http.requests };
}

async function run(scenario: Scenario, year: Year): Promise<YearHarvest> {
  return (await runWithRequests(scenario, year)).harvest;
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

function locatedBy(harvest: YearHarvest, qid: string): LocatedBy | undefined {
  return candidate(harvest, qid).locatedBy;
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

  test("keeps a decade-precision item for 1543 and drops it for 1553", async () => {
    const scenario = (yearTime: string): Scenario => ({
      discovered: {
        P585: [
          { qid: "Q100", sitelinks: 200 },
          { qid: "Q200", sitelinks: 10 },
        ],
      },
      entities: {
        Q100: yearItem("Q100", { p585: yearTime }),
        Q200: entityJson("Q200", {
          label: "A 1540s thing",
          p31: ["Q515"],
          p585: "+1540-01-01T00:00:00Z",
          p585Precision: 8,
        }),
      },
    });

    const kept = await run(scenario("+1543-01-01T00:00:00Z"), 1543);
    const item = candidate(kept, "Q200");
    expect(item.approximate).toBe(true);
    const resolved = item.dates[0]?.date;
    expect(resolved?.ok).toBe(true);
    if (resolved?.ok === true) {
      // The decade stays the evidence's decade, never widened to the target year.
      expect(resolved.date.precision).toBe("decade");
      expect(resolved.date.year).toBe(1540);
    }
    expect(kept.dropped.outOfYear).toBe(0);

    const dropped = await run(scenario("+1553-01-01T00:00:00Z"), 1553);
    expect(dropped.candidates.map((entry) => entry.qid)).not.toContain("Q200");
    expect(dropped.dropped.outOfYear).toBe(1);
  });

  test("marks only decade-precision candidates approximate", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q200", sitelinks: 10 },
            { qid: "Q201", sitelinks: 9 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q200: entityJson("Q200", {
            p31: ["Q515"],
            p585: "+1540-01-01T00:00:00Z",
            p585Precision: 8,
          }),
          Q201: entityJson("Q201", { p31: ["Q515"], p585: "+1543-06-01T00:00:00Z" }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q200").approximate).toBe(true);
    expect(candidate(harvest, "Q201").approximate).toBeUndefined();
  });

  test("accepts a BCE decade-precision date whose decade contains the year", async () => {
    const scenario = (yearTime: string): Scenario => ({
      discovered: {
        P585: [
          { qid: "Q100", sitelinks: 200 },
          { qid: "Q200", sitelinks: 10 },
        ],
      },
      entities: {
        Q100: yearItem("Q100", { p585: yearTime }),
        Q200: entityJson("Q200", {
          p31: ["Q515"],
          // 300s BCE: the evidence's own year is -300, the decade's numbered year.
          p585: "-0300-01-01T00:00:00Z",
          p585Precision: 8,
        }),
      },
    });

    const kept = await run(scenario("-0300-01-01T00:00:00Z"), -300);
    expect(candidate(kept, "Q200").approximate).toBe(true);

    const dropped = await run(scenario("-0310-01-01T00:00:00Z"), -310);
    expect(dropped.candidates.map((entry) => entry.qid)).not.toContain("Q200");
    expect(dropped.dropped.outOfYear).toBe(1);
  });

  test("keeps a decade date stored at the target year itself, not only the decade's first year", async () => {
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
          Q200: entityJson("Q200", {
            p31: ["Q515"],
            // Stored at 1543 itself though precision 8: 1543 sits in the 1540s (1540–1549).
            p585: "+1543-01-01T00:00:00Z",
            p585Precision: 8,
          }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q200").approximate).toBe(true);
    expect(harvest.dropped.outOfYear).toBe(0);
  });

  test("keeps a BCE decade date anywhere in the decade, by magnitude group and era", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q200", sitelinks: 10 },
          ],
        },
        entities: {
          Q100: yearItem("Q100", { p585: "-0427-01-01T00:00:00Z" }),
          Q200: entityJson("Q200", {
            p31: ["Q515"],
            // 427 BCE sits in the 420s (-0429…-0420), so a value stored at -0428 is contained.
            p585: "-0428-01-01T00:00:00Z",
            p585Precision: 8,
          }),
        },
      },
      -427,
    );

    expect(candidate(harvest, "Q200").approximate).toBe(true);
    expect(harvest.dropped.outOfYear).toBe(0);
  });

  test("keeps a mid-decade BCE target against a decade date stored at the decade's number", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q200", sitelinks: 10 },
          ],
        },
        entities: {
          Q100: yearItem("Q100", { p585: "-0305-01-01T00:00:00Z" }),
          Q200: entityJson("Q200", {
            p31: ["Q515"],
            // 305 BCE sits in the 300s (300–309 BC), whose decade date is stored at -0300.
            p585: "-0300-01-01T00:00:00Z",
            p585Precision: 8,
          }),
        },
      },
      -305,
    );

    expect(candidate(harvest, "Q200").approximate).toBe(true);
  });

  test("never lets a BCE decade date into a CE year with the same digits", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q201", sitelinks: 10 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          // The 1540s BCE share 1543's decade group by magnitude alone; the era rule keeps them out.
          Q201: entityJson("Q201", {
            p31: ["Q515"],
            p585: "-1540-01-01T00:00:00Z",
            p585Precision: 8,
          }),
        },
      },
      1543,
    );

    expect(harvest.candidates.map((entry) => entry.qid)).not.toContain("Q201");
    expect(harvest.dropped.outOfYear).toBe(1);
  });

  test("does not mark a candidate approximate when it also has an in-year year-precision date", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q200", sitelinks: 10 },
          ],
          P569: [{ qid: "Q200", sitelinks: 10 }],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q200: entityJson("Q200", {
            p31: ["Q5"],
            p569: "+1543-05-24T00:00:00Z",
            p585: "+1540-01-01T00:00:00Z",
            p585Precision: 8,
          }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q200").approximate).toBeUndefined();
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

    // The year item is navigation and is filtered before the budget, so it takes no slot:
    // 1,004 viable discovered-only items compete for 1,000 and the four least prominent go.
    expect(harvest.dropped.overPoolLimit).toEqual({ unplaced: 4 });
    expect(harvest.candidates).toHaveLength(1001);
    expect(harvest.candidates.map((entry) => entry.qid)).toContain("Q900");
    for (const qid of ["Q2000", "Q2001", "Q2002", "Q2003"]) {
      expect(harvest.candidates.map((entry) => entry.qid)).not.toContain(qid);
    }
    expect(harvest.candidates.map((entry) => entry.qid)).toContain("Q1999");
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

  test("drops a class or concept and an item that begins after the unit, and counts both", async () => {
    const html =
      '<html><body><section><p>See <a rel="mw:WikiLink" href="./City">city</a> and <a rel="mw:WikiLink" href="./Google">Google</a>.</p></section></body></html>';
    const harvest = await run(
      {
        discovered: { P585: [{ qid: "Q100", sitelinks: 200 }] },
        entities: {
          Q100: yearItem("Q100", { sitelinks: { enwiki: "1543" } }),
          Q515: entityJson("Q515", {
            label: "city",
            raw: { P279: [claim("wikibase-item", itemValue("Q486972"))] },
          }),
          Q95: entityJson("Q95", {
            label: "Google",
            raw: { P571: [claim("time", timeValue("+1998-09-04T00:00:00Z", 11))] },
          }),
        },
        articles: { en: { title: "1543", revision: 7, html } },
        links: { en: { City: "Q515", Google: "Q95" } },
      },
      1543,
    );
    expect(harvest.candidates.map((entry) => entry.qid)).toEqual([]);
    expect(harvest.dropped.concept).toBe(1);
    expect(harvest.dropped.anachronism).toBe(1);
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

  test("records the step that placed each candidate along the location chain", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q10", sitelinks: 10 },
            { qid: "Q11", sitelinks: 9 },
            { qid: "Q12", sitelinks: 8 },
            { qid: "Q13", sitelinks: 7 },
            { qid: "Q14", sitelinks: 6 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q10: entityJson("Q10", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p625: [10, 20] }),
          Q11: entityJson("Q11", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p276: "Q20" }),
          Q12: entityJson("Q12", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p131: "Q21" }),
          Q13: entityJson("Q13", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p17: "Q22" }),
          Q14: entityJson("Q14", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p495: "Q23" }),
          Q20: entityJson("Q20", { p625: [1, 2] }),
          Q21: entityJson("Q21", { p625: [2, 3] }),
          Q22: entityJson("Q22", { p625: [3, 4] }),
          Q23: entityJson("Q23", { p625: [4, 5] }),
        },
      },
      1543,
    );

    expect(locatedBy(harvest, "Q10")).toBe("self");
    expect(locatedBy(harvest, "Q11")).toBe("location");
    expect(candidate(harvest, "Q11").coordinates).toEqual({ latitude: 1, longitude: 2 });
    expect(locatedBy(harvest, "Q12")).toBe("territory");
    expect(locatedBy(harvest, "Q13")).toBe("country");
    expect(locatedBy(harvest, "Q14")).toBe("origin");
  });

  test("places persons by the birth/death chain, born before died, then P19 then P20", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q32", sitelinks: 7 },
            { qid: "Q33", sitelinks: 6 },
          ],
          P569: [{ qid: "Q30", sitelinks: 9 }],
          P570: [{ qid: "Q31", sitelinks: 8 }],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q30: entityJson("Q30", { p31: ["Q5"], p569: "+1543-01-01T00:00:00Z", p19: "Q40" }),
          Q31: entityJson("Q31", { p31: ["Q5"], p570: "+1543-01-01T00:00:00Z", p20: "Q41" }),
          Q32: entityJson("Q32", { p31: ["Q5"], p585: "+1543-01-01T00:00:00Z", p20: "Q42" }),
          Q33: entityJson("Q33", { p31: ["Q5"], p585: "+1543-01-01T00:00:00Z", p19: "Q43" }),
          Q40: entityJson("Q40", { p625: [1, 1] }),
          Q41: entityJson("Q41", { p625: [2, 2] }),
          Q42: entityJson("Q42", { p625: [3, 3] }),
          Q43: entityJson("Q43", { p625: [4, 4] }),
        },
      },
      1543,
    );

    expect(locatedBy(harvest, "Q30")).toBe("birthplace");
    expect(candidate(harvest, "Q30").coordinates).toEqual({ latitude: 1, longitude: 1 });
    expect(locatedBy(harvest, "Q31")).toBe("deathplace");
    expect(locatedBy(harvest, "Q32")).toBe("deathplace");
    expect(locatedBy(harvest, "Q33")).toBe("birthplace");
  });

  test("prefers a person's birthplace over P276, and falls back to citizenship when no place does", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q34", sitelinks: 5 },
          ],
          P569: [{ qid: "Q35", sitelinks: 9 }],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q34: entityJson("Q34", { p31: ["Q5"], p585: "+1543-01-01T00:00:00Z", p27: "Q44" }),
          Q35: entityJson("Q35", {
            p31: ["Q5"],
            p569: "+1543-01-01T00:00:00Z",
            p19: "Q45",
            p276: "Q46",
          }),
          Q44: entityJson("Q44", { p625: [1, 1] }),
          Q45: entityJson("Q45", { p625: [2, 2] }),
          Q46: entityJson("Q46", { p625: [3, 3] }),
        },
      },
      1543,
    );

    expect(locatedBy(harvest, "Q34")).toBe("citizenship");
    expect(locatedBy(harvest, "Q35")).toBe("birthplace");
    expect(candidate(harvest, "Q35").coordinates).toEqual({ latitude: 2, longitude: 2 });
  });

  test("locates a work at its P1071 creation place, not the museum holding it", async () => {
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
          Q10: entityJson("Q10", {
            label: "A Titian portrait",
            p31: ["Q3305213"],
            p585: "+1543-01-01T00:00:00Z",
            p276: "Q30",
            p1071: "Q20",
          }),
          // The holding museum is abroad; P1071 must win, so it is never even fetched.
          Q30: entityJson("Q30", { p625: [38, -77] }),
          Q20: entityJson("Q20", { p625: [45.4, 12.3] }),
        },
      },
      1543,
    );

    expect(locatedBy(harvest, "Q10")).toBe("creation");
    expect(candidate(harvest, "Q10").coordinates).toEqual({ latitude: 45.4, longitude: 12.3 });
  });

  test("falls back to the creator's birthplace for a work with no P1071", async () => {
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
          Q10: entityJson("Q10", {
            label: "A painting",
            p31: ["Q838948"],
            p585: "+1543-01-01T00:00:00Z",
            p276: "Q30",
            p170: "Q40",
          }),
          Q30: entityJson("Q30", { p625: [38, -77] }),
          Q40: entityJson("Q40", { p19: "Q21" }),
          Q21: entityJson("Q21", { p625: [41, 14] }),
        },
      },
      1543,
    );

    expect(locatedBy(harvest, "Q10")).toBe("creator");
    expect(candidate(harvest, "Q10").coordinates).toEqual({ latitude: 41, longitude: 14 });
  });

  test("leaves a non-work on the P276 location chain", async () => {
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
          Q10: entityJson("Q10", {
            p31: ["Q515"],
            p585: "+1543-01-01T00:00:00Z",
            p276: "Q30",
          }),
          Q30: entityJson("Q30", { p625: [50, 50] }),
        },
      },
      1543,
    );

    expect(locatedBy(harvest, "Q10")).toBe("location");
    expect(candidate(harvest, "Q10").coordinates).toEqual({ latitude: 50, longitude: 50 });
  });

  test("splits the pool budget over the located regions, unplaced as its own share", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q10", sitelinks: 10 },
            { qid: "Q11", sitelinks: 9 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q10: entityJson("Q10", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p625: [48, 2] }),
          Q11: entityJson("Q11", {
            p31: ["Q515"],
            p585: "+1543-01-01T00:00:00Z",
            p625: [-10, 20],
          }),
        },
        locator: { regionOf: (lat) => (lat >= 0 ? "europe" : "sub-saharan-africa") },
      },
      1543,
    );

    expect(harvest.dropped.overPoolLimit).toEqual({
      "sub-saharan-africa": 0,
      europe: 0,
      unplaced: 0,
    });
  });

  test("a target with no P625 of its own hops to its capital and marks viaCapital", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q11", sitelinks: 9 },
          ],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q11: entityJson("Q11", { p31: ["Q515"], p585: "+1543-01-01T00:00:00Z", p276: "Q20" }),
          Q20: entityJson("Q20", { p31: ["Q6256"], p36: "Q30" }),
          Q30: entityJson("Q30", { p625: [7, 8] }),
        },
      },
      1543,
    );

    const placed = candidate(harvest, "Q11");
    expect(placed.coordinates).toEqual({ latitude: 7, longitude: 8 });
    expect(placed.locatedBy).toBe("location");
    expect(placed.viaCapital).toBe(true);
  });

  test("ignores deprecated statements and prefers a preferred target", async () => {
    const harvest = await run(
      {
        discovered: {
          P585: [
            { qid: "Q100", sitelinks: 200 },
            { qid: "Q15", sitelinks: 5 },
            { qid: "Q16", sitelinks: 4 },
          ],
          P569: [{ qid: "Q17", sitelinks: 3 }],
        },
        entities: {
          Q100: yearItem("Q100"),
          Q15: entityJson("Q15", {
            p31: ["Q515"],
            p585: "+1543-01-01T00:00:00Z",
            p276: "Q24",
            raw: {
              P625: [
                claim(
                  "globe-coordinate",
                  { type: "globecoordinate", value: { latitude: 99, longitude: 99 } },
                  "deprecated",
                ),
              ],
            },
          }),
          Q16: entityJson("Q16", {
            p31: ["Q515"],
            p585: "+1543-01-01T00:00:00Z",
            raw: {
              P276: [
                // Normal first, so only the rank rule (not statement order) can pick Q26.
                claim("wikibase-item", itemValue("Q25"), "normal"),
                claim("wikibase-item", itemValue("Q26"), "preferred"),
              ],
            },
          }),
          Q17: entityJson("Q17", {
            p31: ["Q5"],
            p569: "+1543-01-01T00:00:00Z",
            p20: "Q28",
            raw: {
              P19: [claim("wikibase-item", itemValue("Q27"), "deprecated")],
            },
          }),
          Q24: entityJson("Q24", { p625: [1, 9] }),
          Q25: entityJson("Q25", { p625: [5, 5] }),
          Q26: entityJson("Q26", { p625: [6, 6] }),
          Q28: entityJson("Q28", { p625: [8, 8] }),
        },
      },
      1543,
    );

    expect(candidate(harvest, "Q15").coordinates).toEqual({ latitude: 1, longitude: 9 });
    expect(locatedBy(harvest, "Q15")).toBe("location");
    expect(candidate(harvest, "Q16").coordinates).toEqual({ latitude: 6, longitude: 6 });
    expect(locatedBy(harvest, "Q17")).toBe("deathplace");
  });

  test("batches all targets into one round and all capitals into a second, never one per candidate", async () => {
    const discovered: DiscoveredRow[] = [{ qid: "Q100", sitelinks: 200 }];
    const entities: Record<string, unknown> = { Q100: yearItem("Q100") };
    for (let index = 0; index < 4; index += 1) {
      const qid = `Q1${index}`;
      discovered.push({ qid, sitelinks: 10 - index });
      entities[qid] = entityJson(qid, {
        p31: ["Q515"],
        p585: "+1543-01-01T00:00:00Z",
        p276: `Q2${index}`,
      });
      entities[`Q2${index}`] = entityJson(`Q2${index}`, { p36: `Q3${index}` });
      entities[`Q3${index}`] = entityJson(`Q3${index}`, { p625: [index, index] });
    }

    const { requests } = await runWithRequests(
      { discovered: { P585: discovered }, entities },
      1543,
    );
    const idLists = requests
      .filter((url) => url.startsWith(WIKIDATA))
      .map((url) => (new URL(url).searchParams.get("ids") ?? "").split("|"));

    const targetBatch = idLists.filter((ids) => ids.includes("Q20"));
    const capitalBatch = idLists.filter((ids) => ids.includes("Q30"));
    expect(targetBatch).toEqual([["Q20", "Q21", "Q22", "Q23"]]);
    expect(capitalBatch).toEqual([["Q30", "Q31", "Q32", "Q33"]]);
  });
});

describe("allocatePoolBudget", () => {
  function poolCandidate(qid: string, sitelinks: number): Candidate {
    return { qid, sitelinks, p31: [], via: [], mentions: [], dates: [] };
  }

  test("gives every share floor(limit/shares), then returns an unfilled share round-robin", () => {
    const europe = Array.from({ length: 10 }, (_, index) =>
      poolCandidate(`Q${100 + index}`, 10 - index),
    );
    const southAsia = Array.from({ length: 3 }, (_, index) =>
      poolCandidate(`Q${200 + index}`, 5 - index),
    );

    const { kept, dropped } = allocatePoolBudget(
      [...europe, ...southAsia],
      (candidate) => (Number(candidate.qid.slice(1)) < 200 ? "europe" : "south-asia"),
      6,
    );

    expect(kept).toHaveLength(6);
    // floor(6/3) = 2 across europe, south-asia and the empty unplaced share; unplaced returns its
    // two slots round-robin, so europe and south-asia end on 3 each.
    expect(dropped).toEqual({ europe: 7, "south-asia": 0, unplaced: 0 });
  });

  test("orders each share by sitelinks, then by QID", () => {
    const { kept } = allocatePoolBudget(
      [poolCandidate("Q10", 1), poolCandidate("Q11", 9), poolCandidate("Q12", 9)],
      () => "europe",
      2,
    );

    expect(kept).toEqual(["Q11", "Q12"]);
  });
});

describe("matchesSpan", () => {
  const band = { start: 1401, end: 1450 };

  function date(year: number, precision: HistoricalDate["precision"]): HistoricalDate {
    return { year, precision, calendar: "gregorian" };
  }

  test("keeps an exact date inside the band and drops one outside", () => {
    expect(matchesSpan(date(1441, "year"), band)).toBe(true);
    expect(matchesSpan(date(1451, "year"), band)).toBe(false);
    expect(matchesSpan(date(1400, "year"), band)).toBe(false);
  });

  test("keeps a decade date overlapping a band edge and drops one that does not", () => {
    // The 1400s run 1400–1409, touching 1401; the 1390s end at 1399 and never reach the band.
    expect(matchesSpan(date(1400, "decade"), band)).toBe(true);
    expect(matchesSpan(date(1390, "decade"), band)).toBe(false);
  });

  test("keeps BCE decade overlap by magnitude, without mixing eras", () => {
    const bce = { start: -500, end: -401 };
    // The 490s BCE run -499…-490, inside the band; the 400s BCE touch it at -401.
    expect(matchesSpan(date(-490, "decade"), bce)).toBe(true);
    expect(matchesSpan(date(-400, "decade"), bce)).toBe(true);
    // The 390s BCE run -399…-390, entirely after the band's newer edge.
    expect(matchesSpan(date(-390, "decade"), bce)).toBe(false);
  });

  test("treats a year as the one-year span", () => {
    const year = { start: 1543, end: 1543 };
    expect(matchesSpan(date(1543, "year"), year)).toBe(true);
    expect(matchesSpan(date(1542, "year"), year)).toBe(false);
    expect(matchesSpan(date(1540, "decade"), year)).toBe(true);
  });
});

describe.skipIf(!process.env.LIVE)("harvestYear live", () => {
  test("1543: year item Q6523, all four languages, Copernicus with a died via and an en mention", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-harvest-live-"));
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      const harvest = await harvestYear(
        { vault, http, today: TODAY, locator: createRegionLocator([]) },
        1543,
      );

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
