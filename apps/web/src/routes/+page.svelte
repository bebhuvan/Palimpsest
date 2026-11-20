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
  HistoricalCitiesSchema,
  type HistoricalCity,
  type LanguagePoint,
  LanguagePointsSchema,
  LENS_META,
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
let studioMode = $state<"split" | "broadsheet" | "closed">("closed");
let mobileSnap = $state<"peek" | "half" | "full">("half");
let dockCollapsed = $state(false);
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

function buildUrlQuery(): string {
  const params = new URLSearchParams();
  params.set("year", String(year));
  params.set("lens", lens);
  if (activeTrail) {
    params.set("trail", activeTrail.slug);
    params.set("step", String(trailStopIdx + 1));
  } else if (activeDossier && studioMode !== "closed") {
    params.set("dossier", activeDossier.slug);
    if (studioMode === "broadsheet") params.set("mode", "broadsheet");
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
    if (studioMode === "broadsheet") studioMode = "split";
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
  if (studioMode === "broadsheet") studioMode = "split";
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
          if (studioMode === "broadsheet") studioMode = "split";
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
    studioMode = params.get("mode") === "broadsheet" ? "broadsheet" : "split";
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
    {lens}
    activeSlug={activeDossier?.slug ?? null}
    onSelectLens={selectLens}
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

  <main
    class="stage"
    class:split={studioMode === "split" && (activeDossier !== null || groundPin !== null)}
    class:broadsheet={studioMode === "broadsheet" && activeDossier !== null}
    data-mobile-snap={mobileSnap}
  >
    <section
      class="map-pane"
      class:hidden-pane={studioMode === "broadsheet" && activeDossier !== null}
    >
      <GlobeStage
        index={data.index}
        {cities}
        {peoples}
        {archives}
        {year}
        {lens}
        visible={studioMode !== "broadsheet" || activeDossier === null}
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

      {#if studioMode === "closed" && activeTrail === null}
        <aside class="gear1-dock" class:collapsed={dockCollapsed}>
          <div class="dock-head">
            <div>
              <div class="dock-kicker">{LENS_META[lens].label} · {formatYear(year)}</div>
              <h1 class="serif dock-title">Let serendipity ambush you.</h1>
            </div>
            <button
              type="button"
              class="dock-toggle"
              onclick={() => (dockCollapsed = !dockCollapsed)}
              aria-label={dockCollapsed ? "Expand discovery drawer" : "Minimize discovery drawer"}
            >
              {dockCollapsed ? "Open Threads" : "−"}
            </button>
          </div>

          {#if !dockCollapsed}
            <p class="dock-sub">
              Pull an everyday origin trail, scrub any century, or inspect a beacon on the globe.
            </p>

            <div class="dock-group-label">Where did your morning come from?</div>
            <div class="trail-chips">
              {#each data.trails as trail (trail.slug)}
                <button
                  type="button"
                  class="trail-pill"
                  style:--trail-accent={trail.accentColor}
                  onclick={() => startTrail(trail.slug)}
                >
                  <span class="trail-dot"></span>
                  <span>{trail.everydayItem}</span>
                </button>
              {/each}
            </div>

            <div class="dock-group-row">
              <div class="dock-group-label">Landmarks & Hidden Gems</div>
              <button
                type="button"
                class="refresh-threads-btn"
                onclick={() => (threadRotation += 1)}
              >
                Refresh Threads ↻
              </button>
            </div>
            <div class="thread-list">
              {#each curatedThreads as item (item.dossier.slug)}
                <a
                  href={`/dossier/${item.dossier.slug}`}
                  class="thread-card"
                  onclick={(ev) => {
                    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
                    ev.preventDefault();
                    void openDossier(item.dossier.slug, item.dossier.focalYear);
                  }}
                >
                  <div class="thread-top">
                    <span class="thread-meta tabular">
                      {REGION_LABELS[item.dossier.region]} · {formatYear(item.dossier.focalYear)}
                    </span>
                    <span class="thread-tag" class:gem={item.badge === "Hidden Gem"}>
                      {item.badge}
                    </span>
                  </div>
                  <strong class="serif thread-name">{item.dossier.title}</strong>
                </a>
              {/each}
            </div>

            <a href="/explore" class="dock-all-link">
              Browse all {data.index.stats.dossiersCount} dossiers & {data.index.stats.trailsCount} trails →
            </a>
          {/if}
        </aside>
      {/if}

      {#if activeTrail}
        {@const activeStop = activeTrail.stops[trailStopIdx]}
        {#if activeStop}
          <aside class="trail-runner" style:--trail-accent={activeTrail.accentColor}>
            <div class="runner-head">
              <span class="runner-badge">{activeTrail.title}</span>
              <button
                type="button"
                class="close-runner"
                onclick={() => {
                  activeTrail = null;
                  syncUrl("replace");
                }}
                aria-label="Close trail runner"
              >
                ×
              </button>
            </div>
            <div class="step-dots">
              {#each activeTrail.stops as s, idx (s.step)}
                <button
                  type="button"
                  class="step-btn"
                  class:active={idx === trailStopIdx}
                  onclick={() => jumpTrailStep(idx)}
                >
                  {s.step}
                </button>
              {/each}
            </div>
            <div class="stop-meta tabular">
              Step {activeStop.step} of {activeTrail.stops.length} · {activeStop.placeName} · {formatYear(activeStop.year)}
            </div>
            <h2 class="serif stop-title">{activeStop.headline}</h2>
            <p class="stop-detail">{activeStop.detail}</p>
            <div class="runner-actions">
              <button
                type="button"
                class="nav-step"
                disabled={trailStopIdx === 0}
                onclick={() => jumpTrailStep(trailStopIdx - 1)}
              >
                ← Prev
              </button>
              {#if activeStop.dossierSlug}
                {@const targetSlug = activeStop.dossierSlug}
                <button
                  type="button"
                  class="open-stop-dossier"
                  onclick={() => void openDossier(targetSlug, activeStop.year)}
                >
                  Open Dossier
                </button>
              {/if}
              <a href={`/trail/${activeTrail.slug}`} class="trail-permalink">Full Trail ↗</a>
              <button
                type="button"
                class="nav-step"
                disabled={trailStopIdx >= activeTrail.stops.length - 1}
                onclick={() => jumpTrailStep(trailStopIdx + 1)}
              >
                Next →
              </button>
            </div>
          </aside>
        {/if}
      {/if}
    </section>

    {#if (activeDossier !== null && studioMode !== "closed") || (groundPin !== null && studioMode === "split")}
      <section class="studio-pane">
        {#if studioMode === "split"}
          <div class="mobile-sheet-bar">
            <span>Sheet size:</span>
            <button
              type="button"
              class:active={mobileSnap === "peek"}
              onclick={() => (mobileSnap = "peek")}
            >
              Peek
            </button>
            <button
              type="button"
              class:active={mobileSnap === "half"}
              onclick={() => (mobileSnap = "half")}
            >
              Half
            </button>
            <button
              type="button"
              class:active={mobileSnap === "full"}
              onclick={() => (mobileSnap = "full")}
            >
              Full
            </button>
          </div>
        {/if}
        {#if activeDossier !== null}
          <DossierStudio
            dossier={activeDossier}
            mode={studioMode === "broadsheet" ? "broadsheet" : "split"}
            onToggleMode={() => {
              studioMode = studioMode === "split" ? "broadsheet" : "split";
              syncUrl("replace");
            }}
            onClose={() => {
              studioMode = "closed";
              highlightedArcId = null;
              syncUrl("push");
            }}
            onHoverArc={(id) => (highlightedArcId = id)}
            onFlyTo={(coords, zoom = 4.0) => (flyTarget = { coords, zoom, nonce: ++nonce })}
            onSelectDossier={(slug, y) => {
              void openDossier(slug, y);
            }}
            onPeekEntity={(slug) => (peekSlug = slug)}
          />
        {:else if groundPin !== null}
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
        {/if}
      </section>
    {/if}
  </main>

  <TimeScrubber
    {year}
    {lens}
    beacons={data.index.beacons}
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
        if (studioMode === "broadsheet") studioMode = "split";
        flyTarget = { coords, zoom, nonce: ++nonce };
      }}
    />
  {/if}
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
    position: relative;
    min-height: 0;
    height: 100%;
  }
  .hidden-pane {
    display: none;
  }
  .gear1-dock,
  .trail-runner {
    position: absolute;
    top: 16px;
    right: 16px;
    width: min(364px, calc(100vw - 32px));
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(10px);
    border: 1px solid var(--border-strong);
    border-radius: 13px;
    padding: 15px 16px;
    box-shadow: var(--shadow-lg);
    z-index: 9;
    max-height: calc(100% - 32px);
    overflow-y: auto;
  }
  .gear1-dock.collapsed {
    width: auto;
    padding: 9px 13px;
  }
  .dock-head,
  .runner-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .dock-kicker {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--accent-routes);
  }
  .dock-title {
    margin: 3px 0 0;
    font-size: 21px;
    line-height: 1.18;
    font-weight: 600;
  }
  .dock-toggle,
  .close-runner {
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    border-radius: 6px;
    padding: 2px 9px;
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-secondary);
  }
  .dock-toggle:hover,
  .close-runner:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .dock-sub {
    margin: 6px 0 11px;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--ink-secondary);
  }
  .dock-group-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin: 11px 0 6px;
  }
  .dock-group-row .dock-group-label {
    margin: 0;
  }
  .dock-group-label {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
    margin: 10px 0 6px;
  }
  .refresh-threads-btn {
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--accent-peoples);
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 11px;
    font-weight: 600;
  }
  .refresh-threads-btn:hover {
    border-color: var(--accent-peoples);
    background: var(--wash-peoples);
  }
  .trail-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .trail-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    font-size: 12px;
    font-weight: 600;
    color: var(--ink);
  }
  .trail-pill:hover {
    border-color: var(--trail-accent);
    background: var(--bg-canvas);
  }
  .trail-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--trail-accent);
  }
  .thread-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .thread-card {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 9px 11px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--ink);
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .thread-card:hover {
    border-color: var(--accent-peoples);
    background: var(--bg-surface);
    text-decoration: none;
  }
  .thread-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .thread-meta {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  .thread-tag {
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--wash-peoples);
    color: var(--accent-peoples);
  }
  .thread-tag.gem {
    background: var(--wash-beliefs);
    color: var(--accent-beliefs);
  }
  .thread-name {
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.24;
  }
  .dock-all-link {
    display: inline-block;
    margin-top: 10px;
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
  .runner-badge {
    font-size: 10.5px;
    font-weight: 700;
    color: var(--trail-accent);
    text-transform: uppercase;
    letter-spacing: 0.07em;
  }
  .step-dots {
    display: flex;
    gap: 5px;
    margin: 8px 0;
  }
  .step-btn {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 11.5px;
    font-weight: 700;
  }
  .step-btn.active {
    background: var(--trail-accent);
    border-color: var(--trail-accent);
    color: #ffffff;
  }
  .stop-meta {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-muted);
    font-weight: 600;
  }
  .stop-title {
    margin: 4px 0 6px;
    font-size: 18px;
    line-height: 1.24;
  }
  .stop-detail {
    margin: 0 0 11px;
    font-size: 12.8px;
    line-height: 1.54;
    color: var(--ink-secondary);
  }
  .runner-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
  }
  .nav-step,
  .open-stop-dossier,
  .trail-permalink {
    padding: 4px 9px;
    border-radius: 6px;
    font-size: 11.5px;
    font-weight: 600;
  }
  .nav-step {
    border: 1px solid var(--border);
    background: var(--bg-canvas);
  }
  .nav-step:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .open-stop-dossier {
    border: 1px solid var(--trail-accent);
    background: var(--trail-accent);
    color: #ffffff;
  }
  .mobile-sheet-bar {
    display: none;
  }
  @media (max-width: 960px) {
    .stage.split {
      grid-template-columns: 1fr;
      grid-template-rows: 46% 54%;
    }
    .stage.split[data-mobile-snap="peek"] {
      grid-template-rows: 74% 26%;
    }
    .stage.split[data-mobile-snap="full"] {
      grid-template-rows: 16% 84%;
    }
    .mobile-sheet-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      background: var(--bg-subtle);
      border-top: 1px solid var(--border);
      font-size: 11.5px;
      color: var(--ink-muted);
    }
    .mobile-sheet-bar button {
      border: 1px solid var(--border);
      background: var(--bg-surface);
      border-radius: 999px;
      padding: 1px 8px;
      font-size: 11px;
      font-weight: 600;
    }
    .mobile-sheet-bar button.active {
      background: var(--ink);
      color: #ffffff;
      border-color: var(--ink);
    }
    .gear1-dock,
    .trail-runner {
      top: auto;
      bottom: 10px;
      right: 10px;
      max-height: 55%;
    }
  }
</style>
