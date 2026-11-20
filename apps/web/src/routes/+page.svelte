<script lang="ts">
import {
  type Coords,
  type Dossier,
  DossierSchema,
  HistoricalCitiesSchema,
  type HistoricalCity,
  type LanguagePoint,
  LanguagePointsSchema,
  type MapLens,
  MapLensSchema,
  type StoryBeacon,
  type Year,
  YearSchema,
} from "@atlas/schema";
import { onMount } from "svelte";
import { replaceState } from "$app/navigation";
import AtlasTopBar from "#lib/components/AtlasTopBar.svelte";
import DossierStudio from "#lib/components/DossierStudio.svelte";
import GlobeStage from "#lib/components/GlobeStage.svelte";
import TimeScrubber from "#lib/components/TimeScrubber.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

let year = $state<Year>(1607);
let lens = $state<MapLens>("voices");
let activeDossier = $state<Dossier | null>(null);
let studioMode = $state<"split" | "broadsheet" | "closed">("split");
let highlightedArcId = $state<string | null>(null);
let flyTarget = $state<{ coords: Coords; zoom: number; nonce: number } | null>(null);
let cities = $state<HistoricalCity[]>([]);
let peoples = $state<LanguagePoint[]>([]);
let nonce = 0;

$effect(() => {
  if (activeDossier === null && studioMode !== "closed") {
    activeDossier = data.initialDossier;
  }
});

function syncUrl() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  params.set("year", String(year));
  params.set("lens", lens);
  if (activeDossier && studioMode !== "closed") params.set("dossier", activeDossier.slug);
  if (studioMode === "broadsheet") params.set("mode", "broadsheet");
  replaceState(`/?${params.toString()}`, {});
}

async function openDossier(slug: string, jumpYear?: Year) {
  if (jumpYear !== undefined) year = jumpYear;
  if (activeDossier?.slug === slug) {
    if (studioMode === "closed") studioMode = "split";
    flyTarget = { coords: activeDossier.coords, zoom: activeDossier.zoom, nonce: ++nonce };
    syncUrl();
    return;
  }
  const res = await fetch(`/api/v1/dossiers/${slug}.json`);
  if (!res.ok) return;
  const parsed = DossierSchema.parse(await res.json());
  activeDossier = parsed;
  if (jumpYear === undefined) year = parsed.focalYear;
  if (studioMode === "closed") studioMode = "split";
  highlightedArcId = null;
  flyTarget = { coords: parsed.coords, zoom: parsed.zoom, nonce: ++nonce };
  syncUrl();
}

function handleSelectBeacon(beacon: StoryBeacon) {
  lens = beacon.lens;
  void openDossier(beacon.dossierSlug, beacon.year);
}

function handleSurpriseMe() {
  const pool = data.index.beacons.filter((b) => b.dossierSlug !== activeDossier?.slug);
  const pick = pool[Math.floor(Math.random() * pool.length)] ?? data.index.beacons[0];
  if (pick) handleSelectBeacon(pick);
}

function handleFlyTo(coords: Coords, zoom = 4.0) {
  flyTarget = { coords, zoom, nonce: ++nonce };
}

onMount(() => {
  const params = new URLSearchParams(window.location.search);
  const qYear = Number(params.get("year"));
  const parsedYear = YearSchema.safeParse(qYear);
  if (parsedYear.success) year = parsedYear.data;

  const parsedLens = MapLensSchema.safeParse(params.get("lens"));
  if (parsedLens.success) lens = parsedLens.data;

  const qMode = params.get("mode");
  if (qMode === "broadsheet") studioMode = "broadsheet";

  const qDossier = params.get("dossier");
  if (qDossier && qDossier !== data.initialDossier.slug) {
    void openDossier(qDossier, parsedYear.success ? parsedYear.data : undefined);
  }

  void Promise.all([fetch("/api/v1/cities.json"), fetch("/api/v1/peoples.json")]).then(
    async ([cRes, pRes]) => {
      if (cRes.ok) cities = HistoricalCitiesSchema.parse(await cRes.json());
      if (pRes.ok) peoples = LanguagePointsSchema.parse(await pRes.json());
    },
  );
});
</script>

<svelte:head>
  <title>Atlas of When — Interactive 3D Historical Globe</title>
</svelte:head>

<div class="workbench">
  <AtlasTopBar
    index={data.index}
    {lens}
    activeSlug={activeDossier?.slug ?? null}
    onSelectLens={(next) => {
      lens = next;
      syncUrl();
    }}
    onSelectDossier={(slug, y) => {
      void openDossier(slug, y);
    }}
    onSurpriseMe={handleSurpriseMe}
  />

  <main class="stage" class:split={studioMode === "split" && activeDossier !== null} class:broadsheet={studioMode === "broadsheet" && activeDossier !== null}>
    {#if studioMode !== "broadsheet"}
      <section class="map-pane">
        <GlobeStage
          index={data.index}
          {cities}
          {peoples}
          {year}
          {lens}
          {activeDossier}
          {highlightedArcId}
          {flyTarget}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
        />
      </section>
    {/if}

    {#if activeDossier !== null && studioMode !== "closed"}
      <section class="studio-pane">
        <DossierStudio
          dossier={activeDossier}
          mode={studioMode === "broadsheet" ? "broadsheet" : "split"}
          onToggleMode={() => {
            studioMode = studioMode === "split" ? "broadsheet" : "split";
            syncUrl();
          }}
          onClose={() => {
            studioMode = "closed";
            highlightedArcId = null;
            syncUrl();
          }}
          onHoverArc={(id) => (highlightedArcId = id)}
          onFlyTo={handleFlyTo}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
        />
      </section>
    {/if}
  </main>

  <TimeScrubber
    {year}
    {lens}
    beacons={data.index.beacons}
    activeSlug={activeDossier?.slug ?? null}
    onChangeYear={(next) => {
      year = next;
      syncUrl();
    }}
    onSelectBeacon={handleSelectBeacon}
  />
</div>

<style>
  .workbench {
    display: grid;
    grid-template-rows: auto 1fr auto;
    height: 100dvh;
    width: 100vw;
    overflow: hidden;
  }
  .stage {
    position: relative;
    display: grid;
    grid-template-columns: 1fr;
    min-height: 0;
  }
  .stage.split {
    grid-template-columns: minmax(340px, 1.05fr) minmax(380px, 0.95fr);
  }
  .stage.broadsheet {
    grid-template-columns: 1fr;
    overflow-y: auto;
    background: var(--bg-canvas);
  }
  .map-pane,
  .studio-pane {
    min-height: 0;
    height: 100%;
  }
  @media (max-width: 960px) {
    .stage.split {
      grid-template-columns: 1fr;
      grid-template-rows: 42vh 1fr;
    }
  }
</style>
