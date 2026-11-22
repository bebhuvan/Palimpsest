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
const ERAS = [
  { id: "ancient", from: -3400, to: 499 },
  { id: "medieval", from: 500, to: 1499 },
  { id: "early-modern", from: 1500, to: 1799 },
  { id: "modern", from: 1800, to: 2024 },
] as const;
const BOUNDARIES: readonly { year: Year; label: string }[] = [
  { year: -3400, label: "3400 BCE" },
  { year: 500, label: "500" },
  { year: 1500, label: "1500" },
  { year: 1800, label: "1800" },
  { year: 2024, label: "2024" },
];
const pct = (y: number) => (yearToWarpedSlider(y as Year) / SLIDER_MAX) * 100;

let playing = $state(false);
const sliderPos = $derived(yearToWarpedSlider(year));
const handlePct = $derived((sliderPos / SLIDER_MAX) * 100);

/** Stories and connections per slice of time: where the atlas is rich and where it is thin. */
/** Hatching: one fine stroke per slice of time, taller where the atlas holds more stories. */
const hatch = $derived.by(() => {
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
    x: (i + 0.5) / BIN_COUNT,
    h: 3 + Math.sqrt(c / max) * 25,
    near: Math.abs(((i + 0.5) / BIN_COUNT) * 100 - handlePct) < 2.2,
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
    <div class="era">{year < 0 ? "BCE" : "CE"}, {ERA_LABEL[eraTileIdForYear(year)].toLowerCase()} world</div>
  </div>

  <button
    type="button"
    class="gz-medal play"
    style:--medal-fill="var(--lapis)"
    aria-pressed={playing}
    onclick={togglePlay}
    aria-label={playing ? "Pause timelapse" : "Play timelapse"}
  >
    <Icon name={playing ? "pause" : "play"} size={18} />
  </button>

  <div class="ruler">
    <svg class="hatch" viewBox="0 0 1000 28" preserveAspectRatio="none" aria-hidden="true">
      {#each hatch as h (h.i)}
        <line x1={h.x * 1000} x2={h.x * 1000} y1={28} y2={28 - h.h} class:near={h.near} vector-effect="non-scaling-stroke" />
      {/each}
    </svg>
    <div class="scale" aria-hidden="true">
      {#each ERAS as e, i (e.id)}
        <span
          class="seg"
          class:filled={i % 2 === 0}
          class:current={eraTileIdForYear(year) === e.id}
          style:left={`${pct(e.from)}%`}
          style:width={`${pct(e.to) - pct(e.from)}%`}
        ></span>
      {/each}
    </div>
    <div class="eras" aria-hidden="true">
      {#each ERAS as e (e.id)}
        <span
          class:current={eraTileIdForYear(year) === e.id}
          style:left={`${(pct(e.from) + pct(e.to)) / 2}%`}>{ERA_LABEL[e.id]}</span
        >
      {/each}
    </div>
    <div class="years" aria-hidden="true">
      {#each BOUNDARIES as b (b.year)}
        <span style:left={`${pct(b.year)}%`}>{b.label}</span>
      {/each}
    </div>
    <div class="needle" style:left={`${handlePct}%`} aria-hidden="true"><span></span></div>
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
    font-variant-numeric: oldstyle-nums;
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
    color: var(--lapis);
    border-color: rgba(34, 65, 140, 0.4);
  }
  .ruler {
    flex: 1;
    min-width: 0;
    position: relative;
    height: 84px;
  }
  .hatch {
    position: absolute;
    left: 0;
    right: 0;
    top: 6px;
    width: 100%;
    height: 28px;
  }
  .hatch line {
    stroke: var(--ink-2);
    stroke-width: 1;
    opacity: 0.38;
  }
  .hatch line.near {
    stroke: var(--lapis);
    opacity: 1;
  }
  .scale {
    position: absolute;
    left: 0;
    right: 0;
    top: 36px;
    height: 4px;
    border: 1px solid var(--ink-2);
    box-sizing: content-box;
  }
  .seg {
    position: absolute;
    top: 0;
    bottom: 0;
  }
  .seg.filled {
    background: var(--ink-2);
    opacity: 0.85;
  }
  .seg.current:not(.filled) {
    background: rgba(34, 65, 140, 0.18);
  }
  .seg.current.filled {
    background: var(--lapis);
    opacity: 1;
  }
  .eras span {
    position: absolute;
    top: 50px;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    white-space: nowrap;
    color: var(--muted);
  }
  .eras span.current {
    color: var(--ink);
  }
  .years span {
    position: absolute;
    top: 66px;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-style: italic;
    font-size: 12px;
    font-variant-numeric: oldstyle-nums;
    white-space: nowrap;
    color: var(--muted);
  }
  .years span:first-child {
    transform: none;
  }
  .years span:last-child {
    transform: translateX(-100%);
  }
  .needle {
    position: absolute;
    top: 0;
    width: 1px;
    height: 44px;
    background: var(--lapis);
    pointer-events: none;
  }
  .needle span {
    position: absolute;
    left: -5px;
    top: 44px;
    width: 0;
    height: 0;
    border-left: 5.5px solid transparent;
    border-right: 5.5px solid transparent;
    border-bottom: 7px solid var(--lapis);
  }
  input[type="range"] {
    position: absolute;
    inset: 0 0 30px;
    width: 100%;
    height: auto;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .ruler:has(input:focus-visible) .needle {
    outline: 2px solid var(--lapis);
    outline-offset: 3px;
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
      height: 66px;
    }
    .eras span {
      font-size: 10px;
    }
    .eras span:not(.current) {
      display: none;
    }
    .years {
      display: none;
    }
  }
</style>
