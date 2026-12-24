<script lang="ts">
/**
 * A still map plate for a record's page: relief, the borders of one year, the record's routes and
 * places. Two styles: "tone" (duotone, for covers: only the subject realm banded, read from the
 * --plate-* custom properties) and "night" (the globe's full-colour palette, for night grounds).
 * MapLibre loads only when the plate is about to be seen, so the page's text never waits for it.
 */
import { type Coords, PolityTonesSchema, type Year } from "@palimpsest/schema";
import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { onMount } from "svelte";
import { dataUrl, resolveTilePmtilesUrl, tileOrigin } from "#lib/api.ts";
import { MAP, polityToneExpression } from "#lib/glaze.ts";
import { type PlacedPlateLabel, placePlateLabels } from "#lib/plate-labels.ts";

export interface PlateTiles {
  landFile: string;
  reliefFile?: string | undefined;
  eras: readonly { file: string; startYear: number; endYear: number }[];
}

interface Props {
  mode: "tone" | "night";
  year: Year;
  tiles: PlateTiles;
  /** The realm to band, by its name in the border tiles. */
  realm?: string | null;
  stops: readonly { name: string; coords: Coords; focal?: boolean }[];
  legs: readonly { from: Coords; to: Coords; dashed: boolean; color?: string }[];
  label: string;
  /** The story's own sea, where it has one; else the map's blue. */
  sea?: string | undefined;
}

const { mode, year, tiles, realm = null, stops, legs, label, sea = MAP.ocean }: Props = $props();

let frameEl = $state<HTMLDivElement>();
let mapEl = $state<HTMLDivElement>();
let ready = $state(false);
let placed = $state<PlacedPlateLabel[]>([]);
let measureEls: HTMLSpanElement[] = $state([]);

/**
 * A leg as a gentle bow on the Mercator plate, not a ruled line. The line is approximate either way
 * (the caption says so); a curve does not claim to be a surveyed route.
 */
function bowed(from: Coords, to: Coords): Coords[] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const side = dx >= 0 ? 1 : -1;
  const [cx, cy] = [(from[0] + to[0]) / 2 - dy * 0.16 * side, (from[1] + to[1]) / 2 + dx * 0.16 * side];
  return Array.from({ length: 33 }, (_, i): Coords => {
    const t = i / 32;
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return [a * from[0] + b * cx + c * to[0], a * from[1] + b * cy + c * to[1]];
  });
}

const css = (name: string, fallback: string) =>
  (frameEl ? getComputedStyle(frameEl).getPropertyValue(name).trim() : "") || fallback;

/** Borders alive in the year, without the bracketed placeholder shapes the border data carries. */
const inYear = (y: Year) =>
  [
    "all",
    ["<=", ["get", "fromYear"], y],
    [">=", ["get", "toYear"], y],
    ["!=", ["index-of", "(", ["get", "name"]], 0],
  ] as never;

function letter(m: MapLibreMap) {
  if (!frameEl) return;
  const { clientWidth: width, clientHeight: height } = frameEl;
  placed = placePlateLabels(
    stops.map((s, i) => {
      const pt = m.project(s.coords);
      return {
        name: s.name,
        x: pt.x,
        y: pt.y,
        width: measureEls[i]?.offsetWidth ?? s.name.length * 7,
        height: measureEls[i]?.offsetHeight ?? 16,
        focal: Boolean(s.focal),
      };
    }),
    { width, height },
  );
}

function build(maplibregl: typeof import("maplibre-gl")) {
  if (!mapEl) return null;
  const origin = tileOrigin(window.location.origin);
  const era = tiles.eras.find((e) => year >= e.startYear && year <= e.endYear) ?? tiles.eras[0];
  const tone = mode === "tone";
  const ink = tone ? css("--plate-ink", "#0e1116") : MAP.label;
  const band = tone ? css("--plate-band", "#1a6650") : MAP.focus;
  const routeColor = ["coalesce", ["get", "color"], ink];
  const sources: Record<string, object> = {
    land: { type: "vector", maxzoom: 7, url: resolveTilePmtilesUrl(tiles.landFile, origin) },
    borders: { type: "vector", maxzoom: 7, url: resolveTilePmtilesUrl(era?.file ?? "", origin) },
    legs: {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: legs.map((l) => ({
          type: "Feature",
          properties: { dashed: l.dashed ? 1 : 0, ...(l.color ? { color: l.color } : {}) },
          geometry: { type: "LineString", coordinates: bowed(l.from, l.to) },
        })),
      },
    },
    stops: {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: stops.map((s) => ({
          type: "Feature",
          properties: { focal: s.focal ? 1 : 0 },
          geometry: { type: "Point", coordinates: s.coords },
        })),
      },
    },
  };
  if (tiles.reliefFile) {
    sources.relief = { type: "raster", url: resolveTilePmtilesUrl(tiles.reliefFile, origin), tileSize: 256, maxzoom: 5 };
  }
  const realmFilter = ["all", inYear(year), ["==", ["get", "name"], realm ?? ""]] as never;
  const layers: object[] = [
    { id: "sea", type: "background", paint: { "background-color": tone ? css("--plate-sea", "#124738") : sea } },
    {
      id: "land",
      type: "fill",
      source: "land",
      "source-layer": "land",
      paint: { "fill-color": tone ? css("--plate-land", "#e4edea") : MAP.land },
    },
    ...(tiles.reliefFile ? [{ id: "relief", type: "raster", source: "relief", paint: { "raster-opacity": 0.7 } }] : []),
    ...(tone
      ? []
      : [
          {
            id: "realm-fill",
            type: "fill",
            source: "borders",
            "source-layer": "polities",
            filter: inYear(year),
            paint: { "fill-color": MAP.tones[0], "fill-opacity": 0.3 },
          },
          {
            id: "realm-ribbon",
            type: "line",
            source: "borders",
            "source-layer": "polities",
            filter: inYear(year),
            paint: { "line-color": MAP.toneEdges[0], "line-width": 5, "line-offset": 2.5, "line-blur": 1.2, "line-opacity": 0.8 },
          },
        ]),
    {
      id: "borders",
      type: "line",
      source: "borders",
      "source-layer": "polities",
      filter: inYear(year),
      paint: { "line-color": ink, "line-width": 0.6, "line-opacity": tone ? Number(css("--plate-border-alpha", "0.22")) : 0.6 },
    },
    {
      id: "subject-fill",
      type: "fill",
      source: "borders",
      "source-layer": "polities",
      filter: realmFilter,
      paint: { "fill-color": band, "fill-opacity": tone ? 0.22 : 0.18 },
    },
    {
      id: "subject-band",
      type: "line",
      source: "borders",
      "source-layer": "polities",
      filter: realmFilter,
      layout: { "line-join": "round" },
      paint: { "line-color": band, "line-width": 7, "line-offset": 3.5, "line-opacity": 0.85 },
    },
    {
      id: "legs-halo",
      type: "line",
      source: "legs",
      layout: { "line-cap": "round" },
      paint: { "line-color": tone ? css("--plate-land", "#ffffff") : MAP.night, "line-width": 6, "line-opacity": 0.8 },
    },
    {
      id: "legs-solid",
      type: "line",
      source: "legs",
      filter: ["==", ["get", "dashed"], 0],
      layout: { "line-cap": "round" },
      paint: { "line-color": routeColor, "line-width": 2 },
    },
    {
      id: "legs-dashed",
      type: "line",
      source: "legs",
      filter: ["==", ["get", "dashed"], 1],
      paint: { "line-color": routeColor, "line-width": 1.6, "line-dasharray": [2.5, 2.5] },
    },
    {
      id: "stops",
      type: "circle",
      source: "stops",
      paint: {
        "circle-radius": ["case", ["==", ["get", "focal"], 1], 6.5, 4.5],
        "circle-color": ["case", ["==", ["get", "focal"], 1], MAP.rubric, "#ffffff"],
        "circle-stroke-width": 2,
        "circle-stroke-color": ["case", ["==", ["get", "focal"], 1], "#ffffff", ink],
      },
    },
  ];
  const m = new maplibregl.Map({
    container: mapEl,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    style: { version: 8, sources, layers } as never,
    center: stops[0]?.coords ?? [0, 20],
    zoom: 3,
  });
  const lons = stops.map((s) => s.coords[0]);
  const lats = stops.map((s) => s.coords[1]);
  if (stops.length > 1) {
    const w = mapEl.clientWidth;
    const pad = Math.max(28, Math.min(90, w * 0.08));
    m.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      { padding: { top: pad, bottom: pad, left: pad, right: pad * 1.6 }, maxZoom: 5, animate: false },
    );
  } else {
    m.jumpTo({ zoom: 4 });
  }
  if (!tone) {
    void fetch(dataUrl("/api/v1/polity-tones.json"))
      .then(async (res) => {
        if (!res.ok) throw new Error(`polity-tones.json ${res.status}`);
        const { tones } = PolityTonesSchema.parse(await res.json());
        m.setPaintProperty("realm-fill", "fill-color", polityToneExpression(tones) as never);
        m.setPaintProperty("realm-ribbon", "line-color", polityToneExpression(tones, MAP.toneEdges) as never);
      })
      .catch((err: unknown) => console.error("Realm colours unavailable on the plate", err));
  }
  m.once("idle", () => {
    ready = true;
    letter(m);
  });
  return m;
}

onMount(() => {
  let map: MapLibreMap | null = null;
  let alive = true;
  let resize: ResizeObserver | undefined;
  const start = async () => {
    const [{ default: workerUrl }, maplibregl, { Protocol }] = await Promise.all([
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
      import("maplibre-gl"),
      import("pmtiles"),
    ]);
    if (!alive) return;
    maplibregl.setWorkerUrl(new URL(workerUrl, window.location.origin).href);
    try {
      maplibregl.addProtocol("pmtiles", new Protocol().tile);
    } catch {
      // Already registered by another map on this page.
    }
    map = build(maplibregl);
    resize = new ResizeObserver(() => {
      if (!map) return;
      map.resize();
      letter(map);
    });
    if (frameEl) resize.observe(frameEl);
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      void start();
    },
    { rootMargin: "300px" },
  );
  if (frameEl) io.observe(frameEl);
  return () => {
    alive = false;
    io.disconnect();
    resize?.disconnect();
    map?.remove();
  };
});
</script>

<div class="plate" class:night={mode === "night"} class:ready bind:this={frameEl} style:background={mode === "night" ? sea : undefined} role="img" aria-label={label}>
  <div class="map" bind:this={mapEl}></div>
  <div class="letters" aria-hidden="true">
    {#each stops as s, i (s.name)}
      <span class="measure" class:focal={s.focal} bind:this={measureEls[i]}>{s.name}</span>
    {/each}
    {#if ready}
      {#each placed as p (p.name)}
        <span class="name" class:focal={stops.find((s) => s.name === p.name)?.focal} style:left={`${p.left}px`} style:top={`${p.top}px`}
          >{p.name}</span
        >
      {/each}
    {/if}
  </div>
</div>

<style>
  .plate {
    position: relative;
    overflow: hidden;
    background: var(--plate-sea, var(--night));
  }
  .plate.night {
    background: var(--map-ocean, var(--night));
    --plate-ink: var(--map-label);
    --plate-land: var(--map-land);
  }
  .map {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 400ms ease;
  }
  .ready .map {
    opacity: 1;
  }
  .letters {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .measure,
  .name {
    position: absolute;
    white-space: nowrap;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.2;
    color: var(--map-place);
    text-shadow:
      0 0 1px var(--map-land),
      0 0 3px var(--map-land),
      0 0 5px var(--map-land);
  }
  .measure {
    visibility: hidden;
    left: 0;
    top: 0;
  }
  .measure.focal,
  .name.focal {
    font-size: var(--fs-item);
  }
  @media (prefers-reduced-motion: reduce) {
    .map {
      transition: none;
    }
  }
</style>
