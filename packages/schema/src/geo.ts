import { z } from "zod";
import type { WorldRegion } from "./lenses.ts";
import { type Year, yearsBetween } from "./time.ts";

/** `[longitude, latitude]` in WGS84 degrees. */
export const CoordsSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
export type Coords = z.infer<typeof CoordsSchema>;

const COORD_REGION_BOXES: ReadonlyArray<[WorldRegion, (lon: number, lat: number) => boolean]> = [
  ["southeast-asia-oceania", (lon, lat) => lon < -125 && lat < 25],
  ["americas", (lon) => lon < -28],
  ["west-asia-north-africa", (lon, lat) => lon >= -18 && lon <= 36 && lat >= 18 && lat < 36],
  ["west-asia-north-africa", (lon, lat) => lon >= 26 && lon <= 63 && lat >= 12 && lat <= 42],
  ["africa", (lon, lat) => lon >= -20 && lon <= 52 && lat >= -36 && lat < 18],
  ["south-asia", (lon, lat) => lon >= 63 && lon <= 93 && lat >= 5 && lat <= 37],
  ["central-asia-steppe", (lon, lat) => lon >= 45 && lon <= 105 && lat > 37 && lat <= 68],
  ["central-asia-steppe", (lon, lat) => lon > 60 && lon <= 145 && lat > 54],
  ["east-asia", (lon, lat) => lon > 93 && lon <= 150 && lat >= 21 && lat <= 54],
  ["southeast-asia-oceania", (lon, lat) => (lon > 93 && lat < 21) || lon > 150],
];

/** Map WGS84 coordinates onto one of the 8 balanced Atlas world regions. */
export function classifyRegionFromCoords(coords: Coords): WorldRegion {
  const [lon, lat] = coords;
  for (const [region, match] of COORD_REGION_BOXES) {
    if (match(lon, lat)) return region;
  }
  return "europe";
}

type Vec3 = readonly [number, number, number];
const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function toVec(coords: Coords): Vec3 {
  const lon = coords[0] * DEG;
  const lat = coords[1] * DEG;
  const cosLat = Math.cos(lat);
  return [cosLat * Math.cos(lon), cosLat * Math.sin(lon), Math.sin(lat)];
}

function normalizeVec([x, y, z]: Vec3): Vec3 {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function toCoords(v: Vec3): Coords {
  const [x, y, z] = normalizeVec(v);
  const lon = Math.atan2(y, x) * RAD;
  const lat = Math.atan2(z, Math.hypot(x, y)) * RAD;
  return [round3(lon), round3(lat)];
}

function blendVec(a: Vec3, b: Vec3, wA: number, wB: number): Coords {
  return toCoords([a[0] * wA + b[0] * wB, a[1] * wA + b[1] * wB, a[2] * wA + b[2] * wB]);
}

function orthogonalUnit(a: Vec3): Vec3 {
  const ref: Vec3 = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  return normalizeVec([
    a[1] * ref[2] - a[2] * ref[1],
    a[2] * ref[0] - a[0] * ref[2],
    a[0] * ref[1] - a[1] * ref[0],
  ]);
}

function sampleGreatCircle(a: Vec3, b: Vec3, steps: number): Coords[] {
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  const perp = Math.PI - omega < 1e-4 ? orthogonalUnit(a) : undefined;
  const raw: Coords[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    if (omega < 1e-5) {
      raw.push(blendVec(a, b, 1 - t, t));
    } else if (perp) {
      raw.push(blendVec(a, perp, Math.cos(t * Math.PI), Math.sin(t * Math.PI)));
    } else {
      const sinOmega = Math.sin(omega);
      raw.push(
        blendVec(a, b, Math.sin((1 - t) * omega) / sinOmega, Math.sin(t * omega) / sinOmega),
      );
    }
  }
  return raw;
}

function splitAtAntimeridian(prev: Coords, cur: Coords): [Coords, Coords] {
  const exitLon = prev[0] > 0 ? 180 : -180;
  const unwrappedCurLon = cur[0] + (prev[0] > 0 ? 360 : -360);
  const denom = unwrappedCurLon - prev[0];
  const frac = denom === 0 ? 0.5 : (exitLon - prev[0]) / denom;
  const crossLat = round3(prev[1] + frac * (cur[1] - prev[1]));
  return [
    [exitLon, crossLat],
    [-exitLon, crossLat],
  ];
}

/** Generate great-circle coordinates split with exact boundary vertices at `±180°` longitude. */
export function greatCircleSegments(from: Coords, to: Coords, steps = 40): Coords[][] {
  const raw = sampleGreatCircle(toVec(from), toVec(to), steps);
  const segments: Coords[][] = [[]];
  let prev: Coords | undefined;
  for (const cur of raw) {
    const active = segments[segments.length - 1];
    if (prev && active && Math.abs(cur[0] - prev[0]) > 180) {
      const [exitPt, enterPt] = splitAtAntimeridian(prev, cur);
      active.push(exitPt);
      segments.push([enterPt, cur]);
    } else if (active) {
      active.push(cur);
    }
    prev = cur;
  }
  return segments.filter((seg) => seg.length >= 2);
}

/** Compute the spherical midpoint and fitting camera zoom for any arc on the globe. */
export function arcMidpointAndZoom(from: Coords, to: Coords): { coords: Coords; zoom: number } {
  const a = toVec(from);
  const b = toVec(to);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  const mid =
    Math.PI - omega < 1e-4
      ? orthogonalUnit(a)
      : normalizeVec([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  const zoom = omega > 1.8 ? 1.85 : omega > 1.0 ? 2.35 : omega > 0.4 ? 3.2 : 4.3;
  return { coords: toCoords(mid), zoom };
}

export interface CityTimelineInput {
  samples: readonly (readonly [Year, number])[];
  endedYear?: Year | undefined;
}

function interpolatePair(
  s0: readonly [Year, number],
  s1: readonly [Year, number],
  year: Year,
): number | null {
  if (year === s0[0]) return s0[1];
  if (year === s1[0]) return s1[1];
  const totalSpan = yearsBetween(s0[0], s1[0]);
  if (totalSpan > 450) {
    const dist0 = yearsBetween(s0[0], year);
    const dist1 = yearsBetween(year, s1[0]);
    if (Math.min(dist0, dist1) > 60) return null;
    return dist0 <= dist1 ? s0[1] : s1[1];
  }
  const t = yearsBetween(s0[0], year) / totalSpan;
  return Math.round(s0[1] + (s1[1] - s0[1]) * t);
}

function boundaryPopulation(
  first: readonly [Year, number],
  last: readonly [Year, number],
  endedYear: Year | undefined,
  year: Year,
): number | null {
  if (year < first[0]) return yearsBetween(year, first[0]) <= 50 ? first[1] : null;
  if (last[0] >= 1950 && endedYear === undefined) return last[1];
  return yearsBetween(last[0], year) <= 50 ? last[1] : null;
}

/** Bounded linear interpolation of historical city population respecting terminal destruction caps. */
export function interpolateCityPopulation(city: CityTimelineInput, year: Year): number | null {
  if (city.endedYear !== undefined && year > city.endedYear) return null;
  const first = city.samples[0];
  const last = city.samples[city.samples.length - 1];
  if (first === undefined || last === undefined) return null;
  if (year < first[0] || year > last[0]) {
    return boundaryPopulation(first, last, city.endedYear, year);
  }
  const idx = city.samples.findIndex((s, i) => {
    const next = city.samples[i + 1];
    return next !== undefined && year >= s[0] && year <= next[0];
  });
  const s0 = idx >= 0 ? city.samples[idx] : undefined;
  const s1 = idx >= 0 ? city.samples[idx + 1] : undefined;
  return s0 && s1 ? interpolatePair(s0, s1, year) : last[0] === year ? last[1] : null;
}

export const GROUND_GRID_STEP = 0.5;
export const GROUND_TILE_DEG = 30;
export const GROUND_NX = Math.round(360 / GROUND_GRID_STEP); // 720
export const GROUND_NY = Math.round(180 / GROUND_GRID_STEP); // 360
const CELLS_PER_TILE_AXIS = Math.round(GROUND_TILE_DEG / GROUND_GRID_STEP); // 60

/** Great-circle surface distance in kilometers between two WGS84 coordinates. */
export function haversineKm(a: Coords, b: Coords): number {
  const dLat = (b[1] - a[1]) * DEG;
  const dLon = (b[0] - a[0]) * DEG;
  const lat1 = a[1] * DEG;
  const lat2 = b[1] * DEG;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const km = 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.round(km * 10) / 10;
}

/** Map WGS84 coordinates onto the global 0.5-degree stratigraphy cell index. */
export function coordsToCell(coords: Coords): { ix: number; iy: number; cellId: number } {
  const ix = Math.max(0, Math.min(GROUND_NX - 1, Math.floor((coords[0] + 180) / GROUND_GRID_STEP)));
  const iy = Math.max(0, Math.min(GROUND_NY - 1, Math.floor((coords[1] + 90) / GROUND_GRID_STEP)));
  return { ix, iy, cellId: iy * GROUND_NX + ix };
}

/** Return the center WGS84 coordinate of a 0.5-degree stratigraphy cell. */
export function cellToCenterCoords(cellId: number): Coords {
  const iy = Math.floor(cellId / GROUND_NX);
  const ix = cellId % GROUND_NX;
  return [
    round3(-180 + (ix + 0.5) * GROUND_GRID_STEP),
    round3(-90 + (iy + 0.5) * GROUND_GRID_STEP),
  ];
}

/** Map a 0.5-degree stratigraphy cell ID onto its `30° × 30°` static shard key (`tx_ty`). */
export function cellToTileKey(cellId: number): string {
  const iy = Math.floor(cellId / GROUND_NX);
  const ix = cellId % GROUND_NX;
  const tx = Math.floor(ix / CELLS_PER_TILE_AXIS);
  const ty = Math.floor(iy / CELLS_PER_TILE_AXIS);
  return `${tx}_${ty}`;
}

/** Return the exact cell ID followed by neighboring cells ordered by grid distance (wrapping across `±180°`). */
export function neighborCellIds(coords: Coords, radiusSteps = 1): number[] {
  const { ix, iy, cellId } = coordsToCell(coords);
  const offsets: { dx: number; dy: number; dist2: number }[] = [];
  for (let dy = -radiusSteps; dy <= radiusSteps; dy += 1) {
    for (let dx = -radiusSteps; dx <= radiusSteps; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      offsets.push({ dx, dy, dist2: dx * dx + dy * dy });
    }
  }
  offsets.sort((a, b) => a.dist2 - b.dist2);

  const ids = new Set<number>([cellId]);
  for (const { dx, dy } of offsets) {
    const ny = iy + dy;
    if (ny < 0 || ny >= GROUND_NY) continue;
    const nx = (((ix + dx) % GROUND_NX) + GROUND_NX) % GROUND_NX;
    ids.add(ny * GROUND_NX + nx);
  }
  return [...ids];
}
