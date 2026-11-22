<script lang="ts">
import {
  type ArchivesIndex,
  ArchivesIndexSchema,
  type Coords,
  CoordsSchema,
  type Dossier,
  DossierSchema,
  type DossierSummary,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  type GroundDrillResponse,
  isYearInSpan,
  HistoricalCitiesSchema,
  type HistoricalCity,
  type LanguagePoint,
  LanguagePointsSchema,
  LENS_META,
  MAP_LENSES,
  type MapLens,
  MapLensSchema,
  type OriginTrail,
  REGION_LABELS,
  type SearchHit,
  type StoryBeacon,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@atlas/schema";
import { onMount } from "svelte";
import { pushState, replaceState } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import AtlasTopBar from "#lib/components/AtlasTopBar.svelte";
import DossierStudio from "#lib/components/DossierStudio.svelte";
import GlobeStage from "#lib/components/GlobeStage.svelte";
import GroundDrillPanel from "#lib/components/GroundDrillPanel.svelte";
import LensPanel from "#lib/components/LensPanel.svelte";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import TimeScrubber from "#lib/components/TimeScrubber.svelte";
import { queryGround } from "#lib/runtime-client.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const LANDMARK_SLUGS = new Set([
  "baghdad-house-of-wisdom-830",
  "angkor-khmer-1190",
  "tenochtitlan-1519",
  "year-1543",
  "year-1857",
  "year-1919",
  "constantinople-1453",
  "rome-augustus-14",
  "florence-1492",
  "alexandria-ptolemaic",
  "mughal-delhi-1650",
  "ming-nanjing-1405",
  "tokugawa-edo-1700",
]);

let year = $state<Year>(1543);
let lens = $state<MapLens>("routes");
let activeDossier = $state<Dossier | null>(null);
let activeTrail = $state<OriginTrail | null>(null);
let trailStopIdx = $state(0);
let studioMode = $state<"split" | "closed">("closed");
let mobileSnap = $state<"peek" | "half" | "full">("peek");
let threadRotation = $state(0);
let highlightedArcId = $state<string | null>(null);
let flyTarget = $state<{ coords: Coords; zoom: number; nonce: number } | null>(null);
let cities = $state<HistoricalCity[]>([]);
let peoples = $state<LanguagePoint[]>([]);
let entities = $state<EntitySummary[]>([]);
let archives = $state<ArchivesIndex | null>(null);
let activeGround = $state<GroundDrillResponse | null>(null);
let groundPin = $state<Coords | null>(null);
let groundLoading = $state(false);
let drillMode = $state(false);
let peekSlug = $state<string | null>(null);
const peekSummary = $derived(
  peekSlug
    ? (entities.find((e) => e.slug === peekSlug) ??
        activeDossier?.peekDoors?.find((e) => e.slug === peekSlug))
    : undefined,
);
let nonce = 0;
let fetchSeq = 0;
let groundSeq = 0;
let archivesPromise: Promise<ArchivesIndex | null> | null = null;
const dossierCache = new Map<string, Dossier>();

function ensureArchivesLoaded(): Promise<ArchivesIndex | null> {
  if (archives) return Promise.resolve(archives);
  if (typeof window === "undefined") return Promise.resolve(null);
  if (archivesPromise) return archivesPromise;
  archivesPromise = fetch("/api/v1/archives.json")
    .then(async (res) => {
      if (!res.ok) return null;
      const parsed = ArchivesIndexSchema.parse(await res.json());
      archives = parsed;
      return parsed;
    })
    .catch(() => {
      archivesPromise = null;
      return null;
    });
  return archivesPromise;
}

function clearGroundState() {
  groundSeq += 1;
  activeGround = null;
  groundPin = null;
  groundLoading = false;
}

interface CuratedThread {
  dossier: DossierSummary;
  badge: "Landmark" | "Hidden Gem";
}

function pickFromPool(
  pool: readonly DossierSummary[],
  count: number,
  offset: number,
  usedSlugs: Set<string>,
  usedRegions: Set<WorldRegion>,
): DossierSummary[] {
  if (pool.length === 0) return [];
  const chosen: DossierSummary[] = [];
  for (let pass = 0; pass < 2 && chosen.length < count; pass += 1) {
    for (let i = 0; i < pool.length && chosen.length < count; i += 1) {
      const candidate = pool[(offset + i) % pool.length];
      if (!candidate || usedSlugs.has(candidate.slug)) continue;
      if (pass === 0 && usedRegions.has(candidate.region)) continue;
      usedSlugs.add(candidate.slug);
      usedRegions.add(candidate.region);
      chosen.push(candidate);
    }
  }
  return chosen;
}

const curatedThreads = $derived.by((): CuratedThread[] => {
  const all = data.index.dossiers;
  const landmarks = all.filter((d) => LANDMARK_SLUGS.has(d.slug) || d.kind === "year");
  const gems = all.filter((d) => !LANDMARK_SLUGS.has(d.slug) && d.kind !== "year");
  const primaryPool = landmarks.length > 0 ? landmarks : all;
  const gemPool = gems.length > 0 ? gems : all;
  const usedSlugs = new Set<string>();
  const usedRegions = new Set<WorldRegion>();
  const pickedLandmarks = pickFromPool(primaryPool, 2, threadRotation * 2, usedSlugs, usedRegions);
  const pickedGems = pickFromPool(gemPool, 2, threadRotation * 2, usedSlugs, usedRegions);
  return [
    ...pickedLandmarks.map((dossier): CuratedThread => ({ dossier, badge: "Landmark" })),
    ...pickedGems.map((dossier): CuratedThread => ({ dossier, badge: "Hidden Gem" })),
  ];
});

const lensCounts = $derived.by(() => {
  const counts = Object.fromEntries(MAP_LENSES.map((l) => [l, 0])) as Record<MapLens, number>;
  for (const b of data.index.beacons) {
    if (!isYearInSpan(year, b.yearSpan, 80)) continue;
    for (const l of b.lenses) counts[l] += 1;
  }
  for (const a of data.index.globalArcs) {
    if (!isYearInSpan(year, a.yearSpan, 60)) continue;
    for (const l of a.lenses) counts[l] += 1;
  }
  return counts;
});

function cycleSheet() {
  mobileSnap = mobileSnap === "peek" ? "half" : mobileSnap === "half" ? "full" : "peek";
}

function buildUrlQuery(): string {
  const params = new URLSearchParams();
  params.set("year", String(year));
  params.set("lens", lens);
  if (activeTrail) {
    params.set("trail", activeTrail.slug);
    params.set("step", String(trailStopIdx + 1));
  } else if (activeDossier && studioMode !== "closed") {
    params.set("dossier", activeDossier.slug);
  } else if (groundPin && studioMode !== "closed") {
    const lat = Math.round(groundPin[1] * 1000) / 1000;
    const lon = Math.round(groundPin[0] * 1000) / 1000;
    params.set("ground", `${lat},${lon}`);
  }
  return `/?${params.toString()}`;
}

function syncUrl(mode: "push" | "replace" = "replace") {
  if (typeof window === "undefined") return;
  const target = buildUrlQuery();
  if (mode === "push") pushState(target, {});
  else replaceState(target, {});
}

function selectLens(next: MapLens) {
  lens = next;
  if (next === "voices" || next === "craft") {
    void ensureArchivesLoaded();
  }
  syncUrl("replace");
}

async function loadDossier(slug: string): Promise<Dossier | null> {
  const cached = dossierCache.get(slug);
  if (cached) return cached;
  const res = await fetch(`/api/v1/dossiers/${slug}.json`);
  if (!res.ok) return null;
  const parsed = DossierSchema.parse(await res.json());
  dossierCache.set(slug, parsed);
  return parsed;
}

async function openDossier(
  slug: string,
  jumpYear?: Year,
  historyMode: "push" | "replace" = "push",
  focusCoords?: Coords,
  focusZoom?: number,
): Promise<boolean> {
  const seq = ++fetchSeq;
  clearGroundState();
  activeTrail = null;
  if (jumpYear !== undefined) year = jumpYear;
  const loaded = await loadDossier(slug);
  if (!loaded || seq !== fetchSeq) return false;
  activeDossier = loaded;
  if (jumpYear === undefined) year = loaded.focalYear;
  if (studioMode === "closed") studioMode = "split";
  mobileSnap = "half";
  highlightedArcId = null;
  flyTarget = {
    coords: focusCoords ?? loaded.coords,
    zoom: focusZoom ?? loaded.zoom,
    nonce: ++nonce,
  };
  syncUrl(historyMode);
  return true;
}

async function drillGround(
  coords: Coords,
  targetYear: Year = year,
  historyMode: "push" | "replace" = "push",
  zoom = 4.2,
  fly = true,
): Promise<void> {
  const seq = ++groundSeq;
  activeDossier = null;
  activeTrail = null;
  highlightedArcId = null;
  if (targetYear !== year) year = targetYear;
  groundPin = coords;
  studioMode = "split";
  mobileSnap = "half";
  groundLoading = true;
  if (fly) {
    flyTarget = { coords, zoom, nonce: ++nonce };
  }
  syncUrl(historyMode);
  try {
    const loadedArchives = archives ?? (await ensureArchivesLoaded());
    if (seq !== groundSeq) return;
    const result = await queryGround(coords, targetYear, {
      index: data.index,
      trails: data.trails,
      entities,
      cities,
      languages: peoples,
      archives: loadedArchives,
      dossiers: data.index.dossiers,
    });
    if (seq !== groundSeq) return;
    activeGround = result;
  } finally {
    if (seq === groundSeq) groundLoading = false;
  }
}

function startTrail(slug: string, stepIdx = 0, historyMode: "push" | "replace" = "push") {
  const found = data.trails.find((t) => t.slug === slug);
  if (!found) return;
  clearGroundState();
  activeDossier = null;
  studioMode = "closed";
  activeTrail = found;
  const bounded = Math.max(0, Math.min(found.stops.length - 1, stepIdx));
  trailStopIdx = bounded;
  const stop = found.stops[bounded];
  if (stop) {
    year = stop.year;
    lens = found.lenses[0] ?? "routes";
    if (lens === "voices" || lens === "craft") void ensureArchivesLoaded();
    flyTarget = { coords: stop.coords, zoom: 3.1, nonce: ++nonce };
  }
  syncUrl(historyMode);
}

function jumpTrailStep(nextIdx: number) {
  if (!activeTrail) return;
  const bounded = Math.max(0, Math.min(activeTrail.stops.length - 1, nextIdx));
  trailStopIdx = bounded;
  const stop = activeTrail.stops[bounded];
  if (stop) {
    year = stop.year;
    flyTarget = { coords: stop.coords, zoom: 3.3, nonce: ++nonce };
  }
  syncUrl("replace");
}

function handleSelectBeacon(beacon: StoryBeacon) {
  lens = beacon.lenses[0] ?? lens;
  if (lens === "voices" || lens === "craft") void ensureArchivesLoaded();
  void openDossier(beacon.dossierSlug, beacon.year);
}

function handleSelectCity(city: HistoricalCity) {
  activeTrail = null;
  const peak = [...city.samples].sort((a, b) => b[1] - a[1])[0] ?? city.samples[0];
  if (peak) year = peak[0];
  lens = "peoples";
  flyTarget = { coords: city.coords, zoom: 5.2, nonce: ++nonce };
  syncUrl("push");
}

function handleSurpriseMe() {
  const pool = data.index.beacons.filter((b) => b.dossierSlug !== activeDossier?.slug);
  const pick = pool[Math.floor(Math.random() * pool.length)] ?? data.index.beacons[0];
  if (pick) handleSelectBeacon(pick);
}

function handleSelectEntityHit(entity: EntitySummary) {
  year = entity.focalYear;
  if (entity.coords) {
    flyTarget = { coords: entity.coords, zoom: 4.4, nonce: ++nonce };
  } else {
    void openDossier(entity.primaryDossierSlug, entity.focalYear);
  }
  peekSlug = entity.slug;
}

async function handleSelectArchiveSpot(
  coords: Coords,
  spotYear: Year,
  targetLens: MapLens,
  dossierSlug?: string,
) {
  clearGroundState();
  activeTrail = null;
  year = spotYear;
  lens = targetLens;
  if (targetLens === "voices" || targetLens === "craft") void ensureArchivesLoaded();
  if (dossierSlug && (await openDossier(dossierSlug, spotYear, "push", coords, 4.6))) {
    return;
  }
  flyTarget = { coords, zoom: 4.6, nonce: ++nonce };
  syncUrl("push");
}

function handleSelectSearchHit(hit: SearchHit) {
  switch (hit.kind) {
    case "trail":
      startTrail(hit.slug ?? hit.id.replace(/^trail:/, ""));
      return;
    case "dossier":
      void openDossier(hit.dossierSlug ?? hit.slug ?? hit.id.replace(/^dossier:/, ""), hit.year);
      return;
    case "entity": {
      const slug = hit.entitySlug ?? hit.slug ?? hit.id.replace(/^entity:/, "");
      const found = entities.find((e) => e.slug === slug);
      if (found) {
        handleSelectEntityHit(found);
      } else {
        if (hit.year !== undefined) year = hit.year;
        if (hit.coords) {
          flyTarget = { coords: hit.coords, zoom: 4.4, nonce: ++nonce };
        } else if (hit.dossierSlug) {
          void openDossier(hit.dossierSlug, hit.year);
        }
        peekSlug = slug;
      }
      return;
    }
    case "polity": {
      lens = "peoples";
      const targetYear = hit.year ?? year;
      if (hit.coords) void drillGround(hit.coords, targetYear, "push", 4.2, true);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      return;
    }
    case "city": {
      lens = "peoples";
      const city = cities.find((c) => `city:${c.name}:${c.country}` === hit.id);
      const peak = city
        ? ([...city.samples].sort((a, b) => b[1] - a[1])[0] ?? city.samples[0])
        : undefined;
      const targetYear = peak?.[0] ?? hit.year ?? year;
      const coords = city?.coords ?? hit.coords;
      if (coords) void drillGround(coords, targetYear, "push", 5.0, true);
      else {
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "language": {
      lens = "peoples";
      const targetYear = hit.year ?? year;
      if (hit.coords) void drillGround(hit.coords, targetYear, "push", 4.6, true);
      else {
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "letter": {
      void ensureArchivesLoaded();
      const targetYear = hit.year ?? year;
      if (hit.coords) void handleSelectArchiveSpot(hit.coords, targetYear, "voices", hit.dossierSlug);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      else {
        lens = "voices";
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "volume":
      void ensureArchivesLoaded();
      lens = "voices";
      if (hit.dossierSlug) void openDossier(hit.dossierSlug, hit.year);
      else {
        if (hit.year !== undefined) year = hit.year;
        syncUrl("push");
      }
      return;
    case "book": {
      void ensureArchivesLoaded();
      const targetYear = hit.year ?? year;
      if (hit.coords) void handleSelectArchiveSpot(hit.coords, targetYear, "craft", hit.dossierSlug);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      else {
        lens = "craft";
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "table":
      void ensureArchivesLoaded();
      lens = "craft";
      if (hit.dossierSlug) void openDossier(hit.dossierSlug, hit.year);
      else if (hit.coords) void drillGround(hit.coords, hit.year ?? year, "push", 4.6, true);
      return;
    case "artifact": {
      void ensureArchivesLoaded();
      const targetYear = hit.year ?? year;
      if (hit.coords) void handleSelectArchiveSpot(hit.coords, targetYear, "craft", hit.dossierSlug);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      if (hit.entitySlug) peekSlug = hit.entitySlug;
      return;
    }
  }
}

function applyUrlState(search: string) {
  const params = new URLSearchParams(search);
  const qYear = Number(params.get("year"));
  const parsedYear = YearSchema.safeParse(qYear);
  if (parsedYear.success) year = parsedYear.data;

  const parsedLens = MapLensSchema.safeParse(params.get("lens"));
  if (parsedLens.success) {
    lens = parsedLens.data;
    if (lens === "voices" || lens === "craft") void ensureArchivesLoaded();
  }

  const qTrail = params.get("trail");
  if (qTrail) {
    const qStep = Math.max(1, Number(params.get("step") ?? "1")) - 1;
    startTrail(qTrail, qStep, "replace");
    return;
  }

  const qDossier = params.get("dossier");
  if (qDossier) {
    clearGroundState();
    studioMode = "split";
    void openDossier(qDossier, parsedYear.success ? parsedYear.data : undefined, "replace");
    return;
  }

  const qGround = params.get("ground");
  if (qGround) {
    const parts = qGround.split(",").map((s) => Number(s.trim()));
    const parsedCoords =
      parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])
        ? CoordsSchema.safeParse([parts[1], parts[0]])
        : null;
    if (parsedCoords?.success) {
      void drillGround(
        parsedCoords.data,
        parsedYear.success ? parsedYear.data : year,
        "replace",
        4.2,
        true,
      );
      return;
    }
  }

  activeDossier = null;
  activeTrail = null;
  clearGroundState();
  studioMode = "closed";
}

onMount(() => {
  applyUrlState(window.location.search);
  void Promise.all([
    fetch("/api/v1/cities.json"),
    fetch("/api/v1/peoples.json"),
    fetch("/api/v1/entities-index.json"),
  ]).then(async ([cRes, pRes, eRes]) => {
    if (cRes.ok) cities = HistoricalCitiesSchema.parse(await cRes.json());
    if (pRes.ok) peoples = LanguagePointsSchema.parse(await pRes.json());
    if (eRes.ok) entities = EntitySummariesSchema.parse(await eRes.json());
    if (groundPin !== null && activeGround?.source !== "d1") {
      void drillGround(groundPin, year, "replace", 4.2, false);
    }
  });
});
</script>

<svelte:window onpopstate={() => applyUrlState(window.location.search)} />

<SeoHead
  title="Atlas of When — Time-Scrubbed 3D Historical Globe & Primary Archive Workbench"
  description="Explore 5,400+ years of world history across 12,000+ polities, city timelines, language homelands, everyday origin trails, and digitized primary letters."
  canonicalPath="/"
  jsonLd={{
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Atlas of When",
    url: `${SITE_URL}/`,
    description:
      "A time-scrubbed 3D historical globe, connection atlas, and digitized primary archive workbench.",
  }}
/>

<div class="workbench">
  <AtlasTopBar
    index={data.index}
    {cities}
    {peoples}
    {entities}
    trails={data.trails}
    {archives}
    activeSlug={activeDossier?.slug ?? null}
    onSelectSearchHit={handleSelectSearchHit}
    onSelectDossier={(slug, y) => {
      void openDossier(slug, y);
    }}
    onSelectTrail={(slug) => startTrail(slug)}
    onSelectCity={handleSelectCity}
    onSelectEntity={handleSelectEntityHit}
    onSelectArchiveSpot={(coords, spotYear, targetLens, dossierSlug) => {
      void handleSelectArchiveSpot(coords, spotYear, targetLens, dossierSlug);
    }}
    onSurpriseMe={handleSurpriseMe}
  />

  <main class="stage" data-sheet={mobileSnap}>
    <section class="map-pane">
      <GlobeStage
        index={data.index}
        {cities}
        {peoples}
        {archives}
        {year}
        {lens}
        {activeDossier}
        {activeTrail}
        {trailStopIdx}
        {highlightedArcId}
        {flyTarget}
        {groundPin}
        {drillMode}
        onToggleDrillMode={() => (drillMode = !drillMode)}
        onDrillGround={(coords) => {
          void drillGround(coords);
        }}
        onSelectDossier={(slug, y) => {
          void openDossier(slug, y);
        }}
        onPeekEntity={(slug) => (peekSlug = slug)}
      />

      <LensPanel {lens} {year} counts={lensCounts} onSelectLens={selectLens} />

      {#if activeTrail}
        {@const activeStop = activeTrail.stops[trailStopIdx]}
        {#if activeStop}
          <aside class="trail-runner" aria-label="Origin trail">
            <div class="runner-head">
              <span class="gz-meta">Origin trail · {activeTrail.everydayItem}</span>
              <button
                type="button"
                class="icon-btn"
                onclick={() => {
                  activeTrail = null;
                  syncUrl("replace");
                }}
                aria-label="Close trail"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="#3A4664" stroke-width="1.4" stroke-linecap="round"></path></svg>
              </button>
            </div>
            <h2 class="runner-title">{activeTrail.title}</h2>
            <div class="step-dots" role="group" aria-label="Stops">
              {#each activeTrail.stops as s, idx (s.step)}
                <button
                  type="button"
                  class="step-btn"
                  aria-current={idx === trailStopIdx ? "step" : undefined}
                  aria-label={`Stop ${s.step}: ${s.placeName}`}
                  onclick={() => jumpTrailStep(idx)}
                >
                  {s.step}
                </button>
              {/each}
            </div>
            <div class="gz-meta tabular">
              {activeStop.placeName} · {formatYear(activeStop.year)}
            </div>
            <h3 class="stop-title">{activeStop.headline}</h3>
            <p class="stop-detail">{activeStop.detail}</p>
            <div class="runner-actions">
              <button
                type="button"
                class="text-btn"
                disabled={trailStopIdx === 0}
                onclick={() => jumpTrailStep(trailStopIdx - 1)}
              >
                ← Previous
              </button>
              {#if activeStop.dossierSlug}
                {@const targetSlug = activeStop.dossierSlug}
                <button type="button" class="text-btn" onclick={() => void openDossier(targetSlug, activeStop.year)}>
                  Open dossier
                </button>
              {/if}
              <a href={`/trail/${activeTrail.slug}`} class="text-btn">Full trail</a>
              <button
                type="button"
                class="gz-btn dark next-btn"
                disabled={trailStopIdx >= activeTrail.stops.length - 1}
                onclick={() => jumpTrailStep(trailStopIdx + 1)}
              >
                Next stop →
              </button>
            </div>
          </aside>
        {/if}
      {/if}
    </section>

    <section class="side-pane" aria-label="Side panel">
      <button
        type="button"
        class="sheet-handle"
        aria-label={mobileSnap === "full" ? "Shrink panel" : "Expand panel"}
        onclick={cycleSheet}
      >
        <span></span>
      </button>
      {#if activeDossier !== null && studioMode !== "closed"}
        <DossierStudio
          dossier={activeDossier}
          onClose={() => {
            studioMode = "closed";
            highlightedArcId = null;
            syncUrl("push");
          }}
          onHoverArc={(id) => (highlightedArcId = id)}
          onFlyTo={(coords, zoom = 4.0) => {
            mobileSnap = "peek";
            flyTarget = { coords, zoom, nonce: ++nonce };
          }}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
          onPeekEntity={(slug) => (peekSlug = slug)}
        />
      {:else if groundPin !== null && studioMode === "split"}
        <GroundDrillPanel
          ground={activeGround}
          loading={groundLoading}
          {year}
          onClose={() => {
            clearGroundState();
            studioMode = "closed";
            syncUrl("push");
          }}
          onSelectYear={(nextYear) => {
            year = nextYear;
            if (groundPin) void drillGround(groundPin, nextYear, "replace", 4.2, false);
          }}
          onDrillCoords={(nextCoords) => {
            void drillGround(nextCoords, year, "push", 4.2, true);
          }}
          onFlyTo={(coords, zoom = 4.6) => {
            flyTarget = { coords, zoom, nonce: ++nonce };
          }}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
          onPeekEntity={(slug) => (peekSlug = slug)}
        />
      {:else}
        <div class="start-here">
          <p class="gz-meta">{LENS_META[lens].label} · {formatYear(year)}</p>
          <h1>Pick a thread, or scrub to any year</h1>
          <p class="start-lede">
            Every beacon on the globe opens a dossier of letters, objects and sources. Or start from
            something on your table.
          </p>

          <h2 class="gz-label">Where did your morning come from?</h2>
          <ul class="trail-list">
            {#each data.trails as trail (trail.slug)}
              <li>
                <button type="button" class="trail-row" onclick={() => startTrail(trail.slug)}>
                  <span class="trail-item">{trail.everydayItem}</span>
                  <span class="gz-meta">{trail.stops.length} stops</span>
                </button>
              </li>
            {/each}
          </ul>

          <div class="threads-head">
            <h2 class="gz-label">Landmarks and hidden gems</h2>
            <button type="button" class="text-btn" onclick={() => (threadRotation += 1)}>Show others</button>
          </div>
          <ul class="thread-list">
            {#each curatedThreads as item (item.dossier.slug)}
              <li>
                <a
                  href={`/dossier/${item.dossier.slug}`}
                  class="thread-row"
                  onclick={(ev) => {
                    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
                    ev.preventDefault();
                    void openDossier(item.dossier.slug, item.dossier.focalYear);
                  }}
                >
                  <span class="gz-meta tabular">
                    {item.badge === "Landmark" ? "Landmark" : "Hidden gem"} · {REGION_LABELS[item.dossier.region]} · {formatYear(item.dossier.focalYear)}
                  </span>
                  <span class="thread-name">{item.dossier.title}</span>
                </a>
              </li>
            {/each}
          </ul>

          <a href="/explore" class="gz-btn browse-all">
            Browse all {data.index.stats.dossiersCount} dossiers and {data.index.stats.trailsCount} trails
            <span class="arrow">→</span>
          </a>
        </div>
      {/if}
    </section>
  </main>

  <TimeScrubber
    {year}
    {lens}
    beacons={data.index.beacons}
    arcs={data.index.globalArcs}
    activeSlug={activeDossier?.slug ?? null}
    onInputYear={(next) => (year = next)}
    onCommitYear={(next) => {
      year = next;
      syncUrl("replace");
      if (groundPin !== null && activeDossier === null) {
        void drillGround(groundPin, next, "replace", 4.2, false);
      }
    }}
    onSelectBeacon={handleSelectBeacon}
  />

  {#if peekSlug !== null}
    <PeekCardPopover
      slug={peekSlug}
      initialSummary={peekSummary}
      onClose={() => (peekSlug = null)}
      onSelectEntity={(next) => (peekSlug = next)}
      onSelectDossier={(slug, y) => {
        void openDossier(slug, y);
      }}
      onFlyTo={(coords, zoom = 4.6) => {
        flyTarget = { coords, zoom, nonce: ++nonce };
      }}
    />
  {/if}
</div>

<style>
  .workbench {
    height: 100dvh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--paper);
  }
  .stage {
    flex: 1;
    min-height: 0;
    display: flex;
    position: relative;
  }
  .map-pane {
    position: relative;
    flex: 999 1 640px;
    min-width: 0;
  }
  .side-pane {
    flex: 1 1 460px;
    max-width: 520px;
    min-width: 0;
    border-left: 1px solid var(--line);
    background: var(--paper);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }
  .sheet-handle {
    display: none;
  }
  .start-here {
    padding: 28px 36px 44px;
  }
  .start-here h1 {
    margin: 8px 0 10px;
    font-size: 30px;
    line-height: 1.2;
  }
  .start-lede {
    margin: 0 0 28px;
    font-size: 16px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .start-here h2 {
    margin: 0 0 6px;
  }
  .trail-list,
  .thread-list {
    list-style: none;
    margin: 0 0 28px;
    padding: 0;
  }
  .trail-row {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    min-height: 48px;
    padding: 10px 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: transparent;
    text-align: left;
  }
  .trail-item {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    text-transform: capitalize;
  }
  .trail-row:hover .trail-item,
  .thread-row:hover .thread-name {
    color: var(--cobalt);
  }
  .threads-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .thread-row {
    display: block;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .thread-name {
    display: block;
    margin-top: 2px;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    line-height: 1.35;
  }
  .browse-all {
    width: 100%;
    justify-content: space-between;
    min-height: 52px;
  }
  .arrow {
    color: var(--cobalt);
  }
  .text-btn {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--cobalt);
    font-size: 14.5px;
    font-weight: 500;
  }
  .text-btn:disabled {
    color: var(--muted);
    opacity: 0.6;
    cursor: default;
  }
  .icon-btn {
    width: 36px;
    height: 36px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--paper);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .trail-runner {
    position: absolute;
    left: 24px;
    bottom: 52px;
    z-index: 7;
    width: min(380px, calc(100% - 48px));
    max-height: calc(100% - 100px);
    overflow-y: auto;
    padding: 16px 18px 12px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    box-shadow: var(--shadow-pop);
  }
  .runner-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .runner-title {
    margin: 4px 0 12px;
    font-size: 21px;
    line-height: 1.25;
  }
  .step-dots {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 12px;
  }
  .step-btn {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
    background: var(--paper);
    font-family: var(--serif);
    font-size: 14px;
  }
  .step-btn[aria-current="step"] {
    background: var(--ink);
    border-color: var(--ink);
    color: #ffffff;
  }
  .stop-title {
    margin: 4px 0 6px;
    font-size: 18px;
    line-height: 1.35;
  }
  .stop-detail {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .runner-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--line);
  }
  .next-btn {
    margin-left: auto;
    min-height: 42px;
  }
  .next-btn:disabled {
    opacity: 0.4;
  }
  @media (max-width: 860px) {
    .workbench {
      padding-bottom: 172px;
    }
    .stage {
      flex-direction: column;
    }
    .map-pane {
      flex: 1 1 auto;
    }
    .side-pane {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 30;
      max-width: none;
      height: 172px;
      border-left: 0;
      border-radius: var(--r-sheet) var(--r-sheet) 0 0;
      box-shadow:
        0 -1px 0 var(--line),
        0 -12px 40px rgba(15, 26, 58, 0.1);
      transition: height 200ms ease;
    }
    .stage[data-sheet="half"] .side-pane {
      height: 52dvh;
    }
    .stage[data-sheet="full"] .side-pane {
      height: calc(100dvh - 56px);
    }
    .sheet-handle {
      position: sticky;
      top: 0;
      z-index: 2;
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 26px;
      border: 0;
      background: var(--paper);
    }
    .sheet-handle span {
      width: 36px;
      height: 4px;
      border-radius: 2px;
      background: #d5dae4;
    }
    .start-here {
      padding: 0 20px 28px;
    }
    .start-here h1 {
      font-size: 24px;
    }
    .trail-runner {
      left: 12px;
      right: 12px;
      width: auto;
      bottom: 184px;
      max-height: 45dvh;
    }
  }
</style>
