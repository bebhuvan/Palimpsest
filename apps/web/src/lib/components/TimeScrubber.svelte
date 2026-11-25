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
 * An astrolabe's limb: the years are engraved around a gentle arc that turns beneath a fixed
 * vermilion alidade, and the reading is set large in the bowl under it. Era names run along the
 * curve above the limb, stories ride its rim, and the eras out of sight wait at its two ends.
 */
const ERAS = [
  { id: "ancient", label: "Ancient world", from: -3400, to: 499 },
  { id: "medieval", label: "Medieval", from: 500, to: 1499 },
  { id: "early-modern", label: "Early modern", from: 1500, to: 1799 },
  { id: "modern", label: "Modern", from: 1800, to: 2024 },
] as const;

const MIN_YEAR = -3400;
const MAX_YEAR = 2024;
/** Years either side of the alidade, by year: wide in deep time, where stories are sparse. */
const HALF_SPAN: readonly (readonly [number, number])[] = [
  [-3400, 1100],
  [-1000, 900],
  [500, 520],
  [1450, 400],
  [1800, 240],
  [2024, 150],
];
/** Radial offsets from the limb, in px: era band, story names, scale, numerals, inner ring. */
const ERA_R = 30;
const NAME_R = 10;
const SCALE_R = 8;
const NUM_R = 38;
const INNER_R = 46;
const ALIDADE_R = 46;
/** Average advance of a Newsreader italic character (15px, 13.5px on phones), and of an era capital. */
const CHAR_W = 7;
const CHAR_W_NARROW = 6.3;
const ERA_CHAR_W = 9.6;

const fmt = (y: number) => (y < 0 ? `${-y} BCE` : y === 0 ? "1 CE" : String(y));
const deg = (t: number) => (t * 180) / Math.PI;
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

/** The limb: its radius, the stretch of years it shows, and the angle each year turns it. */
const geo = $derived.by(() => {
  const R = narrow ? 900 : Math.max(4400, width * 3.4);
  const half = halfSpan(year) * (narrow ? 0.4 : Math.max(0.7, width / 1390));
  const top = narrow ? 64 : 58;
  const tmax = Math.asin(Math.min(0.9, (width / 2 - 14) / R));
  const k = tmax / half;
  return { R, half, top, tmax, k, cx: width / 2, cy: top + R, ppy: R * k };
});
const th = (y: number) => (y - year) * geo.k;
const P = (r: number, t: number): [number, number] => [geo.cx + r * Math.sin(t), geo.cy - r * Math.cos(t)];
function arc(r: number, a: number, b: number): string {
  const [x0, y0] = P(r, a);
  const [x1, y1] = P(r, b);
  return `M${f1(x0)} ${f1(y0)}A${r} ${r} 0 0 1 ${f1(x1)} ${f1(y1)}`;
}
function radial(t: number, r0: number, r1: number): string {
  const [x0, y0] = P(r0, t);
  const [x1, y1] = P(r1, t);
  return `M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}`;
}
function along(t: number, r: number) {
  const [x, y] = P(r, t);
  return { x, y, transform: `rotate(${f1(deg(t))} ${f1(x)} ${f1(y)})` };
}

/** The years in view, clipped to the span of history so the limb ends where history does. */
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
    ticks.push({ y, len: isLabel ? 18 : isHalf ? 12 : 7, major: isLabel || isHalf });
    // The reading is set in the bowl, so numerals give way beside the alidade.
    if (isLabel && Math.abs(y - year) * geo.ppy > 26) nums.push({ y, text: fmt(y), soft: y % (label * 2) !== 0 });
  }
  return { ticks, nums };
});

/** Era names along the band; the eras wholly out of view are offered at the two ends. */
const eras = $derived.by(() => {
  const r = geo.R + ERA_R;
  const before = [...ERAS].reverse().find((e) => e.to < view.lo);
  const after = ERAS.find((e) => e.from > view.hi);
  const endW = (label: string) => (label.length + 2) * ERA_CHAR_W;
  const leftEnd = before ? -geo.tmax + endW(before.label) / r : -geo.tmax;
  const rightEnd = after ? geo.tmax - endW(after.label) / r : geo.tmax;
  const bands = ERAS.filter((e) => e.to >= view.lo && e.from <= view.hi).map((e, i) => {
    const a = th(Math.max(e.from, view.lo));
    const b = th(Math.min(e.to, view.hi));
    const roomy = (b - a) * r > e.label.length * ERA_CHAR_W + 24;
    // A band name centred in its stretch must not run into the end labels.
    const half = (e.label.length * ERA_CHAR_W) / 2 / r;
    const mid = (a + b) / 2;
    const fits = roomy && mid - half > leftEnd + 8 / r && mid + half < rightEnd - 8 / r;
    const edge = e.from > view.lo ? radial(th(e.from), geo.R + 4, geo.R + ERA_R + 12) : "";
    return { ...e, i, path: arc(r, a, b), edge, fits };
  });
  return {
    bands,
    before: before && { ...before, path: arc(r, -geo.tmax, leftEnd) },
    after: after && { ...after, path: arc(r, rightEnd, geo.tmax) },
  };
});

/** Stories on the rim. The nearest few are named outward along the curve, never across the alidade. */
const marks = $derived.by(() => {
  const cw = narrow ? CHAR_W_NARROW : CHAR_W;
  const inView = beacons
    .filter((b) => b.year >= view.lo && b.year <= view.hi)
    .map((b) => ({ b, t: th(b.year), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug }));
  const byNearness = [...inView].sort((p, q) => Number(q.active) - Number(p.active) || Math.abs(p.t) - Math.abs(q.t));
  const named: ((typeof inView)[number] & { left: boolean; near: boolean })[] = [];
  const taken: { lo: number; hi: number }[] = [];
  const r = geo.R + NAME_R;
  for (const m of narrow ? [] : byNearness) {
    if (named.length >= 4) break;
    const w = (m.b.title.length * cw + 8) / r;
    const left = m.t < -0.0005;
    const lo = left ? m.t - w : m.t;
    const hi = left ? m.t : m.t + w;
    // Names stay clear of the alidade, of the limb's ends, and of each other.
    const clearOfAlidade = Math.abs(m.t) < 6 / r || hi < -6 / r || lo > 6 / r;
    // The outer stretches of the limb are left to the era names.
    if (!clearOfAlidade || lo < -geo.tmax * 0.72 || hi > geo.tmax * 0.72) continue;
    if (taken.some((s) => lo < s.hi + 14 / r && hi > s.lo - 14 / r)) continue;
    taken.push({ lo, hi });
    named.push({ ...m, left, near: Math.abs(m.t) * r < 80 });
  }
  // A phone names only the nearest story, whole, in the bowl.
  const nearest = narrow ? (byNearness[0]?.b ?? null) : null;
  const caption = nearest && nearest.title.length * cw <= width - 24 ? nearest : null;
  return { inView, named, caption };
});

/** The alidade and the bowl beneath it; the instrument is as tall as its lowest numeral needs. */
const alidade = $derived.by(() => {
  const foot = geo.top + INNER_R;
  const yearY = foot + (narrow ? 40 : 38);
  // On a wide screen the era and the count flank the reading on its own line; a phone stacks them.
  const captionY = narrow ? yearY + 22 : yearY - 4;
  const half = (String(Math.abs(year)).length * 20 + (year < 0 ? 40 : 28)) / 2 + 22;
  const edgeY = P(geo.R - NUM_R, geo.tmax)[1];
  const H = Math.ceil(Math.max(captionY + (marks.caption ? 40 : 14), edgeY + (narrow ? 16 : 22)));
  return { top: geo.top - ALIDADE_R, foot, yearY, captionY, half, H };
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
  // Dragging turns the limb by hand: the years follow the pointer.
  onInputYear(clampYear(dragFrom.year + (dragFrom.x - ev.clientX) / geo.ppy));
}

function onPointerUp(ev: PointerEvent) {
  if (!dragging) return;
  // A tap on the limb turns that year under the alidade.
  if (!dragFrom.moved && ev.type === "pointerup") {
    const rect = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
    const t = Math.atan2(ev.clientX - rect.left - geo.cx, geo.cy - (ev.clientY - rect.top));
    onInputYear(clampYear(year + t / geo.k));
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
      height={alidade.H}
      viewBox={`0 0 ${width} ${alidade.H}`}
      role="presentation"
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
    >
      <!-- Era band: names set along the curve; the eras out of view wait at the ends -->
      {#each eras.bands as e (e.id)}
        {#if e.edge}<path d={e.edge} class="hair" />{/if}
        <path id={`tl-era-${e.i}`} d={e.path} fill="none" />
        {#if e.fits}
          <text
            class="era"
            class:current={e.id === currentEra}
            role="button"
            tabindex="-1"
            onpointerdown={stop}
            onclick={() => e.id !== currentEra && jumpTo((e.from + e.to) / 2)}
            onkeydown={(k) => k.key === "Enter" && jumpTo((e.from + e.to) / 2)}
            ><textPath href={`#tl-era-${e.i}`} startOffset="50%" text-anchor="middle">{e.label}</textPath></text
          >
        {/if}
      {/each}
      {#if eras.before}
        {@const b = eras.before}
        <path id="tl-era-before" d={b.path} fill="none" />
        <text
          class="era end"
          role="button"
          tabindex="-1"
          onpointerdown={stop}
          onclick={() => jumpTo(b.to - geo.half * 0.6)}
          onkeydown={(k) => k.key === "Enter" && jumpTo(b.to - geo.half * 0.6)}
          ><textPath href="#tl-era-before">‹&ensp;{b.label}</textPath></text
        >
      {/if}
      {#if eras.after}
        {@const a = eras.after}
        <path id="tl-era-after" d={a.path} fill="none" />
        <text
          class="era end"
          role="button"
          tabindex="-1"
          onpointerdown={stop}
          onclick={() => jumpTo(a.from + geo.half * 0.6)}
          onkeydown={(k) => k.key === "Enter" && jumpTo(a.from + geo.half * 0.6)}
          ><textPath href="#tl-era-after" startOffset="100%" text-anchor="end">{a.label}&ensp;›</textPath></text
        >
      {/if}

      <!-- The limb: a firm outer ring, the scale engraved inside it, numerals turning with it -->
      <path d={arc(geo.R, th(view.lo), th(view.hi))} class="limb" />
      <path d={arc(geo.R - SCALE_R, th(view.lo), th(view.hi))} class="hair" />
      <path d={arc(geo.R - INNER_R, th(view.lo), th(view.hi))} class="hair" />
      {#if view.lo === MIN_YEAR}<path d={radial(th(MIN_YEAR), geo.R - INNER_R, geo.R + 6)} class="limb" />{/if}
      {#if view.hi === MAX_YEAR}<path d={radial(th(MAX_YEAR), geo.R - INNER_R, geo.R + 6)} class="limb" />{/if}
      {#each scale.ticks as tk (tk.y)}
        <path d={radial(th(tk.y), geo.R - SCALE_R, geo.R - SCALE_R - tk.len)} class="tick" class:major={tk.major} />
      {/each}
      {#each scale.nums as n (n.y)}
        {@const p = along(th(n.y), geo.R - NUM_R)}
        <text x={p.x} y={p.y} transform={p.transform} text-anchor="middle" class="num" class:soft={n.soft}>{n.text}</text>
      {/each}

      <!-- Stories ride the rim; the nearest are named outward along the curve -->
      {#each marks.named as m (m.b.id)}
        {@const p = along(m.t, geo.R + NAME_R)}
        <text
          x={m.left ? p.x - 4 : p.x + 4}
          y={p.y}
          transform={p.transform}
          text-anchor={m.left ? "end" : "start"}
          class="story-label"
          class:near={m.near}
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
        {@const p = along(m.t, geo.R)}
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
          <circle cx={p.x} cy={p.y} r="10" class="hit" />
          <path d={`M${f1(p.x)} ${f1(p.y - 4.5)}l4.5 4.5-4.5 4.5-4.5-4.5z`} transform={p.transform} />
        </g>
      {/each}

      <!-- The alidade stays put; the limb turns beneath it, and the reading sits in the bowl -->
      <line x1={geo.cx} x2={geo.cx} y1={alidade.top} y2={alidade.foot} class="needle" />
      <path d={`M${geo.cx} ${alidade.top - 11}l5.5 5.5-5.5 5.5-5.5-5.5z`} class="needle-head" />
      <text x={geo.cx} y={alidade.yearY} text-anchor="middle" class="reading"
        >{Math.abs(year)}<tspan class="sign" dx="6">{year < 0 ? "BCE" : "CE"}</tspan></text
      >
      {#if narrow}
        <text x={geo.cx} y={alidade.captionY} text-anchor="middle" class="caption"
          >{eraLabel}{#if polityCount !== null}&ensp;·&ensp;{polityCount.toLocaleString("en")} polities on the map{/if}</text
        >
      {:else}
        <text x={geo.cx - alidade.half} y={alidade.captionY} text-anchor="end" class="caption">{eraLabel}</text>
        {#if polityCount !== null}
          <text x={geo.cx + alidade.half} y={alidade.captionY} class="caption"
            >{polityCount.toLocaleString("en")} polities on the map</text
          >
        {/if}
      {/if}
      {#if marks.caption}
        {@const c = marks.caption}
        <text
          x={geo.cx}
          y={alidade.captionY + 26}
          text-anchor="middle"
          class="story-label near"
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
  .limb {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.3;
  }
  .hair {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.45;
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
  .story-label.near {
    font-style: normal;
    fill: var(--ink);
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
  .mark path {
    fill: var(--paper);
    stroke: var(--ink);
    stroke-opacity: 0.45;
    stroke-width: 1;
    transition: fill 160ms ease;
  }
  .mark.on path {
    fill: var(--mark);
    stroke: var(--paper);
    stroke-opacity: 1;
  }
  .mark.active path,
  .mark.hot path {
    fill: var(--rubric);
    stroke: var(--paper);
    stroke-opacity: 1;
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 1.5;
  }
  .needle-head {
    fill: var(--rubric);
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
  /* Play sits in the open corner above the limb's left end, clear of its numerals. */
  .play {
    position: absolute;
    left: 0;
    top: 8px;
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
  .instrument:has(input:focus-visible) .limb {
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
      top: 0;
      min-width: 44px;
      min-height: 44px;
      justify-content: center;
    }
    .play-word {
      display: none;
    }
  }
</style>
