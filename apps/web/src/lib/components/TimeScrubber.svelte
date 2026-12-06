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
/** Average advance of a Source Serif italic character (15px, 13.5px on phones), and of an era capital. */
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

/** Graduations: numbered steps, halves and fifths only, so the rule reads as an instrument, not a comb. */
const scale = $derived.by(() => {
  const label = [10, 25, 50, 100, 250, 500, 1000].find((s) => s * geo.ppy >= (narrow ? 62 : 80)) ?? 1000;
  const fifth = label % 5 === 0 && (label / 5) * geo.ppy >= 13 ? label / 5 : label / 2;
  const ticks: { y: number; len: number; major: boolean }[] = [];
  const nums: { y: number; text: string }[] = [];
  for (let y = Math.ceil(view.lo / fifth) * fifth; y <= view.hi; y += fifth) {
    const isLabel = y % label === 0;
    const isHalf = !isLabel && y % (label / 2) === 0;
    ticks.push({ y, len: isLabel ? 9 : isHalf ? 6 : 3.5, major: isLabel });
    // Numerals give way beside the needle.
    if (isLabel && Math.abs(y - year) * geo.ppy > 26) nums.push({ y, text: fmt(y) });
  }
  return { ticks, nums };
});

/** Era names over their stretch; the eras wholly out of view are offered at the two ends. */
const eras = $derived.by(() => {
  const before = [...ERAS].reverse().find((e) => e.to < view.lo);
  const after = ERAS.find((e) => e.from > view.hi);
  // On a short rule (a phone on its side) the two end names can meet; then only their arrows show.
  const named = !before || !after || (before.label.length + after.label.length + 4) * ERA_CHAR_W + 16 <= width;
  const endW = (label: string) => (named ? label.length + 2 : 1) * ERA_CHAR_W;
  const leftEnd = before ? endW(before.label) : 0;
  const rightEnd = after ? width - endW(after.label) : width;
  const bands = ERAS.filter((e) => e.to >= view.lo && e.from <= view.hi).map((e) => {
    const x0 = X(Math.max(e.from, view.lo));
    const x1 = X(Math.min(e.to, view.hi));
    const w = e.label.length * ERA_CHAR_W;
    const mid = (x0 + x1) / 2;
    const fits = x1 - x0 > w + 24 && mid - w / 2 > leftEnd + 8 && mid + w / 2 < rightEnd - 8;
    return { ...e, x0, x1, mid, edge: e.from > view.lo ? X(e.from) : null, fits };
  });
  return { bands, before, after, named };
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
    if (named.length >= 2) break;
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
  // A phone names only the nearest story, whole, under the numerals.
  const nearest = narrow ? (byNearness[0]?.b ?? null) : null;
  const caption = nearest && nearest.title.length * cw <= width - 24 ? nearest : null;
  return { inView, named, caption };
});

/** The ruler's height: room for a phone's story caption under the numerals. */
const H = $derived(NUM_Y + (marks.caption ? 34 : 10));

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
  <div class="instrument" style:--mark={`var(--lens-${lens})`}>
    <!-- The dial: the year read large, the era and the realms on the map beneath it. -->
    <div class="dial">
      <div class="dial-top">
        <p class="reading" aria-live="polite">{Math.abs(year)}<span class="sign">{year < 0 ? "BCE" : "CE"}</span></p>
        <button
          type="button"
          class="play"
          aria-pressed={playing}
          onclick={togglePlay}
          aria-label={playing ? "Pause timelapse" : "Play through time"}
          title={playing ? "Pause" : "Play through time"}
        >
          <Icon name={playing ? "pause" : "play"} size={18} />
        </button>
      </div>
      <p class="caption">
        {eraLabel}{#if polityCount !== null}<span class="count">, {polityCount.toLocaleString("en")} realms</span>{/if}
      </p>
      <a class="culture-jump" href={"/culture?year=" + year} onpointerdown={stop}>Culture in {formatYear(year)} ↗</a>
    </div>
    <div class="ruler" bind:clientWidth={width}>
    <svg
      class:dragging
      height={H}
      viewBox={`0 0 ${width} ${H}`}
      role="presentation"
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
    >
      <!-- The scale fades out at both ends, as if the ruler runs on beyond the window. -->
      <defs>
        <linearGradient id="tl-fade-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity="0" />
          <stop offset="0.07" stop-color="#fff" stop-opacity="1" />
          <stop offset="0.93" stop-color="#fff" stop-opacity="1" />
          <stop offset="1" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
        <mask id="tl-fade" maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={H}>
          <rect x="0" y="0" width={width} height={H} fill="url(#tl-fade-grad)" />
        </mask>
      </defs>
      {#each eras.bands as e (e.id)}
        {#if e.edge !== null}<line x1={e.edge} x2={e.edge} y1={ERA_Y - 10} y2={RULE_Y + 9} class="hair" />{/if}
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
          onkeydown={(k) => k.key === "Enter" && jumpTo(b.to - geo.half * 0.6)}
          ><title>{b.label}</title>‹{#if eras.named}&ensp;{b.label}{/if}</text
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
          onkeydown={(k) => k.key === "Enter" && jumpTo(a.from + geo.half * 0.6)}
          ><title>{a.label}</title>{#if eras.named}{a.label}&ensp;{/if}›</text
        >
      {/if}

      <!-- The rule, its graduations hanging beneath, numerals level under the long ones -->
      <g mask="url(#tl-fade)">
      <line x1={X(view.lo)} x2={X(view.hi)} y1={RULE_Y} y2={RULE_Y} class="rule" />
      {#if view.lo === MIN_YEAR}<line x1={X(MIN_YEAR)} x2={X(MIN_YEAR)} y1={RULE_Y - 8} y2={RULE_Y + 11} class="rule" />{/if}
      {#if view.hi === MAX_YEAR}<line x1={X(MAX_YEAR)} x2={X(MAX_YEAR)} y1={RULE_Y - 8} y2={RULE_Y + 11} class="rule" />{/if}
      {#each scale.ticks as tk (tk.y)}
        <line x1={X(tk.y)} x2={X(tk.y)} y1={RULE_Y} y2={RULE_Y + tk.len} class="tick" class:major={tk.major} />
      {/each}
      {#each scale.nums as n (n.y)}
        <text x={X(n.y)} y={NUM_Y} text-anchor="middle" class="num">{n.text}</text>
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
          <line x1={m.x} x2={m.x} y1={RULE_Y} y2={named || m.active ? NAME_Y + 5 : RULE_Y - 7} />
        </g>
      {/each}
      </g>

      <!-- The needle stays put and the rule slides beneath it -->
      <line x1={geo.cx} x2={geo.cx} y1={ERA_Y - 13} y2={NUM_Y - 14} class="needle" />
      <path d={`M${geo.cx - 5} ${ERA_Y - 13}h10l-5 6z`} class="needle-head" />
      {#if marks.caption}
        {@const c = marks.caption}
        <text
          x={geo.cx}
          y={NUM_Y + 26}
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
    font: var(--type-label);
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
    stroke-width: 0.75;
    opacity: 0.5;
  }
  .tick {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.55;
  }
  .tick.major {
    stroke-width: 1;
    opacity: 0.9;
  }
  .num {
    font-family: var(--serif);
    font-size: var(--fs-small);
    fill: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .story-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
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
  .needle-head {
    fill: var(--rubric);
  }
  .instrument {
    display: flex;
    align-items: center;
    gap: 28px;
  }
  .dial {
    flex: none;
    width: 196px;
    padding: 4px 22px 4px 0;
    border-right: 1px solid var(--line-strong);
  }
  .dial-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .ruler {
    flex: 1;
    min-width: 0;
  }
  .reading {
    font: var(--type-display);
    margin: 0;
    line-height: 0.95;
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--ink);
  }
  .reading .sign {
    font: var(--type-dek);
    margin-left: 6px;
    letter-spacing: 0.02em;
    color: var(--muted);
  }
  .caption {
    margin: 4px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.35;
    color: var(--ink-2);
  }
  .culture-jump {
    display: inline-block;
    white-space: nowrap;
    margin-top: 3px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-stretch: 112%;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--ink-2);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    transition:
      color 160ms ease,
      text-decoration-color 160ms ease;
  }
  .culture-jump:hover {
    color: var(--rubric);
    text-decoration-color: currentColor;
  }
  .play {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--rubric);
    cursor: pointer;
    transition: transform 160ms ease;
  }
  .play:hover {
    transform: scale(1.12);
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
    .instrument {
      flex-direction: column;
      gap: 0;
    }
    /* Two columns on phones: year and play on the left, era and culture link stacked beside it,
       so the dial takes two short lines instead of three full rows. */
    .dial {
      display: grid;
      grid-template-columns: auto 1fr;
      grid-template-rows: auto auto;
      align-items: center;
      column-gap: 16px;
      width: auto;
      padding: 2px 0 0;
      border-right: 0;
    }
    .dial-top {
      grid-row: 1 / span 2;
      gap: 10px;
    }
    .reading {
      font: var(--type-numeral);
    }
    .reading .sign {
      font-size: var(--fs-dek);
    }
    .caption {
      margin: 0;
    }
    .culture-jump {
      margin-top: 2px;
      font-size: var(--fs-label);
      font-stretch: 112%;
    }
    .count {
      display: none;
    }
    .story-label {
      font-size: var(--fs-small);
    }
  }
  /* Phones and tablets: a finger-sized play button whatever the layout, and the culture link
     catches a 44px touch without making the dial any taller. */
  @media (max-width: 600px), (pointer: coarse) {
    .play {
      width: 44px;
      height: 44px;
    }
    .culture-jump {
      position: relative;
    }
    .culture-jump::before {
      content: "";
      position: absolute;
      inset: -13px -4px;
    }
  }
</style>
