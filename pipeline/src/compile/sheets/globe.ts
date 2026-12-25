import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { OpeningMaps } from "@palimpsest/schema";
import sharp from "sharp";
import type { Land } from "./draw.ts";
import { GRID_H, GRID_W, loadTextures } from "./textures.ts";

/** Raise this when the pictures themselves change; their names are kept for a year by browsers. */
const EDITION = 1;
const WIDTHS = [2048, 4096] as const;
/** Coast distances past this many degrees are all alike, since no waterline is drawn so far out. */
const REACH = 6;

const nameOf = (kind: "coast" | "relief", width: number) => `globe${EDITION}-${kind}-${width}.webp`;
export const GLOBE_FILES = WIDTHS.flatMap((w) => [nameOf("coast", w), nameOf("relief", w)]);
export const GLOBE_PICTURES: OpeningMaps["globe"] = WIDTHS.map((width) => ({
  width,
  coast: `/sheets/${nameOf("coast", width)}`,
  relief: `/sheets/${nameOf("relief", width)}`,
}));

/**
 * Degrees to the coast as one grey: 128 on the shore, finest close to it. The site's `plaster-pen.ts`
 * reads it back.
 * @internal exported for tests
 */
export const greyOf = (degrees: number) =>
  Math.round(128 + 127 * Math.sign(degrees) * Math.min(1, (Math.abs(degrees) / REACH) ** 0.6));

/** The two pictures the home page's globe is made of, drawn once and then kept. */
export async function drawGlobe(raw: string, kept: string): Promise<void> {
  if (GLOBE_FILES.every((name) => existsSync(join(kept, name)))) return;
  mkdirSync(kept, { recursive: true });
  const { coast, relief } = await loadTextures(raw, join(kept, "world"));
  const grid = { raw: { width: GRID_W, height: GRID_H, channels: 1 as const } };
  for (const width of WIDTHS) {
    const scaled = (cells: Uint8Array) =>
      sharp(cells, { ...grid, limitInputPixels: false })
        .resize(width, width / 2)
        .toColourspace("b-w");
    await scaled(Uint8Array.from(coast, greyOf))
      .webp({ lossless: true, effort: 6 })
      .toFile(join(kept, nameOf("coast", width)));
    await scaled(Uint8Array.from(relief))
      .webp({ quality: 86, effort: 6 })
      .toFile(join(kept, nameOf("relief", width)));
  }
}

/** Turns smaller than this are lost on a globe that fills a screen. */
const FINE = 0.3;
/** A realm's land as the globe needs it: islets go, unless they are all there is. */
export function onGlobe(land: Land): Land {
  const eased = land.map((polygon) =>
    polygon.map((ring) => {
      let last: readonly [number, number] = [Number.NEGATIVE_INFINITY, 0];
      return ring.filter(([lon, lat]) => {
        if (Math.hypot(lon - last[0], lat - last[1]) < FINE) return false;
        last = [lon, lat];
        return true;
      });
    }),
  );
  const seen = eased
    .map((polygon) => polygon.filter((ring) => ring.length > 4))
    .filter((polygon) => polygon.length > 0);
  return seen.length > 0 ? seen : land;
}
