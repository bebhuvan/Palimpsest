<script lang="ts">
import {
  type Coords,
  formatModelDisplayName,
  formatYear,
  formatYearSpan,
  type GroundDrillResponse,
  type GroundNearbyCity,
  type GroundStratum,
  haversineKm,
  interpolateCityPopulation,
  type NearbyWikiResponse,
  type OriginTrailSummary,
  REGION_LABELS,
  SLIDER_MAX,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import { fetchNearbyWiki, formatCoords, normalizeLngLat } from "#lib/runtime-client.ts";
import { findNearestSeaBasin } from "#lib/seas.ts";
import Icon from "./Icon.svelte";

interface Props {
  ground: GroundDrillResponse | null;
  loading: boolean;
  year: Year;
  embedded?: boolean | undefined;
  trails?: readonly OriginTrailSummary[] | undefined;
  onClose: () => void;
  onSelectYear: (y: Year) => void;
  onDrillCoords: (coords: Coords) => void;
  onFlyTo: (coords: Coords, zoom?: number) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onPeekEntity: (slug: string) => void;
  onSelectPolity?: ((slug: string, peakYear?: Year) => void) | undefined;
  onSelectTrail?: ((slug: string) => void) | undefined;
}

const {
  ground,
  loading,
  year,
  embedded = false,
  trails = [],
  onClose,
  onSelectYear,
  onDrillCoords,
  onFlyTo,
  onSelectDossier,
  onPeekEntity,
  onSelectPolity,
  onSelectTrail,
}: Props = $props();

const QUICK_JUMPS: readonly { label: string; coords: Coords }[] = [
  { label: "Delhi", coords: [77.21, 28.61] },
  { label: "Istanbul", coords: [28.98, 41.01] },
  { label: "Samarkand", coords: [66.96, 39.65] },
  { label: "Alexandria", coords: [29.92, 31.2] },
  { label: "Tenochtitlan", coords: [-99.13, 19.43] },
  { label: "Timbuktu", coords: [-3.01, 16.77] },
  { label: "Cusco", coords: [-71.97, -13.53] },
  { label: "Kyoto", coords: [135.77, 35.01] },
];

const TICK_YEARS: readonly Year[] = [-3400, -500, 500, 1400, 2024];

const ARCHIVE_KIND_META: Record<
  GroundDrillResponse["nearbyArchives"][number]["kind"],
  { label: string; tone: string }
> = {
  postmark: { label: "Paper Lanterns", tone: "violet" },
  "akshara-book": { label: "Project Akshara", tone: "blue" },
  artifact: { label: "Museum / Mint", tone: "gold" },
};

let locating = $state(false);
let geoNotice = $state<string | null>(null);
let copied = $state(false);
let hoveredStratum = $state<GroundStratum | null>(null);
let nearbyWiki = $state<NearbyWikiResponse | null>(null);
let wikiLoading = $state(false);
let wikiSeq = 0;
let copyTimer: ReturnType<typeof setTimeout> | undefined;

$effect(() => {
  return () => {
    if (copyTimer) clearTimeout(copyTimer);
  };
});

$effect(() => {
  const coords = ground?.coords;
  const seq = ++wikiSeq;
  nearbyWiki = null;
  if (!coords) {
    wikiLoading = false;
    return;
  }
  wikiLoading = true;
  void fetchNearbyWiki(coords)
    .then((res) => {
      if (seq === wikiSeq) nearbyWiki = res;
    })
    .finally(() => {
      if (seq === wikiSeq) wikiLoading = false;
    });
});

const seaBasin = $derived(ground?.isOcean ? findNearestSeaBasin(ground.coords) : null);
const matchedSeaTrails = $derived.by(() => {
  if (!seaBasin) return [];
  const bySlug = new Map(trails.map((t) => [t.slug, t]));
  return seaBasin.trailSlugs
    .map((slug) => bySlug.get(slug))
    .filter((t): t is OriginTrailSummary => t !== undefined);
});

function externalCoordLinks(coords: Coords): { geohackUrl: string; wikiSpecialUrl: string } {
  const absLat = Math.abs(coords[1]).toFixed(4);
  const ns = coords[1] >= 0 ? "N" : "S";
  const absLon = Math.abs(coords[0]).toFixed(4);
  const ew = coords[0] >= 0 ? "E" : "W";
  return {
    geohackUrl: `https://geohack.toolforge.org/geohack.php?params=${absLat}_${ns}_${absLon}_${ew}`,
    wikiSpecialUrl: `https://en.wikipedia.org/wiki/Special:Nearby#/coord/${coords[1].toFixed(4)},${coords[0].toFixed(4)}`,
  };
}

function formatMeterDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

interface PlacedBar {
  stratum: GroundStratum;
  x: number;
  w: number;
  y: number;
  lane: number;
}

const LANE_H = 12;
const LANE_GAP = 4;
const PAD_TOP = 10;
const PAD_BOTTOM = 8;

const sortedStrata = $derived.by((): GroundStratum[] => {
  if (!ground) return [];
  return [...ground.strata].sort((a, b) => a.from - b.from || a.to - b.to || a.name.localeCompare(b.name));
});

const liveActiveStrata = $derived.by((): GroundStratum[] => {
  return sortedStrata.filter((s) => year >= s.from && year <= s.to);
});

const timelineLayout = $derived.by((): { bars: PlacedBar[]; height: number } => {
  const laneEnds: number[] = [];
  const bars: PlacedBar[] = [];
  for (const stratum of sortedStrata) {
    const x1 = yearToWarpedSlider(stratum.from);
    const x2 = yearToWarpedSlider(stratum.to);
    const w = Math.max(8, x2 - x1);
    const x = Math.min(SLIDER_MAX - w, Math.max(0, x1));
    let lane = laneEnds.findIndex((end) => end <= x);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(0);
    }
    laneEnds[lane] = x + w + 3;
    bars.push({
      stratum,
      x,
      w,
      y: PAD_TOP + lane * (LANE_H + LANE_GAP),
      lane,
    });
  }
  const laneCount = Math.max(1, laneEnds.length);
  return {
    bars,
    height: PAD_TOP + laneCount * (LANE_H + LANE_GAP) - LANE_GAP + PAD_BOTTOM,
  };
});

const markerX = $derived(yearToWarpedSlider(year));

function citySparkline(city: GroundNearbyCity): { line: string; area: string; peakPt: [number, number] } {
  const samples = city.samples;
  const firstY = samples[0]?.[0] ?? city.peakYear;
  const lastY = samples[samples.length - 1]?.[0] ?? city.peakYear;
  const span = Math.max(1, lastY - firstY);
  const maxPop = Math.max(1, city.peakPopulation);

  const pts = samples.map(([sy, pop]): [number, number] => {
    const x = samples.length === 1 ? 48 : 4 + ((sy - firstY) / span) * 88;
    const y = 24 - (pop / maxPop) * 19;
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  });
  const line = pts.map(([x, y]) => `${x},${y}`).join(" ");
  const firstPt = pts[0] ?? [4, 24];
  const lastPt = pts[pts.length - 1] ?? [92, 24];
  const area = `M ${firstPt[0]},26 ${pts.map(([x, y]) => `L ${x},${y}`).join(" ")} L ${lastPt[0]},26 Z`;
  let peakPt: [number, number] = firstPt;
  for (const [idx, s] of samples.entries()) {
    if (s[0] === city.peakYear && pts[idx]) {
      peakPt = pts[idx];
      break;
    }
  }
  return { line, area, peakPt };
}

function cityPopDisplay(city: GroundNearbyCity): number | null {
  if (ground && year === ground.year) return city.populationAtYear ?? null;
  return interpolateCityPopulation({ samples: city.samples }, year);
}

function handleTimelineClick(ev: MouseEvent) {
  const svg = ev.currentTarget as SVGSVGElement | null;
  if (!svg || (ev.target as Element)?.closest("[data-stratum-bar]")) return;
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0) return;
  const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
  onSelectYear(warpedSliderToYear(ratio * SLIDER_MAX));
}

function handleMyLocation() {
  geoNotice = null;
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    geoNotice = "Geolocation is unavailable in this browser.";
    return;
  }
  locating = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locating = false;
      geoNotice = null;
      onDrillCoords(normalizeLngLat(pos.coords.longitude, pos.coords.latitude));
    },
    (err) => {
      locating = false;
      geoNotice =
        err.code === 1
          ? "Location access denied. Click any point on the globe or choose a city below."
          : "Could not read your device coordinates right now.";
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
  );
}

async function handleCopyLink() {
  if (typeof window === "undefined") return;
  try {
    await navigator.clipboard.writeText(window.location.href);
    copied = true;
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copied = false;
    }, 1800);
  } catch {
    geoNotice = "Clipboard access blocked — copy the URL from your address bar.";
  }
}

function formatCompactPop(pop: number): string {
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(2)}M`;
  if (pop >= 10_000) return `${Math.round(pop / 1000).toLocaleString()}k`;
  return pop.toLocaleString();
}
</script>

<article class="ground-panel" class:embedded aria-label="Stand on My Ground stratigraphic inspection">
  {#if !embedded}
    {@const activeLead = liveActiveStrata[0]}
    <header class="masthead">
      <div class="mast-top">
        <div class="mast-badges">
          <span class="gz-kicker">Beneath this spot</span>
          {#if ground}
            <span class="badge-pill" class:snapped={ground.snappedKm > 0}>
              {ground.snappedKm > 0 ? `Coastal snap (${ground.snappedKm} km)` : "0.5° Exact Cell"}
            </span>
            <span class="source-pill">
              {ground.source === "d1" ? "D1 Edge" : "Static Shards"}
            </span>
          {/if}
          {#if loading}
            <span class="loading-pill">Updating…</span>
          {/if}
        </div>
        <button type="button" class="gz-medal close-btn" onclick={onClose} aria-label="Close Stand on My Ground">
          <Icon name="close" size={16} />
        </button>
      </div>

      <div class="mast-title-row">
        <div>
          <h1 class="serif mast-title tabular">
            {#if activeLead}
              {activeLead.name}
            {:else if ground}
              {formatCoords(ground.coords)}
            {:else}
              Drilling Coordinate…
            {/if}
          </h1>
          {#if activeLead && ground}
            <div class="mast-coords tabular">{formatCoords(ground.coords)}</div>
          {/if}
        </div>
        <span class="year-chip tabular">{formatYear(year)}</span>
      </div>

      <div class="mast-actions">
        <button type="button" class="action-btn primary" disabled={locating} onclick={handleMyLocation}>
          {locating ? "Locating…" : "My location"}
        </button>
        <button type="button" class="action-btn" onclick={() => void handleCopyLink()}>
          {copied ? "Copied!" : "Copy Link"}
        </button>
        {#if ground}
          <button
            type="button"
            class="action-btn"
            onclick={() => onFlyTo(ground.coords, 4.8)}
          >
            Centre the globe
          </button>
        {/if}
      </div>

      {#if geoNotice}
        <p class="geo-notice" role="status">{geoNotice}</p>
      {/if}

      <div class="quick-jump-strip" role="group" aria-label="Sample palimpsest coordinates">
        {#each QUICK_JUMPS as item (item.label)}
          {@const isCurrent = ground !== null && haversineKm(ground.coords, item.coords) < 40}
          <button
            type="button"
            class="jump-pill"
            class:active={isCurrent}
            onclick={() => onDrillCoords(item.coords)}
          >
            {item.label}
          </button>
        {/each}
      </div>
    </header>
  {/if}

  <div class="panel-body">
    {#if !ground}
      <div class="empty-card">
        <p>Inspecting 5,400 years of political boundaries, urban populations, languages, and primary archives…</p>
      </div>
    {:else}
      <section class="section">
        <div class="section-head">
          <h2 class="gz-kicker section-label">Who held this ground, 3400 BCE to 2024</h2>
          <span class="count-meta tabular">{sortedStrata.length} strata</span>
        </div>

        {#if ground.isOcean}
          <div class="ocean-card">
            <h3 class="serif ocean-title">{seaBasin ? seaBasin.name : "Open Maritime & Unmapped Waters"}</h3>
            <p>
              {seaBasin ? seaBasin.note : ""}
              No consolidated Cliopatria territorial boundary covers cell
              <span class="tabular">{formatCoords(ground.cellCoords)}</span>.
              Palimpsest leaves open seas free of invented borders—browse nearby coastal cities,
              linguistic horizons, primary archives, or maritime origin trails below.
            </p>
            {#if matchedSeaTrails.length > 0 && onSelectTrail}
              <div class="ocean-trails">
                {#each matchedSeaTrails as trail (trail.slug)}
                  <button
                    type="button"
                    class="chip-action"
                    onclick={() => onSelectTrail(trail.slug)}
                  >
                    {trail.everydayItem} →
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {:else}
          <div class="timeline-card">
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <svg
              class="strata-svg"
              viewBox={`0 0 ${SLIDER_MAX} ${timelineLayout.height}`}
              style:height={`${Math.max(46, Math.min(180, timelineLayout.height * 2.2))}px`}
              preserveAspectRatio="none"
              onclick={handleTimelineClick}
              aria-label="Interactive sovereignty timeline"
            >
              {#each TICK_YEARS as tick (tick)}
                {@const tx = yearToWarpedSlider(tick)}
                <line x1={tx} y1={0} x2={tx} y2={timelineLayout.height} stroke="var(--line)" stroke-width="1" />
              {/each}

              {#each timelineLayout.bars as bar (`${bar.stratum.polityId}-${bar.stratum.from}-${bar.stratum.to}`)}
                {@const isActive = year >= bar.stratum.from && year <= bar.stratum.to}
                <rect
                  data-stratum-bar="true"
                  x={bar.x}
                  y={bar.y}
                  width={bar.w}
                  height={LANE_H}
                  fill={isActive ? "var(--ink)" : "var(--line-strong)"}
                  stroke="var(--paper)"
                  stroke-width="0.6"
                  class="strata-bar"
                  role="button"
                  tabindex="0"
                  aria-label={`${bar.stratum.name} (${formatYearSpan(bar.stratum.from, bar.stratum.to)})`}
                  onmouseenter={() => (hoveredStratum = bar.stratum)}
                  onmouseleave={() => (hoveredStratum = null)}
                  onclick={(ev) => {
                    ev.stopPropagation();
                    onSelectYear(bar.stratum.peakYear);
                  }}
                  onkeydown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onSelectYear(bar.stratum.peakYear);
                    }
                  }}
                >
                  <title>{bar.stratum.name} ({formatYearSpan(bar.stratum.from, bar.stratum.to)})</title>
                </rect>
              {/each}

              <line
                x1={markerX}
                y1={0}
                x2={markerX}
                y2={timelineLayout.height}
                stroke="var(--rubric)"
                stroke-width="1.6"
              />
              <polygon points={`${markerX - 5},0 ${markerX + 5},0 ${markerX},6`} fill="var(--rubric)" />
            </svg>

            <div class="strata-axis tabular" aria-hidden="true">
              {#each TICK_YEARS as axisYear (axisYear)}
                <small
                  class="axis-mark"
                  class:edge-start={axisYear === -3400}
                  class:edge-end={axisYear === 2024}
                  style:inset-inline-start={`${(yearToWarpedSlider(axisYear) / SLIDER_MAX) * 100}%`}
                >
                  {formatYear(axisYear)}
                </small>
              {/each}
            </div>

            <div class="timeline-caption tabular">
              {#if hoveredStratum}
                <strong>{hoveredStratum.name}</strong> · {formatYearSpan(hoveredStratum.from, hoveredStratum.to)} · Click to jump to peak ({formatYear(hoveredStratum.peakYear)})
              {:else}
                Click any stratum bar to scrub to its peak year · Marker at <strong>{formatYear(year)}</strong>
              {/if}
            </div>
          </div>

          <div class="sub-block">
            <h3 class="sub-label">Active Polities in {formatYear(year)}</h3>
            {#if liveActiveStrata.length > 0}
              <div class="active-strata-list">
                {#each liveActiveStrata as s (`active-${s.polityId}-${s.from}-${s.to}`)}
                  <div class="active-stratum-card">
                    <div class="stratum-head">
                      <div>
                        <strong class="serif stratum-name">{s.name}</strong>
                        {#if s.nativeLabel}
                          <span class="native-tag">{s.nativeLabel}</span>
                        {/if}
                      </div>
                      <span class="span-pill tabular">{formatYearSpan(s.from, s.to)}</span>
                    </div>
                    {#if s.summary}
                      <p class="stratum-summary">{s.summary}</p>
                    {/if}
                    <div class="stratum-links">
                      {#if s.qid}
                        <a
                          href={`https://www.wikidata.org/wiki/${s.qid}`}
                          target="_blank"
                          rel="noreferrer"
                          class="meta-link"
                        >
                          Wikidata {s.qid} ↗
                        </a>
                      {/if}
                      {#if s.slug && onSelectPolity}
                        {@const politySlug = s.slug}
                        <button
                          type="button"
                          class="chip-action"
                          onclick={() => onSelectPolity(politySlug, s.peakYear)}
                        >
                          Open brief →
                        </button>
                      {/if}
                      {#if s.dossierSlug}
                        {@const dossierSlug = s.dossierSlug}
                        <button
                          type="button"
                          class="chip-action"
                          onclick={() => onSelectDossier(dossierSlug, s.peakYear)}
                        >
                          Open Dossier →
                        </button>
                      {/if}
                      {#if s.entitySlug}
                        {@const entitySlug = s.entitySlug}
                        <button
                          type="button"
                          class="chip-action secondary"
                          onclick={() => onPeekEntity(entitySlug)}
                        >
                          Open record
                        </button>
                      {/if}
                    </div>
                  </div>
                {/each}
              </div>
            {:else}
              <p class="empty-note">
                No consolidated Cliopatria state polygon covers this point in {formatYear(year)}.
                Select any layer below to scrub to an attested era.
              </p>
            {/if}
          </div>

          <div class="sub-block">
            <h3 class="sub-label">Chronological Sovereignty Stack</h3>
            <ul class="stack-list">
              {#each sortedStrata as s (`stack-${s.polityId}-${s.from}-${s.to}`)}
                {@const isActive = year >= s.from && year <= s.to}
                <li>
                  <div
                    class="stack-row"
                    class:active={isActive}
                    role="button"
                    tabindex="0"
                    onclick={() => onSelectYear(s.peakYear)}
                    onkeydown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        onSelectYear(s.peakYear);
                      }
                    }}
                  >
                    <div class="stack-main">
                      <span class="stack-span tabular">{formatYearSpan(s.from, s.to)}</span>
                      <strong class="stack-name">{s.name}</strong>
                      {#if s.nativeLabel}
                        <span class="stack-native">{s.nativeLabel}</span>
                      {/if}
                    </div>
                    <div class="stack-meta">
                      {#if s.qid}
                        <span class="qid-tag tabular">{s.qid}</span>
                      {/if}
                      {#if s.slug && onSelectPolity}
                        {@const politySlug = s.slug}
                        <button
                          type="button"
                          class="mini-link"
                          onclick={(ev) => {
                            ev.stopPropagation();
                            onSelectPolity(politySlug, s.peakYear);
                          }}
                        >
                          Brief →
                        </button>
                      {/if}
                      {#if s.dossierSlug}
                        {@const dossierSlug = s.dossierSlug}
                        <button
                          type="button"
                          class="mini-link"
                          onclick={(ev) => {
                            ev.stopPropagation();
                            onSelectDossier(dossierSlug, s.peakYear);
                          }}
                        >
                          Dossier →
                        </button>
                      {/if}
                      {#if s.entitySlug}
                        {@const entitySlug = s.entitySlug}
                        <button
                          type="button"
                          class="mini-link"
                          onclick={(ev) => {
                            ev.stopPropagation();
                            onPeekEntity(entitySlug);
                          }}
                        >
                          Open
                        </button>
                      {/if}
                    </div>
                  </div>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      </section>

      {#if ground.nearbyCities.length > 0}
        <section class="section">
          <div class="section-head">
            <h2 class="gz-kicker section-label">Cities nearby, within 450 km</h2>
            <span class="count-meta tabular">{ground.nearbyCities.length} cities</span>
          </div>
          <div class="city-grid">
            {#each ground.nearbyCities as city (`${city.name}-${city.country}`)}
              {@const curve = citySparkline(city)}
              {@const popNow = cityPopDisplay(city)}
              <article class="city-card">
                <button
                  type="button"
                  class="city-card-btn"
                  onclick={() => {
                    onFlyTo(city.coords, 5.2);
                    onSelectYear(city.peakYear);
                  }}
                >
                  <div class="city-top">
                    <div>
                      <strong class="city-name">{city.name}</strong>
                      <span class="city-country">{city.country}</span>
                    </div>
                    <span class="dist-pill tabular">{city.distanceKm} km</span>
                  </div>
                  {#if city.blurb}
                    <p class="city-blurb">{city.blurb}</p>
                  {/if}
                  {#if city.distanceKm <= 40 && city.signatureDetail}
                    <p class="city-detail">{city.signatureDetail}</p>
                  {/if}
                  <svg class="city-spark" viewBox="0 0 96 28" aria-hidden="true">
                    <path d={curve.area} fill="var(--ink)" fill-opacity="0.06" />
                    <polyline
                      points={curve.line}
                      fill="none"
                      stroke="var(--ink)"
                      stroke-width="1.25"
                      stroke-linejoin="round"
                    />
                    <circle cx={curve.peakPt[0]} cy={curve.peakPt[1]} r="2.3" fill="var(--rubric)" />
                  </svg>
                  <div class="city-stats tabular">
                    <span>
                      {popNow !== null ? `${formatYear(year)}: ${formatCompactPop(popNow)}` : "Unattested then"}
                    </span>
                    <span>Peak {formatCompactPop(city.peakPopulation)} ({formatYear(city.peakYear)})</span>
                  </div>
                </button>
                {#if city.wikipediaUrl || city.modelMeta}
                  <div class="city-foot">
                    {#if city.wikipediaUrl}
                      <a
                        href={city.wikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="city-wiki"
                      >
                        Wikipedia ↗
                      </a>
                    {/if}
                    {#if city.modelMeta}
                      <span class="city-model">
                        {formatModelDisplayName(city.modelMeta.model)}{city.modelMeta.promptVersion ? ` · ${city.modelMeta.promptVersion}` : ""}
                      </span>
                    {/if}
                  </div>
                {/if}
              </article>
            {/each}
          </div>
        </section>
      {/if}

      {#if ground.nearbyLanguages.length > 0}
        <section class="section">
          <div class="section-head">
            <h2 class="gz-kicker section-label">Languages spoken here</h2>
            <span class="count-meta tabular">{ground.nearbyLanguages.length} tongues</span>
          </div>
          <div class="lang-grid">
            {#each ground.nearbyLanguages as lang (lang.id)}
              <button
                type="button"
                class="lang-card"
                onclick={() => onFlyTo(lang.coords, 5.0)}
              >
                <div class="lang-top">
                  <strong>{lang.name}</strong>
                  <span class="dist-pill tabular">{lang.distanceKm} km</span>
                </div>
                <div class="lang-badges">
                  <span class="family-badge">{lang.family}</span>
                  <span class="macro-badge">{lang.macroarea}</span>
                  {#if lang.isFamilyHomeland}
                    <span class="homeland-badge">Family Homeland</span>
                  {/if}
                </div>
              </button>
            {/each}
          </div>
        </section>
      {/if}

      {#if ground.nearbyArchives.length > 0}
        <section class="section">
          <div class="section-head">
            <h2 class="gz-kicker section-label">Letters and objects nearby</h2>
            <span class="count-meta tabular">{ground.nearbyArchives.length} items</span>
          </div>
          <div class="archive-list">
            {#each ground.nearbyArchives as item (`${item.kind}-${item.id}`)}
              {@const kindMeta = ARCHIVE_KIND_META[item.kind]}
              <div class="archive-card">
                <div class="archive-top">
                  <span class={`arch-badge tone-${kindMeta.tone}`}>{kindMeta.label}</span>
                  <span class="arch-meta tabular">{formatYear(item.year)} · {item.distanceKm} km</span>
                </div>
                <button
                  type="button"
                  class="archive-title-btn"
                  onclick={() => {
                    onFlyTo(item.coords, 4.8);
                    onSelectYear(item.year);
                  }}
                >
                  {item.title}
                </button>
                <p class="archive-sub">{item.subtitle}</p>
                {#if item.dossierSlug || item.entitySlug}
                  <div class="stratum-links">
                    {#if item.dossierSlug}
                      {@const dossierSlug = item.dossierSlug}
                      <button
                        type="button"
                        class="chip-action"
                        onclick={() => onSelectDossier(dossierSlug, item.year)}
                      >
                        Open Dossier →
                      </button>
                    {/if}
                    {#if item.entitySlug}
                      {@const entitySlug = item.entitySlug}
                      <button
                        type="button"
                        class="chip-action secondary"
                        onclick={() => onPeekEntity(entitySlug)}
                      >
                        Open record
                      </button>
                    {/if}
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        </section>
      {/if}

      {#if ground.nearbyDossiers.length > 0}
        <section class="section">
          <div class="section-head">
            <h2 class="gz-kicker section-label">Nearest Curated Dossiers</h2>
            <span class="count-meta tabular">{ground.nearbyDossiers.length} dossiers</span>
          </div>
          <div class="dossier-list">
            {#each ground.nearbyDossiers as d (d.slug)}
              <button
                type="button"
                class="dossier-card"
                onclick={() => onSelectDossier(d.slug, d.focalYear)}
              >
                <div class="dossier-meta tabular">
                  <span>{REGION_LABELS[d.region]} · {d.eraLabel} · {formatYear(d.focalYear)}</span>
                  <span>{d.distanceKm} km</span>
                </div>
                <strong class="serif dossier-title">{d.title}</strong>
                <p class="dossier-sub">{d.subtitle}</p>
              </button>
            {/each}
          </div>
        </section>
      {/if}

      {@const extLinks = externalCoordLinks(ground.coords)}
      <section class="section">
        <div class="section-head">
          <h2 class="gz-kicker section-label">Explore This Coordinate Further</h2>
          <span class="count-meta tabular">
            {#if nearbyWiki && nearbyWiki.places.length > 0}
              {nearbyWiki.places.length} nearby
            {:else if wikiLoading}
              Checking…
            {:else}
              Open gazetteers
            {/if}
          </span>
        </div>
        {#if nearbyWiki && nearbyWiki.places.length > 0}
          <ul class="wiki-place-list">
            {#each nearbyWiki.places as place (place.pageId)}
              <li class="wiki-place-row">
                <a href={place.url} target="_blank" rel="noopener noreferrer" class="wiki-place-link">
                  <span class="serif">{place.title}</span>
                  <span class="count-meta tabular">{formatMeterDistance(place.distMeters)} ↗</span>
                </a>
              </li>
            {/each}
          </ul>
        {:else if wikiLoading}
          <p class="wiki-status">Checking nearby Wikipedia records…</p>
        {/if}
        <div class="ext-coord-links">
          <a href={extLinks.wikiSpecialUrl} target="_blank" rel="noopener noreferrer" class="chip-action secondary ext-link">
            Wikipedia Nearby ↗
          </a>
          <a href={extLinks.geohackUrl} target="_blank" rel="noopener noreferrer" class="chip-action secondary ext-link">
            Wikimedia GeoHack ↗
          </a>
        </div>
      </section>
    {/if}
  </div>
</article>

<style>
  .ground-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow-y: auto;
    background: var(--paper);
    border-left: 1px solid var(--line);
  }
  .ground-panel.embedded {
    height: auto;
    overflow-y: visible;
    border-left: none;
  }
  .ground-panel.embedded .panel-body {
    padding: 4px 0 12px;
  }
  .mast-coords {
    margin-top: 2px;
    font-size: 13px;
    color: var(--muted);
  }
  .masthead {
    position: sticky;
    top: 0;
    z-index: 4;
    background: var(--paper);
    padding: 16px 20px 14px;
    border-bottom: 1px solid var(--ink);
  }
  .mast-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .mast-badges {
    display: flex;
    align-items: baseline;
    gap: 4px 14px;
    flex-wrap: wrap;
  }
  .badge-pill,
  .source-pill,
  .loading-pill {
    font-size: 13px;
    color: var(--muted);
  }
  .badge-pill.snapped {
    color: var(--kind-event);
  }
  .loading-pill {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .close-btn {
    --medal-size: 30px;
  }
  .mast-title-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-top: 8px;
  }
  .mast-title {
    margin: 0;
    font-size: 28px;
    font-weight: 380;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }
  .year-chip {
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    color: var(--rubric);
    white-space: nowrap;
  }
  .mast-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 22px;
    margin-top: 10px;
  }
  .action-btn {
    min-height: 32px;
    padding: 0;
    border: 0;
    background: none;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 5px;
    transition: text-decoration-color 200ms ease;
  }
  .action-btn:hover:not(:disabled) {
    text-decoration-color: currentColor;
  }
  .action-btn.primary {
    color: var(--rubric);
    text-decoration-color: currentColor;
  }
  .action-btn:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .geo-notice {
    margin: 8px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--kind-event);
  }
  .quick-jump-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 16px;
    margin-top: 10px;
  }
  .jump-pill {
    min-height: 28px;
    padding: 0;
    border: 0;
    background: none;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    color: var(--ink-2);
    transition: color 180ms ease;
  }
  .jump-pill:hover {
    color: var(--rubric);
  }
  .jump-pill.active {
    color: var(--ink);
    font-style: italic;
    text-decoration: underline;
    text-decoration-thickness: 1.5px;
    text-decoration-color: var(--rubric);
    text-underline-offset: 5px;
  }
  .panel-body {
    padding: 18px 20px 32px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  .empty-card,
  .ocean-card {
    padding: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .ocean-title {
    margin: 0 0 6px;
    font-size: 20px;
    font-style: normal;
    font-weight: 400;
    color: var(--ink);
  }
  .ocean-card p,
  .empty-card p {
    margin: 0;
  }
  .section {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid var(--ink);
  }
  .section-label {
    margin: 0;
  }
  .count-meta {
    font-size: 13px;
    color: var(--muted);
  }
  .timeline-card {
    padding: 0;
  }
  .strata-svg {
    width: 100%;
    display: block;
    cursor: crosshair;
  }
  .strata-bar {
    cursor: pointer;
    transition: opacity 0.12s ease;
  }
  .strata-bar:hover {
    opacity: 0.8;
  }
  .strata-axis {
    position: relative;
    height: 16px;
    margin-top: 4px;
    color: var(--ink-2);
  }
  .axis-mark {
    position: absolute;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    white-space: nowrap;
    translate: -50% 0;
  }
  .axis-mark.edge-start {
    translate: 0 0;
  }
  .axis-mark.edge-end {
    translate: -100% 0;
  }
  .timeline-caption {
    margin-top: 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .sub-block {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 6px;
  }
  .sub-label {
    margin: 0;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--ink);
  }
  .active-strata-list {
    display: flex;
    flex-direction: column;
  }
  .active-stratum-card {
    padding: 12px 0 12px 14px;
    border-left: 2px solid var(--rubric);
  }
  .active-stratum-card + .active-stratum-card {
    margin-top: 10px;
  }
  .stratum-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .stratum-name {
    font-size: 20px;
    font-weight: 400;
    line-height: 1.25;
  }
  .native-tag {
    margin-left: 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
  }
  .span-pill {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--ink-2);
    white-space: nowrap;
    font-variant-numeric: oldstyle-nums;
  }
  .stratum-summary {
    margin: 6px 0 0;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .stratum-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 18px;
    margin-top: 8px;
  }
  .meta-link {
    font-size: 13px;
    font-weight: 600;
  }
  .chip-action {
    min-height: 28px;
    padding: 0;
    border: 0;
    background: none;
    font-size: 13px;
    font-weight: 600;
    color: var(--rubric);
    text-decoration: underline;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 5px;
  }
  .chip-action.secondary {
    color: var(--ink);
    text-decoration-color: transparent;
    transition: text-decoration-color 200ms ease;
  }
  .chip-action.secondary:hover {
    text-decoration-color: currentColor;
  }
  .empty-note {
    margin: 0;
    padding: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
  }
  .stack-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }
  .stack-row {
    position: relative;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
    cursor: pointer;
    font-size: 13px;
  }
  .stack-row:hover .stack-name {
    color: var(--rubric);
  }
  .stack-row.active .stack-name {
    font-style: italic;
  }
  .stack-row.active::before {
    content: "";
    position: absolute;
    left: -10px;
    top: 9px;
    bottom: 9px;
    width: 2px;
    background: var(--rubric);
  }
  .stack-main {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
  }
  .stack-span {
    font-family: var(--serif);
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
    white-space: nowrap;
    font-variant-numeric: oldstyle-nums;
  }
  .stack-name {
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    color: var(--ink);
    transition: color 180ms ease;
  }
  .stack-native {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
  }
  .stack-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }
  .qid-tag {
    font-size: 13px;
    color: var(--muted);
  }
  .mini-link {
    padding: 0;
    border: 0;
    background: none;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 4px;
  }
  .mini-link:hover {
    color: var(--rubric);
    text-decoration-color: currentColor;
  }
  .city-grid,
  .lang-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
    gap: 0 20px;
  }
  .city-card,
  .lang-card,
  .dossier-card {
    text-align: left;
    padding: 10px 0 12px;
    border: 0;
    border-top: 1px solid var(--line);
    background: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .city-card-btn {
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 4px;
    cursor: pointer;
    color: inherit;
  }
  .city-card-btn:hover .city-name,
  .lang-card:hover strong,
  .dossier-card:hover .dossier-title {
    color: var(--rubric);
  }
  .city-foot {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 10px;
    margin-top: 4px;
  }
  .city-wiki {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--lapis);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .city-model {
    font-family: var(--serif);
    font-style: italic;
    font-size: 12.5px;
    color: var(--muted);
  }
  .city-top,
  .lang-top,
  .archive-top,
  .dossier-meta {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px;
  }
  .city-name {
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    transition: color 180ms ease;
  }
  .city-country {
    display: block;
    font-size: 13px;
    color: var(--muted);
  }
  .city-blurb,
  .city-detail {
    margin: 2px 0 4px;
    font-family: var(--serif);
    font-size: 13.5px;
    line-height: 1.48;
    color: var(--ink-2);
  }
  .city-detail {
    font-style: italic;
    color: var(--muted);
  }
  .dist-pill {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
    white-space: nowrap;
  }
  .city-spark {
    width: 100%;
    height: 28px;
  }
  .city-stats {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    font-size: 13px;
    color: var(--ink-2);
  }
  .lang-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
  }
  .family-badge,
  .macro-badge,
  .homeland-badge,
  .arch-badge {
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .homeland-badge {
    color: var(--lens-routes);
  }
  .arch-badge.tone-violet {
    color: var(--lens-voices);
  }
  .arch-badge.tone-blue {
    color: var(--lens-craft);
  }
  .arch-badge.tone-gold {
    color: var(--lens-beliefs);
  }
  .archive-list,
  .dossier-list {
    display: flex;
    flex-direction: column;
  }
  .archive-card {
    padding: 10px 0 12px;
    border-top: 1px solid var(--line);
  }
  .arch-meta,
  .dossier-meta {
    font-size: 13px;
    color: var(--muted);
  }
  .archive-title-btn {
    border: none;
    background: transparent;
    padding: 0;
    margin: 4px 0 2px;
    text-align: left;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    color: var(--ink);
    transition: color 180ms ease;
  }
  .archive-title-btn:hover {
    color: var(--rubric);
  }
  .archive-sub,
  .dossier-sub {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .dossier-title {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.25;
    transition: color 180ms ease;
  }
  .ocean-trails,
  .ext-coord-links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
  .wiki-place-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }
  .wiki-place-row {
    border-top: 1px solid var(--line);
  }
  .wiki-place-link {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    padding: 8px 0;
    color: var(--ink);
    text-decoration: none;
    font-size: 15px;
    transition: color 180ms ease;
  }
  .wiki-place-link:hover {
    color: var(--rubric);
  }
  .wiki-status {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--muted);
  }
  .ext-link {
    text-decoration: none;
  }
</style>
