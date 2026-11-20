import {
  type ConnectionArc,
  type Coords,
  HISTORY_END,
  HISTORY_START,
  type HistoricalCity,
  type LanguagePoint,
  type StoryBeacon,
  type Year,
  YearSchema,
} from "@atlas/schema";

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function toVec(coords: Coords): [number, number, number] {
  const lon = coords[0] * DEG;
  const lat = coords[1] * DEG;
  const cosLat = Math.cos(lat);
  return [cosLat * Math.cos(lon), cosLat * Math.sin(lon), Math.sin(lat)];
}

function toCoords([x, y, z]: [number, number, number]): Coords {
  const lon = Math.atan2(y, x) * RAD;
  const lat = Math.atan2(z, Math.hypot(x, y)) * RAD;
  return [Math.round(lon * 1000) / 1000, Math.round(lat * 1000) / 1000];
}

/** Generate great-circle coordinates split cleanly at the antimeridian so both Globe & 2D stay crisp. */
function greatCircleSegments(from: Coords, to: Coords, steps = 36): Coords[][] {
  const a = toVec(from);
  const b = toVec(to);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);

  const raw: Coords[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    if (omega < 0.0001) {
      raw.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
      continue;
    }
    const sinOmega = Math.sin(omega);
    const wA = Math.sin((1 - t) * omega) / sinOmega;
    const wB = Math.sin(t * omega) / sinOmega;
    raw.push(toCoords([a[0] * wA + b[0] * wB, a[1] * wA + b[1] * wB, a[2] * wA + b[2] * wB]));
  }

  const segments: Coords[][] = [[]];
  for (let i = 0; i < raw.length; i += 1) {
    const cur = raw[i];
    if (cur === undefined) continue;
    const active = segments[segments.length - 1];
    const prev = i > 0 ? raw[i - 1] : undefined;
    if (prev !== undefined && Math.abs(cur[0] - prev[0]) > 180) {
      segments.push([cur]);
    } else if (active !== undefined) {
      active.push(cur);
    }
  }
  return segments.filter((seg) => seg.length >= 2);
}

export function arcsToGeoJson(arcs: ConnectionArc[], highlightedId: string | null) {
  return {
    type: "FeatureCollection" as const,
    features: arcs.map((arc) => {
      const segments = greatCircleSegments(arc.from.coords, arc.to.coords);
      return {
        type: "Feature" as const,
        properties: {
          id: arc.id,
          kind: arc.kind,
          lens: arc.lens,
          label: arc.label,
          summary: arc.summary,
          fromName: arc.from.name,
          toName: arc.to.name,
          dossierSlug: arc.dossierSlug ?? "",
          highlighted: arc.id === highlightedId ? 1 : 0,
        },
        geometry:
          segments.length <= 1
            ? {
                type: "LineString" as const,
                coordinates: segments[0] ?? [arc.from.coords, arc.to.coords],
              }
            : { type: "MultiLineString" as const, coordinates: segments },
      };
    }),
  };
}

export function arcEndpointsToGeoJson(arcs: ConnectionArc[]) {
  const seen = new Map<string, { name: string; coords: Coords; kind: string }>();
  for (const arc of arcs) {
    seen.set(`${arc.from.name}`, { name: arc.from.name, coords: arc.from.coords, kind: arc.kind });
    seen.set(`${arc.to.name}`, { name: arc.to.name, coords: arc.to.coords, kind: arc.kind });
  }
  return {
    type: "FeatureCollection" as const,
    features: [...seen.values()].map((pt) => ({
      type: "Feature" as const,
      properties: { name: pt.name, kind: pt.kind },
      geometry: { type: "Point" as const, coordinates: pt.coords },
    })),
  };
}

function interpolateCityPopulation(city: HistoricalCity, year: Year): number | null {
  const first = city.samples[0];
  const last = city.samples[city.samples.length - 1];
  if (first === undefined || last === undefined) return null;
  const maxGap = year < 1500 ? 180 : 90;
  if (year < first[0] - maxGap || year > last[0] + maxGap) return null;

  let nearest = first;
  let bestDist = Math.abs(first[0] - year);
  for (const sample of city.samples) {
    const dist = Math.abs(sample[0] - year);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = sample;
    }
  }
  return bestDist <= maxGap ? nearest[1] : null;
}

export function citiesToGeoJson(cities: HistoricalCity[], year: Year) {
  const features = [];
  for (const city of cities) {
    const pop = interpolateCityPopulation(city, year);
    if (pop === null) continue;
    features.push({
      type: "Feature" as const,
      properties: {
        name: city.name,
        country: city.country,
        pop,
        radius: Math.max(3, Math.min(13, Math.log10(Math.max(1000, pop)) * 2.2 - 3.8)),
      },
      geometry: { type: "Point" as const, coordinates: city.coords },
    });
  }
  return { type: "FeatureCollection" as const, features };
}

export function peoplesToGeoJson(languages: LanguagePoint[], year: Year) {
  return {
    type: "FeatureCollection" as const,
    features: languages
      .filter((l) => l.extinctYear === undefined || year <= l.extinctYear + 50)
      .map((l) => ({
        type: "Feature" as const,
        properties: { name: l.name, family: l.family, macroarea: l.macroarea },
        geometry: { type: "Point" as const, coordinates: l.coords },
      })),
  };
}

export function beaconsToGeoJson(beacons: StoryBeacon[], year: Year, activeSlug: string | null) {
  return {
    type: "FeatureCollection" as const,
    features: beacons.map((b) => {
      const inSpan = year >= b.yearSpan[0] - 80 && year <= b.yearSpan[1] + 80;
      return {
        type: "Feature" as const,
        properties: {
          id: b.id,
          title: b.title,
          placeLabel: b.placeLabel,
          hook: b.hook,
          year: b.year,
          lens: b.lens,
          dossierSlug: b.dossierSlug,
          inSpan: inSpan ? 1 : 0,
          active: b.dossierSlug === activeSlug ? 1 : 0,
        },
        geometry: { type: "Point" as const, coordinates: b.coords },
      };
    }),
  };
}

export const SLIDER_MAX = HISTORY_END - HISTORY_START - 1;

export function yearToSliderIndex(year: Year): number {
  return year < 0 ? year - HISTORY_START : year - HISTORY_START - 1;
}

export function sliderIndexToYear(idx: number): Year {
  const raw = HISTORY_START + Math.round(idx);
  return YearSchema.parse(raw >= 0 ? raw + 1 : raw);
}
