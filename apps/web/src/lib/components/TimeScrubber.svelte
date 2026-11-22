<script lang="ts">
import {
  type ConnectionArc,
  eraTileIdForYear,
  formatYear,
  isYearInSpan,
  SLIDER_MAX,
  type StoryBeacon,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@atlas/schema";

interface Props {
  year: Year;
  beacons: StoryBeacon[];
  arcs: ConnectionArc[];
  onInputYear: (year: Year) => void;
  onCommitYear: (year: Year) => void;
}

const { year, beacons, arcs, onInputYear, onCommitYear }: Props = $props();

const ERA_LABEL = {
  ancient: "Ancient",
  medieval: "Medieval",
  "early-modern": "Early modern",
  modern: "Modern",
} as const;
const BIN_COUNT = 96;
const TICK_YEARS: readonly Year[] = [-3400, -500, 500, 1500, 2024];

let playing = $state(false);
const sliderPos = $derived(yearToWarpedSlider(year));
const handlePct = $derived((sliderPos / SLIDER_MAX) * 100);

/** Stories and connections per slice of time: where the atlas is rich and where it is thin. */
const profile = $derived.by(() => {
  const counts = Array.from({ length: BIN_COUNT }, (_, i) => {
    const mid = warpedSliderToYear(((i + 0.5) / BIN_COUNT) * SLIDER_MAX);
    return (
      beacons.filter((b) => isYearInSpan(mid, b.yearSpan, 40)).length +
      arcs.filter((a) => isYearInSpan(mid, a.yearSpan, 20)).length
    );
  });
  const max = Math.max(1, ...counts);
  const pts = counts.map((c, i) => [(i + 0.5) * (1000 / BIN_COUNT), 40 - (c / max) * 34] as const);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return { line, area: `M0 40L${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}L1000 40Z` };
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

  <div class="ruler">
    <svg class="profile" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={profile.area} fill="#EEF1F8" />
      <path d={profile.line} fill="none" stroke="#B9C5E4" stroke-width="1" vector-effect="non-scaling-stroke" />
    </svg>
    <div class="baseline" aria-hidden="true"></div>
    {#each TICK_YEARS as tick (tick)}
      <span class="tick" style:left={`${(yearToWarpedSlider(tick) / SLIDER_MAX) * 100}%`} aria-hidden="true"></span>
    {/each}
    <div class="now" style:left={`${handlePct}%`} aria-hidden="true"><span></span></div>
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

  <button type="button" class="play" onclick={togglePlay} aria-label={playing ? "Pause timelapse" : "Play timelapse"}>
    {#if playing}
      <svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1 1h2.2v9H1zM5.8 1H8v9H5.8z" fill="currentColor"></path></svg>
      Pause
    {:else}
      <svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1 1l7 4.5L1 10z" fill="currentColor"></path></svg>
      Play
    {/if}
  </button>
</footer>

<style>
  .scrubber {
    flex: none;
    height: 112px;
    display: flex;
    align-items: center;
    gap: 40px;
    padding: 0 32px;
    border-top: 1px solid var(--line);
    background: var(--paper);
  }
  .readout {
    flex: none;
    width: 168px;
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
  .ruler {
    flex: 1;
    min-width: 0;
    position: relative;
    height: 72px;
  }
  .profile {
    position: absolute;
    left: 0;
    right: 0;
    top: 6px;
    width: 100%;
    height: 40px;
  }
  .baseline {
    position: absolute;
    left: 0;
    right: 0;
    top: 46px;
    height: 1px;
    background: var(--ink-2);
    opacity: 0.35;
  }
  .tick {
    position: absolute;
    top: 46px;
    width: 1px;
    height: 6px;
    background: var(--ink-2);
    opacity: 0.45;
  }
  .now {
    position: absolute;
    top: 0;
    width: 1px;
    height: 52px;
    background: var(--cobalt);
    pointer-events: none;
  }
  .now span {
    position: absolute;
    left: -4px;
    top: 42px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--cobalt);
    box-shadow: 0 0 0 3px #ffffff;
  }
  input[type="range"] {
    position: absolute;
    inset: 0 0 12px;
    width: 100%;
    height: auto;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .ruler:has(input:focus-visible) .now span {
    outline: 2px solid var(--cobalt);
    outline-offset: 3px;
  }
  .ticks {
    position: absolute;
    left: 0;
    right: 0;
    top: 56px;
    font-size: 11.5px;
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
  .play {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--cobalt);
    font-size: 14.5px;
    font-weight: 500;
  }
  @media (max-width: 860px) {
    .scrubber {
      height: auto;
      flex-direction: column;
      align-items: stretch;
      gap: 6px;
      padding: 10px 16px 4px;
    }
    .readout {
      width: auto;
      display: flex;
      align-items: baseline;
      gap: 12px;
    }
    .year {
      font-size: 40px;
    }
    .era {
      margin-top: 0;
    }
    .play {
      display: none;
    }
    .ruler {
      flex: none;
      height: 60px;
    }
    .profile {
      top: 2px;
      height: 32px;
    }
    .baseline,
    .tick {
      top: 34px;
    }
    .now {
      height: 40px;
    }
    .now span {
      top: 30px;
    }
    .ticks {
      top: 44px;
      font-size: 11px;
    }
  }
</style>
