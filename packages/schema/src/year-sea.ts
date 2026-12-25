import type { Year } from "./time.ts";

/**
 * Colour is time (BUILD_PLAN §16): a page takes the hue of its sea from its year, running from rose
 * through sand, green and blue to mauve. Written as sRGB because the same colours are drawn into
 * pictures by tools that know nothing newer.
 */

/** Year, hue in degrees, chroma. Between two stops the colour is mixed. */
const HUES: readonly (readonly [Year, number, number])[] = [
  [-3000, 18, 0.052],
  [-900, 45, 0.06],
  [100, 86, 0.085],
  [900, 150, 0.056],
  [1250, 200, 0.045],
  [1580, 236, 0.052],
  [1850, 285, 0.045],
  [2020, 345, 0.055],
];

/**
 * A map full of realms carries their tints, so there the sea keeps to a calmer run of hues: rose,
 * mauve, blue, green, and never yellow, whose pale tints read as cream.
 */
const CALM_HUES: typeof HUES = [
  [-3000, 382, 0.042],
  [-900, 350, 0.038],
  [100, 308, 0.036],
  [900, 264, 0.04],
  [1250, 238, 0.042],
  [1580, 218, 0.038],
  [1850, 178, 0.034],
  [2020, 158, 0.036],
];

function hueAt(year: Year, hues: typeof HUES = HUES): { hue: number; chroma: number } {
  const next = hues.findIndex(([y]) => year <= y);
  const [y1, h1, c1] = hues[next < 0 ? hues.length - 1 : next] ?? [0, 0, 0];
  const [y0, h0, c0] = hues[next < 0 ? hues.length - 1 : Math.max(0, next - 1)] ?? [0, 0, 0];
  const t = y1 === y0 ? 0 : (year - y0) / (y1 - y0);
  return { hue: h0 + (h1 - h0) * t, chroma: c0 + (c1 - c0) * t };
}

function rgb(lightness: number, chroma: number, hue: number): string {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channels = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(255 * Math.min(1, Math.max(0, gamma(v)))));
  return `rgb(${channels.join(" ")})`;
}

const gamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** The sea of a year, and the same hue dark enough to draw with. */
export function seaOf(year: Year): { sea: string; deep: string } {
  const { hue, chroma } = hueAt(year);
  return { sea: rgb(0.9, chroma, hue), deep: rgb(0.62, chroma * 1.5, hue) };
}

/** The same sea a step deeper, for a globe that has to stand out from a page of its own colour. */
export function globeSeaOf(year: Year): string {
  const { hue, chroma } = hueAt(year);
  return rgb(0.838, chroma * 1.22, hue);
}

/** The atlas's sea in a year, very pale under the realms' own tints, and its drawing colour. */
export function atlasSeaOf(year: Year): { sea: string; deep: string } {
  const { hue, chroma } = hueAt(year, CALM_HUES);
  return { sea: rgb(0.945, chroma * 0.5, hue), deep: rgb(0.56, chroma * 1.25, hue) };
}

/** Realms are tinted as old atlases were by hand, in one of four washes: rose, straw, sage, slate. */
const WASHES: readonly (readonly [number, number, number])[] = [
  [0.9, 0.027, 18],
  [0.925, 0.032, 78],
  [0.905, 0.024, 160],
  [0.895, 0.022, 262],
];

/**
 * A realm's wash, among those far enough from the sea's own hue that sand never lies on yellow water.
 * Washes its neighbours have already taken are passed over while there is another.
 */
export function washFor(name: string, seaYear: Year, taken?: ReadonlySet<number>): number {
  const { hue } = hueAt(seaYear);
  const apart = (h: number) => Math.abs(((((h - hue) % 360) + 540) % 360) - 180);
  const free = WASHES.map(([, , h], i) => ({ i, far: apart(h) })).filter((w) => w.far >= 42);
  let seed = 7;
  for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const own = free.map((_, k) => free[(seed + k) % free.length]?.i ?? 0);
  return own.find((i) => !taken?.has(i)) ?? own[0] ?? 0;
}

/** A wash, gathered darker inside the border, and the border itself; `mid` is for a thin stroke on white. */
export function washOf(index: number): { pale: string; rich: string; mid: string; strong: string } {
  const [l, c, h] = WASHES[index] ?? [0.9, 0.027, 18];
  return {
    pale: rgb(l, c, h),
    rich: rgb(l - 0.045, c * 1.4, h),
    mid: rgb(l - 0.17, c * 3.2, h),
    strong: rgb(l - 0.3, c * 2.1, h),
  };
}

/** The wash each of the atlas's eight map tones is drawn in: the four washes, then each a step deeper. */
const TONE_WASHES = [2, 3, 0, 1, 1, 0, 3, 2] as const;

/** A map tone's colours; neighbouring realms never share a tone (see `PolityTonesSchema`). */
export function washOfTone(tone: number): { pale: string; rich: string; strong: string } {
  const [l, c, h] = WASHES[TONE_WASHES[tone] ?? 0] ?? [0.9, 0.027, 18];
  const [low, more] = tone < 4 ? [0, 1] : [0.016, 1.5];
  return {
    pale: rgb(l - low, c * more, h),
    rich: rgb(l - low - 0.045, c * more * 1.4, h),
    strong: rgb(l - 0.3, c * 2.1, h),
  };
}
