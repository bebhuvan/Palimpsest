// Tiles family build (BUILD_PLAN §4 publish/ PMTiles; P1 ⑩). Cliopatria polities
// → per-era PMTiles + a Natural Earth 110m land base, each content-addressed
// (tiles/<id>-<sha8>.pmtiles, immutable), pointed at by tiles/manifest.json
// (no-cache, verified at build and publish time). Era overlap is inclusive on
// both ends — Cliopatria's FromYear..ToYear reading; RELATION rows never reach
// the tile layer (their geometry duplicates component polities — they are
// relationship data for later surfaces, not fills).
import { rmSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { TileArtifact, TileDetail, TileEra, TilesManifest } from "@palimpsest/contracts";
import { sha256Hex } from "@palimpsest/contracts/release";
import { TilesManifestSchema } from "@palimpsest/contracts/schemas";
import { unzipSync } from "fflate";
import type { SnapshotCache } from "../cache";
import {
  CLIOPATRIA_MEMBER,
  CLIOPATRIA_PIN,
  type FetchLike,
  fetchCliopatria,
  type PinnedSource,
} from "../sources/cliopatria";
import { fetchNaturalEarthLand, NATURAL_EARTH_LAND_PIN } from "../sources/natural-earth";
import {
  OHM_ENDPOINT,
  OHM_SOURCE_ID,
  type OhmExtractLock,
  type OhmFeature,
  type OhmSkips,
  parseOhmExtract,
} from "../sources/ohm";

export interface EraWindow {
  id: string;
  startYear: number;
  endYear: number;
}

/**
 * The era partition (P1 ⑩, ugly checkpoint): four coarse windows. The ⑪
 * scrubber filters WITHIN an era by feature validity years, so these are a
 * rendering-load cut, not the filter unit. Contiguous, no gaps or overlaps.
 */
export function eraPartitions(): EraWindow[] {
  return [
    { id: "ancient", startYear: -3400, endYear: 499 },
    { id: "medieval", startYear: 500, endYear: 1499 },
    { id: "early-modern", startYear: 1500, endYear: 1799 },
    { id: "modern", startYear: 1800, endYear: 2024 },
  ];
}

export interface PolityRecord {
  name: string;
  fromYear: number;
  toYear: number;
  wikidata: string | null;
  geometry: GeometryJson;
}

/** What a tippecanoe named layer consumes: flat properties + geometry, verbatim. */
export interface TileFeature {
  properties: Record<string, string | number>;
  geometry: GeometryJson;
}

/** The geometry shape tippecanoe accepts — passed through, never re-derived. */
export interface GeometryJson {
  type: string;
  coordinates: unknown;
}

/** Parse Cliopatria GeoJSON bytes into polity records (fail-closed on bad rows). */
export function loadPolityFeatures(bytes: Uint8Array): PolityRecord[] {
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as {
    features?: Array<{ properties?: Record<string, unknown>; geometry?: GeometryJson }>;
  };
  const out: PolityRecord[] = [];
  for (const feature of parsed.features ?? []) {
    const p = feature.properties ?? {};
    if (p.Type === "RELATION") continue;
    const name = p.Name;
    const label = typeof name === "string" ? name : JSON.stringify(name ?? null);
    const fail = (why: string): never => {
      throw new Error(`cliopatria row ${label} ${why} — refusing to ingest (fail-closed)`);
    };
    if (typeof name !== "string" || name.trim() === "") fail("has no usable Name");
    if (p.Type !== "POLITY") fail(`has unsupported Type ${JSON.stringify(p.Type)}`);
    if (!Number.isInteger(p.FromYear)) fail("has a non-integer FromYear");
    if (!Number.isInteger(p.ToYear)) fail("has a non-integer ToYear");
    if (!feature.geometry || !("coordinates" in feature.geometry)) fail("has no geometry");
    const wikidata = p.Wikidata;
    out.push({
      // The guards above are checked at runtime; the pushes carry explicit casts
      // because TS cannot narrow aliased index reads through the fail() exits.
      name: name as string,
      fromYear: p.FromYear as number,
      toYear: p.ToYear as number,
      wikidata: typeof wikidata === "string" && wikidata.startsWith("Q") ? wikidata : null,
      geometry: feature.geometry as GeometryJson,
    });
  }
  return out;
}

/** Inclusive interval overlap: the era needs one year the feature claims. */
export function featuresForEra(features: PolityRecord[], era: EraWindow): PolityRecord[] {
  return features.filter((f) => f.fromYear <= era.endYear && f.toYear >= era.startYear);
}

/**
 * Records outside the era windows would vanish from every tileset silently —
 * a pin bump extending the chronology must fail the build, not lose polities.
 */
export function recordsOutsideEras(records: PolityRecord[], eras: EraWindow[]): PolityRecord[] {
  const first = eras[0];
  const last = eras.at(-1);
  if (!first || !last) return records;
  return records.filter((f) => f.toYear < first.startYear || f.fromYear > last.endYear);
}

/** The polity layer's projection: whitelisted properties only, geometry verbatim. */
export function projectPolity(feature: PolityRecord): TileFeature {
  const properties: Record<string, string | number> = {
    name: feature.name,
    type: "POLITY",
    fromYear: feature.fromYear,
    toYear: feature.toYear,
  };
  if (feature.wikidata) properties["wikidata"] = feature.wikidata;
  return { properties, geometry: feature.geometry };
}

/** The land layer's projection: geometry only — land carries no attributes. */
export function loadLandFeatures(bytes: Uint8Array): TileFeature[] {
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as {
    features?: Array<{ geometry?: GeometryJson }>;
  };
  const out: TileFeature[] = [];
  for (const feature of parsed.features ?? []) {
    if (!feature.geometry || !("coordinates" in feature.geometry)) {
      throw new Error("natural-earth land row has no geometry — refusing to ingest (fail-closed)");
    }
    out.push({ properties: {}, geometry: feature.geometry });
  }
  return out;
}

/** Newline-delimited GeoJSONSeq — what tippecanoe reads. */
export function toGeoJsonSeq(features: TileFeature[]): Uint8Array {
  const lines = features.map((f) => JSON.stringify({ type: "Feature", ...f }));
  return new TextEncoder().encode(lines.length === 0 ? "" : `${lines.join("\n")}\n`);
}

/** One parsed OHM feature + its place's moment window, as the map filter reads
 *  it: the renderer may only show a feature when the scrubber year sits inside
 *  both the feature's real span and the years the extract actually evidences
 *  (the lock's own windowYears, never a hardcoded constant). */
export function detailFeature(
  place: string,
  moment: number,
  feature: OhmFeature,
  windowYears: number,
): TileFeature {
  const properties: Record<string, string | number> = {
    kind: feature.kind,
    fromYear: feature.fromYear,
    windowFrom: moment - windowYears,
    windowTo: moment + windowYears,
    place,
  };
  if (feature.name) properties["name"] = feature.name;
  if (feature.toYear !== undefined) properties["toYear"] = feature.toYear;
  return { properties, geometry: feature.geometry };
}

/** Read every pinned extract from the cache and project it for tippecanoe.
 *  Administrative boundaries are excluded: OHM's boundary relations carry the
 *  full region polygon (8.2M points across the 13 extracts, 166MB of
 *  coordinates; the archive was 119.6MB with them, 7.3MB without), and the
 *  polities layer already gives the map its extent context. Fail-closed: a
 *  missing or drifted cache entry refuses the build (I6). */
export async function loadOhmDetailFeatures(
  lock: OhmExtractLock,
  cache: SnapshotCache,
): Promise<{
  features: TileFeature[];
  places: number;
  boundariesDropped: number;
  skips: OhmSkips;
}> {
  const features: TileFeature[] = [];
  let boundariesDropped = 0;
  const skips: OhmSkips = {
    unparsableDate: 0,
    noGeometry: 0,
    unclosedRings: 0,
    innerRings: 0,
    containers: 0,
    unnamedOtherNodes: 0,
    memberNoGeometry: 0,
  };
  for (const extract of lock.extracts) {
    const cached = await cache.get(OHM_SOURCE_ID, extract.slug);
    if (!cached) {
      throw new Error(
        `OHM extract ${extract.slug} is not cached — run \`ohm acquire --refresh\` before building detail (I6)`,
      );
    }
    if (cached.entry.sha256 !== extract.sha256) {
      throw new Error(
        `OHM extract ${extract.slug}: cache holds ${cached.entry.sha256}, lock pins ${extract.sha256} — refusing (I6)`,
      );
    }
    const parsed = parseOhmExtract(JSON.parse(new TextDecoder().decode(cached.bytes)));
    for (const feature of parsed.features) {
      if (feature.kind === "boundary") {
        boundariesDropped += 1;
        continue;
      }
      features.push(detailFeature(extract.slug, extract.moment, feature, lock.windowYears));
    }
    for (const key of Object.keys(skips) as Array<keyof OhmSkips>) {
      skips[key] += parsed.skipped[key];
    }
  }
  return { features, places: lock.extracts.length, boundariesDropped, skips };
}

const ATTRIBUTION =
  "Polity shapes: Seshat Global History Databank / Cliopatria v0.2.0 (CC BY 4.0); land: Natural Earth (public domain)";

/** The OHM detail layer (P3 ㉕b): city-scale features, z8+ only. */
export const DETAIL_MIN_ZOOM = 8;
export const DETAIL_MAX_ZOOM = 14;
const DETAIL_ATTRIBUTION = "City detail: OpenHistoricalMap (CC0)";

/** One deterministic tippecanoe invocation: single named layer, z8-14. */
export function tippecanoeDetailArgs(seqPath: string, outputPath: string): string[] {
  return [
    "--force",
    "--output",
    outputPath,
    "--named-layer",
    `detail:${seqPath}`,
    "--minimum-zoom",
    String(DETAIL_MIN_ZOOM),
    "--maximum-zoom",
    String(DETAIL_MAX_ZOOM),
    "--simplification",
    "2",
    "--drop-densest-as-needed",
    "--read-parallel",
    "--name",
    "Palimpsest: detail",
    "--description",
    "OpenHistoricalMap city detail around each briefing moment (real spans; windowFrom..windowTo bounds what the extract evidences)",
    "--attribution",
    DETAIL_ATTRIBUTION,
  ];
}

/** One deterministic tippecanoe invocation: single named layer, z0-7. */
export function tippecanoeArgs(layer: string, seqPath: string, outputPath: string): string[] {
  return [
    "--force",
    "--output",
    outputPath,
    "--named-layer",
    `${layer}:${seqPath}`,
    "--minimum-zoom",
    "0",
    "--maximum-zoom",
    "7",
    "--simplification",
    "2",
    "--drop-densest-as-needed",
    "--read-parallel",
    "--name",
    `Palimpsest: ${layer}`,
    "--description",
    "Historical features with explicit validity intervals (fromYear..toYear)",
    "--attribution",
    ATTRIBUTION,
  ];
}

/** PMTiles v3 magic + version check — a corrupted archive never becomes an artifact. */
export function assertPmtilesHeader(bytes: Uint8Array): void {
  const magic = new TextDecoder().decode(bytes.slice(0, 7));
  if (magic !== "PMTiles") {
    throw new Error(`pmtiles: bad magic ${JSON.stringify(magic)} — not a PMTiles archive`);
  }
  const version = bytes[7];
  if (version !== 3) {
    throw new Error(`pmtiles: unsupported version ${version} (only v3)`);
  }
}

async function runTippecanoe(binary: string, args: string[]): Promise<void> {
  // Snap-packaged bun injects LD_LIBRARY_PATH (snapd GL libs) into children, which
  // shadows the system libc/libstdc++ and breaks the externally built binary —
  // strip it, like the wrangler spawn strips HOME (same confinement class).
  const env = { ...process.env } as Record<string, string | undefined>;
  delete env["LD_LIBRARY_PATH"];
  const proc = Bun.spawnSync({ cmd: [binary, ...args], stdout: "pipe", stderr: "pipe", env });
  if (proc.exitCode !== 0) {
    const stderr = new TextDecoder().decode(proc.stderr).slice(-2000);
    throw new Error(`tippecanoe failed (exit ${proc.exitCode}): ${stderr}`);
  }
}

async function writeAtomic(path: string, bytes: Uint8Array): Promise<void> {
  await mkdir(join(path, ".."), { recursive: true });
  const tmp = `${path}.tmp`;
  await writeFile(tmp, bytes);
  await rename(tmp, path);
}

interface BuiltTile {
  id: string;
  file: string;
  sha256: string;
  bytes: number;
}

/** Build one tileset: seq → tippecanoe → header check → content-addressed artifact. */
async function buildTileset(opts: {
  id: string;
  layer: string;
  features: TileFeature[];
  outRoot: string;
  workDir: string;
  tippecanoe: string;
  /** Defaults to the z0-7 polity/land invocation; detail passes its own. */
  args?: (seqPath: string, outputPath: string) => string[];
}): Promise<BuiltTile> {
  if (opts.features.length === 0) {
    throw new Error(
      `tileset ${opts.id}: zero features — the projection or lock is empty, refusing`,
    );
  }
  const seq = join(opts.workDir, `${opts.id}.geojsonseq`);
  await writeAtomic(seq, toGeoJsonSeq(opts.features));
  const generated = join(opts.workDir, `${opts.id}.pmtiles`);
  const args = opts.args ?? ((s, o) => tippecanoeArgs(opts.layer, s, o));
  await runTippecanoe(opts.tippecanoe, args(seq, generated));
  const bytes = new Uint8Array(await Bun.file(generated).arrayBuffer());
  assertPmtilesHeader(bytes);
  const sha256 = await sha256Hex(bytes);
  const file = `tiles/${opts.id}-${sha256.slice(0, 8)}.pmtiles`;
  await writeAtomic(join(opts.outRoot, file), bytes);
  return { id: opts.id, file, sha256, bytes: bytes.length };
}

export interface TileBuildOptions {
  cache: SnapshotCache;
  fetchImpl?: FetchLike;
  /** Local tree that mirrors the R2 bucket root (data/). */
  outRoot: string;
  tippecanoe?: string;
  generatedAt?: string;
  /** Test seams: the committed pins only match freshly fetched upstream bytes. */
  politiesPin?: PinnedSource;
  landPin?: PinnedSource;
  /** OHM city detail (P3 ㉕b): the committed lock; raw extracts must be cached. */
  ohm?: { lock: OhmExtractLock };
}

const DEFAULT_TIPPECANOE = join(import.meta.dir, "../../../.tools/bin/tippecanoe");

export async function buildTiles(options: TileBuildOptions): Promise<TilesManifest> {
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  const tippecanoe = options.tippecanoe ?? DEFAULT_TIPPECANOE;
  const outRoot = options.outRoot;
  const workDir = join(outRoot, ".tiles-work");

  const politiesPin = options.politiesPin ?? CLIOPATRIA_PIN;
  const politiesEntry = await fetchCliopatria(options.cache, options.fetchImpl, politiesPin);
  const landPin = options.landPin ?? NATURAL_EARTH_LAND_PIN;
  const landEntry = await fetchNaturalEarthLand(options.cache, options.fetchImpl, landPin);

  const unzipped = unzipSync(politiesEntry.bytes);
  const geojson = unzipped[CLIOPATRIA_MEMBER];
  if (!geojson) {
    throw new Error(
      `cliopatria zip is missing member ${CLIOPATRIA_MEMBER} — refusing to ingest (fail-closed)`,
    );
  }
  const records = loadPolityFeatures(geojson);
  const partitions = eraPartitions();
  const outside = recordsOutsideEras(records, partitions);
  if (outside.length > 0) {
    const sample = outside
      .slice(0, 3)
      .map((f) => `${f.name} (${f.fromYear}..${f.toYear})`)
      .join(", ");
    throw new Error(
      `${outside.length} polity row(s) fall outside the era windows ` +
        `${partitions[0]!.startYear}..${partitions.at(-1)?.endYear}: ${sample} — extend the partitions or refuse the pin (fail-closed)`,
    );
  }
  const landFeatures = loadLandFeatures(landEntry.bytes);

  const eras: TileEra[] = [];
  try {
    for (const era of partitions) {
      const features = featuresForEra(records, era).map(projectPolity);
      const built = await buildTileset({
        id: era.id,
        layer: "polities",
        features,
        outRoot,
        workDir,
        tippecanoe,
      });
      eras.push({
        ...built,
        startYear: era.startYear,
        endYear: era.endYear,
        featureCount: features.length,
      });
    }

    const baseBuilt = await buildTileset({
      id: "land",
      layer: "land",
      features: landFeatures,
      outRoot,
      workDir,
      tippecanoe,
    });
    const base: TileArtifact = baseBuilt;

    // OHM city detail (P3 ㉕b): the committed lock's cached extracts, projected
    // with real spans + each place's moment window, cut z8-14. No cache, no
    // build — fail closed rather than silently ship a manifest without detail.
    let detail: TileDetail | undefined;
    const ohmSources: TilesManifest["sources"] = [];
    if (options.ohm) {
      const {
        features: detailFeatures,
        boundariesDropped,
        skips,
      } = await loadOhmDetailFeatures(options.ohm.lock, options.cache);
      const detailBuilt = await buildTileset({
        id: "detail",
        layer: "detail",
        features: detailFeatures,
        outRoot,
        workDir,
        tippecanoe,
        args: tippecanoeDetailArgs,
      });
      detail = {
        ...detailBuilt,
        minZoom: DETAIL_MIN_ZOOM,
        maxZoom: DETAIL_MAX_ZOOM,
        featureCount: detailFeatures.length,
        boundariesDropped,
        skipped: skips,
      };
      for (const extract of options.ohm.lock.extracts) {
        ohmSources.push({
          sourceId: OHM_SOURCE_ID,
          recordId: extract.slug,
          title: `OHM bounded extract: ${extract.label}`,
          url: OHM_ENDPOINT,
          version: extract.osmTimestamp,
          checksumSha256: extract.sha256,
        });
      }
    }

    const manifest = TilesManifestSchema.parse({
      generatedAt,
      eras,
      base,
      ...(detail ? { detail } : {}),
      sources: [
        {
          sourceId: politiesPin.sourceId,
          recordId: politiesPin.recordId,
          title: politiesPin.title,
          url: politiesPin.url,
          version: politiesPin.version,
          checksumSha256: politiesEntry.sha256,
        },
        {
          sourceId: landPin.sourceId,
          recordId: landPin.recordId,
          title: landPin.title,
          url: landPin.url,
          version: landPin.version,
          checksumSha256: landEntry.sha256,
        },
        ...ohmSources,
      ],
    });
    await writeAtomic(
      join(outRoot, "tiles/manifest.json"),
      new TextEncoder().encode(JSON.stringify(manifest)),
    );
    return manifest;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

/**
 * Fail-closed verify of the tiles tree (I6): the manifest parses, every tileset
 * exists at its content address with the pinned byte count + sha256 and a valid
 * PMTiles header. This runs before any sync arms the manifest.
 */
export async function verifyTilesTree(outRoot: string): Promise<TilesManifest> {
  const manifestPath = join(outRoot, "tiles/manifest.json");
  const file = Bun.file(manifestPath);
  if (!(await file.exists())) throw new Error(`no tiles manifest at ${manifestPath}`);
  const manifest = TilesManifestSchema.parse(await file.json());
  const tilesets: TileArtifact[] = [
    ...manifest.eras,
    manifest.base,
    ...(manifest.detail ? [manifest.detail] : []),
  ];
  for (const tileset of tilesets) {
    const path = join(outRoot, tileset.file);
    const tileFile = Bun.file(path);
    if (!(await tileFile.exists())) throw new Error(`tileset ${tileset.file} missing from tree`);
    const bytes = new Uint8Array(await tileFile.arrayBuffer());
    if (bytes.length !== tileset.bytes) {
      throw new Error(
        `tileset ${tileset.file}: ${bytes.length} bytes, manifest pins ${tileset.bytes}`,
      );
    }
    const digest = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
    if (digest !== tileset.sha256) {
      throw new Error(
        `tileset ${tileset.file}: checksum drift — expected ${tileset.sha256}, read ${digest}`,
      );
    }
    assertPmtilesHeader(bytes);
  }
  return manifest;
}
