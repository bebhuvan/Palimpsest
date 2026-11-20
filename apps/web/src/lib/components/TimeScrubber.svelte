<script lang="ts">
import {
  addYears,
  formatYear,
  LENS_META,
  type MapLens,
  type StoryBeacon,
  type Year,
} from "@atlas/schema";
import { SLIDER_MAX, sliderIndexToYear, yearToSliderIndex } from "#lib/geo-arcs.ts";

interface Props {
  year: Year;
  lens: MapLens;
  beacons: StoryBeacon[];
  activeSlug: string | null;
  onChangeYear: (year: Year) => void;
  onSelectBeacon: (beacon: StoryBeacon) => void;
}

const { year, lens, beacons, activeSlug, onChangeYear, onSelectBeacon }: Props = $props();

const sliderIndex = $derived(yearToSliderIndex(year));
const nearbyBeacons = $derived.by(() => {
  return [...beacons]
    .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))
    .slice(0, 5);
});
</script>

<footer class="scrubber-dock">
  <div class="year-readout-row">
    <div class="year-left">
      <span class="serif year-big tabular">{formatYear(year)}</span>
      <span class="lens-question">{LENS_META[lens].question}</span>
    </div>

    <div class="step-controls" role="group" aria-label="Time steps">
      <button type="button" onclick={() => onChangeYear(addYears(year, -50))}>−50y</button>
      <button type="button" onclick={() => onChangeYear(addYears(year, -10))}>−10y</button>
      <button type="button" onclick={() => onChangeYear(addYears(year, 10))}>+10y</button>
      <button type="button" onclick={() => onChangeYear(addYears(year, 50))}>+50y</button>
    </div>
  </div>

  <div class="range-row">
    <span class="edge-label tabular">3500 BCE</span>
    <input
      type="range"
      min={0}
      max={SLIDER_MAX}
      value={sliderIndex}
      aria-label="Historical year slider"
      oninput={(e) => onChangeYear(sliderIndexToYear(Number(e.currentTarget.value)))}
    />
    <span class="edge-label tabular">2025 CE</span>
  </div>

  <div class="beacon-strip">
    <span class="strip-label">Pulse nearby:</span>
    {#each nearbyBeacons as beacon (beacon.id)}
      <button
        type="button"
        class="beacon-chip"
        class:selected={activeSlug === beacon.dossierSlug}
        onclick={() => onSelectBeacon(beacon)}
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
    padding: 8px 16px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    z-index: 20;
  }
  .year-readout-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .year-left {
    display: flex;
    align-items: baseline;
    gap: 12px;
    flex-wrap: wrap;
  }
  .year-big {
    font-size: 24px;
    font-weight: 700;
    color: var(--ink);
  }
  .lens-question {
    font-size: 12.5px;
    color: var(--ink-muted);
  }
  .step-controls {
    display: flex;
    gap: 4px;
  }
  .step-controls button {
    padding: 3px 8px;
    font-size: 12px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--bg-canvas);
  }
  .step-controls button:hover {
    border-color: var(--border-strong);
    background: var(--bg-subtle);
  }
  .range-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .range-row input[type="range"] {
    flex: 1;
    accent-color: var(--accent-conflict);
    cursor: pointer;
  }
  .edge-label {
    font-size: 11px;
    color: var(--ink-muted);
    white-space: nowrap;
  }
  .beacon-strip {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 1px;
  }
  .strip-label {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ink-muted);
    white-space: nowrap;
  }
  .beacon-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 12px;
    white-space: nowrap;
  }
  .beacon-chip:hover {
    border-color: var(--accent-realms);
  }
  .beacon-chip.selected {
    background: #fdf2f0;
    border-color: var(--accent-conflict);
    color: var(--accent-conflict);
    font-weight: 600;
  }
  .chip-year {
    font-weight: 600;
    color: var(--ink-secondary);
  }
</style>
