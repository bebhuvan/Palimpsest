<script lang="ts">
import {
  type AtlasIndex,
  type ConnectionArc,
  type Coords,
  type Dossier,
  eraTileIdForYear,
  formatYear,
  formatYearSpan,
  type HistoricalCity,
  LENS_META,
  type LanguagePoint,
  type MapLens,
  type Year,
} from "@atlas/schema";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { onMount } from "svelte";
import {
  arcEndpointsToGeoJson,
  arcsToGeoJson,
  beaconsToGeoJson,
  citiesToGeoJson,
  peoplesToGeoJson,
} from "#lib/geo-arcs.ts";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples: LanguagePoint[];
  year: Year;
  lens: MapLens;
  activeDossier: Dossier | null;
  highlightedArcId: string | null;
  flyTarget: { coords: Coords; zoom: number; nonce: number } | null;
  onSelectDossier: (slug: string, jumpYear?: Year) => void;
}

const {
  index,
  cities,
  peoples,
  year,
  lens,
  activeDossier,
  highlightedArcId,
  flyTarget,
  onSelectDossier,
}: Props = $props();

let containerEl: HTMLDivElement | undefined = $state();
let map: MapLibreMap | null = $state(null);
let mapReady = $state(false);
let projection = $state<"globe" | "mercator">("globe");
let loadedEraId = $state<string | null>(null);
let hoverTip = $state<{ x: number; y: number; title: string; detail: string } | null>(null);
let clickedPolity = $state<{ name: string; span: string; wikidata: string } | null>(null);

const visibleArcs = $derived.by((): ConnectionArc[] => {
  if (activeDossier !== null) return activeDossier.connections;
  return index.globalArcs.filter((a) => lens === "realms" || a.lens === lens);
});

function eraTileFor(y: Year) {
  const id = eraTileIdForYear(y);
  return index.tiles.eras.find((e) => e.id === id) ?? index.tiles.eras[0];
}

function syncDataToMap() {
  if (!map || !mapReady) return;
  const activeEra = eraTileFor(year);
  if (activeEra && loadedEraId !== activeEra.id) {
    const src = map.getSource("polities-src") as { setUrl?: (u: string) => void } | undefined;
    const url = `pmtiles://${window.location.origin}/${activeEra.file}`;
    if (src?.setUrl) {
      src.setUrl(url);
      loadedEraId = activeEra.id;
    }
  }

  const polityFilter: ["all", ["<=", ["get", string], number], [">=", ["get", string], number]] = [
    "all",
    ["<=", ["get", "fromYear"], year],
    [">=", ["get", "toYear"], year],
  ];
  if (map.getLayer("polities-fill")) map.setFilter("polities-fill", polityFilter);
  if (map.getLayer("polities-line")) map.setFilter("polities-line", polityFilter);

  const citySrc = map.getSource("cities-src") as GeoJSONSource | undefined;
  citySrc?.setData(citiesToGeoJson(cities, year));

  const peoplesSrc = map.getSource("peoples-src") as GeoJSONSource | undefined;
  peoplesSrc?.setData(peoplesToGeoJson(peoples, year));

  const arcsSrc = map.getSource("arcs-src") as GeoJSONSource | undefined;
  arcsSrc?.setData(arcsToGeoJson(visibleArcs, highlightedArcId));

  const endpointsSrc = map.getSource("arc-endpoints-src") as GeoJSONSource | undefined;
  endpointsSrc?.setData(arcEndpointsToGeoJson(visibleArcs));

  const beaconsSrc = map.getSource("beacons-src") as GeoJSONSource | undefined;
  beaconsSrc?.setData(beaconsToGeoJson(index.beacons, year, activeDossier?.slug ?? null));

  const showPeoples = lens === "realms" ? "visible" : "none";
  if (map.getLayer("peoples-dots")) {
    map.setLayoutProperty("peoples-dots", "visibility", showPeoples);
  }
  const showCities = lens === "realms" || lens === "exchange" ? "visible" : "none";
  if (map.getLayer("cities-dots")) {
    map.setLayoutProperty("cities-dots", "visibility", showCities);
  }
  if (map.getLayer("cities-labels")) {
    map.setLayoutProperty("cities-labels", "visibility", showCities);
  }

  const polityOpacity = lens === "realms" ? 0.34 : 0.14;
  if (map.getLayer("polities-fill")) {
    map.setPaintProperty("polities-fill", "fill-opacity", polityOpacity);
  }
}

$effect(() => {
  year;
  lens;
  cities;
  peoples;
  activeDossier;
  highlightedArcId;
  syncDataToMap();
});

$effect(() => {
  if (!map || !mapReady || !flyTarget) return;
  map.flyTo({ center: flyTarget.coords, zoom: flyTarget.zoom, duration: 950, essential: true });
});

function toggleProjection() {
  projection = projection === "globe" ? "mercator" : "globe";
  if (map && mapReady) {
    map.setProjection({ type: projection });
  }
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

    const m = new maplibregl.Map({
      container: containerEl,
      center: activeDossier?.coords ?? [68, 22],
      zoom: activeDossier?.zoom ?? 2.35,
      attributionControl: { compact: true },
      style: {
        version: 8,
        sources: {
          "land-src": {
            type: "vector",
            url: `pmtiles://${origin}/${index.tiles.landFile}`,
          },
          "polities-src": {
            type: "vector",
            url: `pmtiles://${origin}/${startEra?.file ?? index.tiles.eras[0]?.file ?? ""}`,
          },
          "cities-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          "peoples-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          "arcs-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          "arc-endpoints-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          "beacons-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
        },
        layers: [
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
              "fill-opacity": 0.34,
            },
          },
          {
            id: "polities-line",
            type: "line",
            source: "polities-src",
            "source-layer": "polities",
            paint: { "line-color": "#64748b", "line-width": 0.85, "line-opacity": 0.65 },
          },
          {
            id: "peoples-dots",
            type: "circle",
            source: "peoples-src",
            minzoom: 2,
            paint: {
              "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 1.8, 6, 3.6],
              "circle-color": [
                "match",
                ["get", "macroarea"],
                "Africa",
                "#1b7a6e",
                "Eurasia",
                "#26547c",
                "Papunesia",
                "#b87d1e",
                "South America",
                "#c83e2b",
                "North America",
                "#7c3aed",
                "#475569",
              ],
              "circle-opacity": 0.42,
            },
          },
          {
            id: "cities-dots",
            type: "circle",
            source: "cities-src",
            paint: {
              "circle-radius": ["get", "radius"],
              "circle-color": "#1e293b",
              "circle-stroke-width": 1.2,
              "circle-stroke-color": "#ffffff",
              "circle-opacity": 0.82,
            },
          },
          {
            id: "cities-labels",
            type: "symbol",
            source: "cities-src",
            minzoom: 3.4,
            layout: {
              "text-field": ["get", "name"],
              "text-size": 10.5,
              "text-offset": [0, 1.15],
              "text-optional": true,
            },
            paint: {
              "text-color": "#1e293b",
              "text-halo-color": "#ffffff",
              "text-halo-width": 1.2,
            },
          },
          {
            id: "arcs-halo",
            type: "line",
            source: "arcs-src",
            paint: {
              "line-color": "#ffffff",
              "line-width": ["case", ["==", ["get", "highlighted"], 1], 6, 3.5],
              "line-opacity": 0.72,
            },
          },
          {
            id: "arcs-core",
            type: "line",
            source: "arcs-src",
            paint: {
              "line-color": [
                "match",
                ["get", "kind"],
                "trade",
                "#1b7a6e",
                "letter",
                "#7c3aed",
                "conflict",
                "#c83e2b",
                "idea",
                "#b87d1e",
                "#26547c",
              ],
              "line-width": ["case", ["==", ["get", "highlighted"], 1], 3.8, 2.0],
              "line-opacity": ["case", ["==", ["get", "highlighted"], 1], 1, 0.85],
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
              "circle-stroke-color": "#11161f",
            },
          },
          {
            id: "beacons-halo",
            type: "circle",
            source: "beacons-src",
            paint: {
              "circle-radius": ["case", ["==", ["get", "active"], 1], 14, ["==", ["get", "inSpan"], 1], 11, 7],
              "circle-color": [
                "case",
                ["==", ["get", "active"], 1],
                "rgba(200, 62, 43, 0.25)",
                "rgba(38, 84, 124, 0.18)",
              ],
            },
          },
          {
            id: "beacons-core",
            type: "circle",
            source: "beacons-src",
            paint: {
              "circle-radius": ["case", ["==", ["get", "active"], 1], 7.5, ["==", ["get", "inSpan"], 1], 6, 4.2],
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
            paint: {
              "text-color": "#11161f",
              "text-halo-color": "#ffffff",
              "text-halo-width": 1.6,
            },
          },
        ],
      },
    });

    instance = m;
    map = m;

    m.on("load", () => {
      if (!active) return;
      m.setProjection({ type: projection });
      mapReady = true;
      syncDataToMap();
    });

    m.on("click", "beacons-core", (ev) => {
      const feature = ev.features?.[0];
      const slug = feature?.properties?.dossierSlug;
      const beaconYear = Number(feature?.properties?.year);
      if (typeof slug === "string" && slug !== "") {
        clickedPolity = null;
        onSelectDossier(slug, Number.isFinite(beaconYear) ? (beaconYear as Year) : undefined);
      }
    });

    m.on("click", "polities-fill", (ev) => {
      const beaconHits = m.queryRenderedFeatures(ev.point, { layers: ["beacons-core"] });
      if (beaconHits.length > 0) return;
      const props = ev.features?.[0]?.properties;
      if (!props?.name) return;
      const fromY = Number(props.fromYear);
      const toY = Number(props.toYear);
      clickedPolity = {
        name: String(props.name),
        span:
          Number.isFinite(fromY) && Number.isFinite(toY) && fromY !== 0 && toY !== 0
            ? formatYearSpan(fromY as Year, toY as Year)
            : "",
        wikidata: props.wikidata ? String(props.wikidata) : "",
      };
    });

    const interactiveLayers = ["beacons-core", "cities-dots", "peoples-dots", "arcs-core", "polities-fill"];
    for (const layerId of interactiveLayers) {
      m.on("mouseenter", layerId, () => {
        m.getCanvas().style.cursor = "pointer";
      });
      m.on("mouseleave", layerId, () => {
        m.getCanvas().style.cursor = "";
        hoverTip = null;
      });
    }

    m.on("mousemove", (ev) => {
      const hits = m.queryRenderedFeatures(ev.point, {
        layers: ["beacons-core", "arcs-core", "cities-dots", "peoples-dots", "polities-fill"],
      });
      const top = hits[0];
      if (!top) {
        hoverTip = null;
        return;
      }
      const p = top.properties ?? {};
      if (top.layer.id === "beacons-core") {
        hoverTip = { x: ev.point.x, y: ev.point.y, title: String(p.title ?? ""), detail: String(p.hook ?? "") };
      } else if (top.layer.id === "arcs-core") {
        hoverTip = {
          x: ev.point.x,
          y: ev.point.y,
          title: String(p.label ?? ""),
          detail: `${p.fromName ?? ""} → ${p.toName ?? ""}`,
        };
      } else if (top.layer.id === "cities-dots") {
        hoverTip = {
          x: ev.point.x,
          y: ev.point.y,
          title: `${p.name ?? ""} (${formatYear(year)})`,
          detail: `Est. pop. ${Number(p.pop ?? 0).toLocaleString()} · ${p.country ?? ""}`,
        };
      } else if (top.layer.id === "peoples-dots") {
        hoverTip = {
          x: ev.point.x,
          y: ev.point.y,
          title: String(p.name ?? ""),
          detail: `Language (${p.macroarea ?? ""}) · Family ${p.family ?? ""}`,
        };
      } else if (top.layer.id === "polities-fill") {
        hoverTip = {
          x: ev.point.x,
          y: ev.point.y,
          title: String(p.name ?? ""),
          detail: `Active at ${formatYear(year)} · Cliopatria`,
        };
      }
    });

    observer = new ResizeObserver(() => m.resize());
    observer.observe(containerEl);
  })();

  return () => {
    active = false;
    observer?.disconnect();
    instance?.remove();
    map = null;
    mapReady = false;
  };
});
</script>

<div class="globe-wrap">
  <div bind:this={containerEl} class="globe-canvas" aria-label="Interactive historical globe"></div>

  <div class="canvas-hud">
    <div class="lens-badge" style:--lens-color={LENS_META[lens].color}>
      <span class="dot"></span>
      <span>{LENS_META[lens].label}</span>
    </div>
    <button type="button" class="proj-btn" onclick={toggleProjection}>
      {projection === "globe" ? "3D Globe · Switch Flat" : "2D Flat · Switch Globe"}
    </button>
  </div>

  {#if clickedPolity}
    <div class="polity-card">
      <div class="polity-head">
        <strong>{clickedPolity.name}</strong>
        <button type="button" class="close-mini" onclick={() => (clickedPolity = null)} aria-label="Close">×</button>
      </div>
      {#if clickedPolity.span}
        <p class="polity-meta">{clickedPolity.span} · Cliopatria boundary</p>
      {/if}
      {#if clickedPolity.wikidata}
        <a
          class="polity-link"
          href={`https://www.wikidata.org/wiki/${clickedPolity.wikidata}`}
          target="_blank"
          rel="noreferrer"
        >
          Wikidata {clickedPolity.wikidata} ↗
        </a>
      {/if}
      <p class="polity-note">Click any crimson Story Beacon to open a full multi-lens dossier.</p>
    </div>
  {/if}

  {#if hoverTip}
    <div class="hover-tip" style:left={`${hoverTip.x + 14}px`} style:top={`${hoverTip.y + 14}px`}>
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
  .globe-canvas {
    width: 100%;
    height: 100%;
  }
  .canvas-hud {
    position: absolute;
    top: 12px;
    left: 14px;
    display: flex;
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
    background: rgba(255, 255, 255, 0.92);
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
    background: rgba(255, 255, 255, 0.92);
    font-size: 12px;
    font-weight: 500;
    box-shadow: var(--shadow-sm);
  }
  .proj-btn:hover {
    background: #ffffff;
    border-color: var(--border-strong);
  }
  .polity-card {
    position: absolute;
    bottom: 16px;
    left: 14px;
    z-index: 6;
    max-width: 280px;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 11px 13px;
    box-shadow: var(--shadow-md);
    font-size: 12.5px;
  }
  .polity-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .close-mini {
    border: none;
    background: transparent;
    font-size: 16px;
    line-height: 1;
    color: var(--ink-muted);
  }
  .polity-meta {
    margin: 4px 0;
    color: var(--ink-secondary);
  }
  .polity-note {
    margin: 6px 0 0;
    color: var(--ink-muted);
    font-size: 11.5px;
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
