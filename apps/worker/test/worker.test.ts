/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  coordsToCell,
  GroundDrillResponseSchema,
  neighborCellIds,
  RuntimeCapabilitiesSchema,
  SearchResponseSchema,
} from "@atlas/schema";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index.ts";

const SCHEMA_SQL = `
CREATE TABLE polities (id INTEGER PRIMARY KEY, name TEXT NOT NULL, from_year INTEGER NOT NULL, to_year INTEGER NOT NULL, peak_year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, max_area_km2 REAL NOT NULL, qid TEXT, native_label TEXT, summary TEXT, dossier_slug TEXT, entity_slug TEXT);
CREATE TABLE ground_cells (cell_id INTEGER PRIMARY KEY, strata_json TEXT NOT NULL);
CREATE TABLE cities_geo (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, country TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, ended_year INTEGER, samples_json TEXT NOT NULL);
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

function createEnv(sqlite: DatabaseSync): { env: Env; assetCalls: string[] } {
  const assetCalls: string[] = [];
  const env: Env = {
    ATLAS_DB: createD1Shim(sqlite),
    ASSETS: {
      fetch: async (input: RequestInfo | URL) => {
        const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        assetCalls.push(u);
        if (u.endsWith(".pmtiles")) {
          const bytes = Uint8Array.from({ length: 32 }, (_, idx) => idx);
          return new Response(bytes, {
            status: 200,
            headers: { "Content-Type": "application/octet-stream", ETag: '"tile-32"' },
          });
        }
        return new Response(
          JSON.stringify({
            schemaVersion: 1,
            mode: "static",
            d1Search: false,
            d1Ground: false,
            indexedDocs: 0,
            groundCells: 0,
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
    "INSERT INTO cities_geo (name, country, lon, lat, ended_year, samples_json) VALUES (?, ?, ?, ?, ?, ?)",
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
    "INSERT INTO cities_geo (name, country, lon, lat, ended_year, samples_json) VALUES (?, ?, ?, ?, ?, ?)",
  ).run("Taveuni", "Fiji", -179.5, -16.8, null, JSON.stringify([[1800, 5000]]));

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
      indexedDocs: 2,
      groundCells: 2,
    });
    expect(seeded.assetCalls).toHaveLength(0);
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
});
