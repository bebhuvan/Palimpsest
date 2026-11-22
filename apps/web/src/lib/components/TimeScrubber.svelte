<script lang="ts">
import {
  eraTileIdForYear,
  formatYear,
  type MapLens,
  SLIDER_MAX,
  type StoryBeacon,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@atlas/schema";
import { LENS_COLOR } from "#lib/glaze.ts";
import Icon from "./Icon.svelte";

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

const ERAS = [
  { id: "ancient", label: "Ancient world", from: -3400, to: 499 },
  { id: "medieval", label: "Medieval", from: 500, to: 1499 },
  { id: "early-modern", label: "Early modern", from: 1500, to: 1799 },
  { id: "modern", label: "Modern", from: 1800, to: 2024 },
] as const;
const BOUNDARIES: readonly { year: Year; label: string }[] = [
  { year: 500, label: "500" },
  { year: 1500, label: "1500" },
  { year: 1800, label: "1800" },
];
const pct = (y: number) => (yearToWarpedSlider(y as Year) / SLIDER_MAX) * 100;
const pigment = (b: StoryBeacon) => LENS_COLOR[b.lenses.includes(lens) ? lens : (b.lenses[0] ?? lens)];

let playing = $state(false);
let scrubbing = $state(false);
let hoverPct = $state<number | null>(null);
let rulerEl: HTMLDivElement | undefined = $state();

const sliderPos = $derived(yearToWarpedSlider(year));
const handlePct = $derived((sliderPos / SLIDER_MAX) * 100);
const currentEra = $derived(eraTileIdForYear(year));

/** Stories threaded on the line: pearls for the current lens, seeds for the rest. */
const pearls = $derived(
  beacons
    .map((b) => ({ b, left: pct(b.year), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug }))
    .sort((a, c) => Number(a.on) - Number(c.on)),
);

/**
 * A landscape of history: mountain ranges rising from the thread where the atlas holds many
 * stories. The back range counts every story (pale, soft); the front range counts the current
 * lens (crisp ridge). Smoothed with a Catmull-Rom spline.
 */
function ridge(weightOf: (on: boolean) => number, sigma: number, height: number) {
  const SAMPLES = 140;
  const dens = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const x = (i / SAMPLES) * 100;
    let d = 0;
    for (const p of pearls) d += weightOf(p.on) * Math.exp(-(((x - p.left) / sigma) ** 2));
    return d;
  });
  const max = Math.max(1e-6, ...dens);
  const pts = dens.map((d, i) => [(i / SAMPLES) * 1000, 40 - height * (d / max) ** 0.85] as const);
  let line = `M0 ${(pts[0] as readonly [number, number])[1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)] as readonly [number, number];
    const p1 = pts[i] as readonly [number, number];
    const p2 = pts[i + 1] as readonly [number, number];
    const p3 = pts[Math.min(pts.length - 1, i + 2)] as readonly [number, number];
    line += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(1)} ${p2[1].toFixed(2)}`;
  }
  return { line, area: `${line}L1000 40L0 40Z` };
}

const ranges = $derived({
  back: ridge(() => 1, 3.4, 30),
  front: ridge((on) => (on ? 1 : 0.08), 1.8, 36),
});

/** The loupe: the year under the pointer and the nearest story to it. */
const loupe = $derived.by(() => {
  if (hoverPct === null) return null;
  let best: { b: StoryBeacon; d: number; on: boolean } | null = null;
  for (const p of pearls) {
    const d = Math.abs(p.left - hoverPct);
    if (d < 1.4 && (!best || (p.on && !best.on) || (p.on === best.on && d < best.d))) {
      best = { b: p.b, d, on: p.on };
    }
  }
  return { pct: hoverPct, year: warpedSliderToYear((hoverPct / 100) * SLIDER_MAX), story: best?.b ?? null };
});

function trackPointer(ev: PointerEvent) {
  if (!rulerEl) return;
  const r = rulerEl.getBoundingClientRect();
  hoverPct = Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100));
}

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
    <div class="year">{Math.abs(year)}</div>
    <div class="era">{year < 0 ? "BCE" : "CE"}, {ERAS.find((e) => e.id === currentEra)?.label.toLowerCase()}</div>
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
    <div class="eras" aria-hidden="true">
      {#each ERAS as e (e.id)}
        <span class:current={currentEra === e.id} style:left={`${(pct(e.from) + pct(e.to)) / 2}%`}>{e.label}</span>
      {/each}
    </div>

    <svg class="land" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id="land-past"><rect x="0" y="0" width={handlePct * 10} height="40" /></clipPath>
        <clipPath id="land-future"><rect x={handlePct * 10} y="0" width={1000 - handlePct * 10} height="40" /></clipPath>
        <linearGradient id="land-fade-future" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3B4560" stop-opacity="0.2" />
          <stop offset="1" stop-color="#3B4560" stop-opacity="0.03" />
        </linearGradient>
        <linearGradient id="land-fade-past" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#22418C" stop-opacity="0.3" />
          <stop offset="1" stop-color="#22418C" stop-opacity="0.05" />
        </linearGradient>
      </defs>
      {#each [["future", "land-future"], ["past", "land-past"]] as [when, clip] (when)}
        <g clip-path={`url(#${clip})`} class={when}>
          <path d={ranges.back.area} class="back" />
          <path d={ranges.back.line} class="back-ridge" vector-effect="non-scaling-stroke" />
          <path d={ranges.front.area} fill={`url(#land-fade-${when})`} />
          <path d={ranges.front.line} class="front-ridge" vector-effect="non-scaling-stroke" />
        </g>
      {/each}
    </svg>
    <div class="thread" aria-hidden="true"></div>

    {#each BOUNDARIES as b (b.year)}
      <span class="diamond" style:left={`${pct(b.year)}%`} aria-hidden="true"></span>
      <span class="boundary" style:left={`${pct(b.year)}%`} aria-hidden="true">{b.label}</span>
    {/each}
    <span class="end start" aria-hidden="true">3400 BCE</span>
    <span class="end finish" aria-hidden="true">2024</span>

    {#if loupe}
      <div class="ghost" style:left={`${loupe.pct}%`} aria-hidden="true"></div>
      <div class="loupe" class:right={loupe.pct > 70} class:left={loupe.pct < 18} style:left={`${loupe.pct}%`} aria-hidden="true">
        <span class="loupe-year">{formatYear(loupe.year)}</span>
        {#if loupe.story}
          <span class="loupe-story" style:--pigment={pigment(loupe.story)}>{loupe.story.title}</span>
        {/if}
      </div>
    {/if}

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

    <div class="pearls">
      {#each pearls as p (p.b.id)}
        <button
          type="button"
          class="pearl"
          tabindex="-1"
          class:on={p.on}
          class:active={p.active}
          style:left={`${p.left}%`}
          style:--pigment={pigment(p.b)}
          aria-label={`${formatYear(p.b.year)}: ${p.b.title}`}
          onclick={() => {
            playing = false;
            onSelectBeacon(p.b);
          }}
        ></button>
      {/each}
    </div>

    <div class="ring" style:left={`${handlePct}%`} aria-hidden="true"></div>
  </div>
</footer>

<style>
  .scrubber {
    flex: none;
    height: 124px;
    display: flex;
    align-items: center;
    gap: 28px;
    padding: 0 36px 0 32px;
    border-top: 1px solid var(--line);
    background: var(--paper);
  }
  .readout {
    flex: none;
    width: 172px;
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
    --line-y: 50px;
    flex: 1;
    min-width: 0;
    position: relative;
    height: 92px;
  }
  .eras span {
    position: absolute;
    top: calc(var(--line-y) + 24px);
    transform: translateX(-50%);
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    white-space: nowrap;
    color: var(--muted);
    transition: color 200ms ease;
  }
  .eras span.current {
    color: var(--ink);
  }
  .land {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--line-y) - 40px);
    width: 100%;
    height: 40px;
    pointer-events: none;
    overflow: visible;
  }
  .land .future {
    color: var(--ink-2);
  }
  .land .past {
    color: var(--lapis);
  }
  .back {
    fill: currentColor;
    opacity: 0.06;
  }
  .back-ridge {
    fill: none;
    stroke: currentColor;
    stroke-width: 0.7;
    opacity: 0.25;
  }
  .front-ridge {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.1;
    opacity: 0.8;
  }
  .future .front-ridge {
    opacity: 0.45;
  }
  .thread {
    position: absolute;
    left: 0;
    right: 0;
    top: var(--line-y);
    height: 1px;
    background: var(--ink-2);
    opacity: 0.45;
    pointer-events: none;
  }
  .scrubbing .ring {
    transition: none;
  }
  .diamond {
    position: absolute;
    top: calc(var(--line-y) - 3.5px);
    width: 7px;
    height: 7px;
    margin-left: -3.5px;
    background: var(--paper);
    border: 1px solid var(--ink-2);
    transform: rotate(45deg);
    pointer-events: none;
  }
  .boundary,
  .end {
    position: absolute;
    top: calc(var(--line-y) + 8px);
    font-family: var(--serif);
    font-style: italic;
    font-size: 12.5px;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
    white-space: nowrap;
    pointer-events: none;
  }
  .boundary {
    transform: translateX(-50%);
  }
  .end.start {
    left: 0;
  }
  .end.finish {
    right: 0;
  }
  .pearls {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 3;
  }
  .pearl {
    position: absolute;
    top: calc(var(--line-y) - 2.5px);
    width: 5px;
    height: 5px;
    margin-left: -2.5px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ink-2);
    opacity: 0.28;
    pointer-events: auto;
    transition:
      transform 180ms ease,
      opacity 180ms ease;
  }
  .pearl.on {
    top: calc(var(--line-y) - 4.5px);
    width: 9px;
    height: 9px;
    margin-left: -4.5px;
    background: var(--pigment);
    box-shadow: 0 0 0 2px var(--paper);
    opacity: 1;
  }
  @media (hover: none) {
    .pearl {
      pointer-events: none;
    }
  }
  .pearl:hover {
    transform: scale(1.5);
    opacity: 1;
  }
  .pearl.active {
    transform: scale(1.35);
    box-shadow: 0 0 0 2px var(--paper), 0 0 0 3px var(--ink);
  }
  .ring {
    position: absolute;
    top: calc(var(--line-y) - 11px);
    width: 22px;
    height: 22px;
    margin-left: -11px;
    border: 1.5px solid var(--lapis);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.35);
    box-shadow: 0 0 0 4px rgba(34, 65, 140, 0.08);
    pointer-events: none;
    z-index: 4;
    transition: left 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .ghost {
    position: absolute;
    top: calc(var(--line-y) - 14px);
    width: 1px;
    height: 28px;
    background: var(--ink-2);
    opacity: 0.3;
    pointer-events: none;
  }
  .loupe {
    position: absolute;
    bottom: calc(100% + 2px);
    transform: translateX(-50%);
    z-index: 6;
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 300px;
    padding: 7px 14px 8px;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: var(--shadow-float);
    pointer-events: none;
    white-space: nowrap;
  }
  .loupe.right {
    transform: translateX(-88%);
  }
  .loupe.left {
    transform: translateX(-12%);
  }
  .loupe-year {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-variant-numeric: oldstyle-nums;
  }
  .loupe-story {
    max-width: 272px;
    margin-top: 3px;
    padding-top: 3px;
    overflow: hidden;
    text-overflow: ellipsis;
    border-top: 1.5px solid var(--pigment);
    font-family: var(--serif);
    font-size: 13px;
    color: var(--ink-2);
  }
  input[type="range"] {
    position: absolute;
    z-index: 2;
    left: 0;
    right: 0;
    top: calc(var(--line-y) - 18px);
    width: 100%;
    height: 36px;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .ruler:has(input:focus-visible) .ring {
    outline: 2px solid var(--lapis);
    outline-offset: 3px;
  }
  @media (max-width: 860px) {
    .scrubber {
      height: auto;
      flex-wrap: wrap;
      gap: 4px 14px;
      padding: 10px 16px 2px;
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
      --line-y: 36px;
      flex: none;
      width: 100%;
      height: 46px;
    }
    .eras,
    .boundary,
    .end,
    .loupe {
      display: none;
    }
  }
</style>
