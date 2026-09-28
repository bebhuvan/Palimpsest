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
