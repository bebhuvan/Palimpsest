<script lang="ts">
import {
  type Coords,
  formatYear,
  formatYearSpan,
  type GroundDrillResponse,
  type GroundNearbyCity,
  type GroundStratum,
  haversineKm,
  interpolateCityPopulation,
  REGION_LABELS,
  SLIDER_MAX,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@atlas/schema";
import { formatCoords, normalizeLngLat } from "#lib/runtime-client.ts";

interface Props {
  ground: GroundDrillResponse | null;
  loading: boolean;
  year: Year;
  onClose: () => void;
  onSelectYear: (y: Year) => void;
  onDrillCoords: (coords: Coords) => void;
  onFlyTo: (coords: Coords, zoom?: number) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onPeekEntity: (slug: string) => void;
}

const {
  ground,
  loading,
  year,
  onClose,
  onSelectYear,
  onDrillCoords,
  onFlyTo,
  onSelectDossier,
  onPeekEntity,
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

const TICK_YEARS: readonly Year[] = [-3400, -500, 500, 1400, 1800, 2024];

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
let copyTimer: ReturnType<typeof setTimeout> | undefined;

$effect(() => {
  return () => {
    if (copyTimer) clearTimeout(copyTimer);
  };
});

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

<article class="ground-panel" aria-label="Stand on My Ground stratigraphic inspection">
  <header class="masthead">
    <div class="mast-top">
      <div class="mast-badges">
        <span class="kicker">Stand on My Ground</span>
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
      <button type="button" class="close-btn" onclick={onClose} aria-label="Close Stand on My Ground">
        ×
      </button>
    </div>

    <div class="mast-title-row">
      <h1 class="serif mast-title tabular">
        {#if ground}
          {formatCoords(ground.coords)}
        {:else}
          Drilling Coordinate…
        {/if}
      </h1>
      <span class="year-chip tabular">{formatYear(year)}</span>
    </div>

    <div class="mast-actions">
      <button type="button" class="action-btn primary" disabled={locating} onclick={handleMyLocation}>
        {locating ? "Locating…" : "My Location ◎"}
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
          Center Globe ↗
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

  <div class="panel-body">
    {#if !ground}
      <div class="empty-card">
        <p>Inspecting 5,400 years of political boundaries, urban populations, languages, and primary archives…</p>
      </div>
    {:else}
      <section class="section">
        <div class="section-head">
          <h2 class="section-label">Stratigraphic Sovereignty Column (3400 BCE → 2024 CE)</h2>
          <span class="count-meta tabular">{sortedStrata.length} strata</span>
        </div>

        {#if ground.isOcean}
          <div class="ocean-card">
            <h3 class="serif ocean-title">Open Maritime & Unmapped Waters</h3>
            <p>
              No consolidated Cliopatria territorial boundary covers cell
              <span class="tabular">{formatCoords(ground.cellCoords)}</span>.
              Atlas of When leaves open seas free of invented borders—browse nearby coastal cities,
              linguistic horizons, primary archives, or curated regional dossiers below.
            </p>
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
                <line x1={tx} y1={0} x2={tx} y2={timelineLayout.height} stroke="#e5dfd3" stroke-width="1" />
              {/each}

              {#each timelineLayout.bars as bar (`${bar.stratum.polityId}-${bar.stratum.from}-${bar.stratum.to}`)}
                {@const isActive = year >= bar.stratum.from && year <= bar.stratum.to}
                <rect
                  data-stratum-bar="true"
                  x={bar.x}
                  y={bar.y}
                  width={bar.w}
                  height={LANE_H}
                  rx="2.5"
                  fill={isActive ? "#1e4b7a" : "#c7beb0"}
                  stroke={isActive ? "#151922" : "#ffffff"}
                  stroke-width={isActive ? "1.4" : "0.6"}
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
                stroke="#b83324"
                stroke-width="2.4"
              />
              <polygon points={`${markerX - 5},0 ${markerX + 5},0 ${markerX},6`} fill="#b83324" />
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
                          Peek Record ✦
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
                          Peek ✦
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
            <h2 class="section-label">Nearby Historical Cities (within 450 km)</h2>
            <span class="count-meta tabular">{ground.nearbyCities.length} cities</span>
          </div>
          <div class="city-grid">
            {#each ground.nearbyCities as city (`${city.name}-${city.country}`)}
              {@const curve = citySparkline(city)}
              {@const popNow = cityPopDisplay(city)}
              <button
                type="button"
                class="city-card"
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
                <svg class="city-spark" viewBox="0 0 96 28" aria-hidden="true">
                  <path d={curve.area} fill="rgba(30, 75, 122, 0.14)" />
                  <polyline
                    points={curve.line}
                    fill="none"
                    stroke="#1e4b7a"
                    stroke-width="1.6"
                    stroke-linejoin="round"
                  />
                  <circle cx={curve.peakPt[0]} cy={curve.peakPt[1]} r="2.3" fill="#b83324" />
                </svg>
                <div class="city-stats tabular">
                  <span>
                    {popNow !== null ? `${formatYear(year)}: ${formatCompactPop(popNow)}` : "Unattested then"}
                  </span>
                  <span>Peak {formatCompactPop(city.peakPopulation)} ({formatYear(city.peakYear)})</span>
                </div>
              </button>
            {/each}
          </div>
        </section>
      {/if}

      {#if ground.nearbyLanguages.length > 0}
        <section class="section">
          <div class="section-head">
            <h2 class="section-label">Linguistic Palimpsest (Glottolog 5.3)</h2>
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
            <h2 class="section-label">Primary Archives & Artifacts Nearby</h2>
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
                        Peek Record ✦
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
            <h2 class="section-label">Nearest Curated Dossiers</h2>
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
    {/if}
  </div>
</article>

<style>
  .ground-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow-y: auto;
    background: var(--bg-surface);
    border-left: 1px solid var(--border);
  }
  .masthead {
    position: sticky;
    top: 0;
    z-index: 4;
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(8px);
    padding: 13px 16px 11px;
    border-bottom: 1px solid var(--border);
  }
  .mast-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .mast-badges {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent-shocks);
  }
  .badge-pill,
  .source-pill,
  .loading-pill {
    font-size: 10.5px;
    font-weight: 600;
    padding: 1px 7px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--ink-secondary);
  }
  .badge-pill.snapped {
    background: #fef3c7;
    border-color: #f59e0b;
    color: #92400e;
  }
  .source-pill {
    color: var(--accent-peoples);
  }
  .loading-pill {
    color: var(--accent-routes);
  }
  .close-btn {
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    border-radius: 6px;
    padding: 1px 8px;
    font-size: 16px;
    line-height: 1.2;
    color: var(--ink-secondary);
  }
  .mast-title-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-top: 5px;
  }
  .mast-title {
    margin: 0;
    font-size: 22px;
    line-height: 1.15;
  }
  .year-chip {
    font-family: var(--font-mono);
    font-size: 12.5px;
    font-weight: 700;
    color: var(--accent-shocks);
    background: var(--wash-shocks);
    border: 1px solid rgba(184, 51, 36, 0.24);
    border-radius: 999px;
    padding: 2px 10px;
    white-space: nowrap;
  }
  .mast-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .action-btn {
    padding: 4px 10px;
    border-radius: 7px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 12px;
    font-weight: 600;
  }
  .action-btn:hover:not(:disabled) {
    background: #ffffff;
    border-color: var(--ink);
  }
  .action-btn.primary {
    background: var(--ink);
    color: #ffffff;
    border-color: var(--ink);
  }
  .action-btn:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .geo-notice {
    margin: 7px 0 0;
    padding: 6px 9px;
    border-radius: 7px;
    background: #fef3c7;
    border: 1px solid #f59e0b;
    color: #92400e;
    font-size: 12px;
  }
  .quick-jump-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 9px;
  }
  .jump-pill {
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 11.5px;
    font-weight: 500;
    color: var(--ink-secondary);
  }
  .jump-pill:hover {
    border-color: var(--accent-peoples);
    color: var(--ink);
  }
  .jump-pill.active {
    background: var(--accent-peoples);
    border-color: var(--accent-peoples);
    color: #ffffff;
  }
  .panel-body {
    padding: 14px 16px 28px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .empty-card,
  .ocean-card {
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 13px 15px;
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .ocean-title {
    margin: 0 0 4px;
    font-size: 17px;
    color: var(--ink);
  }
  .ocean-card p,
  .empty-card p {
    margin: 0;
  }
  .section {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .section-label {
    margin: 0;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--ink-muted);
  }
  .count-meta {
    font-size: 11.5px;
    color: var(--ink-muted);
    font-weight: 600;
  }
  .timeline-card {
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 11px 8px;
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
    opacity: 0.85;
  }
  .strata-axis {
    position: relative;
    height: 15px;
    margin-top: 4px;
    color: var(--ink-muted);
  }
  .axis-mark {
    position: absolute;
    font-size: 10px;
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
    margin-top: 5px;
    font-size: 11.5px;
    color: var(--ink-secondary);
  }
  .sub-block {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin-top: 4px;
  }
  .sub-label {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink);
  }
  .active-strata-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .active-stratum-card {
    border: 1px solid var(--border-strong);
    border-left: 4px solid var(--accent-peoples);
    border-radius: 9px;
    padding: 10px 12px;
    background: #ffffff;
  }
  .stratum-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .stratum-name {
    font-size: 16.5px;
    line-height: 1.25;
  }
  .native-tag {
    margin-left: 6px;
    font-size: 12px;
    color: var(--ink-muted);
  }
  .span-pill {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--bg-subtle);
    color: var(--ink-secondary);
    white-space: nowrap;
  }
  .stratum-summary {
    margin: 5px 0 0;
    font-size: 12.5px;
    color: var(--ink-secondary);
  }
  .stratum-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px;
    margin-top: 7px;
  }
  .meta-link {
    font-size: 11.5px;
    font-weight: 600;
  }
  .chip-action {
    padding: 3px 9px;
    border-radius: 6px;
    border: 1px solid var(--accent-peoples);
    background: var(--accent-peoples);
    color: #ffffff;
    font-size: 11.5px;
    font-weight: 600;
  }
  .chip-action.secondary {
    background: var(--bg-canvas);
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .empty-note {
    margin: 0;
    font-size: 12.5px;
    color: var(--ink-muted);
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 11px;
  }
  .stack-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .stack-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 6px 9px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    cursor: pointer;
    font-size: 12px;
  }
  .stack-row:hover {
    border-color: var(--border-strong);
    background: #ffffff;
  }
  .stack-row.active {
    background: var(--wash-peoples);
    border-color: var(--accent-peoples);
  }
  .stack-main {
    display: flex;
    align-items: baseline;
    gap: 7px;
    flex-wrap: wrap;
    min-width: 0;
  }
  .stack-span {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-muted);
    white-space: nowrap;
  }
  .stack-name {
    color: var(--ink);
  }
  .stack-native {
    font-size: 11.5px;
    color: var(--ink-muted);
  }
  .stack-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .qid-tag {
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  .mini-link {
    border: 1px solid var(--border-strong);
    background: #ffffff;
    border-radius: 5px;
    padding: 1px 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
  .city-grid,
  .lang-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
    gap: 8px;
  }
  .city-card,
  .lang-card,
  .dossier-card {
    text-align: left;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    border-radius: 9px;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .city-card:hover,
  .lang-card:hover,
  .dossier-card:hover {
    border-color: var(--accent-peoples);
    background: #ffffff;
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
    font-size: 13px;
  }
  .city-country {
    display: block;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .dist-pill {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--ink-muted);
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
    font-size: 10.5px;
    color: var(--ink-secondary);
  }
  .lang-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .family-badge,
  .macro-badge,
  .homeland-badge,
  .arch-badge {
    font-size: 10.5px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .homeland-badge {
    background: var(--wash-routes);
    color: var(--accent-routes);
  }
  .arch-badge.tone-violet {
    background: var(--wash-voices);
    color: var(--accent-voices);
  }
  .arch-badge.tone-blue {
    background: var(--wash-craft);
    color: var(--accent-craft);
  }
  .arch-badge.tone-gold {
    background: var(--wash-beliefs);
    color: var(--accent-beliefs);
  }
  .archive-list,
  .dossier-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .archive-card {
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    border-radius: 9px;
    padding: 9px 11px;
  }
  .arch-meta,
  .dossier-meta {
    font-size: 11px;
    color: var(--ink-muted);
    font-weight: 600;
  }
  .archive-title-btn {
    border: none;
    background: transparent;
    padding: 0;
    margin: 4px 0 2px;
    text-align: left;
    font-weight: 600;
    font-size: 13px;
    color: var(--ink);
  }
  .archive-title-btn:hover {
    color: var(--accent-peoples);
    text-decoration: underline;
  }
  .archive-sub,
  .dossier-sub {
    margin: 0;
    font-size: 12px;
    color: var(--ink-secondary);
  }
  .dossier-title {
    font-size: 15.5px;
    line-height: 1.25;
  }
</style>
