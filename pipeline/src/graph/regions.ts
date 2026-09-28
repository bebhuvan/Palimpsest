import type { Region } from "@palimpsest/contracts";
import type { CountryGeometry, NaturalEarthCountry, Position } from "../sources";

/** Mean Earth radius (IUGG), used to turn great-circle angles into kilometres. */
const EARTH_RADIUS_KM = 6371.0088;

/** A point in no polygon is tagged with the nearest country only within this distance. */
const SEA_FALLBACK_KM = 300;

const KM_PER_DEGREE = (Math.PI / 180) * EARTH_RADIUS_KM;

/** Ray casting compares raw longitudes, so a query near ±180 is also tested one turn either side. */
const LONGITUDE_CANDIDATE_OFFSETS = [0, 360, -360] as const;

/** The 60°E meridian and its antipode at 120°W divide Europe from the steppe in Russia. */
const RUSSIA_SPLIT_LON = 60;

/**
 * Every UN subregion in the pinned Natural Earth file, mapped to a fairness region.
 * Antarctica and the open ocean are deliberately regionless. `undefined` entries are
 * present so the exhaustiveness test fails on a name the file adds later.
 */
export const SUBREGION_REGION: Readonly<Record<string, Region | undefined>> = {
  Antarctica: undefined,
  "Australia and New Zealand": "southeast-asia-oceania",
  Caribbean: "americas",
  "Central America": "americas",
  "Central Asia": "central-asia-steppe",
  "Eastern Africa": "sub-saharan-africa",
  "Eastern Asia": "east-asia",
  "Eastern Europe": "europe",
  Melanesia: "southeast-asia-oceania",
  Micronesia: "southeast-asia-oceania",
  "Middle Africa": "sub-saharan-africa",
  "Northern Africa": "west-asia-north-africa",
  "Northern America": "americas",
  "Northern Europe": "europe",
  Polynesia: "southeast-asia-oceania",
  "Seven seas (open ocean)": undefined,
  "South America": "americas",
  "South-Eastern Asia": "southeast-asia-oceania",
  "Southern Africa": "sub-saharan-africa",
  "Southern Asia": "south-asia",
  "Southern Europe": "europe",
  "Western Africa": "sub-saharan-africa",
  "Western Asia": "west-asia-north-africa",
  "Western Europe": "europe",
};

/**
 * Historian's overrides. The UN subregions group places by modern administrative
 * continent, which misfiles several histories:
 * - IRN: Persia belongs with West Asia, not the UN's Southern Asia.
 * - AFG, MNG: the steppe belt runs through Afghanistan and Mongolia.
 * - SDN: Nubia and Kush are African history, not a Middle-East appendix.
 * - MDV: the Maldives sit in the South Asian sphere.
 * Russia and the USA are split by position instead: see `COUNTRY_SPLITS`.
 */
const ADM0_OVERRIDES: Readonly<Record<string, Region>> = {
  IRN: "west-asia-north-africa",
  AFG: "central-asia-steppe",
  MNG: "central-asia-steppe",
  SDN: "sub-saharan-africa",
  MDV: "south-asia",
};

interface PreparedPart {
  exterior: readonly Position[];
  holes: readonly (readonly Position[])[];
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

interface PreparedCountry {
  adm0: string;
  subregion: string;
  parts: readonly PreparedPart[];
}

export interface RegionLocator {
  /** The fairness region a coordinate falls in, or undefined for the open ocean/poles. */
  regionOf(lat: number, lon: number): Region | undefined;
}

type Vector = readonly [number, number, number];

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

function prepareCountry(country: NaturalEarthCountry): PreparedCountry {
  const parts: PreparedPart[] = [];
  for (const polygon of polygonsOf(country.geometry)) {
    const part = preparePart(polygon);
    if (part !== undefined) parts.push(part);
  }
  return { adm0: country.adm0, subregion: country.subregion, parts };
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

function partContains(part: PreparedPart, lat: number, lon: number): boolean {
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

function distanceToPartKm(part: PreparedPart, lat: number, lon: number): number {
  const point = toVector(lat, lon);
  let best = Infinity;
  for (const ring of [part.exterior, ...part.holes]) {
    best = Math.min(best, distanceToRingKm(point, ring));
  }
  return best;
}

function normaliseLongitude(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/** East of 60°E includes longitudes past the antimeridian, where the meridian's antipode sits. */
function isEastOfRussiaSplit(lon: number): boolean {
  return normaliseLongitude(lon - RUSSIA_SPLIT_LON) > 0;
}

/**
 * Countries whose one polygon spans two histories, split by position:
 * - RUS: Europe west of 60°E, the steppe east of it.
 * - USA: Hawaii (south of 29°N, west of 150°W) is Polynesian history, not the Americas';
 *   Alaska's Aleutians lie north of 51°N, so the box cannot catch them.
 */
const COUNTRY_SPLITS: Readonly<Record<string, (lat: number, lon: number) => Region | undefined>> = {
  RUS: (_lat, lon) => (isEastOfRussiaSplit(lon) ? "central-asia-steppe" : "europe"),
  USA: (lat, lon) =>
    lat < 29 && normaliseLongitude(lon) < -150 ? "southeast-asia-oceania" : undefined,
};

function regionFor(adm0: string, subregion: string, lat: number, lon: number): Region | undefined {
  const split = COUNTRY_SPLITS[adm0]?.(lat, lon);
  if (split !== undefined) return split;
  const override = ADM0_OVERRIDES[adm0];
  if (override !== undefined) return override;
  if (!Object.hasOwn(SUBREGION_REGION, subregion)) {
    throw new Error(`no fairness region for Natural Earth subregion "${subregion}"`);
  }
  return SUBREGION_REGION[subregion];
}

function findContainingCountry(
  countries: readonly PreparedCountry[],
  lat: number,
  lon: number,
): PreparedCountry | undefined {
  for (const country of countries) {
    for (const part of country.parts) {
      if (partContains(part, lat, lon)) return country;
    }
  }
  return undefined;
}

function findNearestCountry(
  countries: readonly PreparedCountry[],
  lat: number,
  lon: number,
): { country: PreparedCountry; distanceKm: number } | undefined {
  let nearest: { country: PreparedCountry; distanceKm: number } | undefined;
  for (const country of countries) {
    for (const part of country.parts) {
      // Great-circle distance is never less than the latitude gap, so a part whose latitude
      // band is out of fallback range cannot be the answer and skips the edge-by-edge scan.
      const latGapKm = Math.max(part.minLat - lat, lat - part.maxLat, 0) * KM_PER_DEGREE;
      if (latGapKm > SEA_FALLBACK_KM) continue;
      const distanceKm = distanceToPartKm(part, lat, lon);
      if (nearest === undefined || distanceKm < nearest.distanceKm) {
        nearest = { country, distanceKm };
      }
    }
  }
  return nearest;
}

/**
 * Build a coordinate tagger from the pinned Natural Earth countries: a point inside a
 * country takes that country's region, and a point at sea takes the region of the nearest
 * coast within 300 km. The country set is prepared once, so repeated tagging is cheap.
 */
export function createRegionLocator(countries: readonly NaturalEarthCountry[]): RegionLocator {
  const prepared = countries.map(prepareCountry);

  function regionOf(lat: number, lon: number): Region | undefined {
    const containing = findContainingCountry(prepared, lat, lon);
    if (containing !== undefined) {
      return regionFor(containing.adm0, containing.subregion, lat, lon);
    }
    const nearest = findNearestCountry(prepared, lat, lon);
    if (nearest === undefined || nearest.distanceKm > SEA_FALLBACK_KM) {
      return undefined;
    }
    return regionFor(nearest.country.adm0, nearest.country.subregion, lat, lon);
  }

  return { regionOf };
}
