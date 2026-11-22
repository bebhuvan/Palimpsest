import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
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
