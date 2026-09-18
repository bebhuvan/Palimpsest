// OHM detail tiles (P3 ㉕b): the projection from pinned extracts to z8-14
// features (place moment-window props + real spans), the detail tileset's
// tippecanoe contract, manifest/verify integration, and the scrubber-coupled
// map filter. The golden fixture is real OHM bytes (CC0).
import { describe, expect, it, test } from "bun:test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TilesManifestSchema } from "@palimpsest/contracts/schemas";
import { zipSync } from "fflate";
import { detailYearFilter } from "../../apps/web/src/lib/timeline";
import { SnapshotCache } from "../src/cache";
import {
  buildTiles,
  DETAIL_MAX_ZOOM,
  DETAIL_MIN_ZOOM,
  loadOhmDetailFeatures,
  tippecanoeDetailArgs,
  verifyTilesTree,
} from "../src/publish/tiles";
import { CLIOPATRIA_PIN } from "../src/sources/cliopatria";
import { NATURAL_EARTH_LAND_PIN } from "../src/sources/natural-earth";
import {
  OHM_ENDPOINT,
  OHM_LOCK_FORMAT,
  OHM_SOURCE_ID,
  type OhmExtractLock,
  ohmBbox,
  ohmQuery,
} from "../src/sources/ohm";

const GOLDEN = new URL("../../fixtures/golden/ohm/overpass-sample.json", import.meta.url);
const GOLDEN_FEATURES = 9;
const POLITIES_GOLDEN = new Uint8Array(
  readFileSync(new URL("../../fixtures/golden/tiles/polities.geojson", import.meta.url)),
);
const TIPPECANOE = join(import.meta.dir, "../../.tools/bin/tippecanoe");
const TIPPECANOE_DECODE = join(import.meta.dir, "../../.tools/bin/tippecanoe-decode");
const hasTippecanoe = existsSync(TIPPECANOE) && existsSync(TIPPECANOE_DECODE);

const NO_SKIPS = {
  unparsableDate: 0,
  noGeometry: 0,
  unclosedRings: 0,
  innerRings: 0,
  containers: 0,
  unnamedOtherNodes: 0,
  memberNoGeometry: 0,
};

async function scratchCache(): Promise<{
  cache: SnapshotCache;
  dir: string;
  clean: () => Promise<void>;
}> {
  const dir = await mkdtemp(join(tmpdir(), "palimpsest-detail-"));
  return {
    cache: new SnapshotCache(dir),
    dir,
    clean: () => rm(dir, { recursive: true, force: true }),
  };
}

/** A lock whose single extract pins the golden bytes already in the cache. */
async function seedLock(cache: SnapshotCache, slug = "constantinople", moment = 1453) {
  const bytes = new Uint8Array(await Bun.file(GOLDEN).arrayBuffer());
  const entry = await cache.put(
    {
      sourceId: OHM_SOURCE_ID,
      recordId: slug,
      title: "golden",
      url: OHM_ENDPOINT,
      version: "2026-09-18T13:50:38Z",
      retrievedAt: "2026-09-18T00:00:00.000Z",
    },
    bytes,
  );
  const bbox = ohmBbox(28.976018, 41.01224);
  const lock: OhmExtractLock = {
    format: OHM_LOCK_FORMAT,
    description: "test",
    endpoint: OHM_ENDPOINT,
    windowYears: 25,
    acquiredAt: "2026-09-18T00:00:00.000Z",
    extracts: [
      {
        slug,
        label: "Constantinople",
        moment,
        bbox,
        query: ohmQuery(moment, bbox),
        osmTimestamp: "2026-09-18T13:50:38Z",
        sha256: entry.sha256,
        bytes: bytes.length,
        counts: { nodes: 3, ways: 3, relations: 4, total: 10 },
      },
    ],
  };
  return lock;
}

describe("loadOhmDetailFeatures (㉕b)", () => {
  it("projects every parsed feature with its place moment window", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const lock = await seedLock(cache);
      const { features, places, boundariesDropped } = await loadOhmDetailFeatures(lock, cache);
      expect(places).toBe(1);
      expect(boundariesDropped).toBe(0);
      expect(features.length).toBe(GOLDEN_FEATURES);
      const fleet = features.find((f) => f.properties["name"] === "Fleet Street");
      if (!fleet) throw new Error("Fleet Street feature missing");
      expect(fleet.properties).toMatchObject({
        kind: "road",
        fromYear: 200,
        windowFrom: 1428,
        windowTo: 1478,
        place: "constantinople",
      });
      expect(fleet.properties["toYear"]).toBeUndefined();
      expect(fleet.geometry.type).toBe("LineString");
    } finally {
      await clean();
    }
  });

  it("keeps real end years and polygon geometry verbatim", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const lock = await seedLock(cache);
      const { features } = await loadOhmDetailFeatures(lock, cache);
      const zeughaus = features.find((f) => f.properties["name"] === "Zeughaus");
      if (!zeughaus) throw new Error("Zeughaus feature missing");
      expect(zeughaus.properties["toYear"]).toBe(1945);
      expect(zeughaus.geometry.type).toBe("Polygon");
      const hagia = features.find((f) => f.properties["name"] === "Hagia Sophia");
      if (!hagia) throw new Error("Hagia Sophia feature missing");
      expect(hagia.geometry.type).toBe("Point");
      expect(hagia.properties["kind"]).toBe("other");
    } finally {
      await clean();
    }
  });

  it("fails closed when the pinned extract is not cached", async () => {
    const { cache, clean } = await scratchCache();
    const { cache: other, clean: cleanOther } = await scratchCache();
    try {
      const lock = await seedLock(cache);
      await expect(loadOhmDetailFeatures(lock, other)).rejects.toThrow(/ohm acquire/);
    } finally {
      await clean();
      await cleanOther();
    }
  });

  it("fails closed when the cache holds bytes the lock does not pin", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const lock = await seedLock(cache);
      await cache.put(
        {
          sourceId: OHM_SOURCE_ID,
          recordId: "constantinople",
          title: "drifted",
          url: OHM_ENDPOINT,
          version: "other",
          retrievedAt: "2026-09-18T00:00:00.000Z",
        },
        new TextEncoder().encode("{}"),
      );
      await expect(loadOhmDetailFeatures(lock, cache)).rejects.toThrow(/cache holds/);
    } finally {
      await clean();
    }
  });

  it("uses the lock's own windowYears for the moment-window props", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const lock = await seedLock(cache);
      lock.windowYears = 10;
      const { features } = await loadOhmDetailFeatures(lock, cache);
      const fleet = features.find((f) => f.properties["name"] === "Fleet Street");
      if (!fleet) throw new Error("Fleet Street feature missing");
      expect(fleet.properties["windowFrom"]).toBe(1443);
      expect(fleet.properties["windowTo"]).toBe(1463);
    } finally {
      await clean();
    }
  });

  it("drops administrative boundaries with an honest count", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const bytes = new TextEncoder().encode(
        JSON.stringify({
          version: 0.6,
          osm3s: { timestamp_osm_base: "2026-09-18T13:50:38Z" },
          elements: [
            {
              type: "way",
              id: 1,
              tags: { boundary: "administrative", start_date: "1453" },
              geometry: [
                { lat: 1, lon: 1 },
                { lat: 1, lon: 2 },
              ],
            },
            {
              type: "way",
              id: 2,
              tags: { building: "yes", start_date: "1453" },
              geometry: [
                { lat: 0, lon: 0 },
                { lat: 0, lon: 1 },
                { lat: 1, lon: 1 },
                { lat: 0, lon: 0 },
              ],
            },
          ],
        }),
      );
      const entry = await cache.put(
        {
          sourceId: OHM_SOURCE_ID,
          recordId: "x",
          title: "x",
          url: OHM_ENDPOINT,
          version: "v",
          retrievedAt: "2026-09-18T00:00:00.000Z",
        },
        bytes,
      );
      const bbox = ohmBbox(1, 1);
      const lock: OhmExtractLock = {
        format: OHM_LOCK_FORMAT,
        description: "test",
        endpoint: OHM_ENDPOINT,
        windowYears: 25,
        acquiredAt: "2026-09-18T00:00:00.000Z",
        extracts: [
          {
            slug: "x",
            label: "X",
            moment: 1453,
            bbox,
            query: ohmQuery(1453, bbox),
            osmTimestamp: "2026-09-18T13:50:38Z",
            sha256: entry.sha256,
            bytes: bytes.length,
            counts: { nodes: 0, ways: 2, relations: 0, total: 2 },
          },
        ],
      };
      const { features, boundariesDropped } = await loadOhmDetailFeatures(lock, cache);
      expect(boundariesDropped).toBe(1);
      expect(features.length).toBe(1);
      expect(features[0]?.properties["kind"]).toBe("building");
    } finally {
      await clean();
    }
  });
});

describe("tippecanoeDetailArgs (㉕b)", () => {
  it("cuts the detail layer at z8-14 with OHM attribution", () => {
    const args = tippecanoeDetailArgs("/tmp/detail.geojsonseq", "/tmp/detail.pmtiles");
    expect(args.join(" ")).toContain(`--named-layer detail:/tmp/detail.geojsonseq`);
    expect(args).toContain("--minimum-zoom");
    expect(args[args.indexOf("--minimum-zoom") + 1]).toBe(String(DETAIL_MIN_ZOOM));
    expect(args[args.indexOf("--maximum-zoom") + 1]).toBe(String(DETAIL_MAX_ZOOM));
    expect(args[args.indexOf("--attribution") + 1]).toContain("OpenHistoricalMap");
    expect(DETAIL_MIN_ZOOM).toBe(8);
    expect(DETAIL_MAX_ZOOM).toBe(14);
  });
});

describe("detailYearFilter (㉕b)", () => {
  it("requires the feature span AND the place's moment window to hold", () => {
    expect(detailYearFilter(1453)).toEqual([
      "all",
      ["<=", ["get", "fromYear"], 1453],
      ["any", ["!", ["has", "toYear"]], [">=", ["get", "toYear"], 1453]],
      ["<=", ["get", "windowFrom"], 1453],
      [">=", ["get", "windowTo"], 1453],
    ]);
  });
});

describe("tiles manifest with detail (㉕b)", () => {
  const artifact = (id: string, file: string) => ({
    id,
    file,
    sha256: "a".repeat(64),
    bytes: 100,
  });

  it("accepts a detail artifact and requires ordered zooms", () => {
    const manifest = {
      generatedAt: "2026-09-18T00:00:00.000Z",
      eras: [
        {
          ...artifact("ancient", "tiles/ancient-aaaaaaaa.pmtiles"),
          startYear: -3400,
          endYear: 499,
          featureCount: 3,
        },
      ],
      base: artifact("land", "tiles/land-bbbbbbbb.pmtiles"),
      detail: {
        ...artifact("detail", "tiles/detail-cccccccc.pmtiles"),
        minZoom: 8,
        maxZoom: 14,
        featureCount: 10,
        boundariesDropped: 2,
        skipped: NO_SKIPS,
      },
      sources: [
        {
          sourceId: "s",
          recordId: "r",
          title: "t",
          url: "https://example.com",
          version: "v",
          checksumSha256: "d".repeat(64),
        },
      ],
    };
    expect(() => TilesManifestSchema.parse(manifest)).not.toThrow();
    manifest.detail.minZoom = 15;
    expect(TilesManifestSchema.parse.bind(null, manifest)).toThrow();
  });

  it("verifies the detail file when the manifest carries one", async () => {
    const outRoot = await mkdtemp(join(tmpdir(), "palimpsest-tiles-"));
    try {
      const tilesDir = join(outRoot, "tiles");
      await mkdir(tilesDir, { recursive: true });
      const body = new Uint8Array(64);
      body.set(new TextEncoder().encode("PMTiles\x03"), 0);
      const sha = new Bun.CryptoHasher("sha256").update(body).digest("hex");
      const artifact = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
        id,
        file: `tiles/${name}-${sha.slice(0, 8)}.pmtiles`,
        sha256: sha,
        bytes: body.length,
        ...extra,
      });
      await writeFile(join(tilesDir, `era-${sha.slice(0, 8)}.pmtiles`), body);
      await writeFile(join(tilesDir, `land-${sha.slice(0, 8)}.pmtiles`), body);
      await writeFile(join(tilesDir, `detail-${sha.slice(0, 8)}.pmtiles`), body);
      const manifest = {
        generatedAt: "2026-09-18T00:00:00.000Z",
        eras: [{ ...artifact("era", "era"), startYear: -3400, endYear: 2024, featureCount: 1 }],
        base: artifact("land", "land"),
        detail: {
          ...artifact("detail", "detail"),
          minZoom: 8,
          maxZoom: 14,
          featureCount: 1,
          boundariesDropped: 0,
          skipped: NO_SKIPS,
        },
        sources: [
          {
            sourceId: "s",
            recordId: "r",
            title: "t",
            url: "https://example.com",
            version: "v",
            checksumSha256: "d".repeat(64),
          },
        ],
      };
      await writeFile(join(outRoot, "tiles/manifest.json"), JSON.stringify(manifest));
      const verified = await verifyTilesTree(outRoot);
      expect(verified.detail?.id).toBe("detail");

      // Tamper only the detail archive: verify must name it.
      await writeFile(join(tilesDir, `detail-${sha.slice(0, 8)}.pmtiles`), body.slice(0, 63));
      await expect(verifyTilesTree(outRoot)).rejects.toThrow(/detail/);

      // And a manifest pointing at a missing detail archive dies.
      await writeFile(join(tilesDir, `detail-${sha.slice(0, 8)}.pmtiles`), body);
      const missing = JSON.parse(JSON.stringify(manifest));
      missing.detail.file = `tiles/detail-${"f".repeat(8)}.pmtiles`;
      await writeFile(join(outRoot, "tiles/manifest.json"), JSON.stringify(missing));
      await expect(verifyTilesTree(outRoot)).rejects.toThrow(/missing/);
    } finally {
      await rm(outRoot, { recursive: true, force: true });
    }
  });
});

// Integration through the real tippecanoe: the full tiles build with the OHM
// detail layer, then the fail-closed verify. Skips honestly when the binary is
// absent (scripts/install-tippecanoe.sh installs it).
test.skipIf(!hasTippecanoe)(
  "tiles build with detail + verify end to end (tippecanoe)",
  async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-detail-e2e-"));
    const outRoot = join(root, "data");
    try {
      const cache = new SnapshotCache(join(root, "raw"));
      const politiesZip = zipSync(
        { "cliopatria_polities_only.geojson": POLITIES_GOLDEN },
        { level: 0 },
      );
      const land = new TextEncoder().encode(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [-5, -5],
                    [5, -5],
                    [5, 5],
                    [-5, 5],
                    [-5, -5],
                  ],
                ],
              },
            },
          ],
        }),
      );
      const served: Record<string, Uint8Array> = {
        [CLIOPATRIA_PIN.url]: politiesZip,
        [NATURAL_EARTH_LAND_PIN.url]: land,
      };
      const fetchImpl = (async (input: string) => {
        const body = served[input];
        if (!body) throw new Error(`unexpected fetch ${input}`);
        return new Response(body as BodyInit, { status: 200 });
      }) as unknown as typeof fetch;
      const sha = (bytes: Uint8Array) => new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
      const lock = await seedLock(cache);
      const manifest = await buildTiles({
        cache,
        fetchImpl,
        outRoot,
        tippecanoe: TIPPECANOE,
        generatedAt: "2026-09-18T00:00:00.000Z",
        politiesPin: { ...CLIOPATRIA_PIN, checksumSha256: sha(politiesZip) },
        landPin: { ...NATURAL_EARTH_LAND_PIN, checksumSha256: sha(land) },
        ohm: { lock },
      });
      expect(manifest.detail?.featureCount).toBe(GOLDEN_FEATURES);
      expect(manifest.detail?.boundariesDropped).toBe(0);
      expect(manifest.detail?.minZoom).toBe(DETAIL_MIN_ZOOM);
      expect(manifest.detail?.maxZoom).toBe(DETAIL_MAX_ZOOM);
      expect(manifest.sources.filter((s) => s.sourceId === OHM_SOURCE_ID)).toHaveLength(1);
      const reread = await verifyTilesTree(outRoot);
      expect(reread.detail?.sha256).toBe(manifest.detail?.sha256);
      expect(manifest.detail?.skipped.unparsableDate).toBe(0);
      expect(manifest.detail?.boundariesDropped).toBe(0);

      // The bridge unit tests cannot cover: the built archive really carries the
      // layer + properties the map filter reads (decode ships with tippecanoe).
      const env = { ...process.env } as Record<string, string | undefined>;
      delete env["LD_LIBRARY_PATH"];
      const decoded = Bun.spawnSync({
        cmd: [TIPPECANOE_DECODE, join(outRoot, manifest.detail?.file ?? "")],
        stdout: "pipe",
        stderr: "pipe",
        env,
      });
      expect(decoded.exitCode).toBe(0);
      const decodedText = new TextDecoder().decode(decoded.stdout);
      expect(decodedText).toContain('"layer": "detail"');
      expect(decodedText).toContain('"windowFrom": 1428');
      expect(decodedText).toContain('"Fleet Street"');

      const file = join(outRoot, manifest.detail?.file ?? "");
      const bytes = new Uint8Array(readFileSync(file));
      bytes[bytes.length - 1] = (bytes.at(-1) ?? 0) ^ 0xff;
      writeFileSync(file, bytes);
      await expect(verifyTilesTree(outRoot)).rejects.toThrow(/detail/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
);
