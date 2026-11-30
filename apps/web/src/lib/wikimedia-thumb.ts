// Wikimedia's standard thumbnail widths; other widths are rendered on demand and rate-limited.
const STANDARD_WIDTHS = [330, 500, 960] as const;
const THUMB_URL = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/.+\/thumb\/.+\/)(\d+)px-([^/]+)$/;

/**
 * Turn a Wikimedia thumbnail URL into a `srcset` of smaller standard widths, so a browser
 * downloads only as many pixels as the screen shows. Widths never exceed the stored thumbnail,
 * because Wikimedia errors on thumbnails wider than the original file; any other URL is
 * returned unchanged with no `srcset`.
 */
export function responsiveImage(url: string): { src: string; srcset?: string } {
  const match = THUMB_URL.exec(url);
  if (!match) return { src: url };
  const [, base, storedWidth, fileName] = match;
  const widths = STANDARD_WIDTHS.filter((w) => w <= Number(storedWidth));
  if (widths.length < 2) return { src: url };
  const at = (w: number) => `${base}${w}px-${fileName}`;
  return { src: at(widths[0] ?? 330), srcset: widths.map((w) => `${at(w)} ${w}w`).join(", ") };
}
