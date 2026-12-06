import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

/**
 * The installed app's icons, drawn from the Palimpsest mark in the site header
 * (apps/web/src/lib/components/PalimpsestMark.svelte): a globe for the bowl of a P and the
 * vermilion year-needle for its stem, on paper. Run `npm run icons` after changing the mark.
 */

// Light-mode tokens from apps/web/src/app.css; the pipeline may not import the web app.
const PAPER = "#ffffff";
const INK = "#10131a";
const RUBRIC = "#cf3f28";

/**
 * The mark in its own 32-unit box. Strokes are thicker than in the header so they hold at 48px.
 * Its ink sits 1.3 units right of the box's centre, so icons shift it back to sit centred.
 */
function markPaths(ink: string, needle: string): string {
  return `<g fill="none" stroke="${ink}">
    <circle cx="17.5" cy="12" r="8.5" stroke-width="1.7"/>
    <ellipse cx="17.5" cy="12" rx="3.6" ry="8.5" stroke-width="1" opacity="0.45"/>
    <path d="M9 12h17" stroke-width="1" opacity="0.45"/>
  </g>
  <path d="M9 2.5v27" stroke="${needle}" stroke-width="2.4" stroke-linecap="round"/>`;
}

/**
 * `scale` is the share of the square the mark's 32-unit box fills. Maskable icons keep the mark
 * inside the central 80% circle that every launcher shape preserves, so they draw it smaller.
 */
function iconSvg(
  size: number,
  scale: number,
  background: string | null,
  monochrome = false,
): string {
  const box = size * scale;
  const offset = (size - box) / 2;
  const ink = monochrome ? "#000000" : INK;
  const needle = monochrome ? "#000000" : RUBRIC;
  const bg = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${bg}
  <g transform="translate(${offset} ${offset}) scale(${box / 32}) translate(-1.3 0)">${markPaths(ink, needle)}</g>
</svg>`;
}

interface IconSpec {
  file: string;
  svg: string;
}

const ICONS: readonly IconSpec[] = [
  { file: "icon-192.png", svg: iconSvg(192, 0.72, PAPER) },
  { file: "icon-512.png", svg: iconSvg(512, 0.72, PAPER) },
  { file: "maskable-192.png", svg: iconSvg(192, 0.56, PAPER) },
  { file: "maskable-512.png", svg: iconSvg(512, 0.56, PAPER) },
  { file: "monochrome-512.png", svg: iconSvg(512, 0.56, null, true) },
  // iOS draws its own rounded corners and fills transparency with black, so this one is opaque.
  { file: "apple-touch-icon.png", svg: iconSvg(180, 0.66, PAPER) },
];

/** Writes every icon to `{webStatic}/icons/` and returns how many were written. */
export async function buildAppIcons(webStatic: string): Promise<number> {
  const dir = join(webStatic, "icons");
  mkdirSync(dir, { recursive: true });
  for (const icon of ICONS) {
    const png = await sharp(Buffer.from(icon.svg)).png({ compressionLevel: 9 }).toBuffer();
    writeFileSync(join(dir, icon.file), png);
  }
  return ICONS.length;
}
