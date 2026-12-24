/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  coordsToCell,
  GroundDrillResponseSchema,
  NearbyWikiResponseSchema,
  neighborCellIds,
  RuntimeCapabilitiesSchema,
  roundCoordToGrid,
  SearchResponseSchema,
} from "@palimpsest/schema";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index.ts";
import wwwRedirect from "../src/www-redirect.ts";

const SCHEMA_SQL = `
CREATE TABLE polities (id INTEGER PRIMARY KEY, slug TEXT, name TEXT NOT NULL, from_year INTEGER NOT NULL, to_year INTEGER NOT NULL, peak_year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, max_area_km2 REAL NOT NULL, qid TEXT, native_label TEXT, summary TEXT, dossier_slug TEXT, entity_slug TEXT);
CREATE TABLE ground_cells (cell_id INTEGER PRIMARY KEY, strata_json TEXT NOT NULL);
CREATE TABLE cities_geo (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, country TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, ended_year INTEGER, samples_json TEXT NOT NULL, dossier_slug TEXT, entity_slug TEXT);
CREATE TABLE languages_geo (id TEXT PRIMARY KEY, name TEXT NOT NULL, family TEXT NOT NULL, macroarea TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, active_from INTEGER, active_to INTEGER, is_homeland INTEGER NOT NULL);
CREATE TABLE archives_geo (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, dossier_slug TEXT, entity_slug TEXT);
CREATE TABLE dossiers_geo (slug TEXT PRIMARY KEY, title TEXT NOT NULL, subtitle TEXT NOT NULL, era_label TEXT NOT NULL, focal_year INTEGER NOT NULL, region TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL);
CREATE TABLE search_docs (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, body TEXT NOT NULL, slug TEXT, dossier_slug TEXT, entity_slug TEXT, region TEXT, year_start INTEGER, year_end INTEGER, lon REAL, lat REAL, qid TEXT, weight REAL NOT NULL);
CREATE VIRTUAL TABLE search_fts USING fts5(title, subtitle, body, content='search_docs', content_rowid='rowid', tokenize='porter unicode61 remove_diacritics 2');
`;

function createD1Shim(sqlite: DatabaseSync): D1Database {
  const emptyMeta = (rowsRead = 0): D1Meta & Record<string, unknown> => ({
    duration: 0,
    size_after: 0,
    rows_read: rowsRead,
    rows_written: 0,
    last_row_id: 0,
    changed_db: false,
    changes: 0,
  });

  const makeStmt = (sql: string, params: SQLInputValue[] = []): D1PreparedStatement => {
    const stmt: D1PreparedStatement = {
      bind: (...values: unknown[]) => makeStmt(sql, values as SQLInputValue[]),
      first: async <T = unknown>(colName?: string): Promise<T | null> => {
        const row = sqlite.prepare(sql).get(...params) as Record<string, unknown> | undefined;
        if (!row) return null;
        if (colName !== undefined) return (row[colName] ?? null) as T | null;
        return row as T;
      },
      all: async <T = Record<string, unknown>>(): Promise<D1Result<T>> => {
        const results = sqlite.prepare(sql).all(...params) as T[];
        return { results, success: true, meta: emptyMeta(results.length) };
      },
      run: async <T = Record<string, unknown>>(): Promise<D1Result<T>> => {
        sqlite.prepare(sql).run(...params);
        return { results: [], success: true, meta: emptyMeta(0) };
      },
      raw: async <T = unknown[]>(): Promise<T[]> => {
        const rows = sqlite.prepare(sql).all(...params) as Record<string, unknown>[];
        return rows.map((r) => Object.values(r)) as T[];
      },
    } as D1PreparedStatement;
    return stmt;
  };

  return {
    prepare: (query: string) => makeStmt(query),
    batch: async <T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> =>
      Promise.all(statements.map((s) => s.all<T>())),
    exec: async (query: string): Promise<D1ExecResult> => {
      sqlite.exec(query);
      return { count: 0, duration: 0 };
    },
    withSession: () => {
      throw new Error("not implemented");
    },
    dump: async () => new ArrayBuffer(0),
  };
}

interface TileStreamStats {
  pulledChunks: number;
  cancelled: boolean;
}

interface EnvOptions {
  tilesBucket?: R2Bucket;
  dataBucket?: R2Bucket;
  assetRange206?: boolean;
  omitAssetContentLength?: boolean;
  tileStats?: TileStreamStats;
}

function createChunkedStream(
  bytes: Uint8Array,
  chunkSize: number,
  stats?: TileStreamStats,
): ReadableStream<Uint8Array> {
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.byteLength) {
        controller.close();
        return;
      }
      if (stats) stats.pulledChunks += 1;
      const next = bytes.subarray(offset, offset + chunkSize);
      offset += chunkSize;
      controller.enqueue(next);
    },
    cancel() {
      if (stats) stats.cancelled = true;
    },
  });
}

function sliceR2Bytes(bytes: Uint8Array, range?: R2Range): Uint8Array {
  if (!range) return bytes;
  if ("suffix" in range) {
    return bytes.subarray(Math.max(0, bytes.byteLength - range.suffix));
  }
  if (range.offset !== undefined) {
    const end = range.length !== undefined ? range.offset + range.length : bytes.byteLength;
    return bytes.subarray(range.offset, end);
  }
  return bytes;
}

function createR2Shim(
  objects: Record<string, { bytes: Uint8Array; contentType?: string; etag?: string }>,
): {
  bucket: R2Bucket;
  headCalls: string[];
  getCalls: { key: string; range?: R2Range }[];
} {
  const headCalls: string[] = [];
  const getCalls: { key: string; range?: R2Range }[] = [];

  const toMeta = (
    key: string,
    entry: { bytes: Uint8Array; contentType?: string; etag?: string },
  ): R2Object =>
    ({
      key,
      version: "v1",
      size: entry.bytes.byteLength,
      etag: entry.etag ?? `etag-${key}`,
      httpEtag: `"${entry.etag ?? `etag-${key}`}"`,
      checksums: {},
      uploaded: new Date(0),
      storageClass: "Standard",
      httpMetadata: entry.contentType ? { contentType: entry.contentType } : {},
      writeHttpMetadata(headers: Headers) {
        if (entry.contentType) headers.set("Content-Type", entry.contentType);
      },
    }) as unknown as R2Object;

  const bucket = {
    head: async (key: string) => {
      headCalls.push(key);
      const entry = objects[key];
      return entry ? toMeta(key, entry) : null;
    },
    get: async (key: string, options?: R2GetOptions) => {
      const range = options?.range && !("get" in options.range) ? options.range : undefined;
      getCalls.push({ key, ...(range ? { range } : {}) });
      const entry = objects[key];
      if (!entry) return null;
      const slice = sliceR2Bytes(entry.bytes, range);
      const meta = toMeta(key, entry);
      return {
        ...meta,
        writeHttpMetadata: meta.writeHttpMetadata,
        body: createChunkedStream(slice, Math.max(1, slice.byteLength)),
        bodyUsed: false,
      } as unknown as R2ObjectBody;
    },
  } as unknown as R2Bucket;

  return { bucket, headCalls, getCalls };
}

function createMockTileResponse(req: Request | null, opts: EnvOptions): Response {
  const bytes = Uint8Array.from({ length: 32 }, (_, idx) => idx);
  if (opts.assetRange206 && req?.headers.get("Range") === "bytes=0-7") {
    return new Response(createChunkedStream(bytes.subarray(0, 8), 8, opts.tileStats), {
      status: 206,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": "8",
        "Content-Range": "bytes 0-7/32",
        ETag: '"tile-32"',
      },
    });
  }
  return new Response(
    req?.method === "HEAD" ? null : createChunkedStream(bytes, 8, opts.tileStats),
    {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        ...(opts.omitAssetContentLength ? {} : { "Content-Length": String(bytes.byteLength) }),
        ETag: '"tile-32"',
      },
    },
  );
}

function createEnv(
  sqlite: DatabaseSync,
  opts: EnvOptions = {},
): { env: Env; assetCalls: string[] } {
  const assetCalls: string[] = [];
  const env: Env = {
    PALIMPSEST_DB: createD1Shim(sqlite),
    ...(opts.tilesBucket ? { PALIMPSEST_TILES: opts.tilesBucket } : {}),
    ...(opts.dataBucket ? { PALIMPSEST_DATA: opts.dataBucket } : {}),
    ASSETS: {
      fetch: async (input: RequestInfo | URL) => {
        const req = input instanceof Request ? input : null;
        const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        assetCalls.push(u);
        if (u.endsWith(".pmtiles")) return createMockTileResponse(req, opts);
        return new Response(
          JSON.stringify({
            schemaVersion: 1,
            mode: "static",
            d1Search: false,
            d1Ground: false,
            indexedDocs: 14107,
            groundCells: 62740,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    } as unknown as Fetcher,
  };
  return { env, assetCalls };
}

function seedFixtureDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA_SQL);

  db.prepare(
    "INSERT INTO polities (id, name, from_year, to_year, peak_year, lon, lat, max_area_km2, qid, dossier_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(1, "Delhi Sultanate", 1206, 1526, 1320, 77.21, 28.61, 3200000, "Q229411", "delhi-1556");
  db.prepare(
    "INSERT INTO polities (id, name, from_year, to_year, peak_year, lon, lat, max_area_km2, qid, dossier_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(2, "Mughal Empire", 1526, 1857, 1690, 77.21, 28.61, 4000000, "Q33296", "delhi-1556");
  db.prepare(
    "INSERT INTO polities (id, name, from_year, to_year, peak_year, lon, lat, max_area_km2) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(3, "Ahmadnagar Sultanate", 1490, 1636, 1595, 74.74, 19.09, 180000);

  const delhiCell = coordsToCell([77.21, 28.61]).cellId;
  db.prepare("INSERT INTO ground_cells (cell_id, strata_json) VALUES (?, ?)").run(
    delhiCell,
    JSON.stringify([1, 1206, 1526, 2, 1526, 1761]),
  );

  // Coastal snap fixture: leave [72.5, 19.0] cell empty and populate its eastern neighbor
  const coastalNeighbor = neighborCellIds([72.5, 19.0], 1)[1]!;
  db.prepare("INSERT INTO ground_cells (cell_id, strata_json) VALUES (?, ?)").run(
    coastalNeighbor,
    JSON.stringify([3, 1490, 1636]),
  );

  db.prepare(
    "INSERT INTO cities_geo (name, country, lon, lat, ended_year, samples_json, dossier_slug, entity_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "Delhi",
    "India",
    77.21,
    28.61,
    null,
    JSON.stringify([
      [1500, 80000],
      [1600, 150000],
    ]),
    "delhi-1556",
    "akbar",
  );
  db.prepare(
    "INSERT INTO languages_geo (id, name, family, macroarea, lon, lat, active_from, active_to, is_homeland) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run("hind1269", "Hindi", "Indo-European", "Eurasia", 77.3, 28.6, 1000, 2024, 0);
  db.prepare(
    "INSERT INTO archives_geo (id, kind, title, subtitle, year, lon, lat, dossier_slug, entity_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "tipu-1785",
    "postmark",
    "Tipu Sultan → Muscat",
    "17th February 1785 · Seringapatam",
    1785,
    76.68,
    12.42,
    "seringapatam-1792",
    null,
  );
  db.prepare(
    "INSERT INTO archives_geo (id, kind, title, subtitle, year, lon, lat, dossier_slug, entity_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "ain-1595",
    "akshara-book",
    "Ain-i-Akbari",
    "Abu'l-Fazl (1595) · 12 tables",
    1595,
    77.22,
    28.62,
    "delhi-1556",
    null,
  );
  // Antimeridian wrap fixture: point on +179.9° should see city at -179.5°
  db.prepare(
    "INSERT INTO cities_geo (name, country, lon, lat, ended_year, samples_json, dossier_slug, entity_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run("Taveuni", "Fiji", -179.5, -16.8, null, JSON.stringify([[1800, 5000]]), null, null);

  db.prepare(
    "INSERT INTO dossiers_geo (slug, title, subtitle, era_label, focal_year, region, lon, lat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "delhi-1556",
    "Delhi 1556",
    "Mughal Restoration",
    "Early Modern",
    1556,
    "south-asia",
    77.21,
    28.61,
  );

  const insertDoc = db.prepare(
    "INSERT INTO search_docs (id, kind, title, subtitle, body, slug, dossier_slug, entity_slug, region, year_start, year_end, lon, lat, qid, weight) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  insertDoc.run(
    "letter:tipu-1",
    "letter",
    "Tipu Sultan → Muscat Merchants",
    "17th February 1785 · Seringapatam",
    "Propose to the merchants of Muscat to bring horses in exchange for pepper and sandalwood.",
    null,
    "seringapatam-1792",
    null,
    "south-asia",
    1785,
    null,
    76.68,
    12.42,
    null,
    2.1,
  );
  insertDoc.run(
    "polity:2",
    "polity",
    "Mughal Empire",
    "Polity · 1526–1857 CE",
    "Tipu Sultan correspondence era and imperial chronicles.",
    null,
    "delhi-1556",
    null,
    "south-asia",
    1526,
    1857,
    77.21,
    28.61,
    "Q33296",
    2.4,
  );
  db.exec("INSERT INTO search_fts(search_fts) VALUES('rebuild')");
  return db;
}

const ctx = {} as ExecutionContext;

describe("Atlas Edge Worker API", () => {
  it("serves worker-d1 runtime capabilities when seeded and falls back to ASSETS when empty/unmigrated", async () => {
    const emptySqlite = new DatabaseSync(":memory:");
    const unmigrated = createEnv(emptySqlite);
    const resUnmigrated = await worker.fetch(
      new Request("https://atlas.example/api/v1/runtime.json"),
      unmigrated.env,
      ctx,
    );
    expect(RuntimeCapabilitiesSchema.parse(await resUnmigrated.json()).mode).toBe("static");
    expect(unmigrated.assetCalls).toHaveLength(1);

    emptySqlite.exec(SCHEMA_SQL);
    const emptyTables = createEnv(emptySqlite);
    const resEmpty = await worker.fetch(
      new Request("https://atlas.example/api/v1/runtime.json"),
      emptyTables.env,
      ctx,
    );
    expect(RuntimeCapabilitiesSchema.parse(await resEmpty.json()).mode).toBe("static");
    expect(emptyTables.assetCalls).toHaveLength(1);

    const seeded = createEnv(seedFixtureDb());
    const resSeeded = await worker.fetch(
      new Request("https://atlas.example/api/v1/runtime.json"),
      seeded.env,
      ctx,
    );
    const caps = RuntimeCapabilitiesSchema.parse(await resSeeded.json());
    expect(caps).toEqual({
      schemaVersion: 1,
      mode: "worker-d1",
      d1Search: true,
      d1Ground: true,
      indexedDocs: 14107,
      groundCells: 62740,
    });
    expect(seeded.assetCalls).toHaveLength(1);
  });

  it("handles FTS5 search, adversarial punctuation, facets, browse mode, and 400 validation", async () => {
    const { env } = createEnv(seedFixtureDb());

    const corsRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/search", { method: "OPTIONS" }),
      env,
      ctx,
    );
    expect(corsRes.status).toBe(204);
    expect(corsRes.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const res = await worker.fetch(
      new Request("https://atlas.example/api/v1/search?q=Tipu&kind=letter"),
      env,
      ctx,
    );
    expect(res.status).toBe(200);
    const parsed = SearchResponseSchema.parse(await res.json());
    expect(parsed.source).toBe("d1-fts5");
    expect(parsed.total).toBe(1);
    expect(parsed.facets).toEqual({ letter: 1, polity: 1 });
    expect(parsed.hits[0]?.id).toBe("letter:tipu-1");

    const advRes = await worker.fetch(
      new Request(
        `https://atlas.example/api/v1/search?q=${encodeURIComponent('"Tipu\'s" OR (1785):*')}`,
      ),
      env,
      ctx,
    );
    expect(advRes.status).toBe(200);
    const advParsed = SearchResponseSchema.parse(await advRes.json());
    expect(advParsed.total).toBe(1);
    expect(advParsed.hits[0]?.id).toBe("letter:tipu-1");

    const opsOnly = await worker.fetch(
      new Request(`https://atlas.example/api/v1/search?q=${encodeURIComponent("AND OR ***")}`),
      env,
      ctx,
    );
    expect(SearchResponseSchema.parse(await opsOnly.json()).hits).toEqual([]);

    const ids = async (q: string) => {
      const url = `https://atlas.example/api/v1/search?q=${encodeURIComponent(q)}`;
      const r = await worker.fetch(new Request(url), env, ctx);
      return SearchResponseSchema.parse(await r.json()).hits.map((h) => h.id);
    };
    expect(await ids("1785")).toEqual(["letter:tipu-1", "polity:2"]);
    expect(await ids("16th century")).toEqual(["polity:2"]);
    expect(await ids("enlightenment")).toEqual([]);
    expect(await ids("Mughal Empire")).toEqual(["polity:2"]);

    const browseRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/search?q=&from=1500&to=1600"),
      env,
      ctx,
    );
    expect(SearchResponseSchema.parse(await browseRes.json()).hits.map((h) => h.id)).toEqual([
      "polity:2",
    ]);

    const badKind = await worker.fetch(
      new Request("https://atlas.example/api/v1/search?kind=invalid"),
      env,
      ctx,
    );
    expect(badKind.status).toBe(400);

    const badYear = await worker.fetch(
      new Request("https://atlas.example/api/v1/search?from=0"),
      env,
      ctx,
    );
    expect(badYear.status).toBe(400);
  });

  it("handles D1 ground drill for exact cells, coastal snapping, deep ocean fallback, and 400 validation", async () => {
    const { env } = createEnv(seedFixtureDb());

    const delhiRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=28.61&lon=77.21&year=1556"),
      env,
      ctx,
    );
    expect(delhiRes.status).toBe(200);
    const delhi = GroundDrillResponseSchema.parse(await delhiRes.json());
    expect(delhi.source).toBe("d1");
    expect(delhi.isOcean).toBe(false);
    expect(delhi.snappedKm).toBe(0);
    expect(delhi.activeStrata.map((s) => s.name)).toEqual(["Mughal Empire"]);
    expect(delhi.strata.map((s) => s.name)).toEqual(["Delhi Sultanate", "Mughal Empire"]);
    expect(delhi.nearbyCities[0]?.name).toBe("Delhi");
    expect(delhi.nearbyCities[0]?.populationAtYear).toBe(119200);
    expect(delhi.nearbyCities[0]?.dossierSlug).toBe("delhi-1556");
    expect(delhi.nearbyCities[0]?.entitySlug).toBe("akbar");
    expect(delhi.nearbyLanguages[0]?.id).toBe("hind1269");
    expect(delhi.nearbyArchives[0]?.id).toBe("ain-1595");

    const coastRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=19.0&lon=72.5&year=1556"),
      env,
      ctx,
    );
    const coast = GroundDrillResponseSchema.parse(await coastRes.json());
    expect(coast.isOcean).toBe(false);
    expect(coast.snappedKm).toBeGreaterThan(0);
    expect(coast.activeStrata.map((s) => s.name)).toEqual(["Ahmadnagar Sultanate"]);

    const oceanRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=0&lon=-160&year=1556"),
      env,
      ctx,
    );
    const ocean = GroundDrillResponseSchema.parse(await oceanRes.json());
    expect(ocean.isOcean).toBe(true);
    expect(ocean.snappedKm).toBe(0);
    expect(ocean.nearbyDossiers[0]?.slug).toBe("delhi-1556");

    const badGround = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=95&lon=77"),
      env,
      ctx,
    );
    expect(badGround.status).toBe(400);

    const antimeridianRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=-16.8&lon=179.9&year=1800"),
      env,
      ctx,
    );
    const antimeridian = GroundDrillResponseSchema.parse(await antimeridianRes.json());
    expect(antimeridian.nearbyCities.map((c) => c.name)).toContain("Taveuni");

    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = createEnv(new DatabaseSync(":memory:"));
    const errRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/search?q=Tipu"),
      broken.env,
      ctx,
    );
    expect(errRes.status).toBe(500);
    expect(errSpy).toHaveBeenCalledOnce();
    expect(JSON.parse(String(errSpy.mock.calls[0]?.[0]))).toMatchObject({
      event: "search_error",
    });
    errSpy.mockRestore();

    const rankedRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/search?q=Tipu"),
      env,
      ctx,
    );
    const ranked = SearchResponseSchema.parse(await rankedRes.json());
    expect(ranked.hits.map((h) => h.id)).toEqual(["letter:tipu-1", "polity:2"]);

    const rangeRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=0-15" },
      }),
      env,
      ctx,
    );
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("Content-Range")).toBe("bytes 0-15/32");
    expect(rangeRes.headers.get("Content-Length")).toBe("16");
    expect(new Uint8Array(await rangeRes.arrayBuffer())).toEqual(
      Uint8Array.from({ length: 16 }, (_, idx) => idx),
    );

    const badRangeRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=100-200" },
      }),
      env,
      ctx,
    );
    expect(badRangeRes.status).toBe(416);
    expect(badRangeRes.headers.get("Content-Range")).toBe("bytes */32");
  });

  it("streams ASSETS fallback ranges chunk-by-chunk without buffering and cancels early", async () => {
    const db = new DatabaseSync(":memory:");
    const stats: TileStreamStats = { pulledChunks: 0, cancelled: false };
    const { env } = createEnv(db, { tileStats: stats });

    const sliceRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=0-15" },
      }),
      env,
      ctx,
    );
    expect(sliceRes.status).toBe(206);
    expect(new Uint8Array(await sliceRes.arrayBuffer())).toEqual(
      Uint8Array.from({ length: 16 }, (_, idx) => idx),
    );
    expect(stats.pulledChunks).toBeLessThan(4);
    expect(stats.cancelled).toBe(true);

    const crossRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=10-25" },
      }),
      env,
      ctx,
    );
    expect(crossRes.status).toBe(206);
    expect(crossRes.headers.get("Content-Range")).toBe("bytes 10-25/32");
    expect(new Uint8Array(await crossRes.arrayBuffer())).toEqual(
      Uint8Array.from({ length: 16 }, (_, idx) => idx + 10),
    );

    const badStats: TileStreamStats = { pulledChunks: 0, cancelled: false };
    const badEnv = createEnv(db, { tileStats: badStats }).env;
    const badRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=100-200" },
      }),
      badEnv,
      ctx,
    );
    expect(badRes.status).toBe(416);
    expect(badStats.pulledChunks).toBeLessThanOrEqual(1);
    expect(badStats.cancelled).toBe(true);

    const passthrough = createEnv(db, { assetRange206: true }).env;
    const passRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=0-7" },
      }),
      passthrough,
      ctx,
    );
    expect(passRes.status).toBe(206);
    expect(passRes.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(passRes.headers.get("Cache-Control")).toContain("immutable");
    expect(new Uint8Array(await passRes.arrayBuffer())).toEqual(
      Uint8Array.from({ length: 8 }, (_, idx) => idx),
    );
  });

  it("serves R2 native zero-copy tiles (206/416/HEAD) and optional PALIMPSEST_DATA /api/v1/* fallback", async () => {
    const db = new DatabaseSync(":memory:");
    const tileBytes = Uint8Array.from({ length: 32 }, (_, idx) => idx + 100);
    const r2Tiles = createR2Shim({ "land.pmtiles": { bytes: tileBytes, etag: "r2-tile-32" } });
    const r2Data = createR2Shim({
      "dossiers/delhi-1556.json": {
        bytes: new TextEncoder().encode(JSON.stringify({ slug: "delhi-1556", source: "r2" })),
        contentType: "application/json; charset=utf-8",
        etag: "r2-delhi",
      },
    });
    const { env, assetCalls } = createEnv(db, {
      tilesBucket: r2Tiles.bucket,
      dataBucket: r2Data.bucket,
    });

    const r2Range = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=4-19" },
      }),
      env,
      ctx,
    );
    expect(r2Range.status).toBe(206);
    expect(r2Range.headers.get("Content-Range")).toBe("bytes 4-19/32");
    expect(r2Range.headers.get("Content-Length")).toBe("16");
    expect(r2Range.headers.get("ETag")).toBe('"r2-tile-32"');
    expect(r2Range.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(new Uint8Array(await r2Range.arrayBuffer())).toEqual(tileBytes.subarray(4, 20));
    expect(r2Tiles.getCalls).toEqual([{ key: "land.pmtiles", range: { offset: 4, length: 16 } }]);
    expect(assetCalls).toHaveLength(0);

    const suffixRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=-8" },
      }),
      env,
      ctx,
    );
    expect(suffixRes.status).toBe(206);
    expect(suffixRes.headers.get("Content-Range")).toBe("bytes 24-31/32");
    expect(new Uint8Array(await suffixRes.arrayBuffer())).toEqual(tileBytes.subarray(24, 32));

    const r2Bad = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=99-120" },
      }),
      env,
      ctx,
    );
    expect(r2Bad.status).toBe(416);
    expect(r2Bad.headers.get("Content-Range")).toBe("bytes */32");

    const r2Head = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        method: "HEAD",
        headers: { Range: "bytes=0-3" },
      }),
      env,
      ctx,
    );
    expect(r2Head.status).toBe(206);
    expect(r2Head.headers.get("Content-Length")).toBe("4");
    expect(await r2Head.text()).toBe("");
    expect(r2Tiles.headCalls).toContain("land.pmtiles");

    const dataHit = await worker.fetch(
      new Request("https://atlas.example/api/v1/dossiers/delhi-1556.json"),
      env,
      ctx,
    );
    expect(dataHit.status).toBe(200);
    expect(dataHit.headers.get("ETag")).toBe('"r2-delhi"');
    expect(await dataHit.json()).toEqual({ slug: "delhi-1556", source: "r2" });
    expect(assetCalls).toHaveLength(0);

    const dataMiss = await worker.fetch(
      new Request("https://atlas.example/api/v1/missing.json"),
      env,
      ctx,
    );
    expect(dataMiss.status).toBe(200);
    expect(assetCalls).toEqual(["https://atlas.example/api/v1/missing.json"]);
  });

  it("handles ASSETS 200 without Content-Length (wrangler dev --local) for GET, HEAD, suffix, and 416", async () => {
    const db = new DatabaseSync(":memory:");
    const { env } = createEnv(db, { omitAssetContentLength: true });

    const getRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=0-15" },
      }),
      env,
      ctx,
    );
    expect(getRes.status).toBe(206);
    expect(getRes.headers.get("Content-Range")).toBe("bytes 0-15/32");
    expect(getRes.headers.get("Content-Length")).toBe("16");
    expect(new Uint8Array(await getRes.arrayBuffer())).toEqual(
      Uint8Array.from({ length: 16 }, (_, idx) => idx),
    );

    const headRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        method: "HEAD",
        headers: { Range: "bytes=0-15" },
      }),
      env,
      ctx,
    );
    expect(headRes.status).toBe(206);
    expect(headRes.headers.get("Content-Range")).toBe("bytes 0-15/32");
    expect(headRes.headers.get("Content-Length")).toBe("16");
    expect(await headRes.text()).toBe("");

    const suffixRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=-6" },
      }),
      env,
      ctx,
    );
    expect(suffixRes.status).toBe(206);
    expect(suffixRes.headers.get("Content-Range")).toBe("bytes 26-31/32");
    expect(new Uint8Array(await suffixRes.arrayBuffer())).toEqual(
      Uint8Array.from({ length: 6 }, (_, idx) => idx + 26),
    );

    const badRes = await worker.fetch(
      new Request("https://atlas.example/tiles/land.pmtiles", {
        headers: { Range: "bytes=100-200" },
      }),
      env,
      ctx,
    );
    expect(badRes.status).toBe(416);
    expect(badRes.headers.get("Content-Range")).toBe("bytes */32");
  });

  it("scopes dossiers_geo to ±22° bbox when populated and falls back to nearest on open ocean", async () => {
    const db = seedFixtureDb();
    const insertDossier = db.prepare(
      "INSERT INTO dossiers_geo (slug, title, subtitle, era_label, focal_year, region, lon, lat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
    insertDossier.run(
      "lahore-1585",
      "Lahore 1585",
      "Mughal Capital",
      "Early Modern",
      1585,
      "south-asia",
      74.34,
      31.55,
    );
    insertDossier.run(
      "jaipur-1727",
      "Jaipur 1727",
      "Astronomical Grid",
      "Early Modern",
      1727,
      "south-asia",
      75.78,
      26.91,
    );
    insertDossier.run(
      "lucknow-1775",
      "Lucknow 1775",
      "Awadh Court",
      "Early Modern",
      1775,
      "south-asia",
      80.95,
      26.85,
    );
    insertDossier.run(
      "tokyo-1603",
      "Edo 1603",
      "Tokugawa Shogunate",
      "Early Modern",
      1603,
      "east-asia",
      139.69,
      35.68,
    );
    const { env } = createEnv(db);

    const localRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=28.61&lon=77.21&year=1556"),
      env,
      ctx,
    );
    expect(localRes.status).toBe(200);
    const localBody = GroundDrillResponseSchema.parse(await localRes.json());
    const localSlugs = localBody.nearbyDossiers.map((d) => d.slug);
    expect(localSlugs).toHaveLength(4);
    expect(localSlugs).not.toContain("tokyo-1603");

    const oceanRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/ground?lat=0&lon=-140&year=1556"),
      env,
      ctx,
    );
    expect(oceanRes.status).toBe(200);
    const oceanBody = GroundDrillResponseSchema.parse(await oceanRes.json());
    expect(oceanBody.isOcean).toBe(true);
    expect(oceanBody.nearbyDossiers.length).toBeGreaterThanOrEqual(3);
  });

  it("caches R2 /api/v1/* GET responses via caches.default when available", async () => {
    const payload = new TextEncoder().encode(JSON.stringify({ slug: "delhi-1556", cached: true }));
    const r2Data = createR2Shim({
      "dossiers/delhi-1556.json": { bytes: payload, etag: "r2-edge" },
    });
    const { env } = createEnv(seedFixtureDb(), { dataBucket: r2Data.bucket });
    const cacheStore = new Map<string, Response>();
    const waitUntilPromises: Promise<unknown>[] = [];
    const testCtx = {
      waitUntil: (p: Promise<unknown>) => {
        waitUntilPromises.push(p);
      },
    } as unknown as ExecutionContext;
    vi.stubGlobal("caches", {
      default: {
        match: async (req: Request) => cacheStore.get(req.url)?.clone(),
        put: async (req: Request, res: Response) => {
          cacheStore.set(req.url, res);
        },
      },
    });
    try {
      const req = new Request("https://atlas.example/api/v1/dossiers/delhi-1556.json");
      const first = await worker.fetch(req, env, testCtx);
      expect(first.status).toBe(200);
      expect(await first.json()).toEqual({ slug: "delhi-1556", cached: true });
      await Promise.all(waitUntilPromises);

      const second = await worker.fetch(req, env, testCtx);
      expect(second.status).toBe(200);
      expect(await second.json()).toEqual({ slug: "delhi-1556", cached: true });
      expect(r2Data.getCalls).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("keys the edge cache on known params only, so junk query strings cannot bypass it", async () => {
    const { env } = createEnv(seedFixtureDb());
    const cacheStore = new Map<string, Response>();
    vi.stubGlobal("caches", {
      default: {
        match: async (req: Request) => cacheStore.get(req.url)?.clone(),
        put: async (req: Request, res: Response) => {
          cacheStore.set(req.url, res);
        },
      },
    });
    try {
      for (const qs of ["q=delhi&x=1", "x=2&q=delhi", "q=delhi&utm_source=spam"]) {
        const res = await worker.fetch(
          new Request(`https://atlas.example/api/v1/search?${qs}`),
          env,
          ctx,
        );
        expect(res.status).toBe(200);
      }
      for (const qs of ["lat=28.61&lon=77.21&year=1600", "lat=28.6139&lon=77.2090&year=1600&z=9"]) {
        await worker.fetch(new Request(`https://atlas.example/api/v1/ground?${qs}`), env, ctx);
      }
      expect([...cacheStore.keys()].sort()).toEqual([
        "https://atlas.example/api/v1/ground?lat=28.6&lon=77.2&year=1600",
        "https://atlas.example/api/v1/search?q=delhi",
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("redirects www to the bare domain permanently, keeping path and query", () => {
    const res = wwwRedirect.fetch(
      new Request("https://www.palimpsest.world/trail/paper-and-print?year=105"),
    );
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe(
      "https://palimpsest.world/trail/paper-and-print?year=105",
    );
  });

  it("moves old /polity?slug= links to the realm's own page, and leaves the directory alone", async () => {
    const { env } = createEnv(seedFixtureDb());
    const res = await worker.fetch(
      new Request("https://palimpsest.world/polity?slug=ottoman-empire"),
      env,
      ctx,
    );
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe("https://palimpsest.world/polity/ottoman-empire");
    for (const bad of [
      "/polity",
      "/polity?slug=",
      "/polity?slug=..%2Fapi",
      "/polity?slug=https://x.io",
    ]) {
      const passthrough = await worker.fetch(
        new Request(`https://palimpsest.world${bad}`),
        env,
        ctx,
      );
      expect(passthrough.status).not.toBe(301);
    }
  });

  it("handles /api/v1/nearby-wiki coordinate quantization, validation, and upstream fallback", async () => {
    const { env } = createEnv(seedFixtureDb());
    const badRes = await worker.fetch(
      new Request("https://atlas.example/api/v1/nearby-wiki?lat=99&lon=10"),
      env,
      ctx,
    );
    expect(badRes.status).toBe(400);

    expect(roundCoordToGrid(28.6139)).toBe(28.6);
    expect(roundCoordToGrid(77.209)).toBe(77.2);

    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const target = typeof input === "string" ? input : input.toString();
      if (target.includes("gscoord=28.6%7C77.2")) {
        return new Response(
          JSON.stringify({
            query: {
              geosearch: [
                {
                  pageid: 42191,
                  title: "Jantar Mantar, Delhi",
                  lat: 28.627,
                  lon: 77.216,
                  dist: 1524.4,
                },
                { pageid: -1, title: "Invalid", lat: 0, lon: 0, dist: 10 },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("upstream error", { status: 503 });
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const okRes = await worker.fetch(
        new Request("https://atlas.example/api/v1/nearby-wiki?lat=28.6139&lon=77.209"),
        env,
        ctx,
      );
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("Cache-Control")).toContain("max-age=604800");
      const parsed = NearbyWikiResponseSchema.parse(await okRes.json());
      expect(parsed.lat).toBe(28.6);
      expect(parsed.lon).toBe(77.2);
      expect(parsed.places).toHaveLength(1);
      expect(parsed.places[0]).toMatchObject({
        title: "Jantar Mantar, Delhi",
        pageId: 42191,
        distMeters: 1524,
        url: "https://en.wikipedia.org/?curid=42191",
      });

      const failRes = await worker.fetch(
        new Request("https://atlas.example/api/v1/nearby-wiki?lat=0&lon=0"),
        env,
        ctx,
      );
      expect(failRes.status).toBe(200);
      expect(NearbyWikiResponseSchema.parse(await failRes.json()).places).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
