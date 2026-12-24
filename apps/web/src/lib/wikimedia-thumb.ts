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

const ORIGINAL_URL =
  /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[a-z]+)(\/[0-9a-f]\/[0-9a-f]{2}\/([^/?]+\.(?:jpe?g|png)))$/i;

/**
 * A picture at the top of a page: a stored thumbnail as `responsiveImage` gives it; a full-size
 * original as its 960px copy, with the original to fall back on when the file is smaller than that.
 */
export function headImage(url: string): {
  image: { src: string; srcset?: string };
  original?: string;
} {
  const match = ORIGINAL_URL.exec(url);
  if (!match) return { image: responsiveImage(url) };
  const [, host, path, fileName] = match;
  return { image: { src: `${host}/thumb${path}/960px-${fileName}` }, original: url };
}
