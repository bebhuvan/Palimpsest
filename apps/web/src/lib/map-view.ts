import type { Coords } from "@palimpsest/schema";
import { type GeoProjection, geoProjection } from "d3-geo";

/** MapLibre's camera: a 36.87° view, so it stands one and a half screen heights off the ground. */
const CAMERA_HEIGHTS = 1.5;
const TILE_PX = 512;

/** The globe's outline on the screen, in px, for a ground scale of `r` px to the earth's radius. */
export function limbRadius(r: number, h: number): number {
  const up = CAMERA_HEIGHTS * h;
  return r * Math.sqrt(up / (up + 2 * r));
}

const scaleOf = (zoom: number, lat: number) =>
  (TILE_PX * 2 ** zoom) / (2 * Math.PI * Math.cos((lat * Math.PI) / 180));

/** How large the globe stands at a zoom and latitude, in px. */
export const globeRadius = (zoom: number, lat: number, h: number) =>
  limbRadius(scaleOf(zoom, lat), h);

/** Whether a name set in this box lies wholly on the globe, so that none hangs over its edge. */
export function onGlobe(
  box: { x: number; y: number; w: number; h: number },
  rim: { x: number; y: number; r: number },
): boolean {
  return (
    Math.hypot(Math.abs(box.x - rim.x) + box.w / 2, Math.abs(box.y - rim.y) + box.h / 2) < rim.r
  );
}

/** The globe opens a little larger than its frame: on a phone it fills the width and more. */
const OPENING_SHARE = { wide: 0.59, phone: 0.8 };

/** The zoom at which the globe looking at `lat` opens in a pane of this size. */
export function openingZoom(w: number, h: number, lat: number, phone: boolean): number {
  const limb = Math.min(w, h) * (phone ? OPENING_SHARE.phone : OPENING_SHARE.wide);
  const up = CAMERA_HEIGHTS * h;
  // limbRadius, solved for the scale.
  const r = (limb * limb + Math.sqrt(limb ** 4 + (up * limb) ** 2)) / up;
  return Math.log2((2 * Math.PI * r * Math.cos((lat * Math.PI) / 180)) / TILE_PX);
}

/** Where a map stands: what it looks at, and how close. */
export interface Stance {
  center: Coords;
  zoom: number;
}

/** A running map's own stance, so that what is drawn for it can follow it. */
export function stanceOf(m: {
  getCenter(): { lng: number; lat: number };
  getZoom(): number;
}): Stance {
  const { lng, lat } = m.getCenter();
  return { center: [lng, lat], zoom: m.getZoom() };
}

/** MapLibre's globe as a d3 projection: the same view in perspective, for drawing before it starts. */
export function mapLibreGlobe(center: Coords, zoom: number, w: number, h: number): GeoProjection {
  const [lon, lat] = center;
  const r = scaleOf(zoom, lat);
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
