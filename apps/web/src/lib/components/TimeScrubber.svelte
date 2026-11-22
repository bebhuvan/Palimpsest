<script lang="ts">
import {
  type ConnectionArc,
  eraTileIdForYear,
  formatYear,
  isYearInSpan,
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
  arcs: ConnectionArc[];
  activeSlug: string | null;
  onInputYear: (year: Year) => void;
  onCommitYear: (year: Year) => void;
  onSelectBeacon: (beacon: StoryBeacon) => void;
}

const { year, lens, beacons, arcs, activeSlug, onInputYear, onCommitYear, onSelectBeacon }: Props =
  $props();

const ERA_LABEL = {
  ancient: "Ancient",
  medieval: "Medieval",
  "early-modern": "Early modern",
  modern: "Modern",
} as const;
const BIN_COUNT = 64;
const TICK_YEARS: readonly Year[] = [-3400, -500, 500, 1500, 2024];

let playing = $state(false);
const sliderPos = $derived(yearToWarpedSlider(year));
const handlePct = $derived((sliderPos / SLIDER_MAX) * 100);

/** Three nearest stories, so a reader can hop to where the atlas is rich. */
const nearbyBeacons = $derived.by(() => {
  const byYear = new Map<Year, StoryBeacon>();
  for (const b of [...beacons].sort((x, y) => Math.abs(x.year - year) - Math.abs(y.year - year))) {
    if (b.lenses.includes(lens) && !byYear.has(b.year)) byYear.set(b.year, b);
    if (byYear.size === 3) break;
  }
  return [...byYear.values()].sort((a, b) => a.year - b.year);
});

/** Stories and connections per slice of time: where the atlas is rich and where it is thin. */
const bins = $derived.by(() => {
  const counts = Array.from({ length: BIN_COUNT }, (_, i) => {
    const mid = warpedSliderToYear(((i + 0.5) / BIN_COUNT) * SLIDER_MAX);
    return (
      beacons.filter((b) => isYearInSpan(mid, b.yearSpan, 40)).length +
      arcs.filter((a) => isYearInSpan(mid, a.yearSpan, 20)).length
    );
  });
  const max = Math.max(1, ...counts);
  return counts.map((c, i) => ({
    i,
    h: Math.max(10, Math.round((c / max) * 100)),
    near: Math.abs(((i + 0.5) / BIN_COUNT) * 100 - handlePct) < 3.2,
  }));
});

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

<footer class="scrubber">
  <div class="readout">
    <div class="year tabular">{Math.abs(year)}</div>
    <div class="era">{year < 0 ? "BCE" : "CE"} · {ERA_LABEL[eraTileIdForYear(year)]}</div>
  </div>

  <button
    type="button"
    class="play"
    onclick={togglePlay}
    aria-label={playing ? "Pause timelapse" : "Play timelapse"}
  >
    {#if playing}
      <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1.5h2.6v11H2zM7.4 1.5H10v11H7.4z" fill="#2443C9"></path></svg>
    {:else}
      <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1.5l8.5 5.5L2 12.5z" fill="#2443C9"></path></svg>
    {/if}
  </button>

  <div class="track-area">
    <div class="bars" aria-hidden="true">
      {#each bins as bin (bin.i)}
        <span class:near={bin.near} style:height={`${bin.h}%`}></span>
      {/each}
    </div>
    <div class="track" aria-hidden="true"></div>
    <div class="handle" style:left={`${handlePct}%`} aria-hidden="true"><span></span></div>
    <input
      type="range"
      min={0}
      max={SLIDER_MAX}
      step={0.25}
      value={sliderPos}
      aria-label="Year"
      aria-valuetext={formatYear(year)}
      oninput={(e) => {
        playing = false;
        onInputYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
      onchange={(e) => {
        playing = false;
        onCommitYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
    />
    <div class="ticks tabular" aria-hidden="true">
      {#each TICK_YEARS as tick (tick)}
        <span style:left={`${(yearToWarpedSlider(tick) / SLIDER_MAX) * 100}%`}>
          {tick < 0 ? `${-tick} BCE` : tick < 1000 ? `${tick} CE` : tick}
        </span>
      {/each}
    </div>
  </div>

  {#if nearbyBeacons.length > 0}
    <div class="gz-segment nearby" role="group" aria-label="Nearby stories">
      {#each nearbyBeacons as beacon (beacon.id)}
        <button
          type="button"
          class="tabular"
          aria-pressed={activeSlug === beacon.dossierSlug}
          title={beacon.placeLabel}
          aria-label={`${formatYear(beacon.year)}: ${beacon.placeLabel}`}
          onclick={() => {
            playing = false;
            onSelectBeacon(beacon);
          }}
        >
          {beacon.year < 0 ? `${-beacon.year} BCE` : beacon.year}
        </button>
      {/each}
    </div>
  {/if}
</footer>

<style>
  .scrubber {
    flex: none;
    height: 118px;
    display: flex;
    align-items: center;
    gap: 28px;
    padding: 0 28px;
    border-top: 1px solid var(--line);
    background: var(--paper);
  }
  .readout {
    flex: none;
    width: 176px;
  }
  .year {
    font-family: var(--serif);
    font-size: 52px;
    line-height: 0.95;
    letter-spacing: -0.02em;
    font-variant-numeric: lining-nums;
  }
  .era {
    margin-top: 8px;
    font-size: 13px;
    color: var(--muted);
  }
  .play {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
    background: var(--paper);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .track-area {
    flex: 1;
    min-width: 0;
    position: relative;
    height: 80px;
  }
  .bars {
    position: absolute;
    left: 0;
    right: 0;
    top: 10px;
    height: 38px;
    display: flex;
    align-items: flex-end;
    gap: 2px;
  }
  .bars span {
    flex: 1;
    background: #d5dcec;
    border-radius: 2px 2px 0 0;
  }
  .bars span.near {
    background: var(--cobalt);
  }
  .track {
    position: absolute;
    left: 0;
    right: 0;
    top: 52px;
    height: 2px;
    border-radius: 1px;
    background: var(--line-strong);
  }
  .handle {
    position: absolute;
    top: 14px;
    width: 2px;
    height: 44px;
    margin-left: -1px;
    background: var(--cobalt);
    pointer-events: none;
  }
  .handle span {
    position: absolute;
    left: -7px;
    top: 31px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--paper);
    border: 2px solid var(--cobalt);
    box-shadow: 0 1px 4px rgba(36, 67, 201, 0.3);
  }
  input[type="range"] {
    position: absolute;
    left: 0;
    right: 0;
    top: 6px;
    width: 100%;
    height: 56px;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  input[type="range"]:focus-visible + .ticks {
    color: var(--cobalt);
  }
  .track-area:has(input:focus-visible) .handle span {
    outline: 2px solid var(--cobalt);
    outline-offset: 2px;
  }
  .ticks {
    position: absolute;
    left: 0;
    right: 0;
    top: 62px;
    font-size: 12px;
    color: var(--muted);
  }
  .ticks span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .ticks span:first-child {
    transform: none;
  }
  .ticks span:last-child {
    transform: translateX(-100%);
  }
  .nearby {
    flex: none;
  }
  @media (max-width: 860px) {
    .scrubber {
      height: auto;
      display: grid;
      grid-template-columns: auto 1fr auto;
      grid-template-areas:
        "readout . nearby"
        "track track track";
      gap: 10px 12px;
      padding: 8px 16px 6px;
    }
    .readout {
      grid-area: readout;
      width: auto;
    }
    .year {
      font-size: 42px;
    }
    .era {
      margin-top: 4px;
    }
    .play {
      display: none;
    }
    .nearby {
      grid-area: nearby;
      align-self: end;
    }
    .nearby button {
      min-width: 52px;
      padding: 0 10px;
    }
    .track-area {
      grid-area: track;
      height: 52px;
    }
    .bars {
      top: 0;
      height: 26px;
      gap: 1.5px;
    }
    .track {
      top: 28px;
    }
    .handle {
      top: 4px;
      height: 32px;
    }
    .handle span {
      top: 21px;
    }
    input[type="range"] {
      top: 0;
      height: 44px;
    }
    .ticks {
      top: 36px;
      font-size: 11px;
    }
  }
</style>
