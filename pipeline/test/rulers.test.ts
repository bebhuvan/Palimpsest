import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Region, Year } from "@palimpsest/contracts";
import {
  createRegionLocator,
  politiesHolding,
  type RegionLocator,
  type RulerRow,
  rulersInYear,
} from "../src/graph";
import {
  type CliopatriaRow,
  type CountryGeometry,
  createHttpClient,
  HttpError,
  parseCliopatria,
  parseNaturalEarthCountries,
} from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";
const SPARQL = "https://query.wikidata.org/sparql";
const WIKIDATA = "https://www.wikidata.org/w/api.php";

interface Route2Pair {
  polity: string;
  office: string;
  holder: string;
}

interface Scenario {
  /** Holder QIDs per office QID, as route 1's per-office SPARQL query returns them. */
  holders?: Record<string, string[]>;
  /** Rows route 2's single office/holder SPARQL query returns. */
  route2?: Route2Pair[];
  /** Raw wbgetentities objects keyed by QID; every fetched QID needs one. */
  entities: Record<string, unknown>;
}

type Rank = "preferred" | "normal" | "deprecated";

function itemValue(qid: string): unknown {
  return { type: "wikibase-entityid", value: { "entity-type": "item", id: qid } };
}

function timeValue(time: string, precision = 9): unknown {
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

function snak(datatype: string, datavalue: unknown): unknown {
  return { snaktype: "value", datatype, datavalue };
}

function claim(
  datatype: string,
  datavalue: unknown,
  rank: Rank,
  qualifiers: Record<string, unknown[]> = {},
): unknown {
  return { rank, mainsnak: snak(datatype, datavalue), qualifiers };
}

interface OfficeStatement {
  qid: string;
  rank?: Rank;
}

interface PositionStatement {
  office: string;
  start?: string;
  end?: string;
  rank?: Rank;
  /** P1480 circa; P1319/P1326 year bounds, as the statement's own qualifiers. */
  circa?: boolean;
  earliest?: string;
  latest?: string;
}

interface EntityOptions {
  label?: string;
  p31?: (string | OfficeStatement)[];
  p1906?: OfficeStatement[];
  p39?: PositionStatement[];
}

/** A P39 statement's qualifiers: the reign dates plus any P1480/P1319/P1326 hedge. */
function p39Qualifiers(entry: PositionStatement): Record<string, unknown[]> {
  const qualifiers: Record<string, unknown[]> = {};
  if (entry.start !== undefined) qualifiers.P580 = [snak("time", timeValue(entry.start))];
  if (entry.end !== undefined) qualifiers.P582 = [snak("time", timeValue(entry.end))];
  if (entry.circa ?? false) qualifiers.P1480 = [snak("wikibase-item", itemValue("Q5727902"))];
  if (entry.earliest !== undefined) qualifiers.P1319 = [snak("time", timeValue(entry.earliest))];
  if (entry.latest !== undefined) qualifiers.P1326 = [snak("time", timeValue(entry.latest))];
  return qualifiers;
}

/** A raw wbgetentities object carrying only what `parseEntity` and the ruler reader consume. */
function entityJson(id: string, options: EntityOptions = {}): Record<string, unknown> {
  const claims: Record<string, unknown[]> = {};
  if (options.p31 !== undefined) {
    claims.P31 = options.p31.map((entry) =>
      typeof entry === "string"
        ? claim("wikibase-item", itemValue(entry), "normal")
        : claim("wikibase-item", itemValue(entry.qid), entry.rank ?? "normal"),
    );
  }
  if (options.p1906 !== undefined) {
    claims.P1906 = options.p1906.map((entry) =>
      claim("wikibase-item", itemValue(entry.qid), entry.rank ?? "normal"),
    );
  }
  if (options.p39 !== undefined) {
    claims.P39 = options.p39.map((entry) =>
      claim("wikibase-item", itemValue(entry.office), entry.rank ?? "normal", p39Qualifiers(entry)),
    );
  }
  const entity: Record<string, unknown> = { id, lastrevid: 1 };
  if (options.label !== undefined) entity.labels = { en: { value: options.label } };
  if (Object.keys(claims).length > 0) entity.claims = claims;
  return entity;
}

interface FakeHttp {
  requests: string[];
  maxAttempts: number;
  sleep(): Promise<void>;
  getBytes(url: string): Promise<Uint8Array>;
}

async function bytesOf(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

function officeOf(query: string): string {
  return /wd:(Q\d+)/.exec(query)?.[1] ?? "";
}

function entityUri(qid: string): { type: string; value: string } {
  return { type: "uri", value: `http://www.wikidata.org/entity/${qid}` };
}

function sparqlResponse(scenario: Scenario, url: string): Response {
  const query = new URL(url).searchParams.get("query") ?? "";
  // Route 2's single query names P1001; route 1 queries one office at a time.
  if (query.includes("P1001")) {
    return Response.json({
      results: {
        bindings: (scenario.route2 ?? []).map((pair) => ({
          polity: entityUri(pair.polity),
          office: entityUri(pair.office),
          holder: entityUri(pair.holder),
        })),
      },
    });
  }
  const held = scenario.holders?.[officeOf(query)] ?? [];
  return Response.json({
    results: { bindings: held.map((qid) => ({ holder: entityUri(qid) })) },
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

function fakeHttp(scenario: Scenario): FakeHttp {
  const requests: string[] = [];
  const resolve = (url: string): Response => {
    if (url.startsWith(SPARQL)) return sparqlResponse(scenario, url);
    if (url.startsWith(WIKIDATA)) return wikidataResponse(scenario, url);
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

afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

function box(west: number, south: number, east: number, north: number): CountryGeometry {
  return {
    type: "Polygon",
    coordinates: [
      [
        [west, south],
        [east, south],
        [east, north],
        [west, north],
        [west, south],
      ],
    ],
  };
}

function polity(overrides: Partial<CliopatriaRow> & { name: string }): CliopatriaRow {
  return { from: 1400, to: 1600, areaKm2: 1, geometry: box(-10, -10, 10, 10), ...overrides };
}

function constantLocator(region: Region | undefined): RegionLocator {
  return { regionOf: () => region };
}

interface RunResult {
  rows: RulerRow[];
  requests: string[];
}

async function run(
  scenario: Scenario,
  polities: CliopatriaRow[],
  locator: RegionLocator,
  year = 1543,
): Promise<RunResult> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-rulers-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  const http = fakeHttp(scenario);
  const rows = await rulersInYear({ vault, http, today: TODAY }, polities, locator, year);
  return { rows, requests: http.requests };
}

describe("rulersInYear", () => {
  test("keeps every polity alive in the year, named or not", async () => {
    const { rows } = await run(
      {
        entities: {
          Q1: entityJson("Q1", { label: "Alive" }),
          Q2: entityJson("Q2", { label: "Dead" }),
        },
      },
      [
        polity({ name: "Alive", wikidata: "Q1" }),
        polity({ name: "Dead", from: 1400, to: 1500, wikidata: "Q2" }),
        polity({ name: "No QID" }),
      ],
      constantLocator("europe"),
    );

    // Dead is outside the year; the QID-less row stays, shown under Cliopatria's name, unruled.
    expect(rows.map((row) => row.polity.name)).toEqual(["Alive", "No QID"]);
    expect(rows[0]?.polity.qid).toBe("Q1");
    expect(rows[1]?.polity.qid).toBeUndefined();
    expect(rows[1]?.ruler).toBeUndefined();
  });

  test("shows a refused polity unruled under Cliopatria's own name", async () => {
    const { rows } = await run(
      { entities: {} },
      [polity({ name: "sultan" })],
      constantLocator("europe"),
    );

    const row = rows[0];
    expect(row?.polity).toEqual({ name: "sultan" });
    expect(row?.ruler).toBeUndefined();
    expect(row?.changedHands).toBe(false);
    expect(row?.alsoHeld).toEqual([]);
    expect(row?.evidence).toEqual(["cliopatria:sultan"]);
    expect(row?.region).toBe("europe");
  });

  test("merges Cliopatria shapes for one QID, keeping the largest name and the summed area", async () => {
    const { rows } = await run(
      {
        entities: { Q1: entityJson("Q1"), Q2: entityJson("Q2") },
      },
      [
        polity({
          name: "(Kingdom of England)",
          wikidata: "Q1",
          areaKm2: 100,
          geometry: box(-10, -10, 10, 10),
        }),
        polity({
          name: "Kingdom of England",
          wikidata: "Q1",
          areaKm2: 200,
          geometry: box(-20, -20, 20, 20),
        }),
        polity({
          name: "Other",
          wikidata: "Q2",
          areaKm2: 250,
          geometry: box(-30, -30, 30, 30),
        }),
      ],
      constantLocator("europe"),
    );

    // One row per QID, named for its largest shape; the summed area (300) outranks Other (250).
    expect(rows.map((row) => row.polity.qid)).toEqual(["Q1", "Q2"]);
    expect(rows.map((row) => row.polity.name)).toEqual(["Kingdom of England", "Other"]);
  });

  test("names a merged polity for its largest single shape even when it comes last", async () => {
    const { rows } = await run(
      { entities: { Q1: entityJson("Q1") } },
      [
        polity({ name: "Small", wikidata: "Q1", areaKm2: 100, geometry: box(-10, -10, 10, 10) }),
        polity({ name: "Middle", wikidata: "Q1", areaKm2: 200, geometry: box(-20, -20, 20, 20) }),
        polity({ name: "Largest", wikidata: "Q1", areaKm2: 250, geometry: box(-30, -30, 30, 30) }),
      ],
      constantLocator("europe"),
    );
    expect(rows.map((row) => row.polity.name)).toEqual(["Largest"]);
  });

  test("uses the bounding-box centre when it lies inside the polity", async () => {
    const points: [number, number][] = [];
    const locator: RegionLocator = {
      regionOf(lat, lon) {
        points.push([lat, lon]);
        return "europe";
      },
    };
    const { rows } = await run(
      { entities: { Q1: entityJson("Q1", { label: "Convex" }) } },
      [polity({ name: "Convex", wikidata: "Q1", geometry: box(-10, -10, 10, 10) })],
      locator,
    );

    expect(points).toEqual([[0, 0]]);
    expect(rows[0]?.region).toBe("europe");
  });

  test("falls back to the first vertex when a concave part's box centre lies in its notch", async () => {
    const concave: CountryGeometry = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [10, 0],
          [10, 2],
          [3, 2],
          [3, 8],
          [10, 8],
          [10, 10],
          [0, 10],
          [0, 0],
        ],
      ],
    };
    const points: [number, number][] = [];
    const locator: RegionLocator = {
      regionOf(lat, lon) {
        points.push([lat, lon]);
        return "europe";
      },
    };
    await run(
      { entities: { Q1: entityJson("Q1", { label: "Concave" }) } },
      [polity({ name: "Concave", wikidata: "Q1", geometry: concave })],
      locator,
    );

    // The box centre (5, 5) sits in the cut-out; the representative point is the first vertex.
    expect(points).toEqual([[0, 0]]);
  });

  test("chooses the largest part by polygon area, not bounding box", async () => {
    // The compact square is 15 x 15 (area 225); the thin ring spans 100 x 100 (box 10,000)
    // but its hole is 99 x 99, so its ground is 10000 - 9801 = 199. Box wins the ring, area
    // wins the square, and the representative point must come from the square.
    const multipart: CountryGeometry = {
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [0, 0],
            [15, 0],
            [15, 15],
            [0, 15],
            [0, 0],
          ],
        ],
        [
          [
            [200, 0],
            [300, 0],
            [300, 100],
            [200, 100],
            [200, 0],
          ],
          [
            [200.5, 0.5],
            [299.5, 0.5],
            [299.5, 99.5],
            [200.5, 99.5],
            [200.5, 0.5],
          ],
        ],
      ],
    };
    const points: [number, number][] = [];
    const locator: RegionLocator = {
      regionOf(lat, lon) {
        points.push([lat, lon]);
        return "europe";
      },
    };
    await run(
      { entities: { Q1: entityJson("Q1", { label: "Multipart" }) } },
      [polity({ name: "Multipart", wikidata: "Q1", geometry: multipart })],
      locator,
    );

    expect(points).toEqual([[7.5, 7.5]]);
  });

  test("queries only the preferred office rank", async () => {
    const { rows, requests } = await run(
      {
        holders: { Q901: ["Q50"] },
        entities: {
          Q1: entityJson("Q1", {
            label: "Polity",
            p1906: [
              { qid: "Q900", rank: "normal" },
              { qid: "Q901", rank: "preferred" },
            ],
          }),
          Q901: entityJson("Q901", { label: "King" }),
          Q50: entityJson("Q50", {
            label: "Ruler",
            p39: [{ office: "Q901", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q50", name: "Ruler" });
    expect(rows[0]?.title).toBe("King");
    const queries = requests.filter((url) => url.startsWith(SPARQL));
    expect(queries).toHaveLength(1);
    expect(decodeURIComponent(queries[0] ?? "")).toContain("wd:Q901");
    expect(queries.some((url) => url.includes("Q900"))).toBe(false);
  });

  test("falls back to a dated normal statement when preferred statements carry no dates", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q60"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Office" }),
          Q60: entityJson("Q60", {
            label: "Dated",
            p39: [
              { office: "Q10", rank: "preferred" },
              { office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" },
            ],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q60", name: "Dated" });
    expect(rows[0]?.reign?.start?.year).toBe(1500);
    expect(rows[0]?.reign?.end?.year).toBe(1600);
  });

  test("asks SPARQL for holder QIDs only, never for dates", async () => {
    const { requests } = await run(
      {
        holders: { Q10: ["Q60"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Office" }),
          Q60: entityJson("Q60", {
            label: "Ruler",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    const query = decodeURIComponent(
      new URL(requests.find((url) => url.startsWith(SPARQL)) ?? "").searchParams.get("query") ?? "",
    );
    expect(query).toContain("p:P39/ps:P39");
    expect(query).toContain("wd:Q10");
    expect(query).not.toMatch(/P580|P582|timeValue|timePrecision/i);
  });

  test("keeps a holder whose reign has no end (still holding)", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q60", "Q61"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Office" }),
          Q60: entityJson("Q60", {
            label: "Old",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1520-01-01T00:00:00Z" }],
          }),
          Q61: entityJson("Q61", {
            label: "Current",
            p39: [{ office: "Q10", start: "+1540-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q61", name: "Current" });
    expect(rows[0]?.changedHands).toBe(false);
    expect(rows[0]?.reign?.start?.year).toBe(1540);
    expect(rows[0]?.reign?.end).toBeUndefined();
  });

  test("marks changed hands when two holders reign in the year and keeps the later one", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q70", "Q71"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Throne" }),
          Q70: entityJson("Q70", {
            label: "Predecessor",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1543-01-01T00:00:00Z" }],
          }),
          Q71: entityJson("Q71", {
            label: "Successor",
            p39: [{ office: "Q10", start: "+1543-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q71", name: "Successor" });
    expect(rows[0]?.changedHands).toBe(true);
    expect(rows[0]?.alsoHeld).toEqual([{ qid: "Q70", name: "Predecessor" }]);
    expect(rows[0]?.reign?.start?.year).toBe(1543);
    expect(rows[0]?.reign?.end?.year).toBe(1600);
  });

  test("pins the polity, office and every covering holder QID in a ruled row's evidence", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q70", "Q71"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Throne" }),
          Q70: entityJson("Q70", {
            label: "Predecessor",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1543-01-01T00:00:00Z" }],
          }),
          Q71: entityJson("Q71", {
            label: "Successor",
            p39: [{ office: "Q10", start: "+1543-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toBeDefined();
    expect(new Set(rows[0]?.evidence)).toEqual(new Set(["Q1", "Q10", "Q70", "Q71"]));
  });

  test("keeps a polity whose office has no holder covering the year", async () => {
    const { rows } = await run(
      {
        holders: { Q20: ["Q80"] },
        entities: {
          Q1: entityJson("Q1", { label: "No office" }),
          Q2: entityJson("Q2", { label: "No holder", p1906: [{ qid: "Q20" }] }),
          Q20: entityJson("Q20", { label: "Office" }),
          Q80: entityJson("Q80", {
            label: "Later",
            p39: [{ office: "Q20", start: "+1600-01-01T00:00:00Z", end: "+1700-01-01T00:00:00Z" }],
          }),
        },
      },
      [
        polity({ name: "No office", wikidata: "Q1" }),
        polity({ name: "No holder", wikidata: "Q2" }),
      ],
      constantLocator("europe"),
    );

    expect(rows.map((row) => row.polity.name)).toEqual(["No office", "No holder"]);
    expect(rows[0]?.ruler).toBeUndefined();
    expect(rows[0]?.evidence).toEqual(["Q1"]);
    expect(rows[1]?.ruler).toBeUndefined();
    expect(rows[1]?.evidence).toEqual(["Q2", "Q20"]);
    expect(rows[1]?.changedHands).toBe(false);
  });

  test("orders by region grid order, then polity area descending", async () => {
    const locator: RegionLocator = {
      regionOf: (_lat, lon) => (lon < 0 ? "europe" : lon < 30 ? "sub-saharan-africa" : "east-asia"),
    };
    const { rows } = await run(
      {
        entities: {
          Q1: entityJson("Q1", { label: "af" }),
          Q2: entityJson("Q2", { label: "ea" }),
          Q3: entityJson("Q3", { label: "eu-big" }),
          Q4: entityJson("Q4", { label: "eu-small" }),
        },
      },
      [
        polity({ name: "eu-small", wikidata: "Q4", areaKm2: 100, geometry: box(-20, 0, -10, 10) }),
        polity({ name: "af", wikidata: "Q1", areaKm2: 50, geometry: box(10, 0, 20, 10) }),
        polity({ name: "eu-big", wikidata: "Q3", areaKm2: 500, geometry: box(-40, 0, -30, 10) }),
        polity({ name: "ea", wikidata: "Q2", areaKm2: 300, geometry: box(40, 0, 50, 10) }),
      ],
      locator,
    );

    expect(rows.map((row) => row.polity.name)).toEqual(["af", "ea", "eu-big", "eu-small"]);
  });

  test("fetches each stage in one batch, never one request per polity", async () => {
    const { requests } = await run(
      {
        holders: { Q10: ["Q40"], Q20: ["Q50"], Q30: ["Q60"] },
        entities: {
          Q1: entityJson("Q1", { label: "One", p1906: [{ qid: "Q10" }] }),
          Q2: entityJson("Q2", { label: "Two", p1906: [{ qid: "Q20" }] }),
          Q3: entityJson("Q3", { label: "Three", p1906: [{ qid: "Q30" }] }),
          Q10: entityJson("Q10", { label: "Office one" }),
          Q20: entityJson("Q20", { label: "Office two" }),
          Q30: entityJson("Q30", { label: "Office three" }),
          Q40: entityJson("Q40", {
            label: "Ruler one",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q50: entityJson("Q50", {
            label: "Ruler two",
            p39: [{ office: "Q20", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q60: entityJson("Q60", {
            label: "Ruler three",
            p39: [{ office: "Q30", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [
        polity({ name: "One", wikidata: "Q1" }),
        polity({ name: "Two", wikidata: "Q2" }),
        polity({ name: "Three", wikidata: "Q3" }),
      ],
      constantLocator("europe"),
    );

    const idLists = requests
      .filter((url) => url.startsWith(WIKIDATA))
      .map((url) => (new URL(url).searchParams.get("ids") ?? "").split("|"));
    expect(idLists).toEqual([
      ["Q1", "Q2", "Q3"],
      ["Q10", "Q20", "Q30"],
      ["Q40", "Q50", "Q60"],
    ]);
  });
});

describe("rulersInYear route 2", () => {
  test("finds rulers through the one query over offices that point at the polity", async () => {
    const { rows, requests } = await run(
      {
        route2: [
          { polity: "Q1", office: "Q500", holder: "Q600" },
          { polity: "Q2", office: "Q501", holder: "Q601" },
        ],
        entities: {
          Q1: entityJson("Q1", { label: "One" }),
          Q2: entityJson("Q2", { label: "Two" }),
          Q500: entityJson("Q500", { label: "King of One", p31: ["Q4164871"] }),
          Q501: entityJson("Q501", { label: "Sultan of Two", p31: ["Q116"] }),
          Q600: entityJson("Q600", {
            label: "Ruler one",
            p39: [{ office: "Q500", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q601: entityJson("Q601", {
            label: "Ruler two",
            p39: [{ office: "Q501", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "One", wikidata: "Q1" }), polity({ name: "Two", wikidata: "Q2" })],
      constantLocator("europe"),
    );

    const query = decodeURIComponent(
      new URL(requests.find((url) => url.startsWith(SPARQL)) ?? "").searchParams.get("query") ?? "",
    );
    expect(query).toContain("wdt:P1001");
    expect(query).toContain("wdt:P17");
    expect(query).toContain("pq:P642");
    expect(rows[0]?.ruler).toEqual({ qid: "Q600", name: "Ruler one" });
    expect(rows[0]?.title).toBe("King of One");
    expect(rows[1]?.ruler).toEqual({ qid: "Q601", name: "Ruler two" });
    expect(rows.map((row) => row.route)).toEqual([2, 2]);
  });

  test("ignores an office that points at the polity but is not a head-of-state title", async () => {
    const { rows } = await run(
      {
        route2: [{ polity: "Q1", office: "Q700", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Polity" }),
          Q700: entityJson("Q700", { label: "Governor", p31: ["Q13218630"] }),
          Q600: entityJson("Q600", {
            label: "Governor",
            p39: [{ office: "Q700", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toBeUndefined();
    expect(rows[0]?.route).toBe(1);
  });

  test("does not fall back to route 2 for a polity route 1 already ruled", async () => {
    const { requests } = await run(
      {
        holders: { Q10: ["Q60"] },
        route2: [{ polity: "Q1", office: "Q500", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Office" }),
          Q60: entityJson("Q60", {
            label: "Ruler",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(requests.some((url) => url.includes("P1001"))).toBe(false);
  });

  test("never uses a holder tied only to another polity through a shared office", async () => {
    const { rows } = await run(
      {
        route2: [
          { polity: "Q1", office: "Q500", holder: "Q600" },
          { polity: "Q2", office: "Q500", holder: "Q601" },
        ],
        entities: {
          Q1: entityJson("Q1", { label: "One" }),
          Q2: entityJson("Q2", { label: "Two" }),
          Q500: entityJson("Q500", { label: "King", p31: ["Q116"] }),
          Q600: entityJson("Q600", {
            label: "Ruler of One",
            p39: [{ office: "Q500", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q601: entityJson("Q601", {
            label: "Ruler of Two",
            p39: [{ office: "Q500", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "One", wikidata: "Q1" }), polity({ name: "Two", wikidata: "Q2" })],
      constantLocator("europe"),
    );

    expect(rows.find((row) => row.polity.qid === "Q1")?.ruler).toEqual({
      qid: "Q600",
      name: "Ruler of One",
    });
    expect(rows.find((row) => row.polity.qid === "Q2")?.ruler).toEqual({
      qid: "Q601",
      name: "Ruler of Two",
    });
  });

  test("ignores an office whose label names a subordinate role under a ruler", async () => {
    const { rows } = await run(
      {
        route2: [{ polity: "Q1", office: "Q700", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Spain" }),
          Q700: entityJson("Q700", {
            label: "Mayordomo mayor of the King of Spain",
            p31: ["Q4164871"],
          }),
          Q600: entityJson("Q600", {
            label: "Duke of Alba",
            p39: [{ office: "Q700", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Spain", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toBeUndefined();
    expect(rows[0]?.route).toBe(1);
  });

  test("accepts a P39 statement qualified by P1001 as well as P642", async () => {
    const { rows, requests } = await run(
      {
        route2: [{ polity: "Q1", office: "Q500", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Ming" }),
          Q500: entityJson("Q500", { label: "Emperor of China", p31: ["Q116"] }),
          Q600: entityJson("Q600", {
            label: "Jiajing Emperor",
            p39: [{ office: "Q500", start: "+1521-01-01T00:00:00Z", end: "+1567-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Ming", wikidata: "Q1" })],
      constantLocator("east-asia"),
      1543,
    );

    const query = decodeURIComponent(
      new URL(requests.find((url) => url.startsWith(SPARQL)) ?? "").searchParams.get("query") ?? "",
    );
    expect(query).toContain("pq:P1001");
    expect(rows[0]?.ruler).toEqual({ qid: "Q600", name: "Jiajing Emperor" });
    expect(rows[0]?.route).toBe(2);
  });

  test("ignores an office whose P31 is not a head-of-state class even with a ruler title", async () => {
    const { rows } = await run(
      {
        route2: [{ polity: "Q1", office: "Q700", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Polity" }),
          Q700: entityJson("Q700", { label: "King of Nowhere", p31: ["Q13218630"] }),
          Q600: entityJson("Q600", {
            label: "Ruler",
            p39: [{ office: "Q700", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toBeUndefined();
  });

  test("ignores an office whose label carries no ruler word even with a head-class P31", async () => {
    const { rows } = await run(
      {
        route2: [{ polity: "Q1", office: "Q700", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Polity" }),
          Q700: entityJson("Q700", { label: "Administrator", p31: ["Q4164871"] }),
          Q600: entityJson("Q600", {
            label: "Holder",
            p39: [{ office: "Q700", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toBeUndefined();
  });

  test("reads every non-deprecated P31, not only the preferred rank", async () => {
    const { rows } = await run(
      {
        route2: [{ polity: "Q1", office: "Q700", holder: "Q600" }],
        entities: {
          Q1: entityJson("Q1", { label: "Polity" }),
          Q700: entityJson("Q700", {
            label: "King of Nowhere",
            p31: [
              { qid: "Q13218630", rank: "preferred" },
              { qid: "Q116", rank: "normal" },
            ],
          }),
          Q600: entityJson("Q600", {
            label: "Ruler",
            p39: [{ office: "Q700", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q600", name: "Ruler" });
    expect(rows[0]?.route).toBe(2);
  });
});

describe("rulersInYear co-holder ranking", () => {
  test("a senior co-holder outranks a junior co-holder, whatever the start dates", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q37097", "Q3657814"] },
        entities: {
          Q1: entityJson("Q1", { label: "Byzantine Empire", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Byzantine emperor", p31: ["Q116"] }),
          Q37097: entityJson("Q37097", {
            label: "Manuel II Palaiologos",
            p39: [{ office: "Q10", start: "+1391-02-16T00:00:00Z", end: "+1425-07-21T00:00:00Z" }],
          }),
          Q3657814: entityJson("Q3657814", {
            label: "Irene Gattilusio",
            p39: [{ office: "Q10", start: "+1399-01-01T00:00:00Z", end: "+1408-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Byzantine Empire", wikidata: "Q1", from: 1395, to: 1467 })],
      constantLocator("europe"),
      1401,
    );

    // Both spans began before 1401, so the longer tenure (Manuel, 34 years) is the holder and
    // the later-starting co-holder (Irene) is listed beside him. Co-holding is not succession.
    expect(rows[0]?.ruler).toEqual({ qid: "Q37097", name: "Manuel II Palaiologos" });
    expect(rows[0]?.alsoHeld).toEqual([{ qid: "Q3657814", name: "Irene Gattilusio" }]);
    expect(rows[0]?.changedHands).toBe(false);
  });

  test("a holder starting in the year beats the predecessor whose span ends that year", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q70", "Q71"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Throne" }),
          // The predecessor's tenure (43 years) is longer than the successor's (2), so the
          // change of hands must outrank tenure, not fall through to it.
          Q70: entityJson("Q70", {
            label: "Predecessor",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z", end: "+1543-01-01T00:00:00Z" }],
          }),
          Q71: entityJson("Q71", {
            label: "Successor",
            p39: [{ office: "Q10", start: "+1543-01-01T00:00:00Z", end: "+1545-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
      1543,
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q71", name: "Successor" });
    expect(rows[0]?.alsoHeld).toEqual([{ qid: "Q70", name: "Predecessor" }]);
    expect(rows[0]?.changedHands).toBe(true);
  });

  test("two co-holders with unknown ends: the earlier start (longer tenure) wins", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q70", "Q71"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Throne" }),
          // Neither began in 1543, and both runs reach the year: tenure decides, not start date.
          Q70: entityJson("Q70", {
            label: "Elder",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z" }],
          }),
          Q71: entityJson("Q71", {
            label: "Junior",
            p39: [{ office: "Q10", start: "+1540-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
      1543,
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q70", name: "Elder" });
    expect(rows[0]?.alsoHeld).toEqual([{ qid: "Q71", name: "Junior" }]);
  });
});

describe("rulersInYear route 1 fixes", () => {
  test("a span with only an end covers every year up to it", async () => {
    const scenario: Scenario = {
      holders: { Q10: ["Q60"] },
      entities: {
        Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
        Q10: entityJson("Q10", { label: "Office" }),
        Q60: entityJson("Q60", {
          label: "Ended",
          p39: [{ office: "Q10", end: "+1520-01-01T00:00:00Z" }],
        }),
      },
    };
    const inside = await run(
      scenario,
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
      1510,
    );
    expect(inside.rows[0]?.ruler).toEqual({ qid: "Q60", name: "Ended" });
    const after = await run(
      scenario,
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
      1530,
    );
    expect(after.rows[0]?.ruler).toBeUndefined();
  });

  test("a span with only a start covers every year from it", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q60"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Office" }),
          Q60: entityJson("Q60", {
            label: "Began",
            p39: [{ office: "Q10", start: "+1540-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
      1600,
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q60", name: "Began" });
    expect(rows[0]?.reign?.end).toBeUndefined();
  });

  test("two offices with a holder each are not a change of hands; the head office wins", async () => {
    const { rows } = await run(
      {
        holders: { Q500: ["Q600"], Q501: ["Q601"] },
        entities: {
          Q1: entityJson("Q1", {
            label: "Polity",
            p1906: [{ qid: "Q500" }, { qid: "Q501" }],
          }),
          Q500: entityJson("Q500", { label: "King of Polity", p31: ["Q116"] }),
          Q501: entityJson("Q501", { label: "Governor", p31: ["Q13218630"] }),
          Q600: entityJson("Q600", {
            label: "King",
            p39: [{ office: "Q500", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q601: entityJson("Q601", {
            label: "Governor",
            p39: [{ office: "Q501", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q600", name: "King" });
    expect(rows[0]?.changedHands).toBe(false);
    expect(rows[0]?.alsoHeld).toEqual([]);
    expect(rows[0]?.route).toBe(1);
  });

  test("a holder starting in the year outranks an open-ended predecessor", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q70", "Q71"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Throne" }),
          Q70: entityJson("Q70", {
            label: "Open predecessor",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z" }],
          }),
          Q71: entityJson("Q71", {
            label: "Successor",
            p39: [{ office: "Q10", start: "+1543-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q71", name: "Successor" });
    expect(rows[0]?.changedHands).toBe(true);
    expect(rows[0]?.reign?.start?.year).toBe(1543);
    expect(rows[0]?.reign?.end?.year).toBe(1600);
  });

  test("three covering holders resolve by one total order: the latest start wins", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q70", "Q71", "Q72"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Throne" }),
          Q70: entityJson("Q70", {
            label: "P",
            p39: [{ office: "Q10", start: "+1500-01-01T00:00:00Z" }],
          }),
          Q71: entityJson("Q71", {
            label: "R",
            p39: [{ office: "Q10", start: "+1510-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q72: entityJson("Q72", {
            label: "Q",
            p39: [{ office: "Q10", start: "+1543-01-01T00:00:00Z", end: "+1550-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );
    expect(rows[0]?.ruler?.qid).toBe("Q72");
  });

  test("prefers a head-of-state office even when it has the higher QID and is listed second", async () => {
    const { rows } = await run(
      {
        holders: { Q501: ["Q600"], Q502: ["Q601"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q501" }, { qid: "Q502" }] }),
          Q501: entityJson("Q501", { label: "Governor", p31: ["Q13218630"] }),
          Q502: entityJson("Q502", { label: "King", p31: ["Q116"] }),
          Q600: entityJson("Q600", {
            label: "Governor",
            p39: [{ office: "Q501", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q601: entityJson("Q601", {
            label: "King",
            p39: [{ office: "Q502", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q601", name: "King" });
    expect(rows[0]?.title).toBe("King");
    expect(rows[0]?.changedHands).toBe(false);
  });

  test("breaks a tie between two head-of-state offices by the lower QID", async () => {
    const { rows } = await run(
      {
        holders: { Q500: ["Q600"], Q502: ["Q601"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q502" }, { qid: "Q500" }] }),
          Q500: entityJson("Q500", { label: "King", p31: ["Q116"] }),
          Q502: entityJson("Q502", { label: "Emperor", p31: ["Q116"] }),
          Q600: entityJson("Q600", {
            label: "King",
            p39: [{ office: "Q500", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
          Q601: entityJson("Q601", {
            label: "Emperor",
            p39: [{ office: "Q502", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q600", name: "King" });
    expect(rows[0]?.title).toBe("King");
  });

  test("resolves an office redirect before querying and matching holders", async () => {
    const { rows, requests } = await run(
      {
        holders: { Q501: ["Q600"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q500" }] }),
          Q500: entityJson("Q501", { label: "King of Polity", p31: ["Q116"] }),
          Q600: entityJson("Q600", {
            label: "Ruler",
            p39: [{ office: "Q501", start: "+1500-01-01T00:00:00Z", end: "+1600-01-01T00:00:00Z" }],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.ruler).toEqual({ qid: "Q600", name: "Ruler" });
    expect(rows[0]?.title).toBe("King of Polity");
    expect(rows[0]?.evidence).toContain("Q501");
    const queries = requests
      .filter((url) => url.startsWith(SPARQL))
      .map((url) => decodeURIComponent(url));
    expect(queries.some((url) => url.includes("wd:Q501"))).toBe(true);
    expect(queries.some((url) => url.includes("wd:Q500"))).toBe(false);
  });

  test("keeps P1480/P1319/P1326 hedges when it builds the span", async () => {
    const { rows } = await run(
      {
        holders: { Q10: ["Q60"] },
        entities: {
          Q1: entityJson("Q1", { label: "Polity", p1906: [{ qid: "Q10" }] }),
          Q10: entityJson("Q10", { label: "Office" }),
          Q60: entityJson("Q60", {
            label: "Approximate",
            p39: [
              {
                office: "Q10",
                start: "+1500-01-01T00:00:00Z",
                end: "+1600-01-01T00:00:00Z",
                circa: true,
                earliest: "+1495-01-01T00:00:00Z",
                latest: "+1505-01-01T00:00:00Z",
              },
            ],
          }),
        },
      },
      [polity({ name: "Polity", wikidata: "Q1" })],
      constantLocator("europe"),
    );

    expect(rows[0]?.reign?.start?.qualifier).toBe("circa");
    expect(rows[0]?.reign?.start?.between).toEqual({ earliest: 1495, latest: 1505 });
  });
});

const nePath = "data/downloads/ne50.geojson";
const cliopatriaPath = "data/downloads/cliopatria-v0.2.0.zip";
const hasReal = (await Bun.file(nePath).exists()) && (await Bun.file(cliopatriaPath).exists());

function countByRegion(rows: readonly RulerRow[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const key = row.region ?? "unregioned";
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function countRuledByRegion(rows: readonly RulerRow[]): Record<string, number> {
  return countByRegion(rows.filter((row) => row.ruler !== undefined));
}

/** A row carries a Wikidata label and is joined back to its Cliopatria name; either may match. */
function namedPolityMatcher(
  polities: readonly CliopatriaRow[],
): (row: RulerRow, needle: string) => boolean {
  const cliopatriaName = new Map<string, string>();
  for (const polity of polities) {
    if (polity.wikidata !== undefined) cliopatriaName.set(polity.wikidata, polity.name);
  }
  return (row, needle) =>
    row.polity.name.includes(needle) ||
    (cliopatriaName.get(row.polity.qid ?? "")?.includes(needle) ?? false);
}

// Without both pinned datasets the region counts and the rulers are meaningless.
describe.skipIf(!process.env.LIVE || !hasReal)("rulersInYear live", () => {
  test("1543: per-region coverage and the rulers route 2 recovers", async () => {
    const temporary = process.env.PALIMPSEST_VAULT === undefined;
    const root =
      process.env.PALIMPSEST_VAULT ?? (await mkdtemp(join(tmpdir(), "palimpsest-live-rulers-")));
    if (temporary) roots.push(root);
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      const polities = parseCliopatria(
        new Uint8Array(await Bun.file(cliopatriaPath).arrayBuffer()),
      );
      const countries = parseNaturalEarthCountries(
        new Uint8Array(await Bun.file(nePath).arrayBuffer()),
      );
      const rows = await rulersInYear(
        { vault, http, today: TODAY },
        polities,
        createRegionLocator(countries),
        1543,
      );

      console.log(`1543 polities ${rows.length} by region ${JSON.stringify(countByRegion(rows))}`);
      console.log(
        `1543 rulers ${rows.filter((row) => row.ruler !== undefined).length} by region ${JSON.stringify(countRuledByRegion(rows))}`,
      );
      const isNamed = namedPolityMatcher(polities);
      for (const needle of [
        "Ming",
        "Mughal",
        "Sur Empire",
        "Safavid",
        "Songhai",
        "Vijayanagara",
        "Ethiopia",
        "Ottoman",
      ]) {
        const matches = rows.filter((row) => isNamed(row, needle));
        for (const row of matches) {
          console.log(
            `${needle}:\t${row.polity.name}\t${row.ruler?.name ?? "—"}\troute ${row.route}`,
          );
        }
        expect(matches.length).toBeGreaterThan(0);
      }

      const ottoman = rows.find((row) => isNamed(row, "Ottoman"));
      expect(ottoman?.ruler?.qid).toBe("Q8474");
      const recovered = ["Ming", "Mughal", "Ethiopia"].some((needle) =>
        rows.some((row) => isNamed(row, needle) && row.ruler !== undefined && row.route === 2),
      );
      expect(recovered).toBe(true);
    } finally {
      vault.close();
      if (temporary) await rm(root, { recursive: true, force: true });
    }
  }, 600_000);
});

describe("politiesHolding", () => {
  const square = (west: number, south: number, size: number): CliopatriaRow["geometry"] => ({
    type: "Polygon",
    coordinates: [
      [
        [west, south],
        [west + size, south],
        [west + size, south + size],
        [west, south + size],
        [west, south],
      ],
    ],
  });
  const polity = (name: string, geometry: CliopatriaRow["geometry"], from = 1400, to = 1450) =>
    ({ name, from, to, areaKm2: 1, geometry }) as CliopatriaRow;
  const span = { start: 1401 as Year, end: 1450 as Year };

  test("a point inside borders takes every containing polity alive in the span", () => {
    const rows = [
      polity("Inner", square(0, 0, 1)),
      polity("Outer", square(-1, -1, 3)),
      polity("Dead", square(0, 0, 1), 1300, 1350),
    ];
    const held = politiesHolding(rows, { latitude: 0.5, longitude: 0.5 }, span);
    expect(held.map((row) => row.name)).toEqual(["Inner", "Outer"]);
  });

  test("a point between outlines takes only the nearest polity within the tolerance", () => {
    // 0.1° of longitude at the equator is about 11 km; 0.15° about 17 km.
    const rows = [
      polity("Near", square(-1.1, 0, 1)),
      polity("Near", square(-1.1, 0, 1), 1440, 1467),
      polity("Far", square(0.15, 0, 1)),
    ];
    const held = politiesHolding(rows, { latitude: 0.5, longitude: 0 }, span);
    expect(held.map((row) => `${row.name} ${row.from}`)).toEqual(["Near 1400", "Near 1440"]);
  });

  test("a point far from every outline has no holder", () => {
    const held = politiesHolding(
      [polity("Away", square(5, 5, 1))],
      { latitude: 0, longitude: 0 },
      span,
    );
    expect(held).toEqual([]);
  });
});
