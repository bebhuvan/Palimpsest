import { renameSync } from "node:fs";
import { type Coords, washOf } from "@palimpsest/schema";
import sharp from "sharp";
import { type Projection, project, type View } from "./projection.ts";
import { GRID_H, GRID_W, LEVEL, type Textures } from "./textures.ts";

/** A realm's land as polygons of rings, in degrees. */
export type Land = readonly (readonly (readonly (readonly [number, number])[])[])[];

export interface Drawing {
  view: View;
  night: boolean;
  realm: Washed | null;
  /** Every realm of a year at once, on a map of the world. */
  realms?: readonly Washed[];
}

interface Washed {
  wash: number;
  land: Land;
}

type Colour = readonly [number, number, number];
interface Palette {
  /** Level land, its darkest shadow, and the pen the waterlines are drawn with. */
  land: Colour;
  shadow: Colour;
  pen: Colour;
  lift: number;
}
const DAY: Palette = { land: [252, 252, 252], shadow: [122, 130, 142], pen: [26, 46, 66], lift: 3 };
const NIGHT: Palette = { land: [44, 47, 54], shadow: [10, 11, 13], pen: [120, 128, 140], lift: 46 };

/** Lines that follow the coast out to sea, each fainter and further than the last. */
const WATERLINES = Array.from({ length: 6 }, (_, i) => ({
  off: 3.5 + i * 4.4 + i * i * 0.95,
  ink: 0.34 - i * 0.05,
}));

function sample(grid: Float32Array | Uint8Array, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.max(0, Math.min(GRID_H - 2, Math.floor(y)));
  const fx = x - x0;
  const fy = Math.max(0, Math.min(1, y - y0));
  const left = ((x0 % GRID_W) + GRID_W) % GRID_W;
  const right = (left + 1) % GRID_W;
  const row = y0 * GRID_W;
  const top = (grid[row + left] as number) * (1 - fx) + (grid[row + right] as number) * fx;
  const below =
    (grid[row + GRID_W + left] as number) * (1 - fx) + (grid[row + GRID_W + right] as number) * fx;
  return top * (1 - fy) + below * fy;
}

/** A realm as an old atlas washed it: a pale tint, gathered darker inside its border. */
function washed(flat: Projection, realm: Washed, id: string, [gathered, edge]: readonly number[]) {
  const { pale, rich, strong } = washOf(realm.wash);
  const d = realm.land
    .flat()
    .flatMap((ring) => flat.ring(ring))
    .map((line) => `M${line.map(near).join("L")}Z`)
    .join("");
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${pale}"/><path d="${d}" clip-path="url(#${id})" fill="none" stroke="${rich}" stroke-width="${gathered}"/><path d="${d}" fill="none" stroke="${strong}" stroke-width="${edge}" stroke-linejoin="round"/>`;
}

async function washSheet(flat: Projection, { view, realm, realms }: Drawing, w: number, h: number) {
  const pen = realms ? [7, 1.6] : [26, 2.8];
  const all = realms ?? (realm ? [realm] : []);
  if (all.length === 0) return null;
  const body = all.map((r, i) => washed(flat, r, `in${i}`, pen)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${view.w} ${view.h}">${body}</svg>`;
  return sharp(Buffer.from(svg), { unlimited: true }).ensureAlpha().raw().toBuffer();
}
const near = (p: readonly number[]) => p.map((v) => v.toFixed(1)).join(" ");

/** How much ink the waterlines leave at a point `out` pixels from the coast. */
function waterline(out: number): number {
  let ink = 0;
  for (const line of WATERLINES) {
    const m = Math.abs(out - line.off) / 0.6;
    if (m < 1) ink += (1 - m * m * (3 - 2 * m)) * line.ink;
  }
  return ink;
}

/** One channel of the wash laid over plaster: a multiply by day, a thin veil at night. */
function tinted(plaster: number, laid: number, cover: number, night: boolean): number {
  return night
    ? plaster + (laid - plaster) * cover * 0.3
    : plaster * (1 - cover + (cover * laid) / 255);
}

/** Shaded land on a clear sea, so that the page's own colour shows through as water. */
async function pixels(drawing: Drawing, { coast, relief }: Textures, w: number, h: number) {
  const { view, night } = drawing;
  const flat = project(view);
  const wash = await washSheet(flat, drawing, w, h);
  const { land: level, shadow, pen, lift } = night ? NIGHT : DAY;
  const scale = view.w / w;
  const perDegree = ((view.rad / scale) * Math.PI) / 180;
  const pixel = 2 / scale;
  const out = Buffer.alloc(w * h * 4);

  const paint = (o: number, at: Coords) => {
    const u = ((at[0] + 180) / 360) * GRID_W - 0.5;
    const v = ((90 - at[1]) / 180) * GRID_H - 0.5;
    const inland = sample(coast, u, v) * perDegree;
    const land = Math.max(0, Math.min(1, inland / 1.4 + 0.5));
    const line = land < 1 ? waterline(-inland / pixel) : 0;
    const alpha = land + (1 - land) * line;
    if (alpha <= 0) return;
    const shade = land > 0 ? sample(relief, u, v) : LEVEL;
    const dark = Math.min(0.85, (Math.max(0, LEVEL - shade) / 150) ** 0.82 * 0.95) * 0.82;
    const bright = (Math.max(0, shade - LEVEL) / 49) * lift;
    const cover = wash ? (wash[o + 3] as number) / 255 : 0;
    for (let i = 0; i < 3; i += 1) {
      const plain = level[i] as number;
      const lit = Math.min(255, plain + ((shadow[i] as number) - plain) * dark + bright);
      const colour = wash ? tinted(lit, wash[o + i] as number, cover, night) : lit;
      out[o + i] = (colour * land + (pen[i] as number) * (1 - land) * line) / alpha;
    }
    out[o + 3] = alpha * 255;
  };

  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const at = flat.from((x + 0.5) * scale, (y + 0.5) * scale);
      if (at) paint((y * w + x) * 4, at);
    }
  return out;
}

/** Draws one sheet at its widest and saves it at every width asked for. */
export async function drawSheet(
  drawing: Drawing,
  textures: Textures,
  files: readonly { path: string; width: number }[],
): Promise<void> {
  const w = Math.max(...files.map((f) => f.width));
  const h = Math.round((w * drawing.view.h) / drawing.view.w);
  const raw = await pixels(drawing, textures, w, h);
  for (const { path, width } of files) {
    await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
      .resize(width)
      .avif({ quality: 55, effort: 2 })
      .toFile(`${path}.tmp`);
    renameSync(`${path}.tmp`, path);
  }
}
