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
  type PolityIndexEntry,
  PolityTonesSchema,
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
import { beaconColor, DIAMOND, diamondSdf, LENS_COLOR, MAP, polityToneExpression } from "#lib/glaze.ts";
import { SEAS } from "#lib/seas.ts";
import Icon from "./Icon.svelte";
import ModelNote from "./ModelNote.svelte";
import { loadGroundManifest, loadPolitiesIndex, normalizeLngLat } from "#lib/runtime-client.ts";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples: LanguagePoint[];
  archives?: ArchivesIndex | null | undefined;
  year: Year;
  lens: MapLens;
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
/** True when the map could not start, most often because the browser has no WebGL2. */
let mapFailed = $state(false);
let projection = $state<"globe" | "mercator">("globe");
/** On a phone the map tools fold behind one mark, so they never sit on the stories. */
let toolsOpen = $state(false);
let loadedEraId = $state<string | null>(null);
let hoverTip = $state<{ x: number; y: number; title: string; detail: string } | null>(null);
let inspectionCard = $state<InspectionCard | null>(null);
let focusName = $state<string | null>(null);
let polityLabels = $state<PolityLabel[]>([]);
let seaLabels = $state<{ name: string; x: number; y: number; ocean: boolean }[]>([]);
let politiesForLabels: PolityIndexEntry[] = [];
let rafSyncId = 0;

interface PolityLabel {
  name: string;
  x: number;
  y: number;
  major: boolean;
  focus: boolean;
}

const LABEL_LIMIT = 14;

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

function buildFocusFilter(targetYear: Year, name: string | null) {
  return ["all", buildPolityFilter(targetYear), ["==", ["get", "name"], name ?? ""]] as never;
}

/** 10° graticule, split into short segments so it bends with the globe. */
function graticuleGeoJson() {
  const lines: [number, number][][] = [];
  for (let lon = -180; lon < 180; lon += 10) {
    lines.push(Array.from({ length: 33 }, (_, i) => [lon, -80 + i * 5] as [number, number]));
  }
  for (let lat = -80; lat <= 80; lat += 10) {
    lines.push(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, lat] as [number, number]));
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "MultiLineString" as const, coordinates: lines },
  };
}

/** The equator, the tropics and the polar circles, drawn dashed as on old charts. */
function parallelsGeoJson() {
  const lats = [0, 23.44, -23.44, 66.56, -66.56];
  return {
    type: "Feature" as const,
    properties: {},
    geometry: {
      type: "MultiLineString" as const,
      coordinates: lats.map((lat) => Array.from({ length: 145 }, (_, i) => [-180 + i * 2.5, lat] as [number, number])),
    },
  };
}

function buildDetailFilter(targetYear: Year) {
  return [
    "all",
    ["<=", ["get", "fromYear"], targetYear],
    [">=", ["get", "toYear"], targetYear],
  ] as never;
}

/**
 * Each setData makes MapLibre re-parse and re-tile the source in its worker, so while the reader
 * scrubs, a source is only re-sent when its features actually changed.
 */
const lastSourceData = new Map<string, string>();
function setSourceData(id: string, data: object) {
  const src = map?.getSource(id) as GeoJSONSource | undefined;
  if (!src) return;
  const json = JSON.stringify(data);
  if (lastSourceData.get(id) === json) return;
  lastSourceData.set(id, json);
  src.setData(data as Parameters<GeoJSONSource["setData"]>[0]);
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
  for (const id of ["polities-fill", "polities-ribbon", "polities-line", "polities-hair"]) {
    if (map.getLayer(id)) map.setFilter(id, polityFilter);
  }
  const focusFilter = buildFocusFilter(year, focusName);
  for (const id of ["polity-focus", "focus-ribbon", "focus-edge"]) {
    if (map.getLayer(id)) map.setFilter(id, focusFilter);
  }

  if (map.getLayer("detail-lines")) {
    map.setFilter("detail-lines", buildDetailFilter(year));
    map.setLayoutProperty("detail-lines", "visibility", LENS_META[lens].showDetail ? "visible" : "none");
  }

  setSourceData("cities-src", citiesToGeoJson(cities, year));
  setSourceData("peoples-src", peoplesToGeoJson(peoples, year));
  setSourceData("arcs-src", arcsToGeoJson(visibleArcs, effectiveHighlightedArcId));
  setSourceData("arc-endpoints-src", arcEndpointsToGeoJson(visibleArcs));
  setSourceData("beacons-src", beaconsToGeoJson(index.beacons, year, lens, activeDossier?.slug ?? null));
  setSourceData("ground-pin-src", groundPinToGeoJson(groundPin));

  const dispatches = archives?.postmarkDispatches ?? [];
  const museumWorks = archives?.museumArtifacts ?? [];
  setSourceData("postmark-arcs-src", postmarkArcsToGeoJson(dispatches, year));
  setSourceData("postmarks-src", postmarksToGeoJson(dispatches, year));
  setSourceData("artifacts-src", museumArtifactsToGeoJson(museumWorks, year, lens));

  const lensCfg = LENS_META[lens];
  if (map.getLayer("peoples-dots")) {
    map.setLayoutProperty("peoples-dots", "visibility", lensCfg.showPeoples ? "visible" : "none");
  }
  const cityVis = lensCfg.showCities ? "visible" : "none";
  if (map.getLayer("cities-dots")) map.setLayoutProperty("cities-dots", "visibility", cityVis);
  if (map.getLayer("beacons-core")) {
    map.setPaintProperty("beacons-core", "icon-color", beaconColor(lens) as never);
  }

  const postmarkVis = lens === "voices" && activeTrail === null ? "visible" : "none";
  for (const layerId of ["postmark-arcs-line", "postmarks-dots"]) {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", postmarkVis);
  }

  const artifactVis =
    (lens === "craft" || lens === "routes") && activeTrail === null ? "visible" : "none";
  for (const layerId of ["artifacts-halo", "artifacts-dots"]) {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", artifactVis);
  }
}

/**
 * On a desktop the lens key sits over the map's left side. The opening globe is sized and pushed
 * right so it clears the key (and the controls on the right) instead of sliding underneath them.
 * Measured: at zoom 2.05 the globe's radius is about 275px.
 */
const KEY_WIDTH = 290;
const CONTROLS_WIDTH = 56;
function frameGlobe(m: MapLibreMap) {
  if (projection !== "globe" || window.matchMedia("(max-width: 860px)").matches) return;
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  const r = Math.max(150, Math.min(275, (w - KEY_WIDTH - CONTROLS_WIDTH) / 2, h * 0.46));
  const cx = Math.min(Math.max(w / 2, KEY_WIDTH + r - 24), w - CONTROLS_WIDTH - r + 8);
  m.jumpTo({ zoom: 2.05 + Math.log2(r / 275), padding: { left: Math.max(0, 2 * cx - w), right: 0, top: 0, bottom: 0 } });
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
  focusName;
  scheduleSync();
});

$effect(() => {
  if (!map || !mapReady || !flyTarget) return;
  map.flyTo({ center: flyTarget.coords, zoom: flyTarget.zoom, duration: 900, essential: true });
});

function setProjection(next: "globe" | "mercator") {
  projection = next;
  if (map && mapReady) map.setProjection({ type: projection });
}

/** The polity under the open dossier's point becomes the one strong colour on the map. */
function refreshFocus() {
  if (!map || !mapReady) return;
  if (!activeDossier) {
    focusName = null;
    return;
  }
  const hit = map.queryRenderedFeatures(map.project(activeDossier.coords), {
    layers: ["polities-fill", "polity-focus"],
  })[0];
  const name = hit?.properties?.name;
  focusName = typeof name === "string" ? name : null;
}

function overlaps(a: { x: number; y: number; w: number }, b: { x: number; y: number; w: number }) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) < 18;
}

/**
 * Polity names as HTML overlays (the style has no glyphs). A name is placed only where a hit-test
 * confirms that polity is drawn under its interior point, so nothing floats on the far side of the globe.
 */
function refreshLabels() {
  if (!map || !mapReady || politiesForLabels.length === 0) return;
  const drawn = new Set<string>();
  for (const f of map.queryRenderedFeatures({ layers: ["polities-fill", "polity-focus"] })) {
    const n = f.properties?.name;
    if (typeof n === "string") drawn.add(n);
  }
  const candidates = politiesForLabels
    .filter((p) => drawn.has(p.name) && p.from <= year && p.to >= year)
    .sort((a, b) => b.maxAreaKm2 - a.maxAreaKm2);
  const placed: (PolityLabel & { w: number })[] = [];
  for (const p of candidates) {
    if (placed.length >= LABEL_LIMIT) break;
    const pt = map.project(p.coords);
    const under = map.queryRenderedFeatures(pt, { layers: ["polities-fill", "polity-focus"] })[0];
    if (under?.properties?.name !== p.name) continue;
    const major = placed.length < 4;
    const box = { x: pt.x, y: pt.y, w: p.name.length * (major ? 9.2 : 8) + 8 };
    if (placed.some((q) => overlaps(q, box))) continue;
    placed.push({ ...box, name: p.name, major, focus: p.name === focusName });
  }
  polityLabels = placed;
  refreshSeas(placed);
}

/** Sea names in spaced italic, only where the sea faces the reader and no polity name sits. */
function refreshSeas(taken: readonly { x: number; y: number; w: number }[]) {
  if (!map) return;
  const c = map.getCenter();
  const c0 = c.lng * (Math.PI / 180);
  const c1 = c.lat * (Math.PI / 180);
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const out: { name: string; x: number; y: number; ocean: boolean }[] = [];
  for (const sea of SEAS) {
    const l = sea.at[0] * (Math.PI / 180);
    const p = sea.at[1] * (Math.PI / 180);
    const cos = Math.sin(c1) * Math.sin(p) + Math.cos(c1) * Math.cos(p) * Math.cos(l - c0);
    if (projection === "globe" && cos < Math.cos(70 * (Math.PI / 180))) continue;
    const pt = map.project(sea.at);
    if (pt.x < 40 || pt.y < 20 || pt.x > w - 40 || pt.y > h - 20) continue;
    const box = { x: pt.x, y: pt.y, w: sea.name.length * (sea.ocean ? 11 : 7.5) };
    if (taken.some((t) => overlaps(t, box)) || out.some((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < 60)) continue;
    out.push({ name: sea.name, x: pt.x, y: pt.y, ocean: Boolean(sea.ocean) });
  }
  seaLabels = out;
}

async function loadPolityTones(m: MapLibreMap) {
  const res = await fetch("/api/v1/polity-tones.json");
  if (!res.ok) throw new Error(`polity-tones.json ${res.status}`);
  const { tones } = PolityTonesSchema.parse(await res.json());
  if (m.getLayer("polities-fill")) {
    m.setPaintProperty("polities-fill", "fill-color", polityToneExpression(tones) as never);
    m.setPaintProperty("polities-ribbon", "line-color", polityToneExpression(tones, MAP.toneEdges) as never);
  }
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
      "graticule-src": { type: "geojson", data: graticuleGeoJson() },
      "parallels-src": { type: "geojson", data: parallelsGeoJson() },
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
    if (index.tiles.reliefTemplate) {
      sources["relief-src"] = {
        type: "raster",
        // Plain concatenation: new URL() would percent-encode the {z}/{y}/{x} placeholders.
        tiles: [`${origin}/${index.tiles.reliefTemplate.replace(/^\//, "")}`],
        tileSize: 256,
        maxzoom: 5,
      };
    }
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
      { id: "ocean", type: "background", paint: { "background-color": MAP.ocean } },
      {
        id: "graticule",
        type: "line",
        source: "graticule-src",
        paint: { "line-color": "#E4E9F3", "line-width": 0.45 },
      },
      ...[1, 2, 3].map((n) => ({
        id: `water-line-${n}`,
        type: "line",
        source: "land-src",
        "source-layer": "land",
        layout: { "line-join": "round" },
        paint: {
          "line-color": MAP.arc,
          "line-width": 0.6,
          "line-opacity": 0.3 - n * 0.07,
          "line-gap-width": ["interpolate", ["linear"], ["zoom"], 1, n * 3, 4, n * 5, 7, n * 7],
        },
      })),
      {
        id: "land-base",
        type: "fill",
        source: "land-src",
        "source-layer": "land",
        paint: { "fill-color": MAP.land },
      },
      {
        id: "polities-fill",
        type: "fill",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        // Hand-coloured, as in an old atlas: the land stays nearly white and the colour is laid on
        // along the inside of each frontier by the ribbon below, not poured over the whole state.
        paint: { "fill-color": MAP.tones[0], "fill-opacity": 0.26 },
      },
      {
        id: "polities-ribbon",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        layout: { "line-join": "round" },
        paint: {
          "line-color": MAP.toneEdges[0],
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 2.6, 4, 5.5, 7, 9],
          "line-offset": ["interpolate", ["linear"], ["zoom"], 1, 1.3, 4, 2.75, 7, 4.5],
          "line-blur": ["interpolate", ["linear"], ["zoom"], 1, 1.2, 4, 2.6, 7, 4],
          "line-opacity": 0.95,
        },
      },
      {
        id: "polity-focus",
        type: "fill",
        source: "polities-src",
        "source-layer": "polities",
        filter: buildFocusFilter(year, null),
        paint: { "fill-color": MAP.focus, "fill-opacity": 0.2 },
      },
      {
        id: "focus-ribbon",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: buildFocusFilter(year, null),
        layout: { "line-join": "round" },
        paint: {
          "line-color": MAP.focus,
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 4, 4, 9, 7, 13],
          "line-offset": ["interpolate", ["linear"], ["zoom"], 1, 2, 4, 4.5, 7, 6.5],
          "line-blur": ["interpolate", ["linear"], ["zoom"], 1, 2, 4, 6, 7, 9],
          "line-opacity": 0.55,
        },
      },
      ...(index.tiles.reliefTemplate
        ? [
            {
              id: "relief",
              type: "raster",
              source: "relief-src",
              paint: {
                "raster-opacity": ["interpolate", ["linear"], ["zoom"], 1, 0.75, 5, 0.6, 8, 0.45],
                "raster-fade-duration": 200,
              },
            },
          ]
        : []),
      {
        id: "polities-line",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        layout: { "line-join": "round" },
        paint: { "line-color": MAP.edge, "line-width": 1.1, "line-opacity": 0.9 },
      },
      {
        id: "polities-hair",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": MAP.hair,
          "line-width": 1,
          "line-opacity": 0.5,
          "line-dasharray": [0.1, 2.2],
        },
      },
      {
        id: "focus-edge",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: buildFocusFilter(year, null),
        layout: { "line-join": "round" },
        paint: { "line-color": MAP.focusEdge, "line-width": 1.4 },
      },
      {
        id: "parallels",
        type: "line",
        source: "parallels-src",
        paint: {
          "line-color": MAP.arc,
          "line-width": 0.7,
          "line-opacity": 0.35,
          "line-dasharray": [6, 4],
        },
      },
      {
        id: "coast",
        type: "line",
        source: "land-src",
        "source-layer": "land",
        layout: { "line-join": "round" },
        paint: { "line-color": MAP.coast, "line-width": 0.7 },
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
        paint: { "line-color": MAP.hair, "line-width": 0.6, "line-opacity": 0.3 },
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
            ["case", ["==", ["get", "homeland"], 1], 4, 2],
            6,
            ["case", ["==", ["get", "homeland"], 1], 6.5, 3.6],
          ],
          "circle-color": LENS_COLOR.peoples,
          "circle-opacity": ["case", ["==", ["get", "homeland"], 1], 0.85, 0.5],
          "circle-stroke-width": ["case", ["==", ["get", "homeland"], 1], 1.5, 0],
          "circle-stroke-color": "#FFFFFF",
        },
      },
      {
        id: "cities-dots",
        type: "circle",
        source: "cities-src",
        layout: { visibility: initialCityVis },
        paint: {
          // Towns are small engraved points in ink, so they never compete with the story diamonds.
          "circle-radius": ["*", ["get", "radius"], 0.62],
          "circle-color": MAP.hair,
          "circle-opacity": 0.7,
        },
      },
      {
        id: "postmark-arcs-line",
        type: "line",
        source: "postmark-arcs-src",
        layout: { visibility: "none", "line-cap": "round" },
        paint: {
          "line-color": MAP.arc,
          "line-width": 1.4,
          "line-opacity": 0.45,
        },
      },
      {
        id: "arcs-halo",
        type: "line",
        source: "arcs-src",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#FFFFFF",
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 8, 6],
          "line-opacity": 0.92,
        },
      },
      {
        id: "arcs-solid",
        type: "line",
        source: "arcs-src",
        filter: ["==", ["get", "dashed"], 0],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": MAP.arc,
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 3, 2.2],
        },
      },
      {
        id: "arcs-dashed",
        type: "line",
        source: "arcs-src",
        filter: ["==", ["get", "dashed"], 1],
        layout: { "line-join": "round" },
        paint: {
          "line-color": MAP.arc,
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 3, 2.2],
          "line-dasharray": [2.7, 3.2],
        },
      },
      {
        id: "arc-endpoints",
        type: "symbol",
        source: "arc-endpoints-src",
        layout: { "icon-image": DIAMOND, "icon-size": 0.48, "icon-allow-overlap": true, "icon-ignore-placement": true },
        paint: { "icon-color": MAP.edge, "icon-halo-color": MAP.arc, "icon-halo-width": 1.6 },
      },
      {
        id: "postmarks-dots",
        type: "circle",
        source: "postmarks-src",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 4.5, 6, 6.5],
          "circle-color": LENS_COLOR.voices,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF",
        },
      },
      {
        id: "artifacts-halo",
        type: "circle",
        source: "artifacts-src",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 8, 6, 11],
          "circle-color": "rgba(46, 158, 131, 0.16)",
        },
      },
      {
        id: "artifacts-dots",
        type: "circle",
        source: "artifacts-src",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 4.5, 6, 6.5],
          "circle-color": [
            "match",
            ["get", "kind"],
            ["mint", "hoard"],
            LENS_COLOR.routes,
            LENS_COLOR.craft,
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF",
        },
      },
      {
        id: "beacons-core",
        type: "symbol",
        source: "beacons-src",
        layout: {
          "icon-image": DIAMOND,
          "icon-size": ["case", ["==", ["get", "active"], 1], 0.95, ["==", ["get", "inSpan"], 1], 0.72, 0.56],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "symbol-sort-key": ["+", ["get", "lensMatch"], ["*", 2, ["get", "active"]]],
        },
        paint: {
          "icon-color": beaconColor(lens),
          "icon-halo-color": MAP.edge,
          "icon-halo-width": 1.6,
          "icon-opacity": ["case", ["==", ["get", "lensMatch"], 1], 1, 0.6],
        },
      },
      {
        id: "ground-pin-core",
        type: "symbol",
        source: "ground-pin-src",
        layout: { "icon-image": DIAMOND, "icon-size": 1, "icon-allow-overlap": true, "icon-ignore-placement": true },
        paint: { "icon-color": MAP.rubric, "icon-halo-color": MAP.edge, "icon-halo-width": 1.8 },
      },
    );

    const m = new maplibregl.Map({
      container: containerEl,
      center: activeDossier?.coords ?? [45, 22],
      zoom: activeDossier?.zoom ?? 2.05,
      attributionControl: false,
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
      if (!activeDossier) frameGlobe(m);
      syncDataToMap();
      loadPolityTones(m).catch((err: unknown) => {
        console.error("Polity tones unavailable; map falls back to one tone", err);
      });
      loadPolitiesIndex()
        .then((list) => {
          politiesForLabels = list;
          refreshLabels();
        })
        .catch((err: unknown) => console.error("Polity labels unavailable", err));
    };
    m.on("movestart", () => {
      polityLabels = [];
      seaLabels = [];
    });
    m.on("idle", () => {
      refreshFocus();
      refreshLabels();
    });
    m.on("styleimagemissing", (e: { id: string }) => {
      if (e.id === DIAMOND && !m.hasImage(DIAMOND)) m.addImage(DIAMOND, diamondSdf(), { sdf: true });
    });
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
        placeHoverTip(ev.point.x, ev.point.y, String(p.name ?? ""), `Polity in ${formatYear(year)}`);
      }
    });

    let readerMoved = false;
    m.on("movestart", (e) => {
      if (e.originalEvent) readerMoved = true;
    });
    observer = new ResizeObserver(() => {
      m.resize();
      if (!readerMoved && !activeDossier) frameGlobe(m);
    });
    observer.observe(containerEl);
  })().catch((err: unknown) => {
    console.error("The map could not start", err);
    if (active) mapFailed = true;
  });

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
  aria-label="Map"
  onmouseleave={() => (hoverTip = null)}
>
  <div bind:this={containerEl} class="globe-canvas" aria-label="Historical globe"></div>

  {#if mapFailed}
    <div class="map-failed" role="status">
      <Icon name="globe" size={40} />
      <p class="lead">The map can’t be drawn in this browser.</p>
      <p>It needs WebGL2, a graphics feature that is switched off or not supported here. Try another browser, or turn on hardware acceleration in this one. The lenses, the timeline and every story still work.</p>
    </div>
  {/if}

  <div class="labels" aria-hidden="true">
    {#each seaLabels as sl (`${sl.name}-${sl.x}`)}
      <span class="sea-label" class:ocean={sl.ocean} style:left={`${sl.x}px`} style:top={`${sl.y}px`}>{sl.name}</span>
    {/each}
    {#each polityLabels as l (l.name)}
      <span class="polity-label" class:major={l.major} class:focus={l.focus} style:left={`${l.x}px`} style:top={`${l.y}px`}>
        {l.name}
      </span>
    {/each}
  </div>

  <button
    type="button"
    class="gz-medal tools-toggle"
    hidden={mapFailed}
    aria-expanded={toolsOpen}
    aria-controls="map-tools"
    aria-label={toolsOpen ? "Hide map tools" : "Show map tools"}
    onclick={() => (toolsOpen = !toolsOpen)}
  >
    <Icon name={toolsOpen ? "close" : "globe"} />
  </button>
  <div class="map-controls" id="map-tools" class:open={toolsOpen} hidden={mapFailed}>
    <div class="group" role="group" aria-label="Map view">
      <button type="button" class="gz-medal" aria-pressed={projection === "globe"} aria-label="Globe" title="Globe" onclick={() => setProjection("globe")}>
        <Icon name="globe" />
      </button>
      <button type="button" class="gz-medal" aria-pressed={projection === "mercator"} aria-label="Flat map" title="Flat map" onclick={() => setProjection("mercator")}>
        <Icon name="flat" />
      </button>
    </div>
    <div class="group">
      <button type="button" class="gz-medal" aria-label="Zoom in" title="Zoom in" onclick={() => map?.zoomIn()}><Icon name="plus" /></button>
      <button type="button" class="gz-medal" aria-label="Zoom out" title="Zoom out" onclick={() => map?.zoomOut()}><Icon name="minus" /></button>
    </div>
    <div class="group">
      <button type="button" class="gz-medal" aria-label="Turn north up" title="North up" onclick={() => map?.resetNorthPitch()}><Icon name="north" /></button>
      <button
        type="button"
        class="gz-medal"
        style:--medal-fill="var(--rubric)"
        aria-pressed={drillMode}
        aria-label="Look beneath a spot: click the map to see every state that held it"
        title="Look beneath a spot"
        onclick={handleDrillToggle}
      >
        <Icon name="beneath" />
      </button>
    </div>
  </div>

  <p class="map-credit">
    {#if focusName}
      <span class="focus-swatch" aria-hidden="true"></span>
      <span>In focus: <strong>{focusName}</strong> · </span>
    {/if}
    <span>Borders: Cliopatria v0.2.0, CC BY 4.0{index.tiles.reliefTemplate ? " · Relief: Natural Earth, public domain" : ""}</span>
  </p>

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
          <p class="inspect-meta">{inspectionCard.span} · Cliopatria border</p>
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
          {inspectionCard.homeland ? "Language family homeland" : "Glottolog 5.3 language"} · {inspectionCard.macroarea}
        </p>
        <p class="inspect-summary">Family: <strong>{inspectionCard.family}</strong></p>
      {:else if inspectionCard.kind === "arc"}
        <p class="inspect-meta">{inspectionCard.kindLabel} · {inspectionCard.route}</p>
        <p class="inspect-summary">{inspectionCard.summary}</p>
        <ModelNote certainty="may" />
      {:else if inspectionCard.kind === "artifact"}
        <div class="inspect-badge-row">
          <span class="inspect-pill" class:mint={inspectionCard.artifactKind === "mint" || inspectionCard.artifactKind === "hoard"}>
            {inspectionCard.providerLabel}
          </span>
          <span class="inspect-repo">{inspectionCard.repository}</span>
        </div>
        {#if inspectionCard.thumbUrl}
          <img
            decoding="async"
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
                Museum record ↗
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
                Open record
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
          Open dossier →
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
        Look beneath this spot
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
    background: var(--paper);
  }
  .globe-wrap.drill-mode :global(.maplibregl-canvas) {
    cursor: crosshair;
  }
  .globe-canvas {
    width: 100%;
    height: 100%;
  }
  .map-failed {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 24px;
    text-align: center;
    color: var(--muted);
  }
  .map-failed p {
    max-width: 30em;
    margin: 0;
    font-size: 14px;
    line-height: 1.55;
  }
  .map-failed .lead {
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
    color: var(--ink);
  }
  .labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 3;
  }
  .polity-label {
    position: absolute;
    transform: translate(-50%, -50%);
    font-family: var(--serif);
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--ink);
    white-space: nowrap;
    text-shadow:
      0 0 3px var(--paper),
      0 0 3px var(--paper),
      0 0 5px var(--paper);
  }
  .polity-label.major {
    font-size: 13px;
    letter-spacing: 0.22em;
  }
  .polity-label.focus {
    color: var(--rubric);
  }
  .sea-label {
    position: absolute;
    transform: translate(-50%, -50%);
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0.08em;
    color: color-mix(in srgb, var(--lapis) 80%, var(--ink));
    white-space: nowrap;
    text-shadow: 0 0 3px var(--paper), 0 0 6px var(--paper);
  }
  .sea-label.ocean {
    font-size: 14px;
    letter-spacing: 0.32em;
  }
  .map-controls[hidden],
  .tools-toggle {
    display: none;
  }
  .map-controls {
    position: absolute;
    top: 22px;
    right: 22px;
    z-index: 5;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .group {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .map-controls .gz-medal {
    --medal-size: 36px;
    position: relative;
  }
  .map-controls .group + .group {
    padding-top: 12px;
    border-top: 1px solid var(--line-strong);
  }
  .map-controls .gz-medal[aria-pressed="true"] {
    color: var(--medal-fill, var(--rubric));
  }
  .map-controls .gz-medal[aria-pressed="true"]::before {
    content: "";
    position: absolute;
    left: -6px;
    top: 9px;
    bottom: 9px;
    width: 1.5px;
    background: currentColor;
  }
  .map-credit {
    position: absolute;
    left: 24px;
    bottom: 18px;
    z-index: 4;
    margin: 0;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 6px;
    max-width: calc(100% - 48px);
    font-size: 13px;
    color: var(--muted);
    text-shadow: 0 0 4px var(--paper);
  }
  .map-credit strong {
    color: var(--ink);
    font-weight: 600;
  }
  .focus-swatch {
    width: 12px;
    height: 12px;
    border-radius: 4px;
    background: var(--focus-polity);
  }
  .inspect-card {
    position: absolute;
    bottom: 52px;
    left: 24px;
    z-index: 8;
    width: min(300px, calc(100% - 48px));
    max-height: min(62vh, 460px);
    overflow-y: auto;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 14px;
    box-shadow: var(--shadow-pop);
    padding: 16px 18px 14px;
  }
  .inspect-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
  }
  .inspect-head strong {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.3;
  }
  .close-mini {
    flex: none;
    width: 36px;
    height: 36px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--paper);
    color: var(--ink-2);
    font-size: 17px;
    font-weight: 400;
    line-height: 1;
  }
  .inspect-meta {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--muted);
  }
  .inspect-summary {
    margin: 8px 0 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .inspect-link {
    display: inline-block;
    margin-top: 8px;
    font-size: 14px;
    font-weight: 500;
  }
  .inspect-badge-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
    font-size: 13px;
    color: var(--muted);
  }
  .inspect-pill {
    font-weight: 600;
    color: var(--kind-object);
  }
  .inspect-pill.mint {
    color: var(--kind-event);
  }
  .inspect-thumb {
    display: block;
    width: 100%;
    max-height: 180px;
    object-fit: contain;
    margin-top: 10px;
    background: var(--field);
  }
  .inspect-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    align-items: center;
  }
  .inspect-quote {
    margin: 10px 0 0;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink);
  }
  .ground-doors {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--line);
  }
  .doors-label {
    font-size: 13px;
    color: var(--muted);
    margin-bottom: 4px;
  }
  .ground-door-btn {
    display: flex;
    align-items: center;
    min-height: 40px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--lapis);
    font-size: 14px;
    font-weight: 500;
    text-align: left;
  }
  .ground-door-btn:hover {
    color: var(--lapis-deep);
  }
  .inspect-dossier-btn {
    margin-top: 8px;
    font-weight: 600;
  }
  .inspect-drill-btn {
    width: 100%;
    margin-top: 10px;
    padding-top: 6px;
    border-top: 1px solid var(--line);
    color: var(--ink-2);
  }
  .samples-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 8px;
    font-size: 13px;
    color: var(--ink-2);
  }
  .hover-tip {
    position: absolute;
    z-index: 9;
    max-width: 260px;
    pointer-events: none;
    padding: 9px 12px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 10px;
    box-shadow: var(--shadow-pop);
  }
  .tip-title {
    font-size: 14px;
    font-weight: 600;
  }
  .tip-detail {
    font-size: 13px;
    color: var(--muted);
    margin-top: 2px;
  }
  @media (max-width: 760px) {
    .tools-toggle:not([hidden]) {
      --medal-size: 44px;
      position: absolute;
      top: 56px;
      right: 8px;
      z-index: 6;
      display: inline-flex;
      background: var(--paper);
      border-radius: 50%;
    }
    .map-controls {
      top: 104px;
      right: 8px;
      gap: 10px;
      padding: 8px 4px;
      background: var(--paper);
      border-top: 2px solid var(--ink);
    }
    .map-controls:not(.open) {
      display: none;
    }
    .map-controls .group:nth-child(2) {
      display: none;
    }
    .map-controls .gz-medal {
      --medal-size: 36px;
    }
    .map-credit {
      left: 16px;
      right: 16px;
      bottom: 8px;
      font-size: 11.5px;
      line-height: 1.35;
    }
    .inspect-card {
      left: 12px;
      bottom: 36px;
    }
  }
</style>
