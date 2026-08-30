// Tiles gate (P1 ⑩): era partitions, era filtering, the projection tippecanoe
// consumes, the PMTiles header check, and the fail-closed tiles-tree verify.
// The golden fixture (fixtures/golden/tiles/polities.geojson) pins the boundary
// semantics: era overlap is inclusive on both ends (Cliopatria's FromYear..ToYear
// reading), and RELATION rows never reach the tile layer.
import { describe, expect, it, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TilesManifestSchema } from "@palimpsest/contracts/schemas";
import { zipSync } from "fflate";
import { SnapshotCache } from "../src/cache";
import {
  assertPmtilesHeader,
  buildTiles,
  eraPartitions,
  featuresForEra,
  loadPolityFeatures,
  type PolityRecord,
  projectPolity,
  recordsOutsideEras,
  tippecanoeArgs,
  toGeoJsonSeq,
  verifyTilesTree,
} from "../src/publish/tiles";
import { CLIOPATRIA_PIN, fetchCliopatria } from "../src/sources/cliopatria";
import { fetchNaturalEarthLand, NATURAL_EARTH_LAND_PIN } from "../src/sources/natural-earth";

const FIXTURE = new Uint8Array(
  readFileSync(new URL("../../fixtures/golden/tiles/polities.geojson", import.meta.url)),
);

const TIPPECANOE = join(import.meta.dir, "../../.tools/bin/tippecanoe");
const hasTippecanoe = existsSync(TIPPECANOE);

function tmpRoot(): string {
  return mkdtempSync(join(tmpdir(), "palimpsest-tiles-"));
}

describe("eraPartitions", () => {
  it("returns four contiguous windows covering the dataset chronology in order", () => {
    const eras = eraPartitions();
    expect(eras.map((e) => e.id)).toEqual(["ancient", "medieval", "early-modern", "modern"]);
    expect(eras[0]?.startYear).toBe(-3400);
    expect(eras.at(-1)?.endYear).toBe(2024);
    for (let i = 1; i < eras.length; i++) {
      const prev = eras[i - 1];
      const cur = eras[i];
      if (prev && cur) expect(cur.startYear).toBe(prev.endYear + 1);
    }
  });
});

describe("loadPolityFeatures", () => {
  it("loads POLITY rows and never RELATION rows from the golden fixture", () => {
    const features = loadPolityFeatures(FIXTURE);
    expect(features.map((f) => f.name)).toEqual([
      "Kemet",
      "Testum Perennis",
      "Medievala",
      "Transita",
      "Modernia",
    ]);
    const kemet = features[0];
    if (!kemet) throw new Error("golden fixture drifted");
    expect(kemet.fromYear).toBe(-3400);
    expect(kemet.toYear).toBe(-3000);
    expect(kemet.wikidata).toBe("Q999980");
  });

  it("throws on a POLITY row missing a required field (fail-closed ingest)", () => {
    const bad = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { Name: "NoYears", FromYear: 100, ToYear: null, Type: "POLITY" },
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 0],
              ],
            ],
          },
        },
      ],
    };
    expect(() => loadPolityFeatures(new TextEncoder().encode(JSON.stringify(bad)))).toThrow(
      /NoYears/,
    );
  });
});

describe("featuresForEra", () => {
  const eras = eraPartitions();
  const byId = new Map(eras.map((e) => [e.id, e]));
  const names = (id: string): string[] => {
    const era = byId.get(id);
    if (!era) throw new Error(`unknown era ${id}`);
    return featuresForEra(loadPolityFeatures(FIXTURE), era).map((f) => f.name);
  };

  it("assigns each golden feature by inclusive interval overlap", () => {
    // Kemet -3400..-3000, Perennis -100..1600, Transita 400..520
    expect(names("ancient")).toEqual(["Kemet", "Testum Perennis", "Transita"]);
    // Medievala 500..1499 sits exactly on both boundaries; Transita crosses 500.
    expect(names("medieval")).toEqual(["Testum Perennis", "Medievala", "Transita"]);
    // Only Perennis spans 1500..1799.
    expect(names("early-modern")).toEqual(["Testum Perennis"]);
    // Modernia 1800..1900.
    expect(names("modern")).toEqual(["Modernia"]);
  });
});

describe("recordsOutsideEras", () => {
  const eras = eraPartitions();

  it("flags records a future pin bump could place outside every era window", () => {
    const mk = (fromYear: number, toYear: number): PolityRecord => ({
      name: `x${fromYear}`,
      fromYear,
      toYear,
      wikidata: null,
      geometry: { type: "Polygon", coordinates: [] },
    });
    const outside = recordsOutsideEras([mk(-3400, 2024), mk(2500, 2600), mk(-4000, -3500)], eras);
    expect(outside.map((f) => f.name)).toEqual(["x2500", "x-4000"]);
  });

  it("keeps everything when the record set matches the coverage", () => {
    expect(recordsOutsideEras(loadPolityFeatures(FIXTURE), eras)).toEqual([]);
  });
});

describe("projectPolity / toGeoJsonSeq", () => {
  it("projects the whitelisted properties only, omitting empty wikidata", () => {
    const geometry = {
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
    const withId = projectPolity({
      name: "A",
      fromYear: 10,
      toYear: 20,
      wikidata: "Q1",
      geometry,
    });
    expect(withId).toEqual({
      properties: { name: "A", type: "POLITY", fromYear: 10, toYear: 20, wikidata: "Q1" },
      geometry,
    });
    const withoutId = projectPolity({
      name: "B",
      fromYear: 15,
      toYear: 25,
      wikidata: null,
      geometry,
    });
    expect(Object.keys(withoutId.properties)).toEqual(["name", "type", "fromYear", "toYear"]);
  });

  it("writes newline-delimited projected features (tippecanoe GeoJSONSeq)", () => {
    const features = loadPolityFeatures(FIXTURE).map(projectPolity);
    const text = new TextDecoder().decode(toGeoJsonSeq(features));
    const lines = text.trim().split("\n");
    expect(lines).toHaveLength(features.length);
    for (const line of lines) {
      const feature = JSON.parse(line) as { type: string; properties: unknown };
      expect(feature.type).toBe("Feature");
      expect(feature.properties).toBeTruthy();
    }
    expect(JSON.parse(lines[0] ?? "{}")).toEqual({ type: "Feature", ...features[0] });
  });
});

describe("tippecanoeArgs", () => {
  it("builds a deterministic per-era invocation", () => {
    const args = tippecanoeArgs("polities", "/w/medieval.geojsonseq", "/out/m.pmtiles");
    const text = args.join(" ");
    expect(text).toContain("--named-layer polities:/w/medieval.geojsonseq");
    expect(text).toContain("--output /out/m.pmtiles");
    expect(text).toContain("--minimum-zoom 0");
    expect(text).toContain("--maximum-zoom 7");
    expect(text).toContain("--attribution");
    expect(text).toContain("Cliopatria");
  });
});

describe("assertPmtilesHeader", () => {
  it("accepts a PMTiles v3 magic and rejects drift", () => {
    const good = new TextEncoder().encode("PMTiles\x03");
    expect(() => assertPmtilesHeader(good)).not.toThrow();
    const wrongMagic = new TextEncoder().encode("MBTILES\x03");
    expect(() => assertPmtilesHeader(wrongMagic)).toThrow(/magic/);
    const wrongVersion = new TextEncoder().encode("PMTiles\x02");
    expect(() => assertPmtilesHeader(wrongVersion)).toThrow(/version/);
  });
});

// The pins the fetchers enforce — I6 trust anchors, committed bytes.
const CLIOPATRIA_SHA = CLIOPATRIA_PIN.checksumSha256;

function fetchServing(responses: Record<string, () => Uint8Array | Error>) {
  return (async (url: string) => {
    const make = responses[url];
    if (!make) throw new Error(`unexpected fetch ${url}`);
    const made = make();
    if (made instanceof Error) throw made;
    return new Response(made as BodyInit, {
      status: 200,
      headers: { "content-length": String(made.length) },
    });
  }) as typeof fetch;
}

describe("fetchCliopatria / fetchNaturalEarthLand", () => {
  it("verifies fetched bytes against the committed pin before caching (I6)", async () => {
    const root = tmpRoot();
    try {
      const cache = new SnapshotCache(root);
      const zip = zipSync({ "cliopatria_polities_only.geojson": FIXTURE }, { level: 0 });
      const url = CLIOPATRIA_PIN.url;
      const drift = zip.slice();
      drift[10] = (drift[10] ?? 0) + 1;
      const fetchImpl = fetchServing({
        [url]: () => drift,
        [NATURAL_EARTH_LAND_PIN.url]: () => new TextEncoder().encode("{}"),
      });
      await expect(fetchCliopatria(cache, fetchImpl)).rejects.toThrow(/drifted|expected/);
      expect(await cache.get("cliopatria", "polities")).toBeNull();

      const good = zipSync({ "cliopatria_polities_only.geojson": FIXTURE }, { level: 0 });
      // The pin is the real dataset's checksum — synthesize matching bytes by
      // serving the fixture under a pin whose checksum we recompute here.
      const pin = {
        ...CLIOPATRIA_PIN,
        checksumSha256: new Bun.CryptoHasher("sha256").update(good).digest("hex"),
      };
      const entry = await fetchCliopatria(cache, fetchServing({ [url]: () => good }), pin);
      expect(entry.sha256).toBe(pin.checksumSha256);
      expect(entry.version).toBe(CLIOPATRIA_PIN.version);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Integration through the real tippecanoe on the golden fixture. Skips honestly
// when the external binary is absent — `scripts/install-tippecanoe.sh` installs it.
test.skipIf(!hasTippecanoe)(`tiles build + verify end to end (tippecanoe)`, async () => {
  const root = tmpRoot();
  const outRoot = join(root, "data");
  try {
    const cache = new SnapshotCache(join(root, "raw"));
    const politiesZip = zipSync({ "cliopatria_polities_only.geojson": FIXTURE }, { level: 0 });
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
    const fetchImpl = fetchServing({
      [CLIOPATRIA_PIN.url]: () => politiesZip,
      [NATURAL_EARTH_LAND_PIN.url]: () => land,
    });
    // The committed pins anchor the REAL upstream bytes; offline we recompute
    // pins over the served bytes — drift against the real pins is tested above.
    const politiesPin = {
      ...CLIOPATRIA_PIN,
      checksumSha256: new Bun.CryptoHasher("sha256").update(politiesZip).digest("hex"),
    };
    const landPin = {
      ...NATURAL_EARTH_LAND_PIN,
      checksumSha256: new Bun.CryptoHasher("sha256").update(land).digest("hex"),
    };
    const manifest = await buildTiles({
      cache,
      fetchImpl,
      outRoot,
      tippecanoe: TIPPECANOE,
      generatedAt: "2026-08-30T00:00:00.000Z",
      politiesPin,
      landPin,
    });

    const parsed = TilesManifestSchema.parse(manifest);
    expect(parsed.eras.map((e) => [e.id, e.featureCount])).toEqual([
      ["ancient", 3],
      ["medieval", 3],
      ["early-modern", 1],
      ["modern", 1],
    ]);
    expect(parsed.base.id).toBe("land");

    // re-verify green from disk
    const reread = await verifyTilesTree(outRoot);
    expect(reread.base.sha256).toBe(parsed.base.sha256);

    // tamper dies
    const eraFile = join(outRoot, parsed.eras[0]!.file);
    const bytes = new Uint8Array(readFileSync(eraFile));
    bytes[bytes.length - 1] = (bytes.at(-1) ?? 0) ^ 0xff;
    writeFileSync(eraFile, bytes);
    await expect(verifyTilesTree(outRoot)).rejects.toThrow(/drift|checksum/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("pins", () => {
  it("are checksum-anchored (I6) and pinned to immutable release tags", () => {
    expect(CLIOPATRIA_SHA).toMatch(/^[a-f0-9]{64}$/);
    expect(CLIOPATRIA_PIN.version).toBe("v0.2.0");
    expect(CLIOPATRIA_PIN.url).toContain("Seshat-Global-History-Databank/cliopatria");
    expect(NATURAL_EARTH_LAND_PIN.version).toBe("v5.1.2");
    expect(NATURAL_EARTH_LAND_PIN.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
  });
});
