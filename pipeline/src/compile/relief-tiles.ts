import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { unzipSync } from "fflate";

const WORLD_PX = 8192;
const SOURCE_MEMBER = "SR_50M.tif";

/**
 * For an output row of a square Web Mercator image, the matching row (fractional) in an
 * equirectangular source of `srcHeight` rows spanning 90°N to 90°S.
 * @internal exported for tests
 */
export function mercatorSourceRow(outY: number, outSize: number, srcHeight: number): number {
  const n = Math.PI * (1 - (2 * (outY + 0.5)) / outSize);
  const lat = (Math.atan(Math.sinh(n)) * 180) / Math.PI;
  return ((90 - lat) / 180) * srcHeight - 0.5;
}

/**
 * Shading only: slopes darker than flat ground become ink with alpha, lighter slopes become white
 * with alpha, and flat ground and sea become fully transparent, so the relief lies over the map's
 * colours instead of greying them.
 * @internal exported for tests
 */
export function shadePixel(v: number, flat: number): [number, number, number, number] {
  if (v < flat) return [22, 29, 51, Math.round(Math.min(1, (flat - v) / flat) * 0.85 * 255)];
  if (v > flat)
    return [255, 255, 255, Math.round(Math.min(1, (v - flat) / (255 - flat)) * 0.7 * 255)];
  return [0, 0, 0, 0];
}

function vips(args: string[]): string {
  return execFileSync("vips", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

/** The most common grey value: flat ground and open sea in a shaded-relief raster. */
function modeOf(gray: Uint8Array): number {
  const hist = new Uint32Array(256);
  for (const v of gray) hist[v] = (hist[v] ?? 0) + 1;
  let best = 0;
  for (let i = 1; i < 256; i += 1) if ((hist[i] ?? 0) > (hist[best] ?? 0)) best = i;
  return best;
}

/**
 * Build Web Mercator relief tiles ({z}/{y}/{x}.webp, z0–5) from Natural Earth's public-domain
 * 1:50m shaded relief into `reliefDir`. Requires the `vips` command-line tool. Only ever deletes
 * `reliefDir` itself (which must be named "relief") and its own scratch folder beside it, never the
 * shared tiles folder that holds the polity tiles. Returns the number of zoom levels.
 */
export function buildReliefTiles(zipPath: string, reliefDir: string): number {
  if (basename(reliefDir) !== "relief")
    throw new Error(`refusing to replace ${reliefDir}: not a relief folder`);
  const scratch = join(dirname(reliefDir), ".relief-work");
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch, { recursive: true });
  const tif = unzipSync(new Uint8Array(readFileSync(zipPath)))[SOURCE_MEMBER];
  if (!tif) throw new Error(`${zipPath} has no ${SOURCE_MEMBER}`);
  const tifPath = join(scratch, SOURCE_MEMBER);
  writeFileSync(tifPath, tif);

  const srcW = WORLD_PX;
  const srcH = WORLD_PX / 2;
  const grayRaw = join(scratch, "gray.raw");
  vips([
    "thumbnail",
    tifPath,
    join(scratch, "gray.v"),
    String(srcW),
    "--height",
    String(srcH),
    "--size",
    "force",
  ]);
  vips(["rawsave", join(scratch, "gray.v"), grayRaw]);
  const gray = new Uint8Array(readFileSync(grayRaw));
  if (gray.length !== srcW * srcH)
    throw new Error(`relief raw is ${gray.length} bytes, expected ${srcW * srcH}`);
  const flat = modeOf(gray);

  const out = new Uint8Array(WORLD_PX * WORLD_PX * 4);
  for (let y = 0; y < WORLD_PX; y += 1) {
    const sy = mercatorSourceRow(y, WORLD_PX, srcH);
    const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
    const y1 = Math.min(srcH - 1, y0 + 1);
    const t = Math.max(0, Math.min(1, sy - y0));
    for (let x = 0; x < WORLD_PX; x += 1) {
      const v = Math.round(
        (gray[y0 * srcW + x] ?? flat) * (1 - t) + (gray[y1 * srcW + x] ?? flat) * t,
      );
      out.set(shadePixel(v, flat), (y * WORLD_PX + x) * 4);
    }
  }
  const rgbaRaw = join(scratch, "rgba.raw");
  writeFileSync(rgbaRaw, out);

  rmSync(reliefDir, { recursive: true, force: true });
  const rgbaV = join(scratch, "rgba.v");
  vips(["rawload", rgbaRaw, rgbaV, String(WORLD_PX), String(WORLD_PX), "4"]);
  vips(["copy", rgbaV, join(scratch, "rgba-srgb.v"), "--interpretation", "srgb"]);
  vips([
    "dzsave",
    join(scratch, "rgba-srgb.v"),
    reliefDir,
    "--layout",
    "google",
    "--tile-size",
    "256",
    "--overlap",
    "0",
    "--suffix",
    ".webp[Q=80,alpha_q=80]",
  ]);
  rmSync(scratch, { recursive: true, force: true });
  return Math.log2(WORLD_PX / 256) + 1;
}

function rotateHilbert(n: number, x: number, y: number, rx: number, ry: number): [number, number] {
  if (ry === 0) return rx !== 0 ? [n - 1 - y, n - 1 - x] : [y, x];
  return [x, y];
}

/**
 * Standard PMTiles v3 Hilbert tile ID for `(z, x, y)` (for z <= 26).
 * @internal exported for tests
 */
export function zxyToTileId(z: number, x: number, y: number): number {
  if (z < 0 || z > 26) throw new Error(`Tile zoom ${z} outside valid range 0..26`);
  const size = 1 << z;
  if (x < 0 || y < 0 || x >= size || y >= size) {
    throw new Error(`Tile (${z}, ${x}, ${y}) outside zoom level bounds`);
  }
  let acc = ((1 << z) * (1 << z) - 1) / 3;
  let t = z - 1;
  let [sx, sy] = [x, y];
  for (let a = 1 << t; a > 0; a >>= 1) {
    const rx = sx & a;
    const ry = sy & a;
    acc += ((3 * rx) ^ ry) * (1 << t);
    [sx, sy] = rotateHilbert(a, sx, sy, rx, ry);
    t -= 1;
  }
  return acc;
}

interface RawReliefTile {
  z: number;
  x: number;
  y: number;
  tileId: number;
  bytes: Uint8Array;
}

interface PackedTileEntry {
  tileId: number;
  offset: number;
  length: number;
}

function pushVarint(out: number[], value: number): void {
  let v = value;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v = Math.floor(v / 128);
  }
  out.push(v);
}

function listSubdirs(dir: string): number[] {
  return readdirSync(dir)
    .filter((name) => /^\d+$/.test(name) && statSync(join(dir, name)).isDirectory())
    .map(Number)
    .sort((a, b) => a - b);
}

function collectReliefTiles(reliefDir: string): RawReliefTile[] {
  const tiles: RawReliefTile[] = [];
  for (const z of listSubdirs(reliefDir)) {
    const zDir = join(reliefDir, String(z));
    for (const y of listSubdirs(zDir)) {
      const yDir = join(zDir, String(y));
      for (const file of readdirSync(yDir)) {
        const match = /^(\d+)\.webp$/.exec(file);
        if (!match) continue;
        const x = Number(match[1]);
        tiles.push({
          z,
          x,
          y,
          tileId: zxyToTileId(z, x, y),
          bytes: new Uint8Array(readFileSync(join(yDir, file))),
        });
      }
    }
  }
  tiles.sort((a, b) => a.tileId - b.tileId);
  return tiles;
}

function encodeDirectoryEntries(entries: readonly PackedTileEntry[]): Uint8Array {
  const out: number[] = [];
  pushVarint(out, entries.length);
  let lastId = 0;
  for (const entry of entries) {
    pushVarint(out, entry.tileId - lastId);
    lastId = entry.tileId;
  }
  for (let i = 0; i < entries.length; i += 1) pushVarint(out, 1);
  for (const entry of entries) pushVarint(out, entry.length);
  for (const [i, entry] of entries.entries()) {
    const prev = i > 0 ? entries[i - 1] : undefined;
    const isContiguous = prev !== undefined && entry.offset === prev.offset + prev.length;
    pushVarint(out, isContiguous ? 0 : entry.offset + 1);
  }
  return gzipSync(new Uint8Array(out));
}

function buildPmtilesV3Header(opts: {
  rootLen: number;
  metaLen: number;
  dataLen: number;
  tileEntriesCount: number;
  tileContentsCount: number;
  minZoom: number;
  maxZoom: number;
}): Uint8Array {
  const header = new Uint8Array(127);
  const dv = new DataView(header.buffer);
  header.set(new TextEncoder().encode("PMTiles"), 0);
  header[7] = 3;
  const setU64 = (off: number, val: number) => dv.setBigUint64(off, BigInt(val), true);
  setU64(8, 127);
  setU64(16, opts.rootLen);
  setU64(24, 127 + opts.rootLen);
  setU64(32, opts.metaLen);
  setU64(40, 0);
  setU64(48, 0);
  setU64(56, 127 + opts.rootLen + opts.metaLen);
  setU64(64, opts.dataLen);
  setU64(72, opts.tileEntriesCount);
  setU64(80, opts.tileEntriesCount);
  setU64(88, opts.tileContentsCount);
  header[96] = 1; // clustered
  header[97] = 2; // internalCompression: gzip
  header[98] = 1; // tileCompression: none
  header[99] = 4; // tileType: WebP
  header[100] = opts.minZoom;
  header[101] = opts.maxZoom;
  dv.setInt32(102, -1800000000, true);
  dv.setInt32(106, -850000000, true);
  dv.setInt32(110, 1800000000, true);
  dv.setInt32(114, 850000000, true);
  header[118] = Math.min(opts.maxZoom, Math.max(opts.minZoom, 2));
  return header;
}

/**
 * Pack a `{z}/{y}/{x}.webp` shaded-relief tile tree into a single deduplicated PMTiles v3 WebP
 * archive (`relief-<hash>.pmtiles`) and remove older `relief-*.pmtiles` archives in `outDir`.
 */
export function packReliefDirToPmtiles(
  reliefDir: string,
  outDir: string,
): { file: string; tileCount: number } {
  const tiles = collectReliefTiles(reliefDir);
  if (tiles.length === 0) throw new Error(`No .webp relief tiles found under ${reliefDir}`);

  const seenBlobs = new Map<string, { offset: number; length: number }>();
  const dataChunks: Uint8Array[] = [];
  let dataLen = 0;
  let minZoom = Number.POSITIVE_INFINITY;
  let maxZoom = 0;
  const entries: PackedTileEntry[] = [];

  for (const tile of tiles) {
    minZoom = Math.min(minZoom, tile.z);
    maxZoom = Math.max(maxZoom, tile.z);
    const blobHash = createHash("sha256").update(tile.bytes).digest("hex");
    let loc = seenBlobs.get(blobHash);
    if (!loc) {
      loc = { offset: dataLen, length: tile.bytes.byteLength };
      seenBlobs.set(blobHash, loc);
      dataChunks.push(tile.bytes);
      dataLen += tile.bytes.byteLength;
    }
    entries.push({ tileId: tile.tileId, offset: loc.offset, length: loc.length });
  }

  const rootDirGz = encodeDirectoryEntries(entries);
  const metaGz = gzipSync(new TextEncoder().encode("{}"));
  const header = buildPmtilesV3Header({
    rootLen: rootDirGz.byteLength,
    metaLen: metaGz.byteLength,
    dataLen,
    tileEntriesCount: entries.length,
    tileContentsCount: seenBlobs.size,
    minZoom,
    maxZoom,
  });

  const archiveHash = createHash("sha256");
  archiveHash.update(header);
  archiveHash.update(rootDirGz);
  archiveHash.update(metaGz);
  for (const chunk of dataChunks) archiveHash.update(chunk);
  const file = `relief-${archiveHash.digest("hex").slice(0, 8)}.pmtiles`;

  mkdirSync(outDir, { recursive: true });
  for (const existing of readdirSync(outDir)) {
    if (/^relief-[0-9a-f]+\.pmtiles$/.test(existing) && existing !== file) {
      rmSync(join(outDir, existing), { force: true });
    }
  }
  const destPath = join(outDir, file);
  const totalBytes = header.byteLength + rootDirGz.byteLength + metaGz.byteLength + dataLen;
  if (!existsSync(destPath) || statSync(destPath).size !== totalBytes) {
    const out = new Uint8Array(totalBytes);
    let pos = 0;
    for (const part of [header, rootDirGz, metaGz, ...dataChunks]) {
      out.set(part, pos);
      pos += part.byteLength;
    }
    writeFileSync(destPath, out);
  }
  return { file, tileCount: tiles.length };
}
