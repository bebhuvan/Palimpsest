import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import sharp from "sharp";
import { z } from "zod";

/** The whole world, equirectangular, one value for each cell. */
export const GRID_W = 8192;
export const GRID_H = 4096;
/** The shaded relief's own grey for level ground. */
export const LEVEL = 206;

export interface Textures {
  /** Degrees to the nearest coast: above zero on land, below it at sea. */
  coast: Float32Array;
  /** Shaded relief on land, `LEVEL` at sea. */
  relief: Uint8Array;
}

const LandSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.discriminatedUnion("type", [
        z.object({
          type: z.literal("Polygon"),
          coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
        }),
        z.object({
          type: z.literal("MultiPolygon"),
          coordinates: z.array(z.array(z.array(z.tuple([z.number(), z.number()])))),
        }),
      ]),
    }),
  ),
});

const LARGE = { limitInputPixels: false, unlimited: true } as const;

async function landMask(landPath: string): Promise<Uint8Array> {
  const { features } = LandSchema.parse(JSON.parse(readFileSync(landPath, "utf8")));
  const rings = features.flatMap(({ geometry: g }) =>
    g.type === "Polygon" ? g.coordinates : g.coordinates.flat(),
  );
  const across = (lon: number) => (((lon + 180) / 360) * GRID_W).toFixed(1);
  const down = (lat: number) => (((90 - lat) / 180) * GRID_H).toFixed(1);
  const d = rings
    .map((r) => `M${r.map(([lon, lat]) => `${across(lon)} ${down(lat)}`).join("L")}Z`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${GRID_W}" height="${GRID_H}"><rect width="100%" height="100%" fill="#000"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width=".8"/></svg>`;
  return sharp(Buffer.from(svg), LARGE).extractChannel(0).raw().toBuffer();
}

/** Further than anywhere on the globe. */
const FAR = 1e9;
/** How far past the edge of the map a row is read, since the world goes round. */
const ROUND = 400;

/** Distance along one row to the nearest cell `inside`, from whichever side is closer. */
function alongRow(
  row: Uint8Array,
  step: number,
  inside: (v: number) => boolean,
  out: Float32Array,
) {
  const run = (from: number, to: number, by: 1 | -1) => {
    let far = FAR;
    for (let x = from; x !== to; x += by) {
      far = inside(row[(x + GRID_W) % GRID_W] ?? 0) ? 0 : far + step;
      if (x >= 0 && x < GRID_W) out[x] = Math.min(out[x] ?? FAR, far);
    }
  };
  out.fill(FAR);
  run(-ROUND, GRID_W, 1);
  run(GRID_W + ROUND, -1, -1);
}

/** Distance in rows from every cell to the nearest one `inside`, each row scaled by its latitude. */
function distances(mask: Uint8Array, inside: (v: number) => boolean): Float32Array {
  const flat = new Float32Array(GRID_W * GRID_H);
  for (let y = 0; y < GRID_H; y += 1) {
    const step = Math.max(0.05, Math.cos(((90 - ((y + 0.5) * 180) / GRID_H) * Math.PI) / 180));
    const [from, to] = [y * GRID_W, (y + 1) * GRID_W];
    alongRow(mask.subarray(from, to), step, inside, flat.subarray(from, to));
  }
  const out = new Float32Array(GRID_W * GRID_H);
  const f = new Float64Array(GRID_H);
  const v = new Int32Array(GRID_H);
  const edges = new Float64Array(GRID_H + 1);
  for (let x = 0; x < GRID_W; x += 1) {
    for (let y = 0; y < GRID_H; y += 1) f[y] = Math.min(flat[y * GRID_W + x] ?? FAR, 1e5) ** 2;
    lowerEnvelope(f, v, edges);
    for (let y = 0, k = 0; y < GRID_H; y += 1) {
      while ((edges[k + 1] ?? 0) < y) k += 1;
      const from = v[k] ?? 0;
      out[y * GRID_W + x] = Math.sqrt((y - from) ** 2 + (f[from] ?? 0));
    }
  }
  return out;
}

/** Felzenszwalb and Huttenlocher's distance transform of one column: which parabola is lowest where. */
function lowerEnvelope(f: Float64Array, v: Int32Array, edges: Float64Array): void {
  let k = 0;
  v[0] = 0;
  edges[0] = Number.NEGATIVE_INFINITY;
  edges[1] = Number.POSITIVE_INFINITY;
  for (let q = 1; q < f.length; q += 1) {
    let s = 0;
    for (;;) {
      const p = v[k] ?? 0;
      s = ((f[q] ?? 0) + q * q - ((f[p] ?? 0) + p * p)) / (2 * q - 2 * p);
      if (s > (edges[k] ?? 0)) break;
      k -= 1;
    }
    k += 1;
    v[k] = q;
    edges[k] = s;
    edges[k + 1] = Number.POSITIVE_INFINITY;
  }
}

async function build(rawDir: string): Promise<Textures> {
  const mask = await landMask(join(rawDir, "ne50.geojson"));
  const zip = unzipSync(new Uint8Array(readFileSync(join(rawDir, "SR_50M.zip"))));
  const tif = Object.entries(zip).find(([name]) => name.endsWith(".tif"))?.[1];
  if (!tif) throw new Error("SR_50M.zip holds no .tif");
  const shade = await sharp(tif, LARGE)
    .extractChannel(0)
    .resize(GRID_W, GRID_H, { fit: "fill", kernel: "lanczos3" })
    .toColourspace("b-w")
    .raw()
    .toBuffer();
  if (shade.length !== mask.length) throw new Error("Relief and land are not the same size");
  const toLand = distances(mask, (m) => m > 127);
  const toSea = distances(mask, (m) => m <= 127);
  const coast = new Float32Array(mask.length);
  const relief = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i += 1) {
    const inland = toSea[i] ?? 0;
    coast[i] = ((inland > 0 ? inland - 0.5 : 0.5 - (toLand[i] ?? 0)) * 180) / GRID_H;
    relief[i] = (mask[i] ?? 0) > 0 ? (shade[i] ?? LEVEL) : LEVEL;
  }
  return { coast, relief };
}

/** Worked out once from the raw Natural Earth files, then kept. */
export async function loadTextures(rawDir: string, cacheDir: string): Promise<Textures> {
  const coastPath = join(cacheDir, "coast.f32");
  const reliefPath = join(cacheDir, "relief.u8");
  if (!existsSync(coastPath) || !existsSync(reliefPath)) {
    mkdirSync(cacheDir, { recursive: true });
    const made = await build(rawDir);
    writeFileSync(`${reliefPath}.tmp`, made.relief);
    renameSync(`${reliefPath}.tmp`, reliefPath);
    writeFileSync(`${coastPath}.tmp`, new Uint8Array(made.coast.buffer));
    renameSync(`${coastPath}.tmp`, coastPath);
  }
  // Shared, so every drawing thread reads the one copy.
  const shared = (path: string, bytes: number) => {
    const file = readFileSync(path);
    if (file.length !== bytes) throw new Error(`${path} is ${file.length} bytes, not ${bytes}`);
    const buffer = new SharedArrayBuffer(bytes);
    new Uint8Array(buffer).set(file);
    return buffer;
  };
  return {
    coast: new Float32Array(shared(coastPath, GRID_W * GRID_H * 4)),
    relief: new Uint8Array(shared(reliefPath, GRID_W * GRID_H)),
  };
}
