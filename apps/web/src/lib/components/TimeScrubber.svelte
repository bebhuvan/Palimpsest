<script lang="ts">
import { LENS_COLOR } from "#lib/glaze.ts";
import Icon from "./Icon.svelte";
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
let scrubbing = $state(false);
let hoverPct = $state<number | null>(null);
let rulerEl: HTMLDivElement | undefined = $state();
const sliderPos = $derived(yearToWarpedSlider(year));
const handlePct = $derived((sliderPos / SLIDER_MAX) * 100);

/** Stories and connections per slice of time: where the atlas is rich and where it is thin. */
/** Every story as a bead at its year: full pigment for the current lens, pale for the rest. */
const beads = $derived(
  beacons
    .map((b) => ({ b, left: pct(b.year), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug }))
    .sort((a, c) => Number(a.on) - Number(c.on)),
);

/** The loupe: the year under the pointer and the nearest story to it. */
const loupe = $derived.by(() => {
  if (hoverPct === null) return null;
  const y = warpedSliderToYear((hoverPct / 100) * SLIDER_MAX);
  let best: { b: StoryBeacon; d: number } | null = null;
  for (const bead of beads) {
    const d = Math.abs(bead.left - hoverPct);
    if (d < 1.4 && (!best || d < best.d || (bead.on && !best.b.lenses.includes(lens)))) best = { b: bead.b, d };
  }
  return { pct: hoverPct, year: y, story: best?.b ?? null };
});

function trackPointer(ev: PointerEvent) {
  if (!rulerEl) return;
  const r = rulerEl.getBoundingClientRect();
  hoverPct = Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100));
}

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
    h: 3 + Math.sqrt(c / max) * 13,
    swell: 1 + 1.8 * Math.exp(-(((((i + 0.5) / BIN_COUNT) * 100 - handlePct) / 4.5) ** 2)),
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

  <div
    class="ruler"
    class:scrubbing
    bind:this={rulerEl}
    role="presentation"
    onpointermove={trackPointer}
    onpointerleave={() => (hoverPct = null)}
  >
    <div class="beads">
      {#each beads as bead (bead.b.id)}
        <button
          type="button"
          class="bead"
          class:on={bead.on}
          class:active={bead.active}
          style:left={`${bead.left}%`}
          style:--pigment={LENS_COLOR[bead.b.lenses.includes(lens) ? lens : (bead.b.lenses[0] ?? lens)]}
          aria-label={`${formatYear(bead.b.year)}: ${bead.b.title}`}
          onclick={() => {
            playing = false;
            onSelectBeacon(bead.b);
          }}
        ></button>
      {/each}
    </div>
    <svg class="hatch" viewBox="0 0 1000 26" preserveAspectRatio="none" aria-hidden="true">
      {#each hatch as h (h.i)}
        <line
          x1={h.x * 1000}
          x2={h.x * 1000}
          y1={26}
          y2={26 - h.h}
          class:near={h.near}
          style:transform={`scaleY(${Math.min(h.swell, 26 / h.h)})`}
          vector-effect="non-scaling-stroke"
        />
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
    {#if loupe}
      <div class="ghost" style:left={`${loupe.pct}%`} aria-hidden="true"></div>
      <div class="loupe" class:right={loupe.pct > 70} style:left={`${loupe.pct}%`} aria-hidden="true">
        <span class="loupe-year">{formatYear(loupe.year)}</span>
        {#if loupe.story}
          <span class="loupe-story" style:--pigment={LENS_COLOR[loupe.story.lenses.includes(lens) ? lens : (loupe.story.lenses[0] ?? lens)]}>
            {loupe.story.title}
          </span>
        {/if}
      </div>
    {/if}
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
        scrubbing = true;
        onInputYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
      onchange={(e) => {
        playing = false;
        scrubbing = false;
        onCommitYear(warpedSliderToYear(Number(e.currentTarget.value)));
      }}
    />
  </div>
</footer>

<style>
  .scrubber {
    flex: none;
    height: 132px;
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
    height: 96px;
  }
  .beads {
    position: absolute;
    left: 0;
    right: 0;
    top: 2px;
    height: 12px;
    z-index: 3;
  }
  .bead {
    position: absolute;
    top: 2px;
    width: 8px;
    height: 8px;
    margin-left: -4px;
    padding: 0;
    border: 1px solid var(--ink-2);
    border-radius: 50%;
    background: var(--paper);
    opacity: 0.32;
    transition:
      transform 160ms ease,
      opacity 160ms ease;
  }
  .bead.on {
    border-color: var(--paper);
    background: var(--pigment);
    opacity: 1;
    box-shadow: 0 0 0 0.5px var(--pigment);
  }
  .bead:hover,
  .bead.active {
    transform: scale(1.6);
    opacity: 1;
    z-index: 2;
  }
  .bead.active {
    box-shadow: 0 0 0 2px var(--paper), 0 0 0 3px var(--lapis);
  }
  .hatch {
    position: absolute;
    left: 0;
    right: 0;
    top: 16px;
    width: 100%;
    height: 26px;
  }
  .hatch line {
    stroke: var(--ink-2);
    stroke-width: 1;
    opacity: 0.38;
    transform-box: fill-box;
    transform-origin: 50% 100%;
    transition: transform 380ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .hatch line.near {
    stroke: var(--lapis);
    opacity: 1;
  }
  .scale {
    position: absolute;
    left: 0;
    right: 0;
    top: 43px;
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
    top: 57px;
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
    top: 74px;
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
    top: 12px;
    width: 1px;
    height: 39px;
    background: var(--lapis);
    pointer-events: none;
    transition: left 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .scrubbing .needle {
    transition: none;
  }
  .needle span {
    position: absolute;
    left: -5px;
    top: 39px;
    width: 0;
    height: 0;
    border-left: 5.5px solid transparent;
    border-right: 5.5px solid transparent;
    border-bottom: 7px solid var(--lapis);
  }
  .ghost {
    position: absolute;
    top: 12px;
    width: 1px;
    height: 39px;
    background: var(--ink-2);
    opacity: 0.35;
    pointer-events: none;
  }
  .loupe {
    position: absolute;
    bottom: calc(100% + 4px);
    transform: translateX(-50%);
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 280px;
    padding: 6px 12px 7px;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: var(--shadow-float);
    pointer-events: none;
    white-space: nowrap;
  }
  .loupe.right {
    transform: translateX(-85%);
  }
  .loupe-year {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-variant-numeric: oldstyle-nums;
  }
  .loupe-story {
    max-width: 256px;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--serif);
    font-size: 12.5px;
    color: var(--ink-2);
    border-top: 1.5px solid var(--pigment);
    padding-top: 2px;
    margin-top: 2px;
  }
  input[type="range"] {
    position: absolute;
    z-index: 2;
    inset: 12px 0 34px;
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
      height: 74px;
    }
    .loupe {
      display: none;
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
