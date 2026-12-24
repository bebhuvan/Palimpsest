import type { Coords } from "@palimpsest/schema";
import type { JourneyMark, Palette } from "./types.ts";

/** Rings as flat [lon, lat, lon, lat, ...] lists: Natural Earth, public domain. */
type LandRings = readonly (readonly number[])[];

export const EARTH_KM = 6371;
const RAD = Math.PI / 180;
/** Above this radius in pixels the strait's detailed coast replaces the world outline. */
const DETAIL_RADIUS = 6000;

export interface View {
  centre: Coords;
  /** Globe radius in CSS pixels. */
  radius: number;
  x: number;
  y: number;
}

type Vec = [number, number, number];

const toVec = ([lon, lat]: Coords): Vec => [
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function distanceKm(a: Coords, b: Coords): number {
  return Math.acos(Math.max(-1, Math.min(1, dot(toVec(a), toVec(b))))) * EARTH_KM;
}

/** The point part of the way along the great circle, so the camera flies rather than slides. */
export function between(a: Coords, b: Coords, t: number): Coords {
  const va = toVec(a);
  const vb = toVec(b);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(va, vb))));
  if (angle < 1e-6) return b;
  const ka = Math.sin((1 - t) * angle) / Math.sin(angle);
  const kb = Math.sin(t * angle) / Math.sin(angle);
  const [x, y, z] = [0, 1, 2].map((i) => ka * (va[i] ?? 0) + kb * (vb[i] ?? 0)) as Vec;
  return [Math.atan2(y, x) / RAD, Math.asin(Math.max(-1, Math.min(1, z))) / RAD];
}

/**
 * How far from its origin a wave stands after travelling `km`: it runs out to the far side of the
 * earth, closes there on a point, and comes home.
 * @internal
 */
export function frontAngle(km: number): number {
  const legs = km / (Math.PI * EARTH_KM);
  const leg = Math.floor(legs);
  const part = (legs - leg) * Math.PI;
  return leg % 2 === 0 ? part : Math.PI - part;
}

function projector(view: View) {
  const sinLat = Math.sin(view.centre[1] * RAD);
  const cosLat = Math.cos(view.centre[1] * RAD);
  const { radius, x, y } = view;
  const out = { x: 0, y: 0, near: true };
  /** Points past the horizon are pinned to the limb and marked as not near. */
  return (lon: number, lat: number) => {
    const l = (lon - view.centre[0]) * RAD;
    const p = lat * RAD;
    const cosP = Math.cos(p);
    let px = cosP * Math.sin(l);
    let py = cosLat * Math.sin(p) - sinLat * cosP * Math.cos(l);
    out.near = sinLat * Math.sin(p) + cosLat * cosP * Math.cos(l) >= 0;
    if (!out.near) {
      const n = Math.hypot(px, py) || 1;
      px /= n;
      py /= n;
    }
    out.x = x + px * radius;
    out.y = y - py * radius;
    return out;
  };
}

/** Where on the earth a pixel lies, or null off the disc. */
export function unproject(view: View, px: number, py: number): Coords | null {
  const x = (px - view.x) / view.radius;
  const y = (view.y - py) / view.radius;
  const rho = Math.hypot(x, y);
  if (rho > 1) return null;
  const c = Math.asin(rho);
  const lat0 = view.centre[1] * RAD;
  const lat =
    rho < 1e-9
      ? lat0
      : Math.asin(Math.cos(c) * Math.sin(lat0) + (y * Math.sin(c) * Math.cos(lat0)) / rho);
  const lon = Math.atan2(
    x * Math.sin(c),
    rho * Math.cos(c) * Math.cos(lat0) - y * Math.sin(c) * Math.sin(lat0),
  );
  return [((view.centre[0] + lon / RAD + 540) % 360) - 180, lat / RAD];
}

export interface Land {
  world: LandRings;
  strait: LandRings;
}

let landPromise: Promise<Land> | null = null;

/** The coastlines are their own chunk, asked for once, so the words never wait for them. */
export function loadJourneyLand(): Promise<Land> {
  landPromise ??= Promise.all([import("./land-world.json"), import("./land-strait.json")]).then(
    ([world, strait]) => ({ world: world.default, strait: strait.default }),
  );
  return landPromise;
}

export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  view: View,
  colours: Palette,
  land: Land | null,
) {
  ctx.fillStyle = colours.sea;
  ctx.beginPath();
  ctx.arc(view.x, view.y, view.radius, 0, Math.PI * 2);
  ctx.fill();
  if (!land || colours.land === colours.sea) return;
  const project = projector(view);
  ctx.fillStyle = colours.land;
  ctx.beginPath();
  // Close in on the tropics, Antarctica is only a sliver on the horizon, under the words.
  const cropped = view.radius > ctx.canvas.clientWidth * 0.62;
  for (const ring of view.radius > DETAIL_RADIUS ? land.strait : land.world) {
    if (cropped && (ring[1] ?? 0) < -60) continue;
    traceRing(ctx, ring, project, view);
  }
  ctx.fill();
}

/**
 * One coast, with whatever lies past the horizon left out: where it goes over the edge and comes back,
 * the shape is closed along the limb by the shorter way round.
 */
function traceRing(
  ctx: CanvasRenderingContext2D,
  ring: readonly number[],
  project: ReturnType<typeof projector>,
  view: View,
) {
  const points: { x: number; y: number; near: boolean }[] = [];
  for (let i = 0; i < ring.length; i += 2) {
    points.push({ ...project(ring[i] ?? 0, ring[i + 1] ?? 0) });
  }
  const start = points.findIndex((p) => p.near);
  const first = points[start];
  if (!first) return;
  ctx.moveTo(first.x, first.y);
  let left: number | null = null;
  const angleOf = (p: { x: number; y: number }) => Math.atan2(p.y - view.y, p.x - view.x);
  for (let k = 1; k <= points.length; k += 1) {
    const p = points[(start + k) % points.length] ?? first;
    if (!p.near) {
      left ??= angleOf(p);
      continue;
    }
    if (left !== null) {
      const back = angleOf(p);
      const turn = ((back - left + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      ctx.arc(view.x, view.y, view.radius, left, left + turn, turn < 0);
      left = null;
    }
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

/** The front as a small circle about its origin; only the near side is drawn. */
export function drawFront(
  ctx: CanvasRenderingContext2D,
  view: View,
  origin: Coords,
  km: number,
  colour: string,
) {
  const angle = frontAngle(km);
  const project = projector(view);
  const [lon0, lat0] = [origin[0] * RAD, origin[1] * RAD];
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  let pen = false;
  for (let i = 0; i <= 240; i += 1) {
    const bearing = (i / 240) * Math.PI * 2;
    const lat = Math.asin(
      Math.sin(lat0) * Math.cos(angle) + Math.cos(lat0) * Math.sin(angle) * Math.cos(bearing),
    );
    const lon =
      lon0 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angle) * Math.cos(lat0),
        Math.cos(angle) - Math.sin(lat0) * Math.sin(lat),
      );
    const p = project(lon / RAD, lat / RAD);
    if (p.near && pen) ctx.lineTo(p.x, p.y);
    else if (p.near) ctx.moveTo(p.x, p.y);
    pen = p.near;
  }
  ctx.stroke();
}

const MARK_RADIUS = { dot: 4, open: 4.5, sun: 13 } as const;

export function drawMark(
  ctx: CanvasRenderingContext2D,
  view: View,
  mark: JourneyMark,
  look: { ink: string; accent: string; family: string; alpha: number; focal?: boolean },
) {
  const p = projector(view)(mark.at[0], mark.at[1]);
  if (!p.near) return;
  const kind = mark.kind ?? "dot";
  const r = MARK_RADIUS[kind];
  ctx.globalAlpha = look.alpha;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (kind === "open") {
    ctx.strokeStyle = look.focal ? look.accent : look.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = kind === "sun" || look.focal ? look.accent : look.ink;
    ctx.fill();
  }
  ctx.fillStyle = look.ink;
  ctx.font = `500 13px ${look.family}`;
  ctx.textBaseline = "middle";
  // A name that would run off the picture is set on the other side of its mark.
  const needs = r + 8 + ctx.measureText(mark.name).width;
  const room = ctx.canvas.clientWidth;
  const left = mark.side === "left" ? p.x > needs : p.x + needs > room;
  ctx.textAlign = left ? "right" : "left";
  ctx.fillText(mark.name, p.x + (left ? -1 : 1) * (r + 8), p.y + 0.5);
  ctx.globalAlpha = 1;
}
