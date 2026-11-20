<script lang="ts">
import {
  type ArchivesIndex,
  type AtlasIndex,
  type ConnectionArc,
  type Coords,
  type Dossier,
  eraTileIdForYear,
  formatYear,
  formatYearSpan,
  type HistoricalCity,
  isYearInSpan,
  LENS_META,
  type LanguagePoint,
  type MapLens,
  type OriginTrail,
  type StoryBeacon,
  type Year,
} from "@atlas/schema";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { onMount } from "svelte";
import { resolveTilePmtilesUrl } from "#lib/api.ts";
import {
  arcEndpointsToGeoJson,
  arcsToGeoJson,
  beaconsToGeoJson,
  citiesToGeoJson,
  groundPinToGeoJson,
  museumArtifactsToGeoJson,
  peoplesToGeoJson,
  postmarkArcsToGeoJson,
  postmarksToGeoJson,
} from "#lib/geo-arcs.ts";
import { loadGroundManifest, loadPolitiesIndex, normalizeLngLat } from "#lib/runtime-client.ts";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples: LanguagePoint[];
  archives?: ArchivesIndex | null | undefined;
  year: Year;
  lens: MapLens;
  visible?: boolean;
  activeDossier: Dossier | null;
  activeTrail: OriginTrail | null;
  trailStopIdx: number;
  highlightedArcId: string | null;
  flyTarget: { coords: Coords; zoom: number; nonce: number } | null;
  groundPin: Coords | null;
  drillMode: boolean;
  onToggleDrillMode: () => void;
  onDrillGround: (coords: Coords) => void;
  onSelectDossier: (slug: string, jumpYear?: Year) => void;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

type InspectionCard =
  | {
      kind: "polity";
      coords: Coords;
      name: string;
      span: string;
      wikidata: string;
      nearbyBeacons: StoryBeacon[];
    }
  | { kind: "city"; coords: Coords; city: HistoricalCity; currentPop: number }
  | {
      kind: "language";
      coords: Coords;
      name: string;
      family: string;
      macroarea: string;
      homeland: boolean;
    }
  | {
      kind: "arc";
      coords: Coords;
      label: string;
      route: string;
      summary: string;
      kindLabel: string;
      dossierSlug: string;
    }
  | {
      kind: "artifact";
      coords: Coords;
      name: string;
      providerLabel: string;
      artifactKind: string;
      creatorOrCulture: string;
      dateLabel: string;
      year: number;
      originName: string;
      repository: string;
      museumUrl: string;
      thumbUrl: string;
      description: string;
      dossierSlug: string;
      entitySlug: string;
    }
  | {
      kind: "postmark";
      coords: Coords;
      name: string;
      dateline: string;
      year: number;
      volumeTitle: string;
      incipit: string;
      dossierSlug: string;
    };

const {
  index,
  cities,
  peoples,
  archives = null,
  year,
  lens,
  visible = true,
  activeDossier,
  activeTrail,
  trailStopIdx,
  highlightedArcId,
  flyTarget,
  groundPin,
  drillMode,
  onToggleDrillMode,
  onDrillGround,
  onSelectDossier,
  onPeekEntity,
}: Props = $props();

let containerEl: HTMLDivElement | undefined = $state();
let wrapEl: HTMLDivElement | undefined = $state();
let map: MapLibreMap | null = $state(null);
let mapReady = $state(false);
let projection = $state<"globe" | "mercator">("globe");
let loadedEraId = $state<string | null>(null);
let hoverTip = $state<{ x: number; y: number; title: string; detail: string } | null>(null);
let inspectionCard = $state<InspectionCard | null>(null);
let rafSyncId = 0;

const visibleArcs = $derived.by((): ConnectionArc[] => {
  if (activeTrail !== null) {
    return activeTrail.stops.flatMap((stop) => (stop.arcToNext ? [stop.arcToNext] : []));
  }
  const merged = new Map<string, ConnectionArc>();
  for (const arc of activeDossier?.connections ?? []) merged.set(arc.id, arc);
  for (const arc of index.globalArcs) {
    if (isYearInSpan(year, arc.yearSpan, 60)) merged.set(arc.id, arc);
  }
  const dossierIds = new Set((activeDossier?.connections ?? []).map((c) => c.id));
  return [...merged.values()].filter((arc) =>
    lens === "peoples" ? dossierIds.has(arc.id) : arc.lenses.includes(lens),
  );
});

const effectiveHighlightedArcId = $derived.by(() => {
  if (highlightedArcId) return highlightedArcId;
  if (activeTrail) {
    return (
      activeTrail.stops[trailStopIdx]?.arcToNext?.id ??
      activeTrail.stops[Math.max(0, trailStopIdx - 1)]?.arcToNext?.id ??
      null
    );
  }
  return null;
});

function eraTileFor(y: Year) {
  const id = eraTileIdForYear(y);
  return index.tiles.eras.find((e) => e.id === id) ?? index.tiles.eras[0];
}

function buildPolityFilter(targetYear: Year) {
  return [
    "all",
    ["<=", ["get", "fromYear"], targetYear],
    [">=", ["get", "toYear"], targetYear],
    ["!=", ["index-of", "(", ["get", "name"]], 0],
  ] as never;
}

function buildDetailFilter(targetYear: Year) {
  return [
    "all",
    ["<=", ["get", "fromYear"], targetYear],
    [">=", ["get", "toYear"], targetYear],
  ] as never;
}

function syncDataToMap() {
  if (!map || !mapReady) return;
  const activeEra = eraTileFor(year);
  if (activeEra && loadedEraId !== activeEra.id) {
    const src = map.getSource("polities-src") as { setUrl?: (u: string) => void } | undefined;
    if (src?.setUrl) {
      src.setUrl(resolveTilePmtilesUrl(activeEra.file, window.location.origin));
      loadedEraId = activeEra.id;
    }
  }

  const polityFilter = buildPolityFilter(year);
  if (map.getLayer("polities-fill")) map.setFilter("polities-fill", polityFilter);
  if (map.getLayer("polities-line")) map.setFilter("polities-line", polityFilter);

  if (map.getLayer("detail-lines")) {
    map.setFilter("detail-lines", buildDetailFilter(year));
    map.setLayoutProperty("detail-lines", "visibility", LENS_META[lens].showDetail ? "visible" : "none");
  }

  (map.getSource("cities-src") as GeoJSONSource | undefined)?.setData(citiesToGeoJson(cities, year));
  (map.getSource("peoples-src") as GeoJSONSource | undefined)?.setData(peoplesToGeoJson(peoples, year));
  (map.getSource("arcs-src") as GeoJSONSource | undefined)?.setData(
    arcsToGeoJson(visibleArcs, effectiveHighlightedArcId),
  );
  (map.getSource("arc-endpoints-src") as GeoJSONSource | undefined)?.setData(
    arcEndpointsToGeoJson(visibleArcs),
  );
  (map.getSource("beacons-src") as GeoJSONSource | undefined)?.setData(
    beaconsToGeoJson(index.beacons, year, lens, activeDossier?.slug ?? null),
  );
  (map.getSource("ground-pin-src") as GeoJSONSource | undefined)?.setData(
    groundPinToGeoJson(groundPin),
  );

  const dispatches = archives?.postmarkDispatches ?? [];
  const museumWorks = archives?.museumArtifacts ?? [];
  (map.getSource("postmark-arcs-src") as GeoJSONSource | undefined)?.setData(
    postmarkArcsToGeoJson(dispatches, year),
  );
  (map.getSource("postmarks-src") as GeoJSONSource | undefined)?.setData(
    postmarksToGeoJson(dispatches, year),
  );
  (map.getSource("artifacts-src") as GeoJSONSource | undefined)?.setData(
    museumArtifactsToGeoJson(museumWorks, year, lens),
  );

  const lensCfg = LENS_META[lens];
  if (map.getLayer("peoples-dots")) {
    map.setLayoutProperty("peoples-dots", "visibility", lensCfg.showPeoples ? "visible" : "none");
  }
  const cityVis = lensCfg.showCities ? "visible" : "none";
  if (map.getLayer("cities-dots")) map.setLayoutProperty("cities-dots", "visibility", cityVis);
  if (map.getLayer("cities-labels")) map.setLayoutProperty("cities-labels", "visibility", cityVis);
  if (map.getLayer("polities-fill")) {
    map.setPaintProperty("polities-fill", "fill-opacity", lensCfg.polityOpacity);
  }

  const postmarkVis = lens === "voices" && activeTrail === null ? "visible" : "none";
  for (const layerId of ["postmark-arcs-line", "postmarks-dots", "postmarks-labels"]) {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", postmarkVis);
  }

  const artifactVis =
    (lens === "craft" || lens === "routes") && activeTrail === null ? "visible" : "none";
  for (const layerId of ["artifacts-halo", "artifacts-dots", "artifacts-labels"]) {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", artifactVis);
  }
}

function scheduleSync() {
  if (!map || !mapReady || rafSyncId !== 0) return;
  rafSyncId = requestAnimationFrame(() => {
    rafSyncId = 0;
    syncDataToMap();
  });
}

$effect(() => {
  year;
  lens;
  cities;
  peoples;
  archives;
  activeDossier;
  activeTrail;
  trailStopIdx;
  effectiveHighlightedArcId;
  groundPin;
  scheduleSync();
});

$effect(() => {
  if (!map || !mapReady || !flyTarget) return;
  map.flyTo({ center: flyTarget.coords, zoom: flyTarget.zoom, duration: 900, essential: true });
});

$effect(() => {
  if (visible && map && mapReady) {
    queueMicrotask(() => map?.resize());
  }
});

function toggleProjection() {
  projection = projection === "globe" ? "mercator" : "globe";
  if (map && mapReady) map.setProjection({ type: projection });
}

function handleDrillToggle() {
  if (!drillMode) {
    void loadGroundManifest();
    void loadPolitiesIndex();
  }
  onToggleDrillMode();
}

function placeHoverTip(px: number, py: number, title: string, detail: string) {
  const maxW = wrapEl?.clientWidth ?? 960;
  const maxH = wrapEl?.clientHeight ?? 640;
  const x = Math.max(12, Math.min(px + 14, maxW - 275));
  const y = Math.max(12, Math.min(py + 14, maxH - 86));
  hoverTip = { x, y, title, detail };
}

function openConnectedDossier(slug: string, cardYear?: number) {
  inspectionCard = null;
  const targetYear =
    cardYear !== undefined && Number.isFinite(cardYear) && cardYear !== 0
      ? (cardYear as Year)
      : year;
  onSelectDossier(slug, targetYear);
}

onMount(() => {
  let active = true;
  let observer: ResizeObserver | undefined;
  let instance: MapLibreMap | undefined;

  (async () => {
    const [{ default: workerUrl }, maplibregl, { Protocol }] = await Promise.all([
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
      import("maplibre-gl"),
      import("pmtiles"),
    ]);
    if (!active || !containerEl) return;

    maplibregl.setWorkerUrl(new URL(workerUrl, window.location.origin).href);

    const protocol = new Protocol();
    try {
      maplibregl.addProtocol("pmtiles", protocol.tile);
    } catch {
      // Protocol already registered during HMR/navigation.
    }

    const startEra = eraTileFor(year);
    loadedEraId = startEra?.id ?? null;
    const origin = window.location.origin;

    const sources: Record<string, object> = {
      "land-src": { type: "vector", maxzoom: 7, url: resolveTilePmtilesUrl(index.tiles.landFile, origin) },
      "polities-src": {
        type: "vector",
        maxzoom: 7,
        url: resolveTilePmtilesUrl(startEra?.file ?? index.tiles.eras[0]?.file ?? "", origin),
      },
      "cities-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "peoples-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "arcs-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "arc-endpoints-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "postmark-arcs-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "postmarks-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "artifacts-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "beacons-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "ground-pin-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    };
    if (index.tiles.detailFile) {
      sources["detail-src"] = {
        type: "vector",
        minzoom: 8,
        maxzoom: 14,
        url: resolveTilePmtilesUrl(index.tiles.detailFile, origin),
      };
    }

    const initialPolityFilter = buildPolityFilter(year);
    const initialLensCfg = LENS_META[lens];
    const initialCityVis = initialLensCfg.showCities ? "visible" : "none";

    const layers: object[] = [
      { id: "ocean", type: "background", paint: { "background-color": "#e5edf4" } },
      {
        id: "land-base",
        type: "fill",
        source: "land-src",
        "source-layer": "land",
        paint: { "fill-color": "#f4f5f7" },
      },
      {
        id: "polities-fill",
        type: "fill",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        paint: {
          "fill-color": [
            "match",
            ["%", ["length", ["get", "name"]], 5],
            0,
            "#b8c8d8",
            1,
            "#c5d3c8",
            2,
            "#d8cbb8",
            3,
            "#cbbad2",
            "#c3d1dc",
          ],
          "fill-opacity": initialLensCfg.polityOpacity,
        },
      },
      {
        id: "polities-line",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        paint: { "line-color": "#64748b", "line-width": 0.85, "line-opacity": 0.65 },
      },
    ];

    if (index.tiles.detailFile) {
      layers.push({
        id: "detail-lines",
        type: "line",
        source: "detail-src",
        "source-layer": "detail",
        minzoom: 8,
        filter: buildDetailFilter(year),
        layout: { visibility: initialLensCfg.showDetail ? "visible" : "none" },
        paint: { "line-color": "#94a3b8", "line-width": 0.9, "line-opacity": 0.55 },
      });
    }

    layers.push(
      {
        id: "peoples-dots",
        type: "circle",
        source: "peoples-src",
        minzoom: 1.5,
        layout: { visibility: initialLensCfg.showPeoples ? "visible" : "none" },
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            1.5,
            ["case", ["==", ["get", "homeland"], 1], 4.2, 2.0],
            6,
            ["case", ["==", ["get", "homeland"], 1], 7, 3.8],
          ],
          "circle-color": [
            "match",
            ["get", "macroarea"],
            "Africa",
            "#147d64",
            "Eurasia",
            "#26547c",
            "Papunesia",
            "#b45309",
            "South America",
            "#c83e2b",
            "North America",
            "#7c3aed",
            "#475569",
          ],
          "circle-opacity": ["case", ["==", ["get", "homeland"], 1], 0.72, 0.45],
          "circle-stroke-width": ["case", ["==", ["get", "homeland"], 1], 1.5, 0],
          "circle-stroke-color": "#ffffff",
        },
      },
      {
        id: "cities-dots",
        type: "circle",
        source: "cities-src",
        layout: { visibility: initialCityVis },
        paint: {
          "circle-radius": ["get", "radius"],
          "circle-color": "#1e293b",
          "circle-stroke-width": 1.2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.85,
        },
      },
      {
        id: "cities-labels",
        type: "symbol",
        source: "cities-src",
        minzoom: 3.4,
        layout: {
          visibility: initialCityVis,
          "text-field": ["get", "name"],
          "text-size": 10.5,
          "text-offset": [0, 1.15],
          "text-optional": true,
        },
        paint: { "text-color": "#1e293b", "text-halo-color": "#ffffff", "text-halo-width": 1.2 },
      },
      {
        id: "arcs-halo",
        type: "line",
        source: "arcs-src",
        paint: {
          "line-color": "#ffffff",
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 6.5, 3.6],
          "line-opacity": 0.78,
        },
      },
      {
        id: "arcs-solid",
        type: "line",
        source: "arcs-src",
        filter: ["==", ["get", "dashed"], 0],
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 3.8, 2.2],
          "line-opacity": ["case", ["==", ["get", "highlighted"], 1], 1, 0.86],
        },
      },
      {
        id: "arcs-dashed",
        type: "line",
        source: "arcs-src",
        filter: ["==", ["get", "dashed"], 1],
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 3.8, 2.2],
          "line-dasharray": [2.2, 1.8],
          "line-opacity": ["case", ["==", ["get", "highlighted"], 1], 1, 0.86],
        },
      },
      {
        id: "arc-endpoints",
        type: "circle",
        source: "arc-endpoints-src",
        paint: {
          "circle-radius": 4,
          "circle-color": "#ffffff",
          "circle-stroke-width": 2,
          "circle-stroke-color": ["get", "color"],
        },
      },
      {
        id: "postmark-arcs-line",
        type: "line",
        source: "postmark-arcs-src",
        layout: { visibility: "none" },
        paint: {
          "line-color": "#7c3aed",
          "line-width": 1.6,
          "line-opacity": 0.52,
          "line-dasharray": [3, 2],
        },
      },
      {
        id: "postmarks-dots",
        type: "circle",
        source: "postmarks-src",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 4.6, 6, 7],
          "circle-color": "#7c3aed",
          "circle-stroke-width": 1.8,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.92,
        },
      },
      {
        id: "postmarks-labels",
        type: "symbol",
        source: "postmarks-src",
        minzoom: 3.0,
        layout: {
          visibility: "none",
          "text-field": ["get", "sender"],
          "text-size": 10.5,
          "text-offset": [0, 1.25],
          "text-optional": true,
        },
        paint: {
          "text-color": "#5b21b6",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.4,
        },
      },
      {
        id: "artifacts-halo",
        type: "circle",
        source: "artifacts-src",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 8, 6, 11.5],
          "circle-color": [
            "match",
            ["get", "kind"],
            "mint",
            "rgba(180, 83, 9, 0.22)",
            "hoard",
            "rgba(180, 83, 9, 0.22)",
            "rgba(15, 98, 254, 0.2)",
          ],
        },
      },
      {
        id: "artifacts-dots",
        type: "circle",
        source: "artifacts-src",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 4.8, 6, 7.2],
          "circle-color": [
            "match",
            ["get", "kind"],
            "mint",
            "#b45309",
            "hoard",
            "#b45309",
            "#0f62fe",
          ],
          "circle-stroke-width": 1.8,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.94,
        },
      },
      {
        id: "artifacts-labels",
        type: "symbol",
        source: "artifacts-src",
        minzoom: 3.2,
        layout: {
          visibility: "none",
          "text-field": ["get", "title"],
          "text-size": 10.5,
          "text-offset": [0, 1.3],
          "text-optional": true,
        },
        paint: {
          "text-color": "#11161f",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.4,
        },
      },
      {
        id: "beacons-halo",
        type: "circle",
        source: "beacons-src",
        paint: {
          "circle-radius": ["case", ["==", ["get", "active"], 1], 15, ["==", ["get", "inSpan"], 1], 11.5, 7],
          "circle-color": [
            "case",
            ["==", ["get", "active"], 1],
            "rgba(200, 62, 43, 0.25)",
            ["==", ["get", "lensMatch"], 1],
            "rgba(20, 125, 100, 0.2)",
            "rgba(38, 84, 124, 0.14)",
          ],
        },
      },
      {
        id: "beacons-core",
        type: "circle",
        source: "beacons-src",
        paint: {
          "circle-radius": ["case", ["==", ["get", "active"], 1], 8, ["==", ["get", "inSpan"], 1], 6, 4.2],
          "circle-color": [
            "case",
            ["==", ["get", "active"], 1],
            "#c83e2b",
            ["==", ["get", "inSpan"], 1],
            "#26547c",
            "#64748b",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      },
      {
        id: "beacons-labels",
        type: "symbol",
        source: "beacons-src",
        filter: ["any", ["==", ["get", "inSpan"], 1], ["==", ["get", "active"], 1]],
        layout: {
          "text-field": ["get", "placeLabel"],
          "text-size": 11.5,
          "text-offset": [0, 1.35],
          "text-allow-overlap": false,
        },
        paint: { "text-color": "#11161f", "text-halo-color": "#ffffff", "text-halo-width": 1.6 },
      },
      {
        id: "ground-pin-halo",
        type: "circle",
        source: "ground-pin-src",
        paint: {
          "circle-radius": 17,
          "circle-color": "rgba(200, 62, 43, 0.22)",
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "rgba(200, 62, 43, 0.55)",
        },
      },
      {
        id: "ground-pin-core",
        type: "circle",
        source: "ground-pin-src",
        paint: {
          "circle-radius": 6.5,
          "circle-color": "#c83e2b",
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#ffffff",
        },
      },
    );

    const m = new maplibregl.Map({
      container: containerEl,
      center: activeDossier?.coords ?? [45, 22],
      zoom: activeDossier?.zoom ?? 2.05,
      attributionControl: { compact: true },
      style: { version: 8, projection: { type: projection }, sources, layers } as never,
    });

    instance = m;
    map = m;

    let initialized = false;
    const initMapOnce = () => {
      if (!active || initialized) return;
      initialized = true;
      m.setProjection({ type: projection });
      mapReady = true;
      syncDataToMap();
    };
    m.on("style.load", initMapOnce);
    m.on("load", initMapOnce);

    const clickableLayers = [
      "beacons-core",
      "artifacts-dots",
      "postmarks-dots",
      "arcs-solid",
      "arcs-dashed",
      "cities-dots",
      "peoples-dots",
      "polities-fill",
    ];

    m.on("click", (ev) => {
      const clickedCoords = normalizeLngLat(ev.lngLat.lng, ev.lngLat.lat);
      if (drillMode) {
        inspectionCard = null;
        onDrillGround(clickedCoords);
        return;
      }
      const hits = m.queryRenderedFeatures(ev.point, { layers: clickableLayers });
      const top = hits[0];
      if (!top) {
        if (inspectionCard !== null) {
          inspectionCard = null;
        } else {
          onDrillGround(clickedCoords);
        }
        return;
      }
      const p = top.properties ?? {};
      if (top.layer.id === "beacons-core" && typeof p.dossierSlug === "string") {
        openConnectedDossier(p.dossierSlug, Number(p.year));
      } else if (top.layer.id === "artifacts-dots") {
        inspectionCard = {
          kind: "artifact",
          coords: clickedCoords,
          name: String(p.title ?? ""),
          providerLabel: String(p.providerLabel ?? ""),
          artifactKind: String(p.kind ?? ""),
          creatorOrCulture: String(p.creatorOrCulture ?? ""),
          dateLabel: String(p.dateLabel ?? ""),
          year: Number(p.year),
          originName: String(p.originName ?? ""),
          repository: String(p.repository ?? ""),
          museumUrl: String(p.museumUrl ?? ""),
          thumbUrl: String(p.thumbUrl ?? ""),
          description: String(p.description ?? ""),
          dossierSlug: String(p.dossierSlug ?? ""),
          entitySlug: String(p.entitySlug ?? ""),
        };
      } else if (top.layer.id === "postmarks-dots") {
        const sender = String(p.sender ?? "");
        const recipient = String(p.recipient ?? "");
        inspectionCard = {
          kind: "postmark",
          coords: clickedCoords,
          name: recipient ? `${sender} → ${recipient}` : sender,
          dateline: String(p.dateline ?? ""),
          year: Number(p.year),
          volumeTitle: String(p.volumeTitle ?? ""),
          incipit: String(p.incipit ?? ""),
          dossierSlug: String(p.dossierSlug ?? ""),
        };
      } else if (top.layer.id === "arcs-solid" || top.layer.id === "arcs-dashed") {
        inspectionCard = {
          kind: "arc",
          coords: clickedCoords,
          label: String(p.label ?? ""),
          route: `${p.fromName ?? ""} → ${p.toName ?? ""}`,
          summary: String(p.summary ?? ""),
          kindLabel: String(p.kindLabel ?? ""),
          dossierSlug: String(p.dossierSlug ?? ""),
        };
      } else if (top.layer.id === "cities-dots") {
        const match = cities.find((c) => c.name === p.name && c.country === p.country);
        if (match) {
          inspectionCard = {
            kind: "city",
            coords: match.coords,
            city: match,
            currentPop: Number(p.pop ?? 0),
          };
        }
      } else if (top.layer.id === "peoples-dots") {
        inspectionCard = {
          kind: "language",
          coords: clickedCoords,
          name: String(p.name ?? ""),
          family: String(p.family ?? ""),
          macroarea: String(p.macroarea ?? ""),
          homeland: Number(p.homeland ?? 0) === 1,
        };
      } else if (top.layer.id === "polities-fill" && p.name) {
        const fromY = Number(p.fromYear);
        const toY = Number(p.toYear);
        const nearbyBeacons = index.beacons.filter((b) => isYearInSpan(year, b.yearSpan, 120)).slice(0, 3);
        inspectionCard = {
          kind: "polity",
          coords: clickedCoords,
          name: String(p.name),
          span:
            Number.isFinite(fromY) && Number.isFinite(toY) && fromY !== 0 && toY !== 0
              ? formatYearSpan(fromY as Year, toY as Year)
              : "",
          wikidata: p.wikidata ? String(p.wikidata) : "",
          nearbyBeacons,
        };
      }
    });

    for (const layerId of clickableLayers) {
      m.on("mouseenter", layerId, () => {
        m.getCanvas().style.cursor = "pointer";
      });
      m.on("mouseleave", layerId, () => {
        m.getCanvas().style.cursor = "";
      });
    }

    m.on("mousemove", (ev) => {
      const top = m.queryRenderedFeatures(ev.point, { layers: clickableLayers })[0];
      if (!top) {
        hoverTip = null;
        return;
      }
      const p = top.properties ?? {};
      if (top.layer.id === "beacons-core") {
        placeHoverTip(ev.point.x, ev.point.y, String(p.title ?? ""), String(p.hook ?? ""));
      } else if (top.layer.id === "artifacts-dots") {
        placeHoverTip(
          ev.point.x,
          ev.point.y,
          String(p.title ?? ""),
          `${p.providerLabel ?? ""} · ${p.dateLabel ?? ""} · ${p.originName ?? ""}`,
        );
      } else if (top.layer.id === "postmarks-dots") {
        const sender = String(p.sender ?? "");
        const recipient = String(p.recipient ?? "");
        placeHoverTip(
          ev.point.x,
          ev.point.y,
          recipient ? `${sender} → ${recipient}` : sender,
          `${p.dateline ?? ""} · ${p.originName ?? ""}`,
        );
      } else if (top.layer.id === "arcs-solid" || top.layer.id === "arcs-dashed") {
        placeHoverTip(
          ev.point.x,
          ev.point.y,
          String(p.label ?? ""),
          `${p.kindLabel ?? ""} · ${p.fromName ?? ""} → ${p.toName ?? ""}`,
        );
      } else if (top.layer.id === "cities-dots") {
        placeHoverTip(
          ev.point.x,
          ev.point.y,
          `${p.name ?? ""} (${formatYear(year)})`,
          `Est. pop. ${Number(p.pop ?? 0).toLocaleString()} · ${p.country ?? ""}`,
        );
      } else if (top.layer.id === "peoples-dots") {
        placeHoverTip(
          ev.point.x,
          ev.point.y,
          String(p.name ?? ""),
          `Family: ${p.family ?? ""} · ${p.macroarea ?? ""}`,
        );
      } else if (top.layer.id === "polities-fill") {
        placeHoverTip(ev.point.x, ev.point.y, String(p.name ?? ""), `Polity at ${formatYear(year)} · Click to inspect`);
      }
    });

    observer = new ResizeObserver(() => m.resize());
    observer.observe(containerEl);
  })();

  return () => {
    active = false;
    if (rafSyncId !== 0) cancelAnimationFrame(rafSyncId);
    observer?.disconnect();
    instance?.remove();
    map = null;
    mapReady = false;
  };
});
</script>

<div
  bind:this={wrapEl}
  class="globe-wrap"
  class:drill-mode={drillMode}
  role="region"
  aria-label="Interactive globe stage"
  onmouseleave={() => (hoverTip = null)}
>
  <div bind:this={containerEl} class="globe-canvas" aria-label="Interactive historical globe"></div>

  <div class="canvas-hud">
    <div class="lens-badge" style:--lens-color={LENS_META[lens].color}>
      <span class="dot"></span>
      <span>{LENS_META[lens].label}</span>
    </div>
    <button type="button" class="proj-btn" onclick={toggleProjection}>
      {projection === "globe" ? "3D Globe · Switch Flat" : "2D Flat · Switch Globe"}
    </button>
    <button
      type="button"
      class="proj-btn drill-btn"
      class:active={drillMode}
      aria-pressed={drillMode}
      onclick={handleDrillToggle}
      title="Click anywhere on Earth to inspect 5,400 years of history beneath that spot"
    >
      ◎ Drill Ground
    </button>
  </div>

  {#if inspectionCard}
    {@const drillCoords = inspectionCard.coords}
    <div class="inspect-card">
      <div class="inspect-head">
        <strong>
          {inspectionCard.kind === "arc"
            ? inspectionCard.label
            : inspectionCard.kind === "city"
              ? `${inspectionCard.city.name}, ${inspectionCard.city.country}`
              : inspectionCard.name}
        </strong>
        <button type="button" class="close-mini" onclick={() => (inspectionCard = null)} aria-label="Close">×</button>
      </div>

      {#if inspectionCard.kind === "polity"}
        {#if inspectionCard.span}
          <p class="inspect-meta">{inspectionCard.span} · Cliopatria boundary</p>
        {/if}
        {#if inspectionCard.wikidata}
          <a class="inspect-link" href={`https://www.wikidata.org/wiki/${inspectionCard.wikidata}`} target="_blank" rel="noreferrer">
            Wikidata {inspectionCard.wikidata} ↗
          </a>
        {/if}
        {#if inspectionCard.nearbyBeacons.length > 0}
          <div class="ground-doors">
            <div class="doors-label">Active stories in {formatYear(year)}:</div>
            {#each inspectionCard.nearbyBeacons as b (b.id)}
              <button
                type="button"
                class="ground-door-btn"
                onclick={() => {
                  inspectionCard = null;
                  onSelectDossier(b.dossierSlug, b.year);
                }}
              >
                {b.placeLabel} ({formatYear(b.year)}) →
              </button>
            {/each}
          </div>
        {/if}
      {:else if inspectionCard.kind === "city"}
        <p class="inspect-meta tabular">Est. pop. in {formatYear(year)}: <strong>{inspectionCard.currentPop.toLocaleString()}</strong></p>
        <div class="samples-strip tabular">
          {#each inspectionCard.city.samples.slice(-5) as [sy, sp] (sy)}
            <span>{formatYear(sy)}: {sp >= 1000 ? `${Math.round(sp / 1000)}k` : sp}</span>
          {/each}
        </div>
      {:else if inspectionCard.kind === "language"}
        <p class="inspect-meta">
          {inspectionCard.homeland ? "Linguistic Family Homeland" : "Glottolog 5.3 Language"} · {inspectionCard.macroarea}
        </p>
        <p class="inspect-summary">Family: <strong>{inspectionCard.family}</strong></p>
      {:else if inspectionCard.kind === "arc"}
        <p class="inspect-meta">{inspectionCard.kindLabel} · {inspectionCard.route}</p>
        <p class="inspect-summary">{inspectionCard.summary}</p>
      {:else if inspectionCard.kind === "artifact"}
        <div class="inspect-badge-row">
          <span class="inspect-pill" class:mint={inspectionCard.artifactKind === "mint" || inspectionCard.artifactKind === "hoard"}>
            {inspectionCard.providerLabel}
          </span>
          <span class="inspect-repo">{inspectionCard.repository}</span>
        </div>
        {#if inspectionCard.thumbUrl}
          <img
            src={inspectionCard.thumbUrl}
            alt={inspectionCard.name}
            class="inspect-thumb"
            loading="lazy"
          />
        {/if}
        <p class="inspect-meta">
          {inspectionCard.creatorOrCulture} · {inspectionCard.dateLabel} · {inspectionCard.originName}
        </p>
        <p class="inspect-summary">{inspectionCard.description}</p>
        {#if inspectionCard.museumUrl || (inspectionCard.entitySlug && onPeekEntity)}
          <div class="inspect-actions">
            {#if inspectionCard.museumUrl}
              <a class="inspect-link" href={inspectionCard.museumUrl} target="_blank" rel="noreferrer">
                Museum Record ↗
              </a>
            {/if}
            {#if inspectionCard.entitySlug && onPeekEntity}
              {@const entitySlug = inspectionCard.entitySlug}
              <button
                type="button"
                class="ground-door-btn"
                onclick={() => {
                  inspectionCard = null;
                  onPeekEntity(entitySlug);
                }}
              >
                Peek Record ✦
              </button>
            {/if}
          </div>
        {/if}
      {:else if inspectionCard.kind === "postmark"}
        <p class="inspect-meta">{inspectionCard.dateline} · {inspectionCard.volumeTitle}</p>
        <blockquote class="inspect-quote">“{inspectionCard.incipit}”</blockquote>
      {/if}

      {#if "dossierSlug" in inspectionCard && inspectionCard.dossierSlug}
        {@const targetSlug = inspectionCard.dossierSlug}
        {@const targetYear = "year" in inspectionCard ? inspectionCard.year : undefined}
        <button
          type="button"
          class="ground-door-btn inspect-dossier-btn"
          onclick={() => openConnectedDossier(targetSlug, targetYear)}
        >
          Open Connected Dossier →
        </button>
      {/if}

      <button
        type="button"
        class="ground-door-btn inspect-drill-btn"
        onclick={() => {
          inspectionCard = null;
          onDrillGround(drillCoords);
        }}
      >
        ◎ Drill 5,400-yr Ground History ↓
      </button>
    </div>
  {/if}

  {#if hoverTip}
    <div class="hover-tip" style:left={`${hoverTip.x}px`} style:top={`${hoverTip.y}px`}>
      <div class="tip-title">{hoverTip.title}</div>
      {#if hoverTip.detail}
        <div class="tip-detail">{hoverTip.detail}</div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .globe-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #e5edf4;
  }
  .globe-wrap.drill-mode :global(.maplibregl-canvas) {
    cursor: crosshair;
  }
  .globe-canvas {
    width: 100%;
    height: 100%;
  }
  .canvas-hud {
    position: absolute;
    top: 12px;
    left: 14px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    z-index: 5;
  }
  .lens-badge {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 11px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid var(--border);
    font-size: 12px;
    font-weight: 600;
    box-shadow: var(--shadow-sm);
  }
  .lens-badge .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lens-color);
  }
  .proj-btn {
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: rgba(255, 255, 255, 0.94);
    font-size: 12px;
    font-weight: 500;
    box-shadow: var(--shadow-sm);
  }
  .proj-btn:hover {
    background: #ffffff;
    border-color: var(--border-strong);
  }
  .drill-btn.active {
    background: var(--accent-shocks);
    border-color: var(--accent-shocks);
    color: #ffffff;
    font-weight: 600;
  }
  .inspect-drill-btn {
    width: 100%;
    margin-top: 6px;
    background: #fdf2f0;
    border-color: #f4c6bf;
    color: var(--accent-shocks);
  }
  .inspect-drill-btn:hover {
    border-color: var(--accent-shocks);
    background: #ffffff;
  }
  .inspect-card {
    position: absolute;
    bottom: 16px;
    left: 14px;
    z-index: 8;
    max-width: 320px;
    max-height: min(62vh, 460px);
    overflow-y: auto;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    padding: 11px 13px;
    box-shadow: var(--shadow-md);
    font-size: 12.5px;
  }
  .inspect-badge-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    margin: 5px 0;
  }
  .inspect-pill {
    font-size: 10.5px;
    font-weight: 700;
    padding: 1px 7px;
    border-radius: 999px;
    background: #eff6ff;
    color: var(--accent-craft);
  }
  .inspect-pill.mint {
    background: #fef3c7;
    color: var(--accent-beliefs);
  }
  .inspect-repo {
    font-size: 11px;
    color: var(--ink-muted);
  }
  .inspect-thumb {
    width: 100%;
    max-height: 140px;
    object-fit: cover;
    border-radius: 7px;
    border: 1px solid var(--border);
    margin: 4px 0 6px;
    display: block;
  }
  .inspect-actions {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-top: 6px;
  }
  .inspect-quote {
    margin: 6px 0 8px;
    padding: 7px 10px;
    border-left: 3px solid var(--accent-voices);
    background: #faf8ff;
    border-radius: 0 6px 6px 0;
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--ink);
  }
  .inspect-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .close-mini {
    border: none;
    background: transparent;
    font-size: 16px;
    line-height: 1;
    color: var(--ink-muted);
  }
  .inspect-meta {
    margin: 4px 0;
    color: var(--ink-secondary);
  }
  .inspect-summary {
    margin: 4px 0 6px;
    color: var(--ink);
    font-size: 12px;
  }
  .inspect-link {
    display: inline-block;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 500;
  }
  .ground-doors {
    margin-top: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .doors-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-muted);
  }
  .ground-door-btn {
    text-align: left;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
  .inspect-dossier-btn {
    width: 100%;
    margin-top: 6px;
  }
  .ground-door-btn:hover {
    border-color: var(--accent-peoples);
    background: #ffffff;
  }
  .samples-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    font-size: 11px;
    color: var(--ink-muted);
    margin-top: 4px;
  }
  .samples-strip span {
    background: var(--bg-subtle);
    padding: 1px 6px;
    border-radius: 4px;
  }
  .hover-tip {
    position: absolute;
    pointer-events: none;
    z-index: 10;
    max-width: 260px;
    background: rgba(17, 22, 31, 0.92);
    color: #ffffff;
    border-radius: 7px;
    padding: 7px 10px;
    font-size: 12px;
    box-shadow: var(--shadow-md);
  }
  .tip-title {
    font-weight: 600;
    margin-bottom: 2px;
  }
  .tip-detail {
    color: #d3dce6;
    font-size: 11px;
    line-height: 1.35;
  }
</style>
