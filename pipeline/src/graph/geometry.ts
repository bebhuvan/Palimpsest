import type { CountryGeometry, Position } from "../sources";

/**
 * One polygon part with its bounding box. Preparing a geometry once turns every later point
 * test into a cheap box rejection before the ray casting.
 */
export interface PreparedPart {
  exterior: readonly Position[];
  holes: readonly (readonly Position[])[];
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

/** Ray casting compares raw longitudes, so a query near ±180 is also tested one turn either side. */
const LONGITUDE_CANDIDATE_OFFSETS = [0, 360, -360] as const;

function polygonsOf(geometry: CountryGeometry): readonly Position[][][] {
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}

function shiftAcrossAntimeridian(ring: readonly Position[]): Position[] {
  return ring.map(([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat]);
}

function bounds(rings: readonly (readonly Position[])[]): {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
} {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return { minLon, maxLon, minLat, maxLat };
}

function preparePart(rings: readonly Position[][]): PreparedPart | undefined {
  const [exterior, ...rawHoles] = rings;
  if (exterior === undefined) return undefined;
  const rawBounds = bounds(rings);
  // A ring crossing the antimeridian carries a false jump from +180 to -180, which ray
  // casting reads as an edge across the whole map. Shift its western longitudes east by a
  // full turn to make the ring continuous, and shift queries the same way when testing.
  if (rawBounds.maxLon - rawBounds.minLon <= 180) {
    return { exterior, holes: rawHoles, ...rawBounds };
  }
  const shiftedExterior = shiftAcrossAntimeridian(exterior);
  const shiftedHoles = rawHoles.map(shiftAcrossAntimeridian);
  return {
    exterior: shiftedExterior,
    holes: shiftedHoles,
    ...bounds([shiftedExterior, ...shiftedHoles]),
  };
}

/** Prepare a GeoJSON Polygon or MultiPolygon into parts ready for repeated point tests. */
export function prepareGeometry(geometry: CountryGeometry): PreparedPart[] {
  const parts: PreparedPart[] = [];
  for (const polygon of polygonsOf(geometry)) {
    const part = preparePart(polygon);
    if (part !== undefined) parts.push(part);
  }
  return parts;
}

/** Ray casting; `previous` starts at the closing point so every edge is visited once. */
function pointInRing(lon: number, lat: number, ring: readonly Position[]): boolean {
  const last = ring[ring.length - 1];
  if (last === undefined) return false;
  let previousLon = last[0];
  let previousLat = last[1];
  let inside = false;
  for (const [currentLon, currentLat] of ring) {
    const crossesLatitude = previousLat > lat !== currentLat > lat;
    if (
      crossesLatitude &&
      lon <
        ((currentLon - previousLon) * (lat - previousLat)) / (currentLat - previousLat) +
          previousLon
    ) {
      inside = !inside;
    }
    previousLon = currentLon;
    previousLat = currentLat;
  }
  return inside;
}

/** True when (lat, lon) lies inside the part and outside every hole. */
export function partContains(part: PreparedPart, lat: number, lon: number): boolean {
  if (lat < part.minLat || lat > part.maxLat) return false;
  for (const offset of LONGITUDE_CANDIDATE_OFFSETS) {
    const candidateLon = lon + offset;
    if (candidateLon < part.minLon || candidateLon > part.maxLon) continue;
    if (!pointInRing(candidateLon, lat, part.exterior)) continue;
    if (part.holes.some((hole) => pointInRing(candidateLon, lat, hole))) continue;
    return true;
  }
  return false;
}

/** Mean Earth radius (IUGG), used to turn great-circle angles into kilometres. */
const EARTH_RADIUS_KM = 6371.0088;

export const KM_PER_DEGREE = (Math.PI / 180) * EARTH_RADIUS_KM;

type Vector = readonly [number, number, number];

function toVector(lat: number, lon: number): Vector {
  const phi = (lat * Math.PI) / 180;
  const lambda = (lon * Math.PI) / 180;
  return [Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi)];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function scale(vector: Vector, factor: number): Vector {
  return [vector[0] * factor, vector[1] * factor, vector[2] * factor];
}

function subtract(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function length(vector: Vector): number {
  return Math.sqrt(dot(vector, vector));
}

function angleBetween(a: Vector, b: Vector): number {
  return Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
}

/** Great-circle distance from a point to the nearest point of the arc ab, in kilometres. */
function distanceToArcKm(point: Vector, a: Vector, b: Vector): number {
  const endpointKm = Math.min(angleBetween(point, a), angleBetween(point, b)) * EARTH_RADIUS_KM;
  const pole = cross(a, b);
  const poleLength = length(pole);
  // Antipodal or coincident endpoints make the great circle undefined; use the endpoints.
  if (poleLength < 1e-12) return endpointKm;
  const unitPole = scale(pole, 1 / poleLength);
  const closest = subtract(point, scale(unitPole, dot(point, unitPole)));
  const closestLength = length(closest);
  // A point at the circle's pole is 90° from every point of the arc; the endpoints say so.
  if (closestLength < 1e-12) return endpointKm;
  const onCircle = scale(closest, 1 / closestLength);
  // The foot of the perpendicular lies on the arc when it turns the same way from a to b.
  const withinArc =
    dot(cross(a, onCircle), unitPole) >= -1e-12 && dot(cross(onCircle, b), unitPole) >= -1e-12;
  return withinArc ? angleBetween(point, onCircle) * EARTH_RADIUS_KM : endpointKm;
}

function distanceToRingKm(point: Vector, ring: readonly Position[]): number {
  const last = ring[ring.length - 1];
  if (last === undefined) return Infinity;
  let best = Infinity;
  let previousLon = last[0];
  let previousLat = last[1];
  for (const [currentLon, currentLat] of ring) {
    const a = toVector(previousLat, previousLon);
    const b = toVector(currentLat, currentLon);
    best = Math.min(best, distanceToArcKm(point, a, b));
    previousLon = currentLon;
    previousLat = currentLat;
  }
  return best;
}

/** Great-circle distance from a point to a part's nearest border, in kilometres. */
export function distanceToPartKm(part: PreparedPart, lat: number, lon: number): number {
  const point = toVector(lat, lon);
  let best = Infinity;
  for (const ring of [part.exterior, ...part.holes]) {
    best = Math.min(best, distanceToRingKm(point, ring));
  }
  return best;
}
