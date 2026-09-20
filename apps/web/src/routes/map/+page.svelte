<script lang="ts">
  import { onMount } from "svelte";
  import type { TilesManifest } from "@palimpsest/contracts";
  import GroundPanel from "$lib/GroundPanel.svelte";
  import PolityPanel from "$lib/PolityPanel.svelte";
  import { clickedPolities, type PolitySkeleton } from "$lib/place";
  import { loadPointLayers } from "$lib/release";
  import type { PointLayers } from "@palimpsest/contracts";
  import {
    TIMELINE_MAX,
    type TimelineBand,
    bandForYear,
    detailYearFilter,
    formatYear,
    scaleForYear,
    validatedBands,
    yearFilter,
    yearForScale,
  } from "$lib/timeline";

  // The map runtime (~1MB) never ships in the app shell (I9): it is imported
  // here, on this route, after first paint. Everything it reads is build-time
  // R2 data — no live source queries in the visitor app (I6).
  const BASE_ATTRIBUTION =
    'Polity shapes: <a href="https://github.com/Seshat-Global-History-Databank/cliopatria" target="_blank" rel="noreferrer">Seshat Databank / Cliopatria v0.2.0</a> (CC BY 4.0) · Land: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>';
  const DETAIL_ATTRIBUTION =
    ' · City detail: <a href="https://www.openhistoricalmap.org/" target="_blank" rel="noreferrer">OpenHistoricalMap</a> (CC0)';
  // The visitor lands on the year with a published page to read.
  const ARRIVAL_YEAR = 1543;

  let manifest: TilesManifest | null = $state(null);
  let loadError: string | null = $state(null);
  let status: string = $state("loading map runtime…");
  let activeEra: string | null = $state(null);
  let loadingEra: string | null = $state(null);
  let bands: TimelineBand[] = $state([]);
  let scale: number = $state(0);
  let mapEl: HTMLDivElement | null = $state(null);
  // The clicked polity set (⑫): null when nothing is clicked or the click
  // landed on open water.
  let clicked: { polities: PolitySkeleton[]; unreadable: number } | null = $state(null);
  // Who walked this ground (P4 ㉘): the geolocate panel, opened on demand.
  let groundOpen = $state(false);
  // Increments on every era tileset load; stale once-handlers compare against it.
  let loadToken = 0;
  // The MapLibre instance stays outside rune reactivity — it is a mutable
  // handle, never rendered state.
  let mapInstance: import("maplibre-gl").Map | null = null;
  // Entity point layers (P3 ㉓): verified release bytes; colored by the place's
  // first matching lens. Filtering per lens arrives with the lens picker (㉔).
  let pointLayers: PointLayers | null = $state(null);
  const LENS_COLORS: Record<string, string> = {
    "power-conflict": "#8c2f39",
    "belief-meaning": "#4a6fa5",
    "knowledge-ideas": "#3a6b35",
    "society-culture": "#8a5a9e",
    "exchange-movement": "#b07d3a",
    "crisis-catastrophe": "#444444",
  };
  const lensLegend = $derived(
    pointLayers
      ? pointLayers.layers
          .map((l) => ({ lens: l.lens, count: l.points.length, color: LENS_COLORS[l.lens] }))
          .filter((l) => l.count > 0)
      : [],
  );

  // The ㉕b OHM city-detail layer: which projected kind each layer draws.
  // `other` rides every layer (named aqueducts/sites/points with no class tag);
  // the `route` class stays dark by owner decision (its lens grammar waits on
  // the parked ㉔ pick + ㉗); `boundary` never enters the archive (full-region
  // geometry, and the polities layer already covers extents).
  const DETAIL_KINDS = {
    fill: ["building", "water", "green", "other"],
    line: ["road", "rail", "wall", "other"],
  } as const;

  function detailFilter(
    layer: keyof typeof DETAIL_KINDS,
    selected: number,
  ): import("maplibre-gl").FilterSpecification {
    return [
      "all",
      ["in", ["get", "kind"], ["literal", [...DETAIL_KINDS[layer]]]],
      detailYearFilter(selected),
    ];
  }

  /** Any point geometry renders, whatever its class tag says. */
  function detailPointFilter(selected: number): import("maplibre-gl").FilterSpecification {
    return ["all", ["==", ["geometry-type"], "Point"], detailYearFilter(selected)];
  }

  const year = $derived(bands.length > 0 ? yearForScale(bands, scale) : null);
  const loadingBand = $derived(bands.find((band) => band.id === loadingEra) ?? null);
  const cliopatriaPin = $derived(
    manifest?.sources.find((source) => source.sourceId === "cliopatria") ?? null,
  );

  onMount(() => {
    void boot();
  });

  async function boot(): Promise<void> {
    try {
      const response = await fetch("/data/tiles/manifest.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`tiles manifest: HTTP ${response.status}`);
      manifest = (await response.json()) as TilesManifest;
      bands = validatedBands(
        manifest.eras.map((era) => ({
          id: era.id,
          startYear: era.startYear,
          endYear: era.endYear,
        })),
      );
      scale = scaleForYear(bands, ARRIVAL_YEAR);

      const [{ default: maplibregl }, pmtiles] = await Promise.all([
        import("maplibre-gl"),
        import("pmtiles"),
      ]);
      await import("maplibre-gl/dist/maplibre-gl.css");

      const protocol = new pmtiles.Protocol();
      maplibregl.addProtocol("pmtiles", protocol.tile);

      const map = new maplibregl.Map({
        container: mapEl!,
        attributionControl: false,
        // Mercator: this maplibre build (5.24) offers only mercator/globe — no
        // flat equirectangular frame. Recorded as the ⑪ cartography decision.
        style: {
          version: 8,
          sources: {
            land: { type: "vector", url: `pmtiles:///data/${manifest.base.file}` },
          },
          layers: [
            { id: "ocean", type: "background", paint: { "background-color": "#d7e3e8" } },
            {
              id: "land",
              type: "fill",
              source: "land",
              "source-layer": "land",
              paint: { "fill-color": "#f1ede4" },
            },
            {
              id: "land-outline",
              type: "line",
              source: "land",
              "source-layer": "land",
              paint: { "line-color": "#b9b2a4", "line-width": 0.6 },
            },
          ],
        },
      });
      map.addControl(
        new maplibregl.AttributionControl({
          compact: true,
          customAttribution: manifest.detail
            ? BASE_ATTRIBUTION + DETAIL_ATTRIBUTION
            : BASE_ATTRIBUTION,
        }),
      );
      status = "tiles ready";
      mapInstance = map;
      // Debug/test hook: lets the browser gate probe real map state without
      // reaching into closures.
      (window as { __palimpsestMap?: unknown }).__palimpsestMap = map;
      bindClickSidebar(map);
      // Sources and layers can only touch a loaded style.
      await new Promise<void>((resolve, reject) => {
        map.once("load", () => resolve());
        map.once("error", () => reject(new Error("map style failed to load")));
      });
      // OHM city detail (P3 ㉕b): the 13 briefing cities' bounded extracts, z8+
      // only. The scrubber year must sit inside the feature's real span AND the
      // place's ±25-year moment window — outside it the extract evidences
      // nothing, so a 1930-scrubbed Constantinople shows no 1453 walls.
      if (manifest.detail) {
        const detail = manifest.detail;
        map.addSource("ohm-detail", {
          type: "vector",
          url: `pmtiles:///data/${detail.file}`,
          maxzoom: detail.maxZoom,
        });
        const filterYear = year ?? ARRIVAL_YEAR;
        map.addLayer({
          id: "detail-fill",
          type: "fill",
          source: "ohm-detail",
          "source-layer": "detail",
          minzoom: detail.minZoom,
          filter: detailFilter("fill", filterYear),
          paint: {
            "fill-color": [
              "match",
              ["get", "kind"],
              "water",
              "#9fc0d2",
              "green",
              "#b3bd97",
              "building",
              "#a8927e",
              "#a8927e",
            ],
            "fill-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              detail.minZoom,
              0.2,
              12,
              0.35,
              14,
              0.5,
            ],
          },
        });
        map.addLayer({
          id: "detail-line",
          type: "line",
          source: "ohm-detail",
          "source-layer": "detail",
          minzoom: detail.minZoom,
          filter: detailFilter("line", filterYear),
          paint: {
            "line-color": [
              "match",
              ["get", "kind"],
              "rail",
              "#7d7368",
              "wall",
              "#6f5945",
              "road",
              "#a6957f",
              "#a6957f",
            ],
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              detail.minZoom,
              0.5,
              12,
              1.1,
              14,
              2.2,
            ],
            "line-opacity": 0.85,
          },
        });
        map.addLayer({
          id: "detail-point",
          type: "circle",
          source: "ohm-detail",
          "source-layer": "detail",
          minzoom: detail.minZoom,
          filter: detailPointFilter(filterYear),
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], detail.minZoom, 2.5, 14, 6],
            "circle-color": "#5f4f42",
            "circle-opacity": 0.85,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 0.8,
            "circle-stroke-opacity": 0.85,
          },
        });
      }
      // Entity points (P3 ㉣): checksum-verified release bytes; a missing or
      // drifted artifact leaves the map polities-only — honest, not broken.
      try {
        pointLayers = await loadPointLayers();
        const features = pointLayers.layers.flatMap((layer) =>
          layer.points.map((point) => ({
            type: "Feature" as const,
            geometry: { type: "Point" as const, coordinates: [point.lon, point.lat] },
            properties: {
              name: point.name,
              lens: layer.lens,
              color: LENS_COLORS[layer.lens] ?? "#444444",
              people: point.people,
              conflicts: point.conflicts,
            },
          })),
        );
        map.addSource("entity-points", {
          type: "geojson",
          data: { type: "FeatureCollection", features },
        });
        map.addLayer({
          id: "entity-points",
          type: "circle",
          source: "entity-points",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 3, 5, 6],
            "circle-color": ["get", "color"],
            "circle-opacity": 0.75,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1,
            "circle-stroke-opacity": 0.9,
          },
        });
      } catch {
        // the polities-only map remains fully usable
      }
      syncMapToYear();
    } catch (err) {
      loadError = err instanceof Error ? err.message : String(err);
    }
  }

  function syncMapToYear(): void {
    if (!mapInstance || year === null) return;
    const band = bandForYear(bands, year);
    if (!band) return;
    if (band.id !== activeEra) showEra(mapInstance, band, year);
    // Always re-apply: an era swap rebuilds the polity layers but the detail
    // layers (㉕b) survive it, and their year filter must never go stale.
    setYearFilter(mapInstance, year);
  }

  /**
   * The click sidebar (⑫): features under the click become the honest place
   * skeleton — parsed strictly, most specific first, unreadable rows counted
   * and left out. Open water closes the panel; a click on rows nothing can
   * read keeps it open to say so. No fetch — the open is synchronous (I9).
   */
  function bindClickSidebar(map: import("maplibre-gl").Map): void {
    const politiesUnder = (point: [number, number]): Array<
      Record<string, unknown>
    > | null => {
      if (!map.getLayer("polities-fill")) return null;
      return map
        .queryRenderedFeatures(point, { layers: ["polities-fill"] })
        .map((feature) => feature.properties as Record<string, unknown>);
    };
    map.on("click", (event) => {
      const hits = politiesUnder([event.point.x, event.point.y]);
      if (!hits || hits.length === 0) {
        clicked = null;
        return;
      }
      clicked = clickedPolities(hits);
    });
    map.on("mousemove", (event) => {
      const hits = politiesUnder([event.point.x, event.point.y]);
      map.getCanvas().style.cursor = hits && hits.length > 0 ? "pointer" : "";
    });
  }

  function setYearFilter(map: import("maplibre-gl").Map, selected: number): void {
    const filter = yearFilter(selected);
    map.setFilter("polities-fill", filter);
    map.setFilter("polities-outline", filter);
    if (map.getLayer("detail-fill")) {
      map.setFilter("detail-fill", detailFilter("fill", selected));
      map.setFilter("detail-line", detailFilter("line", selected));
      map.setFilter("detail-point", detailPointFilter(selected));
    }
  }

  /** Polities are re-added on every era swap (they end up on top); the detail
   *  and point overlays must stay above them, points topmost. */
  function raiseOverlays(map: import("maplibre-gl").Map): void {
    for (const id of ["detail-fill", "detail-line", "detail-point", "entity-points"]) {
      if (map.getLayer(id)) map.moveLayer(id);
    }
  }

  function showEra(
    map: import("maplibre-gl").Map,
    band: TimelineBand,
    selected: number,
  ): void {
    if (!manifest) return;
    const era = manifest.eras.find((candidate) => candidate.id === band.id);
    if (!era) return;
    status = `showing ${band.id}…`;
    for (const id of ["polities-fill", "polities-outline"]) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource("polities")) map.removeSource("polities");
    map.addSource("polities", { type: "vector", url: `pmtiles:///data/${era.file}` });
    // Quiet cartography (⑪): muted fills that darken as the visitor zooms in,
    // thin warm outlines — less ink where the world is dense, more where the
    // visitor focuses. The year filter rides on the layers from first paint.
    map.addLayer({
      id: "polities-fill",
      type: "fill",
      source: "polities",
      "source-layer": "polities",
      filter: yearFilter(selected),
      paint: {
        "fill-color": "#6b5348",
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.3, 5, 0.5, 7, 0.55],
      },
    });
    map.addLayer({
      id: "polities-outline",
      type: "line",
      source: "polities",
      "source-layer": "polities",
      filter: yearFilter(selected),
      paint: {
        "line-color": "#4a3833",
        "line-opacity": 0.8,
        "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.3, 7, 0.9],
      },
    });
    activeEra = band.id;
    raiseOverlays(map);
    // Token: a stale completion handler from an interrupted era swap (fast
    // scrubbing A→B→A) must never clear this load's notice or claim its status.
    const token = ++loadToken;
    loadingEra = band.id;
    const done = (): void => {
      if (token !== loadToken) return;
      loadingEra = null;
      status = `${band.id}: ${era.featureCount} polities in the archive for this era`;
    };
    const failed = (): void => {
      if (token !== loadToken || loadingEra !== band.id) return;
      loadingEra = null;
      status = `trouble loading ${band.id} tiles — scrub again to retry`;
    };
    map.once("idle", done);
    map.once("error", failed);
  }

  function jumpToBand(band: TimelineBand): void {
    scale = scaleForYear(bands, Math.round((band.startYear + band.endYear) / 2));
    syncMapToYear();
  }

  function eraFor(band: TimelineBand) {
    return manifest?.eras.find((candidate) => candidate.id === band.id);
  }

  function bandHeight(band: TimelineBand): number {
    const tallest = Math.max(...manifest?.eras.map((candidate) => candidate.featureCount) ?? [1]);
    const era = eraFor(band);
    if (!era || tallest === 0) return 4;
    return Math.max(4, Math.round(Math.sqrt(era.featureCount / tallest) * 100));
  }

  function eraMegabytes(band: TimelineBand): string {
    const era = eraFor(band);
    return era ? (era.bytes / 1_000_000).toFixed(1) : "?";
  }
</script>

<svelte:head>
  <title>The map — Palimpsest</title>
  <meta
    name="description"
    content="Drag the scrubber through 5,400 years: polity tilesets from Cliopatria filtered to the selected year, over a Natural Earth land base, plus OpenHistoricalMap city detail for the thirteen briefing places."
  />
</svelte:head>

<main>
  <h1>The map</h1>
  <p class="honest">
    Drag the scrubber — the map shows the world of the selected year, drawn from Cliopatria's
    historical reconstructions (never contested legal borders). Band heights show how much the
    archive knows in each era; dense overlaps quiet down at low zooms. Click any polity for its
    skeleton: its span of years and an honest list of what the archive does not hold yet. From
    zoom 8, the thirteen briefing cities carry OpenHistoricalMap's mapped detail — buildings,
    roads, walls, water — for the years around each briefing's moment; outside that window the
    detail hides rather than pretending. Or leave the scrubber alone and
    <a href="/explore">follow a curated trail</a> through the collection. To stand on
    your own ground, use <button
      type="button"
      class="inline-link"
      onclick={() => (groundOpen = true)}>who walked this ground</button
    > — it will ask your browser where you are and fly you to the nearest ground the
    archive seats.
  </p>

  {#if loadError}
    <p class="error">
      The map could not load: {loadError}
    </p>
  {:else if manifest && year !== null}
    <section class="scrubber" aria-label="Time scrubber">
      <div class="bands">
        {#each bands as band (band.id)}
          <button
            type="button"
            class="band"
            class:active={activeEra === band.id}
            onclick={() => jumpToBand(band)}
          >
            <span class="bar-track" aria-hidden="true">
              <span class="bar" style="height: {bandHeight(band)}%"></span>
            </span>
            <span class="label">{band.id}</span>
            <span class="years">{formatYear(band.startYear)} – {formatYear(band.endYear)}</span>
          </button>
        {/each}
      </div>
      <input
        type="range"
        min="0"
        max={TIMELINE_MAX}
        step="1"
        value={scale}
        aria-label="Year"
        aria-valuetext={formatYear(year)}
        oninput={(event) => {
          scale = event.currentTarget.valueAsNumber;
          syncMapToYear();
        }}
      />
      <p class="readout">
        <strong>{formatYear(year)}</strong>
        {#if year === ARRIVAL_YEAR}
          <a href={`/year/${ARRIVAL_YEAR}`}>read this year</a>
        {/if}
      </p>
    </section>
  {/if}

  <div class="map-wrap">
    <div class="map" bind:this={mapEl}></div>
    {#if !loadError && !manifest}
      <div class="notice">The map needs JavaScript — it is a real map.</div>
    {:else if loadingBand}
      <div class="notice loading">
        loading {loadingBand.id} tiles — the first visit fetches {eraMegabytes(loadingBand)} MB once
      </div>
    {/if}
    {#if clicked && year !== null}
      <PolityPanel
        polities={clicked.polities}
        unreadable={clicked.unreadable}
        {year}
        source={cliopatriaPin}
        onclose={() => (clicked = null)}
      />
    {/if}
    {#if groundOpen}
      <GroundPanel
        onclose={() => (groundOpen = false)}
        onplace={(seat) =>
          mapInstance?.flyTo({ center: [seat.lon, seat.lat], zoom: 5, duration: 1500 })}
      />
    {/if}

{#if lensLegend.length > 0 && !groundOpen}
  <div class="lens-legend" role="status" aria-label="Entity point layers by lens">
    {#each lensLegend as entry}
      <span class="legend-item">
        <span class="swatch" style="background: {entry.color}"></span>
        {entry.lens.replace("-", " ")} · {entry.count}
      </span>
    {/each}
  </div>
{/if}
<style>
  .lens-legend {
    position: absolute;
    left: 0.75rem;
    bottom: 5.5rem;
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    background: rgba(255, 255, 253, 0.92);
    padding: 0.5rem 0.75rem;
    border-radius: 6px;
    font-size: 0.8rem;
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .swatch {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
    display: inline-block;
  }
</style>
  </div>
  <p class="status">{status}</p>
</main>

<style>
  main {
    max-width: 60rem;
    margin: 0 auto;
    padding: 2rem 1.5rem;
    font-family: Georgia, "Times New Roman", serif;
  }
  h1 {
    font-weight: normal;
  }
  .honest,
  .status {
    color: #5b5b56;
    font-size: 0.9rem;
  }
  .error {
    color: #8c2f1b;
  }
  .scrubber {
    margin: 0.75rem 0;
  }
  .bands {
    display: flex;
    gap: 2px;
    align-items: flex-end;
  }
  .band {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    font: inherit;
    padding: 0.3rem 0.2rem 0.35rem;
    border: 1px solid #b9b2a4;
    border-bottom: none;
    background: #faf8f4;
    cursor: pointer;
    color: #5b5b56;
  }
  .band.active {
    background: #274c43;
    color: white;
    border-color: #274c43;
  }
  .bar-track {
    height: 2.2rem;
    width: 100%;
    display: flex;
    align-items: flex-end;
  }
  .bar {
    width: 100%;
    background: #76584f;
    opacity: 0.55;
  }
  .band.active .bar {
    background: #d7e3e8;
    opacity: 0.9;
  }
  .label {
    font-size: 0.85rem;
  }
  .years {
    font-size: 0.72rem;
    opacity: 0.7;
    white-space: nowrap;
  }
  input[type="range"] {
    width: 100%;
    accent-color: #274c43;
    margin: 0.25rem 0 0;
  }
  .readout {
    font-size: 1.05rem;
    margin: 0.4rem 0 0.75rem;
  }
  .readout a {
    margin-left: 0.75rem;
    font-size: 0.85rem;
  }
  .inline-link {
    font: inherit;
    color: #274c43;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: #9db8b0;
  }
  .map-wrap {
    position: relative;
    height: 32rem;
    border: 1px solid #b9b2a4;
  }
  .map {
    position: absolute;
    inset: 0;
  }
  .notice {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: #5b5b56;
    pointer-events: none;
  }
  .notice.loading {
    place-items: end center;
    padding-bottom: 1rem;
    z-index: 2;
  }
  .notice.loading::before {
    content: "";
    position: absolute;
    inset: 0;
    background: rgba(241, 237, 228, 0.45);
  }
</style>
