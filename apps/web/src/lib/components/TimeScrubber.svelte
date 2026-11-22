<script lang="ts">
import Icon from "./Icon.svelte";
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
const ERAS = [
  { id: "ancient", from: -3400, to: 499, wash: "#E5E0F5" },
  { id: "medieval", from: 500, to: 1499, wash: "#DAEBF3" },
  { id: "early-modern", from: 1500, to: 1799, wash: "#F9DCD3" },
  { id: "modern", from: 1800, to: 2024, wash: "#E1ECD6" },
] as const;
const pct = (y: number) => (yearToWarpedSlider(y as Year) / SLIDER_MAX) * 100;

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
    <div class="era">{year < 0 ? "BCE" : "CE"}, {ERA_LABEL[eraTileIdForYear(year)].toLowerCase()} world</div>
  </div>

  <button
    type="button"
    class="gz-medal play"
    style:--medal-fill="var(--cobalt)"
    aria-pressed={playing}
    onclick={togglePlay}
    aria-label={playing ? "Pause timelapse" : "Play timelapse"}
  >
    <Icon name={playing ? "pause" : "play"} size={18} />
  </button>

  <div class="ruler">
    <svg class="profile" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={profile.area} fill="rgba(36, 67, 201, 0.08)" />
      <path d={profile.line} fill="none" stroke="rgba(36, 67, 201, 0.45)" stroke-width="1" vector-effect="non-scaling-stroke" />
    </svg>
    <div class="bands" aria-hidden="true">
      {#each ERAS as e (e.id)}
        <span
          class="band"
          class:current={eraTileIdForYear(year) === e.id}
          style:left={`${pct(e.from)}%`}
          style:width={`${pct(e.to) - pct(e.from)}%`}
          style:--band={e.wash}
        >
          <em>{ERA_LABEL[e.id]}</em>
        </span>
      {/each}
    </div>
    {#each TICK_YEARS as tick (tick)}
      <span class="tick" style:left={`${pct(tick)}%`} aria-hidden="true"></span>
    {/each}
    <div class="now" style:left={`${handlePct}%`} aria-hidden="true">
      <span class="flag tabular">{formatYear(year)}</span>
    </div>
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
        <span style:left={`${pct(tick)}%`}>{tick < 0 ? `${-tick} BCE` : tick < 1000 ? `${tick} CE` : tick}</span>
      {/each}
    </div>
  </div>
</footer>

<style>
  .scrubber {
    flex: none;
    height: 124px;
    display: flex;
    align-items: center;
    gap: 28px;
    padding: 0 32px;
    border-top: 1px solid var(--line);
    background: var(--paper);
  }
  .readout {
    flex: none;
    width: 170px;
  }
  .year {
    font-family: var(--serif);
    font-size: 54px;
    line-height: 0.95;
    letter-spacing: -0.02em;
    font-variant-numeric: lining-nums;
  }
  .era {
    margin-top: 8px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14.5px;
    color: var(--ink-2);
  }
  .play {
    --medal-size: 46px;
    color: var(--cobalt);
    border-color: rgba(36, 67, 201, 0.4);
  }
  .ruler {
    flex: 1;
    min-width: 0;
    position: relative;
    height: 88px;
  }
  .profile {
    position: absolute;
    left: 0;
    right: 0;
    top: 12px;
    width: 100%;
    height: 30px;
  }
  .bands {
    position: absolute;
    left: 0;
    right: 0;
    top: 42px;
    height: 18px;
  }
  .band {
    position: absolute;
    top: 0;
    height: 18px;
    background: var(--band);
    opacity: 0.55;
    border-right: 1px solid #ffffff;
    overflow: hidden;
    transition: opacity 200ms ease;
  }
  .band.current {
    opacity: 1;
  }
  .band em {
    position: absolute;
    left: 8px;
    top: 0;
    font-family: var(--serif);
    font-size: 12px;
    line-height: 18px;
    color: var(--ink-2);
    white-space: nowrap;
  }
  .tick {
    position: absolute;
    top: 60px;
    width: 1px;
    height: 6px;
    background: var(--ink-2);
    opacity: 0.45;
  }
  .now {
    position: absolute;
    top: 6px;
    width: 1px;
    height: 58px;
    background: var(--cobalt);
    pointer-events: none;
  }
  .flag {
    position: absolute;
    left: 6px;
    top: -6px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--cobalt);
    white-space: nowrap;
    text-shadow: 0 0 3px #ffffff;
  }
  input[type="range"] {
    position: absolute;
    inset: 0 0 18px;
    width: 100%;
    height: auto;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .ruler:has(input:focus-visible) .now {
    outline: 2px solid var(--cobalt);
    outline-offset: 3px;
  }
  .ticks {
    position: absolute;
    left: 0;
    right: 0;
    top: 68px;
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
  @media (max-width: 860px) {
    .scrubber {
      height: auto;
      flex-wrap: wrap;
      gap: 6px 14px;
      padding: 10px 16px 4px;
    }
    .readout {
      width: auto;
      flex: 1;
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
      --medal-size: 40px;
    }
    .ruler {
      flex: none;
      width: 100%;
      height: 70px;
    }
    .band em {
      font-size: 11px;
      left: 4px;
    }
    .ticks span:nth-child(2),
    .ticks span:nth-child(3) {
      display: none;
    }
  }
</style>
