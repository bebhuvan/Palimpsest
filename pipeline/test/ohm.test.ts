// OHM bounded extracts (P3 ㉕a): the Overpass query builder (moment windows in
// repo-convention years), the response parser/projection (dated features, closed
// kind set, ring assembly, honest skips) and the acquisition lock discipline
// (checksum pins, cache-first, drift refuses — I6).
import { describe, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SnapshotCache } from "../src/cache";
import {
  acquireOhmExtracts,
  type FetchLike,
  OHM_ENDPOINT,
  OHM_LOCK_FORMAT,
  OHM_SOURCE_ID,
  type OhmExtractLock,
  type OhmKind,
  type OhmPlace,
  ohmBbox,
  ohmProblems,
  ohmQuery,
  parseOhmExtract,
} from "../src/sources/ohm";

const GOLDEN = new URL("../../fixtures/golden/ohm/overpass-sample.json", import.meta.url);

async function golden(): Promise<unknown> {
  return await Bun.file(GOLDEN).json();
}

// --- synthetic Overpass responses (unit tests only; the golden fixture is real) ---

function response(elements: unknown[], ts = "2026-09-18T13:50:38Z"): unknown {
  return {
    version: 0.6,
    generator: "test",
    osm3s: { timestamp_osm_base: ts },
    elements,
  };
}

function node(id: number, tags: Record<string, string>, lat = 1, lon = 1): unknown {
  return { type: "node", id, lat, lon, tags };
}

function way(
  id: number,
  tags: Record<string, string>,
  geometry: Array<{ lat: number; lon: number }>,
): unknown {
  return { type: "way", id, tags, geometry };
}

function rel(
  id: number,
  tags: Record<string, string>,
  members: Array<{
    type: string;
    ref: number;
    role: string;
    geometry?: Array<{ lat: number; lon: number }>;
  }>,
): unknown {
  return { type: "relation", id, tags, members };
}

const pt = (lat: number, lon: number) => ({ lat, lon });

function square(): Array<{ lat: number; lon: number }> {
  return [pt(0, 0), pt(0, 1), pt(1, 1), pt(1, 0), pt(0, 0)];
}

// --- query builder ---

describe("ohmBbox (㉕a)", () => {
  it("builds a roughly ten-kilometre square, four decimals", () => {
    expect(ohmBbox(0, 0)).toEqual([-0.045, -0.045, 0.045, 0.045]);
    expect(ohmBbox(10, 60)).toEqual([10 - 0.09, 59.955, 10 + 0.09, 60.045]);
  });

  it("caps the longitude half-extent near the poles", () => {
    expect(ohmBbox(10, 80)).toEqual([9.91, 79.955, 10.09, 80.045]);
  });
});

describe("ohmQuery (㉕a)", () => {
  it("wraps the moment in a ±25-year window, ISO years, south-west-north-east", () => {
    expect(ohmQuery(1453, [28.9164, 40.9672, 29.0357, 41.0572])).toBe(
      "[out:json][timeout:180];\n" +
        'nwr["start_date"](40.9672,28.9164,41.0572,29.0357)(if: t["start_date"] < "1479" && (!is_tag("end_date") || t["end_date"] >= "1428"));\n' +
        "out geom;",
    );
  });

  it("converts repo-convention BCE years to signed zero-padded ISO years", () => {
    const query = ohmQuery(-429, [23.7, 37.9, 23.8, 38.0]);
    expect(query).toContain('t["start_date"] < "-0402"');
    expect(query).toContain('t["end_date"] >= "-0453"');
  });

  it("never emits a year zero", () => {
    expect(() => ohmQuery(0, [0, 0, 1, 1])).toThrow(/year zero/);
  });

  it("anchors windows that touch the missing year zero to the adjacent years", () => {
    const before = ohmQuery(-25, [0, 0, 1, 1]);
    expect(before).toContain('t["start_date"] < "0001"');
    expect(before).toContain('t["end_date"] >= "-0049"');
    const after = ohmQuery(25, [0, 0, 1, 1]);
    expect(after).toContain('t["start_date"] < "0051"');
    expect(after).toContain('t["end_date"] >= "0001"');
  });
});

// --- parser / projection ---

describe("parseOhmExtract (㉕a)", () => {
  it("extracts the snapshot timestamp and element counts", async () => {
    const result = parseOhmExtract(await golden());
    expect(result.timestamp).toBe("2026-09-18T13:50:38Z");
    expect(result.counts).toEqual({ nodes: 3, ways: 3, relations: 4, total: 10 });
  });

  it("projects dated features in deterministic ref order", async () => {
    const result = parseOhmExtract(await golden());
    expect(result.features.map((f) => f.ref)).toEqual([
      "n2145493514",
      "n2147326048",
      "n2147326051",
      "w198588694",
      "w201877669",
      "w201877671",
      "r2696161",
      "r2737924",
      "r2858306",
    ]);
  });

  it("accepts OHM's unpadded years (real London streets)", async () => {
    const result = parseOhmExtract(await golden());
    const fleet = result.features.find((f) => f.ref === "w198588694");
    if (!fleet) throw new Error("Fleet Street way missing");
    expect(fleet.kind).toBe("road");
    expect(fleet.name).toBe("Fleet Street");
    expect(fleet.fromYear).toBe(200);
    expect(fleet.toYear).toBeUndefined();
    expect(fleet.geometry.type).toBe("LineString");
  });

  it("projects named nodes as points with repo-convention years", async () => {
    const result = parseOhmExtract(await golden());
    const feature = result.features.find((f) => f.ref === "n2147326048");
    if (!feature) throw new Error("Hagia Sophia node missing");
    expect(feature.kind).toBe("other");
    expect(feature.name).toBe("Hagia Sophia");
    expect(feature.fromYear).toBe(537);
    expect(feature.toYear).toBe(1453);
    expect(feature.geometry.type).toBe("Point");
    const [lon, lat] = feature.geometry.coordinates as [number, number];
    expect(lon).toBeCloseTo(28.9798483, 5);
    expect(lat).toBeCloseTo(41.0084317, 5);
  });

  it("keeps an absent end_date open (no invented span)", async () => {
    const result = parseOhmExtract(await golden());
    const obelisk = result.features.find((f) => f.ref === "n2145493514");
    if (!obelisk) throw new Error("Obelisk node missing");
    expect(obelisk.fromYear).toBe(390);
    expect(obelisk.toYear).toBeUndefined();
  });

  it("classifies open ways as lines and keeps their vertices", async () => {
    const result = parseOhmExtract(await golden());
    const mese = result.features.find((f) => f.ref === "w201877671");
    if (!mese) throw new Error("Mese way missing");
    expect(mese.kind).toBe("road");
    expect(mese.geometry.type).toBe("LineString");
    expect(mese.geometry.coordinates.length).toBe(7);
    expect(mese.fromYear).toBe(400);
    expect(mese.toYear).toBe(1453);
  });

  it("classifies closed tagged ways as polygons", async () => {
    const result = parseOhmExtract(await golden());
    const hippodrome = result.features.find((f) => f.ref === "w201877669");
    if (!hippodrome) throw new Error("Hippodrome way missing");
    expect(hippodrome.kind).toBe("building");
    expect(hippodrome.geometry.type).toBe("Polygon");
    const ring = hippodrome.geometry.coordinates[0] as Array<[number, number]>;
    expect(ring[0]).toEqual(ring.at(-1));
  });

  it("assembles multipolygon outer rings and counts skipped inners", async () => {
    const result = parseOhmExtract(await golden());
    const zeughaus = result.features.find((f) => f.ref === "r2696161");
    if (!zeughaus) throw new Error("Zeughaus relation missing");
    expect(zeughaus.kind).toBe("building");
    expect(zeughaus.name).toBe("Zeughaus");
    expect(zeughaus.fromYear).toBe(1706);
    expect(zeughaus.toYear).toBe(1945);
    expect(zeughaus.geometry.type).toBe("Polygon");
    const bristol = result.features.find((f) => f.ref === "r2737924");
    if (!bristol) throw new Error("Hotel Bristol relation missing");
    expect(bristol.geometry.type).toBe("MultiPolygon");
    expect(bristol.geometry.coordinates.length).toBe(2);
    expect(result.skipped.innerRings).toBe(3);
  });

  it("projects multilinestring relations as ordered line collections", async () => {
    const result = parseOhmExtract(await golden());
    const lines = result.features.find((f) => f.ref === "r2858306");
    if (!lines) throw new Error("multilinestring relation missing");
    expect(lines.geometry.type).toBe("MultiLineString");
    expect(lines.geometry.coordinates.length).toBe(4);
    expect(lines.fromYear).toBe(1907);
    expect(lines.toYear).toBe(1961);
  });

  it("skips container relations honestly", async () => {
    const result = parseOhmExtract(await golden());
    expect(result.features.some((f) => f.ref === "r2800343")).toBe(false);
    expect(result.skipped.containers).toBe(1);
  });

  it("is deterministic across parses", async () => {
    const raw = await golden();
    expect(JSON.stringify(parseOhmExtract(raw))).toBe(JSON.stringify(parseOhmExtract(raw)));
  });
});

describe("parseOhmExtract date and kind discipline (㉕a)", () => {
  it("maps ISO year zero to repo -1 and keeps CE years", () => {
    const result = parseOhmExtract(
      response([
        node(1, { start_date: "0000", name: "A" }),
        node(2, { start_date: "0001", name: "B" }),
      ]),
    );
    expect(result.features[0]?.fromYear).toBe(-1);
    expect(result.features[1]?.fromYear).toBe(1);
  });

  it("converts signed BCE ISO years to repo years", () => {
    const result = parseOhmExtract(response([node(1, { start_date: "-0432", name: "A" })]));
    expect(result.features[0]?.fromYear).toBe(-433);
  });

  it("accepts 1-3 digit years with the same BCE shift", () => {
    const result = parseOhmExtract(
      response([
        node(1, { start_date: "200", name: "A" }),
        node(2, { start_date: "-200", name: "B" }),
      ]),
    );
    expect(result.features[0]?.fromYear).toBe(200);
    expect(result.features[1]?.fromYear).toBe(-201);
  });

  it("parses month-precision BCE dates (the query filter's known weak spot)", () => {
    const result = parseOhmExtract(response([node(1, { start_date: "-0499-01-01", name: "A" })]));
    expect(result.features[0]?.fromYear).toBe(-500);
  });

  it("skips unparsable or missing start dates with honest counts", () => {
    const result = parseOhmExtract(
      response([
        node(1, { start_date: "circa 1453" }),
        node(2, {}),
        node(3, { start_date: "1453-13" }),
      ]),
    );
    expect(result.features).toEqual([]);
    expect(result.skipped.unparsableDate).toBe(3);
  });

  it("drops an unparsable end date to open rather than dropping the feature", () => {
    const result = parseOhmExtract(
      response([node(1, { start_date: "1453", end_date: "sometime later", name: "A" })]),
    );
    expect(result.features[0]?.toYear).toBeUndefined();
    expect(result.skipped.unparsableDate).toBe(1);
  });

  it("maps the closed kind set by tag priority", () => {
    const tags: Array<[Record<string, string>, OhmKind]> = [
      [{ building: "yes" }, "building"],
      [{ highway: "secondary" }, "road"],
      [{ railway: "rail" }, "rail"],
      [{ waterway: "river" }, "water"],
      [{ natural: "water" }, "water"],
      [{ landuse: "forest" }, "green"],
      [{ leisure: "park" }, "green"],
      [{ barrier: "city_wall" }, "wall"],
      [{ historic: "citywalls" }, "wall"],
      [{ boundary: "administrative" }, "boundary"],
    ];
    for (const [tag, kind] of tags) {
      const result = parseOhmExtract(response([node(1, { start_date: "1453", ...tag })]));
      expect(result.features[0]?.kind).toBe(kind);
    }
  });

  it("treats a closed highway as a line, not a polygon", () => {
    const result = parseOhmExtract(
      response([way(1, { start_date: "1453", highway: "residential" }, square())]),
    );
    expect(result.features[0]?.geometry.type).toBe("LineString");
  });

  it("skips unnamed unclassified nodes and keeps named ones", () => {
    const result = parseOhmExtract(
      response([node(1, { start_date: "1453" }), node(2, { start_date: "1453", name: "X" })]),
    );
    expect(result.features.map((f) => f.ref)).toEqual(["n2"]);
    expect(result.skipped.unnamedOtherNodes).toBe(1);
  });

  it("stitches multipolygon outer ways across splits and reversals", () => {
    const top = [pt(1, 0), pt(1, 1)];
    const right = [pt(1, 1), pt(0, 1)];
    const bottom = [pt(0, 1), pt(0, 0)];
    const leftReversed = [pt(0, 0), pt(1, 0)];
    const result = parseOhmExtract(
      response([
        rel(10, { type: "multipolygon", start_date: "1453" }, [
          { type: "way", ref: 1, role: "outer", geometry: top },
          { type: "way", ref: 2, role: "outer", geometry: right },
          { type: "way", ref: 3, role: "outer", geometry: bottom },
          { type: "way", ref: 4, role: "outer", geometry: leftReversed },
        ]),
      ]),
    );
    const feature = result.features[0];
    if (!feature) throw new Error("stitched relation missing");
    expect(feature.geometry.type).toBe("Polygon");
    const ring = feature.geometry.coordinates[0] as Array<[number, number]>;
    expect(ring.length).toBe(5);
    expect(ring[0]).toEqual(ring.at(-1));
    expect(result.skipped.unclosedRings).toBe(0);
  });

  it("refuses an unclosed ring and counts it", () => {
    const result = parseOhmExtract(
      response([
        rel(10, { type: "multipolygon", start_date: "1453" }, [
          { type: "way", ref: 1, role: "outer", geometry: [pt(0, 0), pt(0, 1), pt(1, 1)] },
        ]),
      ]),
    );
    expect(result.features).toEqual([]);
    expect(result.skipped.unclosedRings).toBe(1);
  });

  it("skips relations whose members carry no geometry", () => {
    const result = parseOhmExtract(
      response([
        rel(10, { type: "multipolygon", start_date: "1453" }, [
          { type: "way", ref: 1, role: "outer" },
        ]),
      ]),
    );
    expect(result.features).toEqual([]);
    expect(result.skipped.noGeometry).toBe(1);
  });

  it("projects route relations as lines", () => {
    const result = parseOhmExtract(
      response([
        rel(10, { type: "route", route: "road", start_date: "1500" }, [
          { type: "way", ref: 1, role: "", geometry: [pt(0, 0), pt(0, 1)] },
          { type: "way", ref: 2, role: "", geometry: [pt(0, 1), pt(0, 2)] },
        ]),
      ]),
    );
    expect(result.features[0]?.kind).toBe("route");
    expect(result.features[0]?.geometry.type).toBe("MultiLineString");
  });

  it("keeps a route's way geometry when stop nodes carry none", () => {
    const result = parseOhmExtract(
      response([
        rel(10, { type: "route", route: "subway", start_date: "1976" }, [
          { type: "node", ref: 1, role: "stop" },
          { type: "way", ref: 2, role: "", geometry: [pt(0, 0), pt(0, 1)] },
          { type: "node", ref: 3, role: "stop" },
        ]),
      ]),
    );
    const feature = result.features[0];
    if (!feature) throw new Error("route with stop nodes was dropped");
    expect(feature.geometry.type).toBe("LineString");
    expect(result.skipped.memberNoGeometry).toBe(2);
    expect(result.skipped.noGeometry).toBe(0);
  });
});

// --- lock discipline ---

function validLock(): OhmExtractLock {
  const bbox: [number, number, number, number] = [28.9164, 40.9672, 29.0357, 41.0572];
  return {
    format: OHM_LOCK_FORMAT,
    description: "test lock",
    endpoint: OHM_ENDPOINT,
    windowYears: 25,
    acquiredAt: "2026-09-18T00:00:00.000Z",
    extracts: [
      {
        slug: "constantinople",
        label: "Constantinople",
        moment: 1453,
        bbox,
        query: ohmQuery(1453, bbox),
        osmTimestamp: "2026-09-18T13:50:38Z",
        sha256: "a".repeat(64),
        bytes: 123,
        counts: { nodes: 1, ways: 2, relations: 3, total: 6 },
      },
    ],
  };
}

const SHIPPED = [{ slug: "constantinople", label: "Constantinople", moment: 1453 }];

describe("ohmProblems (㉕a)", () => {
  it("accepts a coherent lock", () => {
    expect(ohmProblems(validLock(), SHIPPED)).toEqual([]);
  });

  it("refuses a wrong format or endpoint", () => {
    const bad = validLock();
    bad.format = "other";
    bad.endpoint = "https://example.com/api";
    const problems = ohmProblems(bad, SHIPPED);
    expect(problems.some((p) => p.includes("format"))).toBe(true);
    expect(problems.some((p) => p.includes("endpoint"))).toBe(true);
  });

  it("refuses a query that does not recompile from its own fields", () => {
    const bad = validLock();
    bad.extracts[0]!.query = bad.extracts[0]!.query.replace("1479", "1480");
    expect(ohmProblems(bad, SHIPPED).some((p) => p.includes("query does not recompile"))).toBe(
      true,
    );
  });

  it("refuses duplicate slugs and bad checksums", () => {
    const bad = validLock();
    bad.extracts.push({ ...bad.extracts[0]!, sha256: "not-a-sha" });
    const problems = ohmProblems(bad, SHIPPED);
    expect(problems.some((p) => p.includes("duplicate"))).toBe(true);
    expect(problems.some((p) => p.includes("sha256"))).toBe(true);
  });

  it("requires exactly one extract per shipped briefing", () => {
    const lock = validLock();
    lock.extracts = [];
    expect(ohmProblems(lock, SHIPPED).some((p) => p.includes("no extract"))).toBe(true);
    lock.extracts = [
      ...validLock().extracts,
      { ...validLock().extracts[0]!, slug: "atlantis", moment: 999 },
    ];
    expect(ohmProblems(lock, SHIPPED).some((p) => p.includes("unshipped"))).toBe(true);
  });

  it("refuses impossible moments, bboxes and timestamps", () => {
    const bad = validLock();
    bad.extracts[0]!.moment = 0;
    bad.extracts[0]!.bbox = [10, 20, 10, 30];
    bad.extracts[0]!.osmTimestamp = "";
    const problems = ohmProblems(bad, SHIPPED);
    expect(problems.some((p) => p.includes("moment"))).toBe(true);
    expect(problems.some((p) => p.includes("bbox"))).toBe(true);
    expect(problems.some((p) => p.includes("timestamp"))).toBe(true);
  });

  it("refuses out-of-range longitudes, empty labels, bytes and acquiredAt", () => {
    const bad = validLock();
    bad.acquiredAt = "";
    bad.extracts[0]!.bbox = [-200, 10, 20, 30];
    bad.extracts[0]!.label = "";
    bad.extracts[0]!.bytes = 0;
    const problems = ohmProblems(bad, SHIPPED);
    expect(problems.some((p) => p.includes("bbox"))).toBe(true);
    expect(problems.some((p) => p.includes("label"))).toBe(true);
    expect(problems.some((p) => p.includes("bytes"))).toBe(true);
    expect(problems.some((p) => p.includes("acquiredAt"))).toBe(true);
  });
});

// --- acquisition ---

const PLACES: OhmPlace[] = [
  {
    slug: "constantinople",
    label: "Constantinople",
    moment: 1453,
    lon: 28.976018,
    lat: 41.01224,
  },
];

function bodyFor(place: OhmPlace, ts = "2026-09-18T13:50:38Z"): string {
  return JSON.stringify(
    response([way(1, { start_date: String(place.moment), building: "yes" }, square())], ts),
  );
}

interface FakeFetchState {
  calls: number;
  bodies: Map<string, string>;
  fail?: number;
}

function fakeFetch(state: FakeFetchState): FetchLike {
  return async (input, init) => {
    state.calls += 1;
    if (state.fail && state.fail > 0) {
      state.fail -= 1;
      return new Response("gateway down", { status: 502 });
    }
    const query = new URLSearchParams(String(init?.body ?? "")).get("data") ?? "";
    const body = state.bodies.get(query);
    if (body === undefined) return new Response("no such query", { status: 400 });
    return new Response(body, { status: 200 });
  };
}

async function scratch(): Promise<{
  cache: SnapshotCache;
  dir: string;
  clean: () => Promise<void>;
}> {
  const dir = await mkdtemp(join(tmpdir(), "palimpsest-ohm-"));
  return {
    cache: new SnapshotCache(dir),
    dir,
    clean: () => rm(dir, { recursive: true, force: true }),
  };
}

describe("acquireOhmExtracts (㉕a)", () => {
  it("fetches, parses, pins and writes a sorted lock", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const state: FakeFetchState = {
        calls: 0,
        bodies: new Map([[ohmQuery(1453, bbox), bodyFor(PLACES[0]!)]]),
      };
      const lock = await acquireOhmExtracts({
        cache,
        places: PLACES,
        fetchImpl: fakeFetch(state),
        now: () => "2026-09-18T20:00:00.000Z",
      });
      expect(state.calls).toBe(1);
      expect(lock.format).toBe(OHM_LOCK_FORMAT);
      expect(lock.acquiredAt).toBe("2026-09-18T20:00:00.000Z");
      const extract = lock.extracts[0];
      if (!extract) throw new Error("no extract written");
      expect(extract.slug).toBe("constantinople");
      expect(extract.osmTimestamp).toBe("2026-09-18T13:50:38Z");
      expect(extract.bytes).toBeGreaterThan(0);
      expect(extract.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(extract.counts).toEqual({ nodes: 0, ways: 1, relations: 0, total: 1 });
      const cached = await cache.get(OHM_SOURCE_ID, "constantinople");
      if (!cached) throw new Error("extract not pinned in cache");
      expect(cached.entry.sha256).toBe(extract.sha256);
    } finally {
      await clean();
    }
  });

  it("reuses pinned cache bytes without touching the network, byte-identical", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const state: FakeFetchState = {
        calls: 0,
        bodies: new Map([[ohmQuery(1453, bbox), bodyFor(PLACES[0]!)]]),
      };
      const first = await acquireOhmExtracts({
        cache,
        places: PLACES,
        fetchImpl: fakeFetch(state),
        now: () => "2026-09-18T20:00:00.000Z",
      });
      const callsAfterFirst = state.calls;
      const second = await acquireOhmExtracts({
        cache,
        places: PLACES,
        prior: first,
        fetchImpl: fakeFetch(state),
        now: () => "2026-09-19T20:00:00.000Z",
      });
      expect(state.calls).toBe(callsAfterFirst);
      expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    } finally {
      await clean();
    }
  });

  it("refuses upstream drift against the lock and caches nothing new", async () => {
    const first = await scratch();
    const second = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const query = ohmQuery(1453, bbox);
      const lock = await acquireOhmExtracts({
        cache: first.cache,
        places: PLACES,
        fetchImpl: fakeFetch({ calls: 0, bodies: new Map([[query, bodyFor(PLACES[0]!)]]) }),
        now: () => "2026-09-18T20:00:00.000Z",
      });
      const drifted = JSON.stringify(
        response([way(2, { start_date: "1453", building: "yes" }, square())]),
      );
      await expect(
        acquireOhmExtracts({
          cache: second.cache,
          places: PLACES,
          prior: lock,
          fetchImpl: fakeFetch({ calls: 0, bodies: new Map([[query, drifted]]) }),
          now: () => "2026-09-19T20:00:00.000Z",
        }),
      ).rejects.toThrow(/drift/);
      expect(await second.cache.get(OHM_SOURCE_ID, "constantinople")).toBeNull();
    } finally {
      await first.clean();
      await second.clean();
    }
  });

  it("refuses when the cache holds bytes the lock does not pin", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const query = ohmQuery(1453, bbox);
      const state: FakeFetchState = {
        calls: 0,
        bodies: new Map([[query, bodyFor(PLACES[0]!)]]),
      };
      const first = await acquireOhmExtracts({
        cache,
        places: PLACES,
        fetchImpl: fakeFetch(state),
        now: () => "2026-09-18T20:00:00.000Z",
      });
      await cache.put(
        {
          sourceId: OHM_SOURCE_ID,
          recordId: "constantinople",
          version: "other",
          retrievedAt: "2026-09-18T00:00:00.000Z",
        },
        new TextEncoder().encode(JSON.stringify(response([]))),
      );
      await expect(
        acquireOhmExtracts({
          cache,
          places: PLACES,
          prior: first,
          fetchImpl: fakeFetch(state),
          now: () => "2026-09-19T20:00:00.000Z",
        }),
      ).rejects.toThrow(/lock pins/);
    } finally {
      await clean();
    }
  });

  it("re-pins everything on refresh", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const query = ohmQuery(1453, bbox);
      const first = await acquireOhmExtracts({
        cache,
        places: PLACES,
        fetchImpl: fakeFetch({ calls: 0, bodies: new Map([[query, bodyFor(PLACES[0]!)]]) }),
        now: () => "2026-09-18T20:00:00.000Z",
      });
      const state: FakeFetchState = {
        calls: 0,
        bodies: new Map([[query, bodyFor(PLACES[0]!, "2026-09-19T05:00:00Z")]]),
      };
      const refreshed = await acquireOhmExtracts({
        cache,
        places: PLACES,
        prior: first,
        refresh: true,
        fetchImpl: fakeFetch(state),
        now: () => "2026-09-19T05:00:00.000Z",
      });
      expect(state.calls).toBe(1);
      const extract = refreshed.extracts[0];
      if (!extract) throw new Error("no extract after refresh");
      expect(extract.osmTimestamp).toBe("2026-09-19T05:00:00Z");
      expect(extract.sha256).not.toBe(first.extracts[0]!.sha256);
    } finally {
      await clean();
    }
  });

  it("retries transient upstream failures", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const state: FakeFetchState = {
        calls: 0,
        bodies: new Map([[ohmQuery(1453, bbox), bodyFor(PLACES[0]!)]]),
        fail: 2,
      };
      const lock = await acquireOhmExtracts({
        cache,
        places: PLACES,
        fetchImpl: fakeFetch(state),
        now: () => "2026-09-18T20:00:00.000Z",
        retry: { attempts: 4, delayMs: 1 },
      });
      expect(state.calls).toBe(3);
      expect(lock.extracts.length).toBe(1);
    } finally {
      await clean();
    }
  });

  it("throws on a malformed response and writes no lock", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      await expect(
        acquireOhmExtracts({
          cache,
          places: PLACES,
          fetchImpl: fakeFetch({
            calls: 0,
            bodies: new Map([[ohmQuery(1453, bbox), JSON.stringify({ elements: [] })]]),
          }),
          now: () => "2026-09-18T20:00:00.000Z",
          retry: { attempts: 2, delayMs: 1 },
        }),
      ).rejects.toThrow(/timestamp/);
      expect(await cache.get(OHM_SOURCE_ID, "constantinople")).toBeNull();
    } finally {
      await clean();
    }
  });

  it("refuses a prior lock that does not validate", async () => {
    const { cache, clean } = await scratch();
    try {
      const broken = validLock();
      broken.extracts[0]!.sha256 = "bad";
      await expect(
        acquireOhmExtracts({
          cache,
          places: PLACES,
          prior: broken,
          fetchImpl: fakeFetch({ calls: 0, bodies: new Map() }),
        }),
      ).rejects.toThrow(/invalid lock/);
    } finally {
      await clean();
    }
  });

  it("lets --refresh rebuild a lock whose shipped set went stale", async () => {
    const { cache, clean } = await scratch();
    try {
      const bbox = ohmBbox(PLACES[0]!.lon, PLACES[0]!.lat);
      const broken = validLock();
      broken.extracts[0]!.sha256 = "bad";
      const lock = await acquireOhmExtracts({
        cache,
        places: PLACES,
        prior: broken,
        refresh: true,
        fetchImpl: fakeFetch({
          calls: 0,
          bodies: new Map([[ohmQuery(1453, bbox), bodyFor(PLACES[0]!)]]),
        }),
        now: () => "2026-09-18T20:00:00.000Z",
      });
      expect(lock.extracts[0]?.sha256).toMatch(/^[a-f0-9]{64}$/);
    } finally {
      await clean();
    }
  });
});
