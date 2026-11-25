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
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { loadPolitiesIndex } from "#lib/runtime-client.ts";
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

/*
 * A ruler of years. The vermilion needle stays fixed in the middle and the scale slides beneath it,
 * so the year being read is always in the same place. Everything is set level: the ruler is a
 * reading instrument, and tilted numerals or a decorative curve would only make it harder to read.
 * Era names sit above the rule, stories are fine strokes standing on it, the reading is set large
 * below, and the eras out of sight wait at the two ends.
 */
const ERAS = [
  { id: "ancient", label: "Ancient world", from: -3400, to: 499 },
  { id: "medieval", label: "Medieval", from: 500, to: 1499 },
  { id: "early-modern", label: "Early modern", from: 1500, to: 1799 },
  { id: "modern", label: "Modern", from: 1800, to: 2024 },
] as const;

const MIN_YEAR = -3400;
const MAX_YEAR = 2024;
/** Years either side of the needle, by year: wide in deep time, where stories are sparse. */
const HALF_SPAN: readonly (readonly [number, number])[] = [
  [-3400, 1100],
  [-1000, 900],
  [500, 520],
  [1450, 400],
  [1800, 240],
  [2024, 150],
];
/** Vertical layout, in px: era names, story names, the rule, the numerals under it. */
const ERA_Y = 15;
const NAME_Y = 37;
const RULE_Y = 54;
const NUM_Y = 79;
/** Average advance of a Newsreader italic character (15px, 13.5px on phones), and of an era capital. */
const CHAR_W = 7;
const CHAR_W_NARROW = 6.3;
const ERA_CHAR_W = 9.6;

const fmt = (y: number) => (y < 0 ? `${-y} BCE` : y === 0 ? "1 CE" : String(y));
const f1 = (n: number) => n.toFixed(1);
const clampYear = (y: number) => Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, y))) as Year;

let width = $state(1200);
let playing = $state(false);
let dragging = $state(false);
let hoverSlug = $state<string | null>(null);
let dragFrom = { x: 0, year: 0, moved: false };

/* How many polities the map holds in the year read: two binary searches over sorted spans. */
let starts = $state.raw<number[]>([]);
let ends = $state.raw<number[]>([]);
// The index is shared with the globe's labels; asking for it only once the page is idle keeps it
// out of the way of first paint.
onMount(() => {
  const load = () =>
    void loadPolitiesIndex().then((list) => {
      starts = list.map((p) => p.from).sort((a, b) => a - b);
      ends = list.map((p) => p.to).sort((a, b) => a - b);
    });
  if ("requestIdleCallback" in window) {
    const id = requestIdleCallback(load, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(load, 2000);
  return () => clearTimeout(id);
});
function countBelow(sorted: number[], y: number, inclusive: boolean): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const v = sorted[mid] ?? 0;
    if (v < y || (inclusive && v === y)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const currentEra = $derived(eraTileIdForYear(year));
const polityCount = $derived(
  starts.length === 0 ? null : countBelow(starts, year, true) - countBelow(ends, year, false),
);
const eraLabel = $derived(ERAS.find((e) => e.id === currentEra)?.label ?? "");
const sliderPos = $derived(yearToWarpedSlider(year));
const narrow = $derived(width < 600);

function halfSpan(y: number): number {
  for (let i = 0; i < HALF_SPAN.length - 1; i += 1) {
    const a = HALF_SPAN[i];
    const b = HALF_SPAN[i + 1];
    if (a && b && y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return HALF_SPAN.at(-1)?.[1] ?? 150;
}

/** The stretch of years in view and how many pixels each year takes. */
const geo = $derived.by(() => {
  const half = halfSpan(year) * (narrow ? 0.4 : Math.max(0.7, width / 1390));
  return { half, cx: width / 2, ppy: (width / 2 - 14) / half };
});
const X = (y: number) => geo.cx + (y - year) * geo.ppy;

/** The years in view, clipped to the span of history so the rule ends where history does. */
const view = $derived({
  lo: Math.max(MIN_YEAR, year - geo.half),
  hi: Math.min(MAX_YEAR, year + geo.half),
});

/** Graduations: the finest step that stays legible, numerals wherever they have room. */
const scale = $derived.by(() => {
  const label = [10, 25, 50, 100, 250, 500, 1000].find((s) => s * geo.ppy >= (narrow ? 62 : 72)) ?? 1000;
  const minor = [1, 2, 5, 10, 25, 50, 100, 250].find((m) => label % m === 0 && m * geo.ppy >= 8) ?? label;
  const halfStep = (label / 2) % minor === 0 ? label / 2 : 0;
  const ticks: { y: number; len: number; major: boolean }[] = [];
  const nums: { y: number; text: string; soft: boolean }[] = [];
  for (let y = Math.ceil(view.lo / minor) * minor; y <= view.hi; y += minor) {
    const isLabel = y % label === 0;
    const isHalf = !isLabel && halfStep > 0 && y % halfStep === 0;
    ticks.push({ y, len: isLabel ? 11 : isHalf ? 7 : 4, major: isLabel || isHalf });
    // Numerals give way beside the needle, where the reading is set.
    if (isLabel && Math.abs(y - year) * geo.ppy > 76) nums.push({ y, text: fmt(y), soft: y % (label * 2) !== 0 });
  }
  return { ticks, nums };
});

/** Era names over their stretch; the eras wholly out of view are offered at the two ends. */
const eras = $derived.by(() => {
  const before = [...ERAS].reverse().find((e) => e.to < view.lo);
  const after = ERAS.find((e) => e.from > view.hi);
  const endW = (label: string) => (label.length + 2) * ERA_CHAR_W;
  const leftEnd = before ? endW(before.label) : 0;
  const rightEnd = after ? width - endW(after.label) : width;
  const bands = ERAS.filter((e) => e.to >= view.lo && e.from <= view.hi).map((e) => {
    const x0 = X(Math.max(e.from, view.lo));
    const x1 = X(Math.min(e.to, view.hi));
    const w = e.label.length * ERA_CHAR_W;
    const mid = (x0 + x1) / 2;
    const fits = x1 - x0 > w + 24 && mid - w / 2 > leftEnd + 8 && mid + w / 2 < rightEnd - 8;
    return { ...e, mid, edge: e.from > view.lo ? X(e.from) : null, fits };
  });
  return { bands, before, after };
});

/** Stories on the rule. The nearest few are named, never across the needle or each other. */
const marks = $derived.by(() => {
  const cw = narrow ? CHAR_W_NARROW : CHAR_W;
  const inView = beacons
    .filter((b) => b.year >= view.lo && b.year <= view.hi)
    .map((b) => ({ b, x: X(b.year), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug }));
  const byNearness = [...inView].sort(
    (p, q) => Number(q.active) - Number(p.active) || Math.abs(p.x - geo.cx) - Math.abs(q.x - geo.cx),
  );
  const named: ((typeof inView)[number] & { left: boolean })[] = [];
  const taken: { lo: number; hi: number }[] = [];
  for (const m of narrow ? [] : byNearness) {
    if (named.length >= 4) break;
    const w = m.b.title.length * cw + 8;
    const left = m.x < geo.cx - 0.5;
    const lo = left ? m.x - w : m.x;
    const hi = left ? m.x : m.x + w;
    const clearOfNeedle = Math.abs(m.x - geo.cx) < 6 || hi < geo.cx - 8 || lo > geo.cx + 8;
    // The outer stretches are left to the era names at the ends.
    if (!clearOfNeedle || lo < width * 0.14 || hi > width * 0.86) continue;
    if (taken.some((s) => lo < s.hi + 16 && hi > s.lo - 16)) continue;
    taken.push({ lo, hi });
    named.push({ ...m, left });
  }
  // A phone names only the nearest story, whole, under the reading.
  const nearest = narrow ? (byNearness[0]?.b ?? null) : null;
  const caption = nearest && nearest.title.length * cw <= width - 24 ? nearest : null;
  return { inView, named, caption };
});

/** The reading under the needle, and the instrument's height. */
const reading = $derived.by(() => {
  const yearY = NUM_Y + (narrow ? 36 : 30);
  const captionY = narrow ? yearY + 22 : yearY - 4;
  const half = (String(Math.abs(year)).length * 20 + (year < 0 ? 40 : 28)) / 2 + 22;
  return { yearY, captionY, half, H: captionY + (marks.caption ? 36 : 8) };
});

function jumpTo(y: number) {
  playing = false;
  onInputYear(clampYear(y));
  onCommitYear(clampYear(y));
}

function onPointerDown(ev: PointerEvent) {
  playing = false;
  (ev.currentTarget as SVGSVGElement).setPointerCapture(ev.pointerId);
  dragging = true;
  dragFrom = { x: ev.clientX, year, moved: false };
}

function onPointerMove(ev: PointerEvent) {
  if (!dragging) return;
  if (Math.abs(ev.clientX - dragFrom.x) > 3) dragFrom.moved = true;
  // Dragging slides the rule by hand: the years follow the pointer.
  onInputYear(clampYear(dragFrom.year + (dragFrom.x - ev.clientX) / geo.ppy));
}

function onPointerUp(ev: PointerEvent) {
  if (!dragging) return;
  // A tap on the rule brings that year under the needle.
  if (!dragFrom.moved && ev.type === "pointerup") {
    const rect = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
    onInputYear(clampYear(year + (ev.clientX - rect.left - geo.cx) / geo.ppy));
  }
  dragging = false;
  onCommitYear(year);
}

$effect(() => {
  if (!playing) return;
  const id = setInterval(() => {
    const nextPos = yearToWarpedSlider(year) + 9;
    if (nextPos >= SLIDER_MAX) {
      playing = false;
      onCommitYear(MAX_YEAR);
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
    if (year >= MAX_YEAR) onInputYear(MIN_YEAR);
    playing = true;
  }
}

const stop = (e: Event) => e.stopPropagation();
</script>

<footer class="scrubber">
  <div class="instrument" bind:clientWidth={width} style:--mark={`var(--lens-${lens})`}>
    <svg
      class:dragging
      height={reading.H}
      viewBox={`0 0 ${width} ${reading.H}`}
      role="presentation"
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
    >
      <!-- Eras: names over their stretch, a hairline where one gives way to the next -->
      {#each eras.bands as e (e.id)}
        {#if e.edge !== null}<line x1={e.edge} x2={e.edge} y1={ERA_Y - 10} y2={RULE_Y} class="hair" />{/if}
        {#if e.fits}
          <text
            x={e.mid}
            y={ERA_Y}
            text-anchor="middle"
            class="era"
            class:current={e.id === currentEra}
            role="button"
            tabindex="-1"
            onpointerdown={stop}
            onclick={() => e.id !== currentEra && jumpTo((e.from + e.to) / 2)}
            onkeydown={(k) => k.key === "Enter" && jumpTo((e.from + e.to) / 2)}>{e.label}</text
          >
        {/if}
      {/each}
      {#if eras.before}
        {@const b = eras.before}
        <text
          x="0"
          y={ERA_Y}
          class="era end"
          role="button"
          tabindex="-1"
          onpointerdown={stop}
          onclick={() => jumpTo(b.to - geo.half * 0.6)}
          onkeydown={(k) => k.key === "Enter" && jumpTo(b.to - geo.half * 0.6)}>‹&ensp;{b.label}</text
        >
      {/if}
      {#if eras.after}
        {@const a = eras.after}
        <text
          x={width}
          y={ERA_Y}
          text-anchor="end"
          class="era end"
          role="button"
          tabindex="-1"
          onpointerdown={stop}
          onclick={() => jumpTo(a.from + geo.half * 0.6)}
          onkeydown={(k) => k.key === "Enter" && jumpTo(a.from + geo.half * 0.6)}>{a.label}&ensp;›</text
        >
      {/if}

      <!-- The rule, its graduations hanging beneath, numerals level under the long ones -->
      <line x1={X(view.lo)} x2={X(view.hi)} y1={RULE_Y} y2={RULE_Y} class="rule" />
      {#if view.lo === MIN_YEAR}<line x1={X(MIN_YEAR)} x2={X(MIN_YEAR)} y1={RULE_Y - 8} y2={RULE_Y + 11} class="rule" />{/if}
      {#if view.hi === MAX_YEAR}<line x1={X(MAX_YEAR)} x2={X(MAX_YEAR)} y1={RULE_Y - 8} y2={RULE_Y + 11} class="rule" />{/if}
      {#each scale.ticks as tk (tk.y)}
        <line x1={X(tk.y)} x2={X(tk.y)} y1={RULE_Y} y2={RULE_Y + tk.len} class="tick" class:major={tk.major} />
      {/each}
      {#each scale.nums as n (n.y)}
        <text x={X(n.y)} y={NUM_Y} text-anchor="middle" class="num" class:soft={n.soft}>{n.text}</text>
      {/each}

      <!-- Stories stand on the rule as fine strokes; the nearest are named above them -->
      {#each marks.named as m (m.b.id)}
        <text
          x={m.left ? m.x + 3 : Math.abs(m.x - geo.cx) < 6 ? geo.cx + 6 : m.x - 3}
          y={NAME_Y}
          text-anchor={m.left ? "end" : "start"}
          class="story-label"
          class:hot={hoverSlug === m.b.dossierSlug || m.active}
          role="link"
          tabindex="-1"
          onpointerdown={stop}
          onclick={() => onSelectBeacon(m.b)}
          onkeydown={(k) => k.key === "Enter" && onSelectBeacon(m.b)}
          onpointerenter={() => (hoverSlug = m.b.dossierSlug)}
          onpointerleave={() => (hoverSlug = null)}>{m.b.title}</text
        >
      {/each}
      {#each marks.inView as m (m.b.id)}
        {@const named = marks.named.some((n) => n.b.id === m.b.id)}
        <g
          class="mark"
          class:on={m.on}
          class:active={m.active}
          class:hot={hoverSlug === m.b.dossierSlug}
          role="presentation"
          onpointerdown={stop}
          onclick={() => onSelectBeacon(m.b)}
          onpointerenter={() => (hoverSlug = m.b.dossierSlug)}
          onpointerleave={() => (hoverSlug = null)}
        >
          <title>{formatYear(m.b.year)}: {m.b.title}</title>
          <rect x={m.x - 5} y={NAME_Y} width="10" height={RULE_Y - NAME_Y} class="hit" />
          <line x1={m.x} x2={m.x} y1={RULE_Y} y2={named || m.active ? NAME_Y + 5 : RULE_Y - 9} />
        </g>
      {/each}

      <!-- The needle stays put; the rule slides beneath it, and the reading is set below -->
      <line x1={geo.cx} x2={geo.cx} y1={ERA_Y + 8} y2={NUM_Y + 4} class="needle" />
      <text x={geo.cx} y={reading.yearY} text-anchor="middle" class="reading"
        >{Math.abs(year)}<tspan class="sign" dx="6">{year < 0 ? "BCE" : "CE"}</tspan></text
      >
      {#if narrow}
        <text x={geo.cx} y={reading.captionY} text-anchor="middle" class="caption"
          >{eraLabel}{#if polityCount !== null}&ensp;·&ensp;{polityCount.toLocaleString("en")} polities on the map{/if}</text
        >
      {:else}
        <text x={geo.cx - reading.half} y={reading.captionY} text-anchor="end" class="caption">{eraLabel}</text>
        {#if polityCount !== null}
          <text x={geo.cx + reading.half} y={reading.captionY} class="caption"
            >{polityCount.toLocaleString("en")} polities on the map</text
          >
        {/if}
      {/if}
      {#if marks.caption}
        {@const c = marks.caption}
        <text
          x={geo.cx}
          y={reading.captionY + 26}
          text-anchor="middle"
          class="story-label"
          class:hot={c.dossierSlug === activeSlug}
          role="link"
          tabindex="-1"
          onpointerdown={stop}
          onclick={() => onSelectBeacon(c)}
          onkeydown={(k) => k.key === "Enter" && onSelectBeacon(c)}>{c.title}</text
        >
      {/if}
    </svg>
    <button
      type="button"
      class="gz-action play"
      aria-pressed={playing}
      onclick={togglePlay}
      aria-label={playing ? "Pause timelapse" : "Play timelapse"}
    >
      <span class="gz-medal"><Icon name={playing ? "pause" : "play"} size={16} /></span><span class="play-word"
        >{playing ? "Pause" : "Play through time"}</span
      >
    </button>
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
      onchange={(e) => onCommitYear(warpedSliderToYear(Number(e.currentTarget.value)))}
    />
  </div>
</footer>

<style>
  .scrubber {
    flex: none;
    padding: 4px 24px;
    border-top: 1px solid var(--line-strong);
    background: var(--paper);
  }
  .instrument {
    position: relative;
  }
  svg {
    display: block;
    width: 100%;
    overflow: visible;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  svg.dragging {
    cursor: grabbing;
  }
  .era {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    fill: var(--muted);
    cursor: pointer;
    transition: fill 200ms ease;
  }
  .era:hover,
  .era.current {
    fill: var(--ink);
  }
  .era.current {
    cursor: default;
  }
  .era.end:hover {
    fill: var(--rubric);
  }
  .rule {
    stroke: var(--ink);
    stroke-width: 1.2;
  }
  .hair {
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.35;
  }
  .tick {
    stroke: var(--ink);
    stroke-width: 0.7;
    opacity: 0.5;
  }
  .tick.major {
    stroke-width: 1;
    opacity: 1;
  }
  .num {
    font-family: var(--serif);
    font-size: 14px;
    fill: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .num.soft {
    font-size: 13px;
    fill: var(--muted);
  }
  .story-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    fill: var(--ink-2);
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 6px;
    stroke-linejoin: round;
    cursor: pointer;
    transition: fill 160ms ease;
  }
  .story-label.hot {
    fill: var(--rubric);
  }
  .mark {
    cursor: pointer;
  }
  .mark .hit {
    fill: transparent;
  }
  .mark line {
    stroke: var(--ink);
    stroke-width: 1;
    opacity: 0.3;
    transition: stroke 160ms ease;
  }
  .mark.on line {
    stroke: var(--mark);
    stroke-width: 1.6;
    opacity: 1;
  }
  .mark.active line,
  .mark.hot line {
    stroke: var(--rubric);
    stroke-width: 1.6;
    opacity: 1;
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 1.5;
  }
  .reading {
    font-family: var(--serif);
    font-size: 40px;
    font-weight: 330;
    letter-spacing: -0.03em;
    fill: var(--ink);
    font-variant-numeric: lining-nums tabular-nums;
  }
  .reading .sign {
    font-size: 20px;
    font-style: italic;
    letter-spacing: 0.02em;
    fill: var(--muted);
  }
  .caption {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15.5px;
    fill: var(--ink-2);
  }
  /* Play sits in the open corner left of the reading, clear of the numerals. */
  .play {
    position: absolute;
    left: 0;
    bottom: 2px;
    min-height: 0;
    height: 24px;
  }
  .play .gz-medal,
  .play[aria-pressed="true"] .gz-medal {
    color: var(--rubric);
  }
  input[type="range"] {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    width: 100%;
    height: 1px;
    margin: 0;
    opacity: 0;
    pointer-events: none;
  }
  .instrument:has(input:focus-visible) .rule {
    stroke-width: 2.5;
  }
  @media (max-width: 600px) {
    .scrubber {
      padding: 2px 12px;
    }
    .reading {
      font-size: 40px;
    }
    .reading .sign {
      font-size: 17px;
    }
    .story-label {
      font-size: 13.5px;
    }
    .play {
      bottom: 4px;
      min-width: 44px;
      min-height: 44px;
      justify-content: center;
    }
    .play-word {
      display: none;
    }
  }
</style>
