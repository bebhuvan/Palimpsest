import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Band, bandById, type Qid } from "@palimpsest/contracts";
import { type Candidate, createRegionLocator, harvestPlace, type PlaceHarvest } from "../src/graph";
import type { RegionLocator } from "../src/graph/regions";
import {
  createHttpClient,
  type HttpClient,
  HttpError,
  parseNaturalEarthCountries,
} from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";
const SPARQL = "https://query.wikidata.org/sparql";
const WIKIDATA = "https://www.wikidata.org/w/api.php";

interface DiscoveredPlaceRow {
  qid: string;
  sitelinks: number;
  via: string;
}

interface ArticleFixture {
  title: string;
  revision: number;
  html: string;
}

interface Scenario {
  /** SPARQL results keyed by the place property in the query: P276 "location", P19 "birthplace". */
  discovered?: Record<string, DiscoveredPlaceRow[]>;
  /** Raw wbgetentities objects keyed by QID; every fetched QID needs one. */
  entities: Record<string, unknown>;
  /** The place article per language, served by the REST endpoint of the sitelink title. */
  articles?: Record<string, ArticleFixture>;
  /** Further articles by title, for holders' articles beside the place's own. */
  byTitle?: Record<string, ArticleFixture>;
  /** Page title → QID per language, served by the MediaWiki resolveTitles query. */
  links?: Record<string, Record<string, string>>;
  /** Regions a located point falls in, for the pool budget; absent means everything is unplaced. */
  locator?: RegionLocator;
}

interface EntityOptions {
  label?: string;
  p31?: string[];
  p585?: string;
  p585Precision?: number;
  p569?: string;
  p569Precision?: number;
  p570?: string;
  p570Precision?: number;
  p19?: string;
  p20?: string;
  p1071?: string;
  p276?: string;
  p131?: string;
  p625?: [number, number];
  sitelinks?: Record<string, string>;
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

const ITEM_PROPERTIES: Readonly<Record<string, string>> = {
  p19: "P19",
  p20: "P20",
  p1071: "P1071",
  p276: "P276",
  p131: "P131",
};

const TIME_PROPERTIES = {
  p585: { id: "P585", precision: 9 },
  p569: { id: "P569", precision: 11 },
  p570: { id: "P570", precision: 11 },
} as const;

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

/** A raw wbgetentities object shaped like the API's, carrying only what `parseEntity` reads. */
function entityJson(id: string, options: EntityOptions = {}): Record<string, unknown> {
  const claims: Record<string, unknown[]> = {};
  const add = (property: string, datatype: string, datavalue: unknown): void => {
    const existing = claims[property] ?? [];
    existing.push(claim(datatype, datavalue));
    claims[property] = existing;
  };
  for (const qid of options.p31 ?? []) add("P31", "wikibase-item", itemValue(qid));
  for (const time of timeClaims(options)) add(time.property, "time", time.value);
  for (const [key, property] of Object.entries(ITEM_PROPERTIES)) {
    const qid = options[key as keyof EntityOptions];
    if (typeof qid === "string") add(property, "wikibase-item", itemValue(qid));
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

function placeItem(id: string, options: EntityOptions = {}): Record<string, unknown> {
  return entityJson(id, { label: id, p31: ["Q515"], ...options });
}

interface FakeHttp extends HttpClient {
  requests: string[];
}

function placePropertyOf(query: string): string {
  return /wdt:(P\d+)\s+wd:/.exec(query)?.[1] ?? "";
}

function languageOf(url: string): string {
  return new URL(url).hostname.split(".")[0] ?? "";
}

async function bytesOf(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

function sparqlResponse(scenario: Scenario, url: string): Response {
  const query = new URL(url).searchParams.get("query") ?? "";
  const rows = scenario.discovered?.[placePropertyOf(query)] ?? [];
  return Response.json({
    results: {
      bindings: rows.map((row) => ({
        item: { type: "uri", value: `http://www.wikidata.org/entity/${row.qid}` },
        sitelinks: { type: "literal", value: String(row.sitelinks) },
        via: { type: "literal", value: row.via },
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
  const title = decodeURIComponent(new URL(url).pathname.split("/page/")[1] ?? "")
    .split("/")[0]
    ?.replaceAll("_", " ");
  const article = scenario.byTitle?.[title ?? ""] ?? scenario.articles?.[lang];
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

async function run(
  scenario: Scenario,
  place: Qid,
  band: Band,
  holders: Qid[] = [],
): Promise<PlaceHarvest> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-harvest-place-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  const http = fakeHttp(scenario);
  const deps = { vault, http, today: TODAY, locator: scenario.locator ?? createRegionLocator([]) };
  return harvestPlace(deps, place, band, holders);
}

afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

function candidate(harvest: PlaceHarvest, qid: string): Candidate {
  const found = harvest.candidates.find((entry) => entry.qid === qid);
  if (found === undefined) throw new Error(`no candidate ${qid}`);
  return found;
}

const BAND_1401_1450 = bandById("1401-1450");

describe("harvestPlace", () => {
  test("keeps mentions only from paragraphs and items naming a year in the band", async () => {
    const html =
      "<html><body>" +
      "<section><h2>History</h2>" +
      '<p>In 1453 the city fell, see <a rel="mw:WikiLink" href="./Fall_of_Constantinople">the fall</a>.</p>' +
      '<p>By 1441 a council met at <a rel="mw:WikiLink" href="./Florence">Florence</a>.</p>' +
      '<p>No year here but <a rel="mw:WikiLink" href="./Theodosius">Theodosius</a>.</p>' +
      '<p>The long war of 1380–1453 touched <a rel="mw:WikiLink" href="./Thrace">Thrace</a>.</p>' +
      "</section>" +
      '<section><ul><li>1445: the <a rel="mw:WikiLink" href="./Battle_of_Varna">battle</a></li></ul></section>' +
      "</body></html>";
    const harvest = await run(
      {
        entities: {
          Q100: placeItem("Q100", { sitelinks: { enwiki: "Constantinople" } }),
          Q200: entityJson("Q200", { label: "Fall of Constantinople" }),
          Q201: entityJson("Q201", { label: "Florence" }),
          Q202: entityJson("Q202", { label: "Theodosius" }),
          Q203: entityJson("Q203", { label: "Thrace" }),
          Q204: entityJson("Q204", { label: "Battle of Varna" }),
        },
        articles: { en: { title: "Constantinople", revision: 7, html } },
        links: {
          en: {
            "Fall of Constantinople": "Q200",
            Florence: "Q201",
            Theodosius: "Q202",
            Thrace: "Q203",
            "Battle of Varna": "Q204",
          },
        },
      },
      "Q100",
      BAND_1401_1450,
    );

    const mentioned = harvest.candidates.map((entry) => entry.qid);
    expect(mentioned).toContain("Q201");
    expect(mentioned).toContain("Q203");
    expect(mentioned).toContain("Q204");
    expect(mentioned).not.toContain("Q200");
    expect(mentioned).not.toContain("Q202");
    expect(candidate(harvest, "Q201").mentions).toEqual([
      {
        lang: "en",
        section: "History",
        text: "By 1441 a council met at Florence.",
        start: 25,
        end: 33,
        context: [],
      },
    ]);
    expect(harvest.place).toBe("Q100");
    expect(harvest.band).toBe("1401-1450");
  });

  test("never seats the place itself as a candidate, even when its article links to it", async () => {
    const html =
      "<html><body><section><p>In 1441 " +
      '<a rel="mw:WikiLink" href="./Constantinople">the city</a> prospered.</p></section></body></html>';
    const harvest = await run(
      {
        entities: { Q100: placeItem("Q100", { sitelinks: { enwiki: "Constantinople" } }) },
        articles: { en: { title: "Constantinople", revision: 7, html } },
        links: { en: { Constantinople: "Q100" } },
      },
      "Q100",
      BAND_1401_1450,
    );

    expect(harvest.candidates.map((entry) => entry.qid)).not.toContain("Q100");
  });

  test("keeps a discovered decade overlapping a band edge and drops out-of-band dates", async () => {
    const harvest = await run(
      {
        discovered: {
          P276: [
            { qid: "Q200", sitelinks: 10, via: "happened" },
            { qid: "Q201", sitelinks: 9, via: "happened" },
            { qid: "Q202", sitelinks: 8, via: "happened" },
          ],
        },
        entities: {
          Q100: placeItem("Q100", {}),
          Q200: entityJson("Q200", {
            label: "The 1400s decade",
            p31: ["Q515"],
            p585: "+1400-01-01T00:00:00Z",
            p585Precision: 8,
          }),
          Q201: entityJson("Q201", {
            p31: ["Q515"],
            p585: "+1390-01-01T00:00:00Z",
            p585Precision: 8,
          }),
          Q202: entityJson("Q202", { p31: ["Q515"], p585: "+1451-01-01T00:00:00Z" }),
        },
      },
      "Q100",
      BAND_1401_1450,
    );

    const kept = harvest.candidates.map((entry) => entry.qid);
    expect(kept).toContain("Q200");
    expect(candidate(harvest, "Q200").approximate).toBe(true);
    expect(kept).not.toContain("Q201");
    expect(kept).not.toContain("Q202");
    expect(harvest.dropped.outOfYear).toBe(2);
  });

  test("resolves a discovered item tied by P19 with its via and location chain", async () => {
    const harvest = await run(
      {
        discovered: {
          P19: [{ qid: "Q300", sitelinks: 12, via: "born" }],
        },
        entities: {
          Q100: placeItem("Q100", {}),
          Q300: entityJson("Q300", {
            label: "A person born in the city",
            p31: ["Q5"],
            p569: "+1441-01-01T00:00:00Z",
            p19: "Q100",
          }),
        },
      },
      "Q100",
      BAND_1401_1450,
    );

    expect(candidate(harvest, "Q300").via).toEqual(["born"]);
    expect(candidate(harvest, "Q300").mentions).toEqual([]);
  });
  test("reads the holding polities' articles under the same year filter", async () => {
    const place =
      "<html><body><section><h2>History</h2>" +
      '<p>In 1520 the capital grew around <a rel="mw:WikiLink" href="./Virupaksha_Temple">the temple</a>.</p>' +
      "</section></body></html>";
    const empire =
      "<html><body><section><h2>Wars</h2>" +
      '<p>In 1520 the army won at <a rel="mw:WikiLink" href="./Battle_of_Raichur">Raichur</a>.</p>' +
      '<p>In 1565 it lost at <a rel="mw:WikiLink" href="./Battle_of_Talikota">Talikota</a>.</p>' +
      "</section></body></html>";
    const harvest = await run(
      {
        entities: {
          Q100: placeItem("Q100", { sitelinks: { enwiki: "Hampi" } }),
          Q300: entityJson("Q300", {
            label: "Vijayanagara Empire",
            sitelinks: { enwiki: "Vijayanagara Empire" },
          }),
          Q301: entityJson("Q301", { label: "Virupaksha Temple" }),
          Q302: entityJson("Q302", { label: "Battle of Raichur" }),
          Q303: entityJson("Q303", { label: "Battle of Talikota" }),
        },
        byTitle: {
          Hampi: { title: "Hampi", revision: 7, html: place },
          "Vijayanagara Empire": { title: "Vijayanagara Empire", revision: 9, html: empire },
        },
        links: {
          en: {
            "Virupaksha Temple": "Q301",
            "Battle of Raichur": "Q302",
            "Battle of Talikota": "Q303",
          },
        },
      },
      "Q100",
      bandById("1501-1550"),
      ["Q300", "Q100"],
    );

    const mentioned = harvest.candidates.map((entry) => entry.qid).sort();
    expect(mentioned).toEqual(["Q301", "Q302"]);
    expect(harvest.articles.map((article) => article.title)).toEqual([
      "Hampi",
      "Vijayanagara Empire",
    ]);
  });
});

describe.skipIf(!process.env.LIVE)("harvestPlace live", () => {
  test("Constantinople 1401–1450: prints the candidates, regions and top labels, and holds the Fall", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-harvest-place-live-"));
    const realPath = "data/downloads/ne50.geojson";
    const realLocator = (await Bun.file(realPath).exists())
      ? createRegionLocator(
          parseNaturalEarthCountries(new Uint8Array(await Bun.file(realPath).arrayBuffer())),
        )
      : createRegionLocator([]);
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      const harvest = await harvestPlace(
        { vault, http, today: TODAY, locator: realLocator },
        "Q16869",
        bandById("1401-1450"),
      );

      const regions = new Map<string, number>();
      for (const entry of harvest.candidates) {
        const point = entry.coordinates;
        const region =
          point === undefined ? undefined : realLocator.regionOf(point.latitude, point.longitude);
        const key = region ?? "unplaced";
        regions.set(key, (regions.get(key) ?? 0) + 1);
      }
      console.log(`Constantinople 1401–1450 candidates: ${harvest.candidates.length}`);
      console.log(
        `Constantinople 1401–1450 regions: ${JSON.stringify(Object.fromEntries(regions))}`,
      );
      const top = [...harvest.candidates].sort((a, b) => b.sitelinks - a.sitelinks).slice(0, 15);
      for (const entry of top) {
        console.log(`  ${entry.qid} ${entry.label ?? ""} (${entry.sitelinks})`);
      }

      expect(harvest.candidates.map((entry) => entry.qid)).toContain("Q160077");
    } finally {
      vault.close();
      await rm(root, { recursive: true, force: true });
    }
  }, 600_000);
});

test("a comma-grouped figure is never read as a year", async () => {
  const { mentionsSpan } = await import("../src/graph/harvest-place");
  expect(mentionsSpan("a population of 1,453,000 people", { start: 401, end: 500 })).toBe(false);
  expect(mentionsSpan("the city fell in 1453.", { start: 1401, end: 1450 })).toBe(false);
  expect(mentionsSpan("the city fell in 1453.", { start: 1451, end: 1500 })).toBe(true);
});
