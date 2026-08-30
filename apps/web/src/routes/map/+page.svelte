<script lang="ts">
  import { onMount } from "svelte";
  import type { TilesManifest } from "@palimpsest/contracts";

  // The map runtime (~800KB) never ships in the app shell (I9): it is imported
  // here, on this route, after first paint. Everything it reads is build-time
  // R2 data — no live source queries in the visitor app (I6).
  const ATTRIBUTION =
    'Polity shapes: <a href="https://github.com/Seshat-Global-History-Databank/cliopatria" target="_blank" rel="noreferrer">Seshat Databank / Cliopatria v0.2.0</a> (CC BY 4.0) · Land: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>';

  let manifest: TilesManifest | null = $state(null);
  let loadError: string | null = $state(null);
  let status: string = $state("loading map runtime…");
  let activeEra: string | null = $state(null);
  let mapEl: HTMLDivElement | null = $state(null);
  // The MapLibre instance stays outside rune reactivity — it is a mutable
  // handle, never rendered state.
  let mapInstance: import("maplibre-gl").Map | null = null;

  onMount(() => {
    void boot();
  });

  async function boot(): Promise<void> {
    try {
      const response = await fetch("/data/tiles/manifest.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`tiles manifest: HTTP ${response.status}`);
      manifest = (await response.json()) as TilesManifest;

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
        // Mercator (this maplibre build rejects "equirectangular" at style
        // validation and stalls bootstrap); the ⑪ cartography pass revisits
        // the projection with the dream pages' flat-world frame.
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
        new maplibregl.AttributionControl({ compact: true, customAttribution: ATTRIBUTION }),
      );
      status = "tiles ready";
      mapInstance = map;
      // Debug/test hook: lets the browser gate (and ⑪'s scrubber work) probe
      // real map state without reaching into closures.
      (window as { __palimpsestMap?: unknown }).__palimpsestMap = map;
      // Sources and layers can only touch a loaded style.
      await new Promise<void>((resolve, reject) => {
        map.once("load", () => resolve());
        map.once("error", () => reject(new Error("map style failed to load")));
      });
      await showEra(map, manifest.eras[0]!.id);
    } catch (err) {
      loadError = err instanceof Error ? err.message : String(err);
    }
  }

  async function showEra(
    map: import("maplibre-gl").Map,
    eraId: string,
  ): Promise<void> {
    if (!manifest) return;
    const era = manifest.eras.find((e) => e.id === eraId);
    if (!era) return;
    status = `showing ${era.id}…`;
    if (map.getLayer("polities-fill")) map.removeLayer("polities-fill");
    if (map.getLayer("polities-outline")) map.removeLayer("polities-outline");
    if (map.getSource("polities")) map.removeSource("polities");
    map.addSource("polities", { type: "vector", url: `pmtiles:///data/${era.file}` });
    map.addLayer({
      id: "polities-fill",
      type: "fill",
      source: "polities",
      "source-layer": "polities",
      paint: { "fill-color": "#76584f", "fill-opacity": 0.55 },
    });
    map.addLayer({
      id: "polities-outline",
      type: "line",
      source: "polities",
      "source-layer": "polities",
      paint: { "line-color": "#3d2c28", "line-width": 0.5 },
    });
    activeEra = era.id;
    status = `${era.id}: ${era.startYear}–${era.endYear} · ${era.featureCount} polities`;
  }
</script>

<svelte:head>
  <title>The map — Palimpsest</title>
  <meta
    name="description"
    content="The base map: per-era polity tilesets from Cliopatria over a Natural Earth land base. First map slice — deployed ugly on purpose."
  />
</svelte:head>

<main>
  <h1>The map</h1>
  <p class="honest">
    First map slice (deployed ugly): four coarse era buckets, polity fills only — no labels, no
    scrubber yet (those are the next slices). Polity shapes are historical reconstructions, never
    contested legal borders.
  </p>

  {#if loadError}
    <p class="error">
      The map could not load: {loadError}
    </p>
  {:else if manifest}
    <nav aria-label="Era selection">
      {#each manifest.eras as era (era.id)}
        <button
          type="button"
          class:active={activeEra === era.id}
          onclick={() => {
            if (mapInstance) void showEra(mapInstance, era.id);
          }}
        >
          {era.id} <span>{era.startYear}–{era.endYear}</span>
        </button>
      {/each}
    </nav>
  {/if}

  <div class="map-wrap">
    <div class="map" bind:this={mapEl}></div>
    {#if !loadError && !manifest}
      <div class="notice">The map needs JavaScript — it is a real map.</div>
    {/if}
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
  nav {
    display: flex;
    gap: 0.5rem;
    margin: 0.75rem 0;
    flex-wrap: wrap;
  }
  button {
    font: inherit;
    padding: 0.3rem 0.8rem;
    border: 1px solid #274c43;
    background: white;
    cursor: pointer;
  }
  button.active {
    background: #274c43;
    color: white;
  }
  button span {
    opacity: 0.65;
    font-size: 0.8rem;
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
  }
</style>
