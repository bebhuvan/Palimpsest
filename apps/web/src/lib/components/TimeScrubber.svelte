<script lang="ts">
import {
  addYears,
  formatYear,
  isYearInSpan,
  LENS_META,
  type MapLens,
  SLIDER_MAX,
  type StoryBeacon,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@atlas/schema";

interface Props {
  year: Year;
  lens: MapLens;
  beacons: StoryBeacon[];
  activeSlug: string | null;
  onInputYear: (year: Year) => void;
  onCommitYear: (year: Year) => void;
  onSelectBeacon: (beacon: StoryBeacon) => void;
}

const { year, lens, beacons, activeSlug, onInputYear, onCommitYear, onSelectBeacon }: Props = $props();

let playing = $state(false);
const sliderPos = $derived(yearToWarpedSlider(year));

const nearbyBeacons = $derived.by(() => {
  return [...beacons]
    .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))
    .slice(0, 6);
});

const sparkBins = $derived.by(() => {
  const bins = Array.from({ length: 40 }, (_, i) => {
    const binStart = (i / 40) * SLIDER_MAX;
    const binEnd = ((i + 1) / 40) * SLIDER_MAX;
    const midYear = warpedSliderToYear((binStart + binEnd) / 2);
    const count = beacons.filter((b) => isYearInSpan(midYear, b.yearSpan, 90)).length;
    return { x: i * 10, count };
  });
  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  return bins.map((b) => ({ ...b, h: Math.max(2, Math.round((b.count / maxCount) * 14)) }));
});

const TICK_YEARS: readonly Year[] = [-3400, -500, 500, 1400, 1800, 2024];

$effect(() => {
  if (!playing) return;
  const id = setInterval(() => {
    const nextPos = yearToWarpedSlider(year) + 9;
    if (nextPos >= SLIDER_MAX) {
      playing = false;
      onCommitYear(2024);
      return;
    }
    onInputYear(warpedSliderToYear(nextPos));
  }, 180);
  return () => clearInterval(id);
});

function togglePlay() {
  if (playing) {
    playing = false;
    onCommitYear(year);
  } else {
    if (year >= 2024) onInputYear(-3400);
    playing = true;
  }
}
</script>

<footer class="scrubber-dock">
  <div class="year-readout-row">
    <div class="year-left">
      <button
        type="button"
        class="play-btn"
        class:playing
        onclick={togglePlay}
        aria-label={playing ? "Pause historical timelapse" : "Play historical timelapse"}
      >
        {playing ? "⏸ Pause" : "▶ Play"}
      </button>
      <span class="serif year-big tabular">{formatYear(year)}</span>
      <span class="lens-question">{LENS_META[lens].question}</span>
    </div>

    <div class="step-controls tabular" role="group" aria-label="Time steps">
      <button type="button" onclick={() => { playing = false; onCommitYear(addYears(year, -50)); }}>−50y</button>
      <button type="button" onclick={() => { playing = false; onCommitYear(addYears(year, -10)); }}>−10y</button>
      <button type="button" onclick={() => { playing = false; onCommitYear(addYears(year, 10)); }}>+10y</button>
      <button type="button" onclick={() => { playing = false; onCommitYear(addYears(year, 50)); }}>+50y</button>
    </div>
  </div>

  <div class="range-wrap">
    <svg class="sparkline" viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true">
      {#each sparkBins as bin (bin.x)}
        <rect x={bin.x + 1} y={16 - bin.h} width="7" height={bin.h} rx="1.5" fill="#d6cebe" />
      {/each}
    </svg>
    <input
      type="range"
      min={0}
      max={SLIDER_MAX}
      step={0.25}
      value={sliderPos}
      aria-label="Warped historical year slider"
      oninput={(e) => {
        playing = false;
        onInputYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
      onchange={(e) => {
        playing = false;
        onCommitYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
    />
    <div class="tick-row tabular" aria-hidden="true">
      {#each TICK_YEARS as tick (tick)}
        <span style:left={`${(yearToWarpedSlider(tick) / SLIDER_MAX) * 100}%`}>
          {tick < 0 ? `${-tick} BCE` : tick}
        </span>
      {/each}
    </div>
  </div>

  <div class="beacon-strip">
    <span class="strip-label">Nearby dossiers:</span>
    {#each nearbyBeacons as beacon (beacon.id)}
      <button
        type="button"
        class="beacon-chip"
        class:selected={activeSlug === beacon.dossierSlug}
        onclick={() => {
          playing = false;
          onSelectBeacon(beacon);
        }}
      >
        <span class="tabular chip-year">{formatYear(beacon.year)}</span>
        <span>{beacon.placeLabel}</span>
      </button>
    {/each}
  </div>
</footer>

<style>
  .scrubber-dock {
    background: var(--bg-surface);
    border-top: 1px solid var(--border);
    padding: 8px 18px 10px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    z-index: 20;
    box-shadow: 0 -2px 10px rgba(21, 25, 34, 0.035);
  }
  .year-readout-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .year-left {
    display: flex;
    align-items: baseline;
    gap: 11px;
    flex-wrap: wrap;
  }
  .play-btn {
    padding: 3px 11px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 11.5px;
    font-weight: 600;
    align-self: center;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .play-btn:hover {
    border-color: var(--ink);
  }
  .play-btn.playing {
    background: var(--accent-shocks);
    border-color: var(--accent-shocks);
    color: #ffffff;
  }
  .year-big {
    font-size: 24px;
    font-weight: 600;
    color: var(--ink);
    line-height: 1;
  }
  .lens-question {
    font-size: 12.5px;
    color: var(--ink-muted);
    font-style: italic;
  }
  .step-controls {
    display: flex;
    gap: 4px;
  }
  .step-controls button {
    padding: 3px 8px;
    font-family: var(--font-mono);
    font-size: 11.5px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--bg-canvas);
    color: var(--ink-secondary);
  }
  .step-controls button:hover {
    border-color: var(--border-strong);
    background: var(--bg-subtle);
    color: var(--ink);
  }
  .range-wrap {
    position: relative;
    display: flex;
    flex-direction: column;
  }
  .sparkline {
    width: 100%;
    height: 14px;
    display: block;
    margin-bottom: -4px;
    opacity: 0.82;
  }
  .range-wrap input[type="range"] {
    width: 100%;
    margin: 0;
    accent-color: var(--accent-shocks);
    cursor: pointer;
    z-index: 1;
  }
  .tick-row {
    position: relative;
    height: 14px;
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--ink-muted);
  }
  .tick-row span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .tick-row span:first-child {
    transform: none;
  }
  .tick-row span:last-child {
    transform: translateX(-100%);
  }
  .beacon-strip {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    padding-top: 2px;
  }
  .strip-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--ink-muted);
    white-space: nowrap;
  }
  .beacon-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 12px;
    white-space: nowrap;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .beacon-chip:hover {
    border-color: var(--accent-peoples);
    background: var(--bg-surface);
  }
  .beacon-chip.selected {
    background: var(--wash-shocks);
    border-color: var(--accent-shocks);
    color: var(--accent-shocks);
    font-weight: 600;
  }
  .chip-year {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-secondary);
  }
  .beacon-chip.selected .chip-year {
    color: var(--accent-shocks);
  }
</style>
