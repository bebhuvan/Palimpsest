import type { Coords } from "@palimpsest/schema";
import { type GeoProjection, geoProjection } from "d3-geo";

/** MapLibre's camera: a 36.87° view, so it stands one and a half screen heights off the ground. */
const CAMERA_HEIGHTS = 1.5;
const TILE_PX = 512;

/**
 * The opening zoom on a desktop (§13.7): as large a globe as the pane allows, up to the board's
 * 552px. Measured: at zoom 2.05 the globe's radius is about 275px.
 */
export function openingZoom(w: number, h: number): number {
  const r = Math.max(150, Math.min(276, w / 2 - 40, h / 2 - 72));
  return 2.05 + Math.log2(r / 275);
}

/** A whole-globe view (zoom under 3) shrunk until the globe fits the pane; a close-up is left alone. */
export function fittedZoom(zoom: number, w: number, h: number): number {
  if (zoom >= 3) return zoom;
  return Math.min(zoom, 2.05 + Math.log2(Math.max(120, Math.min(w / 2 - 24, h / 2 - 56)) / 275));
}

/** Where a map stands: what it looks at, how close, and how far its foot's padding lifts that point, in px. */
export interface Stance {
  center: Coords;
  zoom: number;
  lift: number;
}

/** A running map's own stance, so that what is drawn for it can follow it. */
export function stanceOf(m: {
  getCenter(): { lng: number; lat: number };
  getZoom(): number;
  getPadding(): { top?: number; bottom?: number };
}): Stance {
  const { lng, lat } = m.getCenter();
  const { top = 0, bottom = 0 } = m.getPadding();
  return { center: [lng, lat], zoom: m.getZoom(), lift: (bottom - top) / 2 };
}

/** MapLibre's globe as a d3 projection: the same view in perspective, for drawing before it starts. */
export function mapLibreGlobe(center: Coords, zoom: number, w: number, h: number): GeoProjection {
  const [lon, lat] = center;
  const r = (TILE_PX * 2 ** zoom) / (2 * Math.PI * Math.cos((lat * Math.PI) / 180));
  const eye = (r + h * CAMERA_HEIGHTS) / r;
  return geoProjection((x, y) => {
    const k = (eye - 1) / (eye - Math.cos(x) * Math.cos(y));
    return [k * Math.cos(y) * Math.sin(x), k * Math.sin(y)];
  })
    .rotate([-lon, -lat])
    .clipAngle((Math.acos(1 / eye) * 180) / Math.PI - 0.01)
    .precision(0.3)
    .scale(r)
    .translate([w / 2, h / 2]);
}
