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
const pct = (y: number) => (yearToWarpedSlider(y as Year) / SLIDER_MAX) * 100;
const pigment = (b: StoryBeacon) => LENS_COLOR[b.lenses.includes(lens) ? lens : (b.lenses[0] ?? lens)];

/** Scale-bar blocks: an even rhythm on screen, so each era is cut into its own unit of years. */
const BLOCK_YEARS: Record<(typeof ERAS)[number]["id"], number> = {
  ancient: 500,
  medieval: 100,
  "early-modern": 50,
  modern: 25,
};
const TICKS: readonly Year[] = [-3000, -2000, -1000, 1, 500, 1000, 1250, 1500, 1600, 1700, 1800, 1900, 2000];
const tickLabel = (y: Year) => (y < 0 ? `${-y} BCE` : y === 1 ? "1 CE" : String(y));

/** The ridge sits on a 52 px band above the scale bar; one SVG unit is one pixel vertically. */
const BASE = 52;
const RIDGE = 46;

let playing = $state(false);
let scrubbing = $state(false);
let hoverPct = $state<number | null>(null);
let rulerEl: HTMLDivElement | undefined = $state();

const sliderPos = $derived(yearToWarpedSlider(year));
const handlePct = $derived((sliderPos / SLIDER_MAX) * 100);
const currentEra = $derived(eraTileIdForYear(year));

const blocks = $derived(
  ERAS.flatMap((e) => {
    const step = BLOCK_YEARS[e.id];
    const out: { x: number; w: number }[] = [];
    for (let y0: number = e.from; y0 <= e.to; ) {
      const y1 = Math.min(e.to + 1, Math.floor(y0 / step) * step + step);
      out.push({ x: pct(y0) * 10, w: (pct(y1) - pct(y0)) * 10 });
      y0 = y1;
    }
    return out;
  }),
);

const ticks = $derived.by(() => {
  const out: { y: Year; left: number }[] = [];
  for (const y of TICKS) {
    const left = pct(y);
    const prev = out.at(-1);
    if (!prev || left - prev.left > 4.2) out.push({ y, left });
  }
  return out;
});

/** Density of every story in the atlas, as heights along the line (0 to 1). */
const density = $derived.by(() => {
  const SAMPLES = 250;
  const marks = beacons.map((b) => pct(b.year));
  const dens = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const x = (i / SAMPLES) * 100;
    let d = 0;
    for (const m of marks) d += Math.exp(-(((x - m) / 2.4) ** 2));
    return d;
  });
  const max = Math.max(1e-6, ...dens);
  return dens.map((d) => (d / max) ** 0.9);
});

const ridgeY = (left: number) => {
  const i = Math.round((left / 100) * (density.length - 1));
  return BASE - 3 - RIDGE * (density[Math.max(0, Math.min(density.length - 1, i))] ?? 0);
};

/** The landscape engraved the way old maps drew hills: one ridge line and vertical hachures. */
const landscape = $derived.by(() => {
  const n = density.length - 1;
  let line = "";
  let hachure = "";
  density.forEach((_, i) => {
    const x = (i / n) * 1000;
    const y = ridgeY((i / n) * 100);
    line += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    if (BASE - 1 - y > 1.5) hachure += `M${x.toFixed(1)} ${BASE - 1}V${y.toFixed(1)}`;
  });
  return { line, hachure };
});

/** Each story is one of the hachure strokes, drawn darker: lens pigment when on the lens, vermilion when open. */
const pearls = $derived(
  beacons
    .map((b) => {
      const left = pct(b.year);
      return { b, left, top: ridgeY(left), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug };
    })
    .sort((a, c) => Number(a.on) - Number(c.on) || Number(a.active) - Number(c.active)),
);

function nearestStory(at: number, reach: number): StoryBeacon | null {
  let best: { b: StoryBeacon; d: number; on: boolean } | null = null;
  for (const p of pearls) {
    const d = Math.abs(p.left - at);
    if (d < reach && (!best || (p.on && !best.on) || (p.on === best.on && d < best.d))) best = { b: p.b, d, on: p.on };
  }
  return best?.b ?? null;
}

/** What the needle names: the story under the pointer while hovering, otherwise the one nearest now. */
const caption = $derived.by(() => {
  if (hoverPct !== null) {
    return { pct: hoverPct, year: warpedSliderToYear((hoverPct / 100) * SLIDER_MAX), story: nearestStory(hoverPct, 1.4), ghost: true };
  }
  return { pct: handlePct, year, story: nearestStory(handlePct, 2.2), ghost: false };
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
    <button
      type="button"
      class="play"
      aria-pressed={playing}
      onclick={togglePlay}
      aria-label={playing ? "Pause timelapse" : "Play timelapse"}
    >
      <Icon name={playing ? "pause" : "play"} size={16} /><span>{playing ? "Pause" : "Play through time"}</span>
    </button>
  </div>

  <div
    class="ruler"
    class:scrubbing
    bind:this={rulerEl}
    role="presentation"
    onpointermove={trackPointer}
    onpointerleave={() => (hoverPct = null)}
  >
    <svg class="land" viewBox={`0 0 1000 ${BASE + 8}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={landscape.hachure} class="hachure" vector-effect="non-scaling-stroke" />
      {#each pearls as p (p.b.id)}
        <line
          x1={p.left * 10}
          x2={p.left * 10}
          y1={BASE - 1}
          y2={p.top}
          class="story"
          class:on={p.on}
          class:active={p.active}
          style:--pigment={pigment(p.b)}
          vector-effect="non-scaling-stroke"
        />
      {/each}
      <path d={landscape.line} class="ridge" vector-effect="non-scaling-stroke" />
      {#each blocks as k, i (i)}
        <rect x={k.x} y={BASE} width={k.w} height="7" class:ink={i % 2 === 0} />
      {/each}
      <rect x="0" y={BASE} width="1000" height="7" class="bar-frame" vector-effect="non-scaling-stroke" />
    </svg>

    <div class="ticks" aria-hidden="true">
      {#each ticks as t (t.y)}
        <span style:left={`${t.left}%`}>{tickLabel(t.y)}</span>
      {/each}
    </div>
    <div class="eras" aria-hidden="true">
      {#each ERAS as e (e.id)}
        <span class:current={currentEra === e.id} style:left={`${(pct(e.from) + pct(e.to)) / 2}%`}>{e.label}</span>
      {/each}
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
          style:top={`calc(var(--cap) + ${p.top}px)`}
          style:height={`${BASE - p.top}px`}
          aria-label={`${formatYear(p.b.year)}: ${p.b.title}`}
          onclick={() => {
            playing = false;
            onSelectBeacon(p.b);
          }}
        ></button>
      {/each}
    </div>

    <div class="needle" class:ghost={caption.ghost} style:left={`${caption.pct}%`} aria-hidden="true"></div>
    {#if !caption.ghost}<div class="needle-foot" style:left={`${handlePct}%`} aria-hidden="true"></div>{/if}
    {#if caption.ghost || caption.story}
      <div class="caption" class:flip={caption.pct > 62} class:ghost={caption.ghost} style:left={`${caption.pct}%`} aria-hidden="true">
        {#if caption.ghost}<span class="cap-year">{formatYear(caption.year)}</span>{/if}
        {#if caption.story}<span class="cap-story">{caption.story.title}</span>{/if}
      </div>
    {/if}
  </div>
</footer>

<style>
  .scrubber {
    flex: none;
    height: 148px;
    display: flex;
    align-items: stretch;
    gap: 40px;
    padding: 14px 36px 10px 32px;
    border-top: 1px solid var(--line-strong);
    background: var(--paper);
  }
  .readout {
    flex: none;
    width: 190px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .year {
    font-family: var(--serif);
    font-size: 64px;
    font-weight: 330;
    line-height: 0.9;
    letter-spacing: -0.035em;
    font-variant-numeric: lining-nums tabular-nums;
  }
  .era {
    margin-top: 8px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    color: var(--ink-2);
  }
  .play {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    align-self: flex-start;
    margin-top: 10px;
    min-height: 28px;
    padding: 0;
    border: 0;
    background: none;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink);
  }
  .play :global(.icon) {
    color: var(--rubric);
  }
  .play:hover span {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .ruler {
    --cap: 26px;
    flex: 1;
    min-width: 0;
    position: relative;
  }
  .land {
    position: absolute;
    left: 0;
    right: 0;
    top: var(--cap);
    width: 100%;
    height: 60px;
    overflow: visible;
    pointer-events: none;
  }
  .hachure {
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.22;
  }
  .ridge {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.25;
    stroke-linejoin: round;
  }
  .land rect {
    fill: var(--paper);
  }
  .land rect.ink {
    fill: var(--ink);
  }
  .land .bar-frame {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1;
  }
  .ticks span,
  .eras span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
    pointer-events: none;
  }
  .ticks span {
    top: calc(var(--cap) + 64px);
    font-size: 11.5px;
    font-weight: 500;
    color: var(--ink-2);
    font-variant-numeric: tabular-nums;
  }
  .ticks span::before {
    content: "";
    position: absolute;
    left: 50%;
    top: -5px;
    height: 4px;
    border-left: 1px solid var(--ink);
  }
  .eras span {
    top: calc(var(--cap) + 80px);
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    color: var(--muted);
    transition: color 200ms ease;
  }
  .eras span.current {
    color: var(--ink);
  }
  .pearls {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 3;
  }
  .pearl {
    position: absolute;
    width: 9px;
    margin-left: -4.5px;
    padding: 0;
    border: 0;
    background: none;
    pointer-events: auto;
    cursor: pointer;
  }
  @media (hover: none) {
    .pearl {
      pointer-events: none;
    }
  }
  .story {
    stroke: var(--ink);
    stroke-width: 1.2;
    opacity: 0.55;
  }
  .story.on {
    stroke: var(--pigment);
    stroke-width: 2;
    opacity: 1;
  }
  .story.active {
    stroke: var(--rubric);
    stroke-width: 2.4;
    opacity: 1;
  }
  .needle {
    position: absolute;
    top: 4px;
    height: calc(var(--cap) + 60px);
    width: 1.5px;
    margin-left: -0.75px;
    background: var(--rubric);
    pointer-events: none;
    z-index: 4;
    transition: left 380ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .needle.ghost {
    width: 1px;
    background: var(--ink-2);
    opacity: 0.5;
    transition: none;
  }
  .scrubbing .needle,
  .scrubbing .needle-foot,
  .scrubbing .caption {
    transition: none;
  }
  .needle-foot {
    position: absolute;
    top: calc(var(--cap) + 52px - 2.5px);
    width: 12px;
    height: 12px;
    margin-left: -6px;
    background: var(--rubric);
    border: 1.5px solid var(--paper);
    transform: rotate(45deg);
    pointer-events: none;
    z-index: 4;
    transition: left 380ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .caption {
    position: absolute;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding-left: 22px;
    white-space: nowrap;
    pointer-events: none;
    transition: left 380ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .caption::before {
    content: "";
    position: absolute;
    left: 0;
    top: 11px;
    width: 16px;
    border-top: 1.5px solid var(--rubric);
  }
  .caption.ghost::before {
    border-top: 1px solid var(--ink-2);
  }
  .caption.flip {
    padding: 0 22px 0 0;
    transform: translateX(-100%);
    flex-direction: row-reverse;
  }
  .caption.flip::before {
    left: auto;
    right: 0;
  }
  .caption.ghost {
    transition: none;
  }
  .cap-year {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink);
  }
  .cap-story {
    max-width: 420px;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--ink);
  }
  input[type="range"] {
    position: absolute;
    z-index: 2;
    left: 0;
    right: 0;
    top: var(--cap);
    width: 100%;
    height: 72px;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .ruler:has(input:focus-visible) .needle-foot {
    outline: 2px solid var(--rubric);
    outline-offset: 3px;
  }
  @media (max-width: 860px) {
    .scrubber {
      height: auto;
      flex-direction: column;
      gap: 0;
      padding: 10px 16px 6px;
    }
    .readout {
      width: auto;
      flex-direction: row;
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
      margin: 0 0 0 auto;
    }
    .play span {
      display: none;
    }
    .ruler {
      --cap: 22px;
      height: 92px;
    }
    .eras,
    .ticks span:nth-child(even) {
      display: none;
    }
    .cap-story {
      max-width: 220px;
    }
  }
</style>
