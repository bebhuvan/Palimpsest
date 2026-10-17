/**
 * Equirectangular projection and framing for the land backdrop
 * (apps/web/static/map/land-110m.svg): Natural Earth 110m land, public domain,
 * equirectangular lon −180..180 / lat −56..88, viewBox 0 0 1000 400.
 */
export const LAND_VIEWBOX = { width: 1000, height: 400 } as const;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const LAT_TOP = 88;
const LAT_BOTTOM = -56;
/** Frame aspect: width:height is always 5:2 (LAND_VIEWBOX is exactly that). */
const RATIO = LAND_VIEWBOX.width / LAND_VIEWBOX.height;
const MIN_WIDTH = 200;
/** Points stay readable against the backdrop; below this the dots crowd one spot. */
const MIN_PAD = 20;
const PAD_SHARE = 0.12;

export function project(point: { lat: number; lon: number }): { x: number; y: number } {
  // Antarctica is trimmed from the backdrop, so farther south clamps to its bottom edge.
  const lat = Math.min(LAT_TOP, Math.max(LAT_BOTTOM, point.lat));
  return {
    x: ((point.lon + 180) / 360) * LAND_VIEWBOX.width,
    y: ((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * LAND_VIEWBOX.height,
  };
}

/**
 * The viewBox to show: the points' bounding box, padded by 12% of its larger side
 * (minimum 20 units), widened to the exact 5:2 ratio and never below 200×80, then
 * shifted inside the map — shrunk only when it exceeds the whole map.
 */
export function frame(points: readonly { x: number; y: number }[]): Rect {
  if (points.length === 0) {
    return { x: 0, y: 0, width: LAND_VIEWBOX.width, height: LAND_VIEWBOX.height };
  }
  const minX = Math.min(...points.map((p) => p.x));
  const maxX = Math.max(...points.map((p) => p.x));
  const minY = Math.min(...points.map((p) => p.y));
  const maxY = Math.max(...points.map((p) => p.y));
  const pad = Math.max(MIN_PAD, PAD_SHARE * Math.max(maxX - minX, maxY - minY));
  const centreX = (minX + maxX) / 2;
  const centreY = (minY + maxY) / 2;

  // Widening the short side about the centre keeps every point inside the frame.
  const width = Math.max(maxX - minX + 2 * pad, (maxY - minY + 2 * pad) * RATIO, MIN_WIDTH);

  const shownWidth = Math.min(width, LAND_VIEWBOX.width);
  const shownHeight = shownWidth / RATIO;
  return {
    x: Math.min(Math.max(centreX - shownWidth / 2, 0), LAND_VIEWBOX.width - shownWidth),
    y: Math.min(Math.max(centreY - shownHeight / 2, 0), LAND_VIEWBOX.height - shownHeight),
    width: shownWidth,
    height: shownHeight,
  };
}
