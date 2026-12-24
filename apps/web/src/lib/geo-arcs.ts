import {
  ARC_KIND_META,
  type ConnectionArc,
  type Coords,
  cityToPlaceSlug,
  classifyRegionFromCoords,
  conflictYears,
  greatCircleSegments,
  type HistoricalBeliefSite,
  type HistoricalCity,
  type HistoricalConflict,
  type HistoricalDiscovery,
  type HistoricalVoice,
  interpolateCityPopulation,
  isYearInSpan,
  type LanguagePoint,
  type MapLens,
  MUSEUM_PROVIDER_LABELS,
  type MuseumArtifact,
  type PostmarkDispatch,
  type StoryBeacon,
  type Year,
} from "@palimpsest/schema";
import { type CargoLeg, nearYears } from "./lens-reading.ts";

function greatCircleGeometry(from: Coords, to: Coords) {
  const segments = greatCircleSegments(from, to);
  return segments.length <= 1
    ? {
        type: "LineString" as const,
        coordinates: segments[0] ?? [from, to],
      }
    : { type: "MultiLineString" as const, coordinates: segments };
}

/**
 * `foreground` names the open story's own connections; every other route is marked quiet and drawn
 * faint behind them. Null when no story is open: then the routes open in `year` are firm and those
 * shortly before or after it are the quiet ones.
 */
export function arcsToGeoJson(
  arcs: ConnectionArc[],
  highlightedId: string | null,
  foreground: ReadonlySet<string> | null = null,
  year: Year | null = null,
) {
  const isQuiet = (arc: ConnectionArc) =>
    foreground === null
      ? year !== null && !isYearInSpan(year, arc.yearSpan)
      : !foreground.has(arc.id);
  return {
    type: "FeatureCollection" as const,
    features: arcs.map((arc) => {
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
          quiet: isQuiet(arc) ? 1 : 0,
        },
        geometry: greatCircleGeometry(arc.from.coords, arc.to.coords),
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
        slug: cityToPlaceSlug(city.name, city.country),
        region: classifyRegionFromCoords(city.coords),
        name: city.name,
        country: city.country,
        pop,
        radius: Math.max(2, Math.min(7, Math.log10(Math.max(1000, pop)) * 1.4 - 3)),
        dossierSlug: city.dossierSlug ?? "",
        entitySlug: city.entitySlug ?? "",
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
    // Only the stories of this stretch of time: a year's map should not carry every other year's.
    features: beacons
      .filter(
        (b) => b.dossierSlug === activeSlug || isYearInSpan(year, b.yearSpan, nearYears(year)),
      )
      .map((b) => {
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
            lensMatch,
            active: b.dossierSlug === activeSlug ? 1 : 0,
            thisYear: b.year === year ? 1 : 0,
            // With a story open, every other story steps back.
            dim: activeSlug !== null && b.dossierSlug !== activeSlug ? 1 : 0,
          },
          geometry: { type: "Point" as const, coordinates: b.coords },
        };
      }),
  };
}

export function postmarksToGeoJson(dispatches: readonly PostmarkDispatch[], year: Year) {
  return {
    type: "FeatureCollection" as const,
    features: dispatches
      .filter((d) => isYearInSpan(year, [d.year, d.year], nearYears(year)))
      .map((d) => ({
        type: "Feature" as const,
        properties: {
          id: d.id,
          sender: d.sender,
          recipient: d.recipient ?? "",
          dateline: d.dateline,
          year: d.year,
          now: d.year === year ? 1 : 0,
          originName: d.origin.name,
          destName: d.destination?.name ?? "",
          incipit: d.incipit,
          volumeTitle: d.volumeTitle,
          dossierSlug: d.dossierSlug ?? "",
        },
        geometry: { type: "Point" as const, coordinates: d.origin.coords },
      })),
  };
}

export function postmarkArcsToGeoJson(dispatches: readonly PostmarkDispatch[], year: Year) {
  const features = [];
  for (const d of dispatches) {
    if (!isYearInSpan(year, [d.year, d.year], nearYears(year)) || !d.destination) continue;
    features.push({
      type: "Feature" as const,
      properties: {
        color: "#7C3AED",
        id: d.id,
        sender: d.sender,
        originName: d.origin.name,
        destName: d.destination.name,
      },
      geometry: greatCircleGeometry(d.origin.coords, d.destination.coords),
    });
  }
  return { type: "FeatureCollection" as const, features };
}

export function groundPinToGeoJson(coords: Coords | null) {
  return {
    type: "FeatureCollection" as const,
    features: coords
      ? [
          {
            type: "Feature" as const,
            properties: {},
            geometry: { type: "Point" as const, coordinates: coords },
          },
        ]
      : [],
  };
}

export function museumArtifactsToGeoJson(
  artifacts: readonly MuseumArtifact[],
  year: Year,
  lens: MapLens,
) {
  if (lens !== "craft" && lens !== "routes") {
    return { type: "FeatureCollection" as const, features: [] };
  }
  return {
    type: "FeatureCollection" as const,
    features: artifacts
      .filter(
        (a) =>
          (lens === "craft" || a.kind === "mint" || a.kind === "hoard") &&
          isYearInSpan(year, a.yearSpan, nearYears(year)),
      )
      .map((a) => ({
        type: "Feature" as const,
        properties: {
          id: a.id,
          providerLabel: MUSEUM_PROVIDER_LABELS[a.provider],
          kind: a.kind,
          title: a.title,
          creatorOrCulture: a.creatorOrCulture,
          dateLabel: a.dateLabel,
          year: a.focalYear,
          now: isYearInSpan(year, a.yearSpan) ? 1 : 0,
          originName: a.origin.name,
          repository: a.repository,
          museumUrl: a.museumUrl,
          thumbUrl: a.media?.url ?? "",
          description: a.description,
          dossierSlug: a.dossierSlug ?? "",
          entitySlug: a.entitySlug ?? "",
        },
        geometry: { type: "Point" as const, coordinates: a.origin.coords },
      })),
  };
}

function catalogDotsToGeoJson<
  T extends {
    id: string;
    slug: string;
    name: string;
    kind: string;
    year: Year;
    yearSpan: [Year, Year];
    coords: Coords;
  },
>(items: readonly T[], year: Year, extra: (item: T) => Record<string, string>) {
  return {
    type: "FeatureCollection" as const,
    features: items
      .filter((item) => isYearInSpan(year, item.yearSpan, nearYears(year)))
      .map((item) => ({
        type: "Feature" as const,
        properties: {
          id: item.id,
          slug: item.slug,
          name: item.name,
          kind: item.kind,
          year: item.year,
          now: isYearInSpan(year, item.yearSpan) ? 1 : 0,
          ...extra(item),
        },
        geometry: { type: "Point" as const, coordinates: item.coords },
      })),
  };
}

export function conflictsToGeoJson(conflicts: readonly HistoricalConflict[], year: Year) {
  const dated = conflicts.map((c) => ({ ...c, yearSpan: conflictYears(c) }));
  return catalogDotsToGeoJson(dated, year, (c) => ({
    belligerents: c.belligerents,
    outcome: c.outcome,
  }));
}

export function beliefsToGeoJson(beliefs: readonly HistoricalBeliefSite[], year: Year) {
  return catalogDotsToGeoJson(beliefs, year, (b) => ({
    tradition: b.tradition,
    legacy: b.legacy,
  }));
}

export function voicesToGeoJson(voices: readonly HistoricalVoice[], year: Year) {
  return catalogDotsToGeoJson(voices, year, (v) => ({
    author: v.author,
    work: v.work,
  }));
}

export function discoveriesToGeoJson(discoveries: readonly HistoricalDiscovery[], year: Year) {
  return catalogDotsToGeoJson(discoveries, year, (d) => ({
    creator: d.creator,
    breakthrough: d.breakthrough,
  }));
}

/** The everyday things on their way in this year, each along the leg of its trail it is on. */
export function cargoToGeoJson(cargo: readonly CargoLeg[]) {
  return {
    type: "FeatureCollection" as const,
    features: cargo.map((c) => ({
      type: "Feature" as const,
      properties: { slug: c.slug, stepIdx: c.stepIdx, label: c.label, line: c.line },
      geometry: greatCircleGeometry(c.from, c.to),
    })),
  };
}

/** A route drawn as far as `share` of its length, for the moment it is being drawn. */
export function drawnRouteToGeoJson(from: Coords, to: Coords, share: number) {
  const segments = greatCircleSegments(from, to, 96);
  let left = Math.max(2, Math.round(segments.flat().length * share));
  const drawn: Coords[][] = [];
  for (const segment of segments) {
    if (left >= 2) drawn.push(segment.slice(0, left));
    left -= segment.length;
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "MultiLineString" as const, coordinates: drawn },
  };
}
