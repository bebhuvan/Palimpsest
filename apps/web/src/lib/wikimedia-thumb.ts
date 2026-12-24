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

export interface HeadImage {
  image: { src: string; srcset?: string };
  first?: string;
  original?: string;
}

/**
 * A picture at the top of a page, with a small copy to show first. A full-size original is asked
 * for at the standard widths, and kept to fall back on when the file is smaller than those.
 */
export function headImage(url: string): HeadImage {
  const match = ORIGINAL_URL.exec(url);
  if (!match) {
    const image = responsiveImage(url);
    return image.srcset ? { image, first: image.src } : { image };
  }
  const [, host, path, fileName] = match;
  const at = (w: number) => `${host}/thumb${path}/${w}px-${fileName}`;
  return {
    image: { src: at(500), srcset: `${at(500)} 500w, ${at(960)} 960w` },
    first: at(330),
    original: url,
  };
}
