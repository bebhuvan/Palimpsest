import {
  ARC_KIND_META,
  type ConnectionArc,
  type Coords,
  greatCircleSegments,
  type HistoricalCity,
  interpolateCityPopulation,
  isYearInSpan,
  type LanguagePoint,
  type MapLens,
  type StoryBeacon,
  type Year,
} from "@atlas/schema";

export function arcsToGeoJson(arcs: ConnectionArc[], highlightedId: string | null) {
  return {
    type: "FeatureCollection" as const,
    features: arcs.map((arc) => {
      const segments = greatCircleSegments(arc.from.coords, arc.to.coords);
      const meta = ARC_KIND_META[arc.kind];
      return {
        type: "Feature" as const,
        properties: {
          id: arc.id,
          kind: arc.kind,
          kindLabel: meta.label,
          color: meta.color,
          dashed: meta.dashed ? 1 : 0,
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
  const seen = new Map<string, { name: string; coords: Coords; color: string }>();
  for (const arc of arcs) {
    const color = ARC_KIND_META[arc.kind].color;
    seen.set(`${arc.from.coords[0].toFixed(3)},${arc.from.coords[1].toFixed(3)}`, {
      name: arc.from.name,
      coords: arc.from.coords,
      color,
    });
    seen.set(`${arc.to.coords[0].toFixed(3)},${arc.to.coords[1].toFixed(3)}`, {
      name: arc.to.name,
      coords: arc.to.coords,
      color,
    });
  }
  return {
    type: "FeatureCollection" as const,
    features: [...seen.values()].map((pt) => ({
      type: "Feature" as const,
      properties: { name: pt.name, color: pt.color },
      geometry: { type: "Point" as const, coordinates: pt.coords },
    })),
  };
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
      .filter(
        (l) =>
          (l.activeFrom === undefined || year >= l.activeFrom) &&
          (l.activeTo === undefined || year <= l.activeTo),
      )
      .map((l) => ({
        type: "Feature" as const,
        properties: {
          id: l.id,
          name: l.name,
          family: l.family,
          macroarea: l.macroarea,
          homeland: l.isFamilyHomeland ? 1 : 0,
        },
        geometry: { type: "Point" as const, coordinates: l.coords },
      })),
  };
}

export function beaconsToGeoJson(
  beacons: StoryBeacon[],
  year: Year,
  lens: MapLens,
  activeSlug: string | null,
) {
  return {
    type: "FeatureCollection" as const,
    features: beacons.map((b) => {
      const inSpan = isYearInSpan(year, b.yearSpan, 80);
      const lensMatch = b.lenses.includes(lens) ? 1 : 0;
      return {
        type: "Feature" as const,
        properties: {
          id: b.id,
          title: b.title,
          placeLabel: b.placeLabel,
          hook: b.hook,
          year: b.year,
          dossierSlug: b.dossierSlug,
          inSpan: inSpan ? 1 : 0,
          lensMatch,
          active: b.dossierSlug === activeSlug ? 1 : 0,
        },
        geometry: { type: "Point" as const, coordinates: b.coords },
      };
    }),
  };
}
