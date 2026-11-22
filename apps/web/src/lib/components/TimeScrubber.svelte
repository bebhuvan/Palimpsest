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
 * A vernier, as on a measuring instrument: the whole of history on one quiet line above, and
 * beneath it a magnified stretch of years that slides under a fixed vermilion needle and names
 * the stories near the reader. The magnified span widens in deep time, where stories are sparse.
 */
const ERAS = [
  { id: "ancient", label: "Ancient world", from: -3400, to: 499 },
  { id: "medieval", label: "Medieval", from: 500, to: 1499 },
  { id: "early-modern", label: "Early modern", from: 1500, to: 1799 },
  { id: "modern", label: "Modern", from: 1800, to: 2024 },
] as const;

const MIN_YEAR = -3400;
const MAX_YEAR = 2024;
const H = 176;
/** Inset of both rulers, so the fan lands on the ends of the magnified scale. */
const PAD = 12;
const OVER_Y = 48;
const FINE_Y = 138;
const NEEDLE_TOP = 78;
const LABEL_ROWS = [118, 97] as const;
/** Tallest the ridge of polities rises above each rule. */
const RIDGE_H = 26;
const FINE_RIDGE_H = 34;
/** Average advance of a 15px Newsreader italic character, for fitting names without measuring. */
const CHAR_W = 7;

const frac = (y: number) => yearToWarpedSlider(y as Year) / SLIDER_MAX;
const fmt = (y: number) => (y < 0 ? `${-y} BCE` : y === 0 ? "1 CE" : String(y));

let width = $state(800);
let playing = $state(false);
let dragging = $state<null | "fine" | "over">(null);
let hoverSlug = $state<string | null>(null);
let dragFrom = { x: 0, year: 0, moved: false };

/*
 * The shape of history: how many polities the map holds in each year, drawn as a ridge on both
 * rules. Start and end years are kept sorted, so a year's count is two binary searches.
 */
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
const alive = (y: number) => countBelow(starts, y, true) - countBelow(ends, y, false);

/** The whole of history's ridge; depends on the data and the width, never on the year. */
const overRidge = $derived.by(() => {
  if (starts.length === 0) return "";
  const n = Math.max(60, Math.round(inner / 3));
  const counts = Array.from({ length: n }, (_, i) => alive(warpedSliderToYear((i / (n - 1)) * SLIDER_MAX)));
  const peak = Math.max(...counts);
  let d = `M${PAD} ${OVER_Y}`;
  counts.forEach((c, i) => {
    d += `L${(PAD + (i / (n - 1)) * inner).toFixed(1)} ${(OVER_Y - (c / Math.max(1, peak)) * RIDGE_H).toFixed(1)}`;
  });
  return `${d}L${width - PAD} ${OVER_Y}Z`;
});

const currentEra = $derived(eraTileIdForYear(year));
const polityCount = $derived(starts.length === 0 ? null : alive(year));
const eraLabel = $derived(ERAS.find((e) => e.id === currentEra)?.label ?? "");
const sliderPos = $derived(yearToWarpedSlider(year));
const inner = $derived(Math.max(1, width - PAD * 2));
const ox = (f: number) => PAD + f * inner;

/** Years shown on the magnified scale, and the tick rhythm that keeps it legible. */
const fine = $derived.by(() => {
  const span = year < -1000 ? 1200 : year < 500 ? 600 : year < 1450 ? 300 : year < 1800 ? 160 : 90;
  const minor = span >= 1200 ? 50 : span >= 600 ? 25 : span >= 300 ? 10 : span >= 160 ? 5 : 2;
  const major = span >= 1200 ? 200 : span >= 600 ? 100 : span >= 300 ? 50 : span >= 160 ? 25 : 10;
  // Round years are set upright, the rest in italic, as on an engraved rule.
  const round = major >= 100 ? 1000 : 100;
  return { span, minor, major, round, lo: year - span / 2, hi: year + span / 2 };
});
const fx = (y: number) => PAD + ((y - fine.lo) / fine.span) * inner;

/**
 * The same ridge magnified under the needle, sliding with the years. Its relief is scaled to the
 * stretch in view (never less than a third of its highest count), so the rise and fall of states
 * within a century reads as landscape rather than a flat slab.
 */
const fineRidge = $derived.by(() => {
  if (starts.length === 0) return "";
  const n = 140;
  const pts: { x: number; c: number }[] = [];
  for (let i = 0; i < n; i += 1) {
    const y = fine.lo + (i / (n - 1)) * fine.span;
    if (y >= MIN_YEAR && y <= MAX_YEAR) pts.push({ x: fx(y), c: alive(Math.round(y)) });
  }
  if (pts.length < 2) return "";
  const smooth = pts.map((_, i) => {
    const near = pts.slice(Math.max(0, i - 3), i + 4);
    return near.reduce((a, p) => a + p.c, 0) / near.length;
  });
  const hi = Math.max(...smooth);
  const range = Math.max(hi - Math.min(...smooth), hi / 3, 1);
  const floor = hi - range;
  const first = pts[0];
  const last = pts.at(-1);
  if (!first || !last) return "";
  let d = `M${first.x.toFixed(1)} ${FINE_Y}`;
  pts.forEach((p, i) => {
    d += `L${p.x.toFixed(1)} ${(FINE_Y - (((smooth[i] ?? floor) - floor) / range) * FINE_RIDGE_H).toFixed(1)}`;
  });
  return `${d}L${last.x.toFixed(1)} ${FINE_Y}Z`;
});

/** Era names only where they fit; the current era is always named and its neighbours give way. */
const eras = $derived.by(() => {
  const all = ERAS.map((e) => {
    const lo = ox(frac(e.from));
    const hi = ox(frac(e.to));
    return { ...e, lo, hi, x: (lo + hi) / 2, half: e.label.length * 4.4 + 10 };
  });
  const current = all.find((e) => e.id === currentEra);
  return all.map((e) => {
    const clashesCurrent = current && e !== current && Math.abs(e.x - current.x) < e.half + current.half;
    const fits = all.every((o) => o === e || Math.abs(o.x - e.x) >= o.half + e.half);
    return { ...e, show: e === current || (fits && !clashesCurrent) };
  });
});

/** Caliper jaws on the stretch being read: never narrower than a fingertip's worth of rule. */
const jaws = $derived.by(() => {
  let lo = ox(frac(Math.max(MIN_YEAR, fine.lo)));
  let hi = ox(frac(Math.min(MAX_YEAR, fine.hi)));
  if (hi - lo < 10) {
    const mid = (lo + hi) / 2;
    lo = mid - 5;
    hi = mid + 5;
  }
  return { lo, hi };
});

/** The fan: two engraved curves opening from the jaws and landing on the ends of the scale. */
const fan = $derived.by(() => {
  const top = OVER_Y + 6;
  const mid = (top + FINE_Y) / 2;
  const r = width - PAD;
  return {
    left: `M${jaws.lo} ${top}C${jaws.lo} ${mid} ${PAD} ${mid} ${PAD} ${FINE_Y}`,
    right: `M${jaws.hi} ${top}C${jaws.hi} ${mid} ${r} ${mid} ${r} ${FINE_Y}`,
  };
});

/** The year under the needle is written on the scale itself; tick years give way to it and to the ends. */
const reading = $derived(fmt(year));
const ticks = $derived.by(() => {
  const c = width / 2;
  const clear = reading.length * 3.8 + 22;
  const out: { x: number; y: number; major: boolean; round: boolean; named: boolean }[] = [];
  for (let y = Math.ceil(fine.lo / fine.minor) * fine.minor; y <= fine.hi; y += fine.minor) {
    if (y < MIN_YEAR || y > MAX_YEAR) continue;
    const x = fx(y);
    const half = fmt(y).length * 3.8;
    const major = y % fine.major === 0;
    const named = major && Math.abs(x - c) >= clear + half && x - half >= 0 && x + half <= width;
    out.push({ x, y, major, round: y % fine.round === 0, named });
  }
  return out;
});

/**
 * Stories on the magnified scale. The nearest few are named, reading outward from the needle like
 * a book opened at the year: names left of it end at their mark, names right of it start there.
 */
const marks = $derived.by(() => {
  const c = width / 2;
  const narrow = width < 520;
  const maxChars = narrow ? 30 : 46;
  const maxLabels = narrow ? 2 : 5;
  const inView = beacons
    .filter((b) => b.year >= fine.lo && b.year <= fine.hi)
    .map((b) => ({ b, x: fx(b.year), on: b.lenses.includes(lens), active: b.dossierSlug === activeSlug }));
  const placed: { b: StoryBeacon; x: number; row: number; lo: number; hi: number; left: boolean; text: string }[] =
    [];
  const byNearness = [...inView].sort(
    (p, q) => Number(q.active) - Number(p.active) || Math.abs(p.x - c) - Math.abs(q.x - c),
  );
  for (const m of byNearness) {
    if (placed.length >= maxLabels) break;
    // Room on each side of the mark, in characters.
    const roomLeft = Math.floor((m.x - 6 - PAD) / CHAR_W);
    const roomRight = Math.floor((width - PAD - m.x - 6) / CHAR_W);
    const want = Math.min(maxChars, m.b.title.length);
    // A name stays on its own side of the needle, shortened if need be; it crosses only when its
    // own side has no room for even a short name.
    let left = m.x < c - 4;
    if (left && roomLeft < 12 && roomRight > roomLeft) left = false;
    else if (!left && roomRight < 12 && roomLeft > roomRight) left = true;
    else if (!left && roomRight < want && m.x - 6 - want * CHAR_W > c + 8) left = true;
    const room = Math.min(maxChars, left ? roomLeft : roomRight);
    if (room < 10) continue;
    const text = clip(m.b.title, room);
    const w = text.length * CHAR_W;
    const lo = left ? m.x - 6 - w : m.x + 6;
    const hi = lo + w;
    for (let row = 0; row < LABEL_ROWS.length; row += 1) {
      const clash = placed.some((p) => p.row === row && lo < p.hi + 12 && hi > p.lo - 12);
      if (!clash) {
        placed.push({ b: m.b, x: m.x, row, lo, hi, left, text });
        break;
      }
    }
  }
  const reading = placed.find((p) => Math.abs(p.x - c) < width * 0.04)?.b.id ?? null;
  return { inView, labels: placed, reading };
});

/** Shorten a long title at a word, never mid-word, and never leave a dangling "&" or "on". */
function clip(title: string, max: number): string {
  if (title.length <= max) return title;
  const words = title.slice(0, max).split(" ").slice(0, -1);
  while (words.length > 1 && /^(&|and|of|on|in|the|to|a|at|for)$/i.test(words.at(-1) ?? "")) words.pop();
  return `${words.join(" ").replace(/[,:;]$/, "")}…`;
}

function yearFromOverview(clientX: number, rect: DOMRect): Year {
  const f = Math.max(0, Math.min(1, (clientX - rect.left - PAD) / inner));
  return warpedSliderToYear(f * SLIDER_MAX);
}

function onPointerDown(ev: PointerEvent) {
  const target = ev.currentTarget as SVGSVGElement;
  const rect = target.getBoundingClientRect();
  playing = false;
  target.setPointerCapture(ev.pointerId);
  if (ev.clientY - rect.top < NEEDLE_TOP - 6) {
    dragging = "over";
    onInputYear(yearFromOverview(ev.clientX, rect));
  } else {
    dragging = "fine";
    dragFrom = { x: ev.clientX, year, moved: false };
  }
}

function onPointerMove(ev: PointerEvent) {
  if (!dragging) return;
  const rect = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
  if (dragging === "over") {
    onInputYear(yearFromOverview(ev.clientX, rect));
    return;
  }
  if (Math.abs(ev.clientX - dragFrom.x) > 3) dragFrom.moved = true;
  const moved = ((dragFrom.x - ev.clientX) / inner) * fine.span;
  onInputYear(Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, dragFrom.year + moved))) as Year);
}

function onPointerUp(ev: PointerEvent) {
  if (!dragging) return;
  // A tap on the magnified scale brings that year under the needle.
  if (dragging === "fine" && !dragFrom.moved && ev.type === "pointerup") {
    const rect = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
    const at = fine.lo + ((ev.clientX - rect.left - PAD) / inner) * fine.span;
    onInputYear(Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, at))) as Year);
  }
  dragging = null;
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
</script>

<footer class="scrubber">
  <div class="readout">
    <p class="year"><span class="num">{Math.abs(year)}</span><span class="sign">{year < 0 ? "BCE" : "CE"}</span></p>
    <p class="era">{eraLabel}</p>
    {#if polityCount !== null}<p class="polities">{polityCount.toLocaleString("en")} polities on the map</p>{/if}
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
  </div>

  <div class="instrument" bind:clientWidth={width} style:--mark={`var(--lens-${lens})`}>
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
      <!-- The whole of history: the ridge of polities on a fine rule, heavier through the era being read -->
      <defs>
        <clipPath id="tl-jaws"><rect x={jaws.lo} y="0" width={jaws.hi - jaws.lo} height={OVER_Y} /></clipPath>
      </defs>
      {#if overRidge}
        <path d={overRidge} class="ridge" />
        <path d={overRidge} class="ridge read" clip-path="url(#tl-jaws)" />
      {/if}
      <line x1={PAD} x2={width - PAD} y1={OVER_Y} y2={OVER_Y} class="over-line" />
      {#each eras as e (e.id)}
        <line x1={e.lo} x2={e.lo} y1={OVER_Y - 4} y2={OVER_Y + 4} class="era-edge" />
        {#if e.id === currentEra}<line x1={e.lo} x2={e.hi} y1={OVER_Y} y2={OVER_Y} class="era-span" />{/if}
        {#if e.show}
          <text x={e.x} y={OVER_Y - RIDGE_H - 12} text-anchor="middle" class="era-name" class:current={currentEra === e.id}>
            {e.label}
          </text>
        {/if}
      {/each}
      <line x1={width - PAD} x2={width - PAD} y1={OVER_Y - 4} y2={OVER_Y + 4} class="era-edge" />

      <!-- Caliper jaws on the stretch being read, and the fan that opens it out below -->
      <path d={fan.left} class="fan-line" />
      <path d={fan.right} class="fan-line" />
      <path d={`M${jaws.lo} ${OVER_Y - 6}V${OVER_Y + 6}M${jaws.hi} ${OVER_Y - 6}V${OVER_Y + 6}`} class="jaw" />
      <line x1={jaws.lo} x2={jaws.hi} y1={OVER_Y} y2={OVER_Y} class="jaw-bar" />

      <!-- The magnified scale -->
      {#if fineRidge}<path d={fineRidge} class="ridge fine" />{/if}
      <line x1={PAD} x2={width - PAD} y1={FINE_Y} y2={FINE_Y} class="fine-line" />
      {#each ticks as t (t.y)}
        <line x1={t.x} x2={t.x} y1={FINE_Y} y2={FINE_Y + (t.major ? 8 : 4)} class="tick" class:major={t.major} />
        {#if t.named}
          <text x={t.x} y={FINE_Y + 25} text-anchor="middle" class="tick-label" class:round={t.round}>{fmt(t.y)}</text>
        {/if}
      {/each}

      <!-- Names, with hairline leaders down to their marks -->
      {#each marks.labels as l (l.b.id)}
        {@const ly = LABEL_ROWS[l.row] ?? LABEL_ROWS[0]}
        <line x1={l.x} x2={l.x} y1={ly - 4} y2={FINE_Y - 6} class="leader" />
        <text
          x={l.left ? l.x - 6 : l.x + 6}
          y={ly}
          text-anchor={l.left ? "end" : "start"}
          class="story-label"
          class:reading={marks.reading === l.b.id}
          class:hot={hoverSlug === l.b.dossierSlug || l.b.dossierSlug === activeSlug}
          role="link"
          tabindex="-1"
          onpointerdown={(e) => e.stopPropagation()}
          onclick={() => onSelectBeacon(l.b)}
          onkeydown={(e) => e.key === "Enter" && onSelectBeacon(l.b)}
          onpointerenter={() => (hoverSlug = l.b.dossierSlug)}
          onpointerleave={() => (hoverSlug = null)}
        >
          {l.text}
        </text>
      {/each}

      <!-- The needle stays put; the years slide beneath it -->
      <line x1={width / 2} x2={width / 2} y1={NEEDLE_TOP} y2={FINE_Y + 11} class="needle" />
      <path d={`M${width / 2} ${NEEDLE_TOP - 10}l5 5-5 5-5-5z`} class="needle-head" />
      <text x={width / 2} y={FINE_Y + 25} text-anchor="middle" class="tick-label needle-year">{reading}</text>

      {#each marks.inView as m (m.b.id)}
        <g
          class="mark"
          class:on={m.on}
          class:active={m.active}
          class:hot={hoverSlug === m.b.dossierSlug}
          role="presentation"
          onpointerdown={(e) => e.stopPropagation()}
          onclick={() => onSelectBeacon(m.b)}
          onpointerenter={() => (hoverSlug = m.b.dossierSlug)}
          onpointerleave={() => (hoverSlug = null)}
        >
          <title>{formatYear(m.b.year)}: {m.b.title}</title>
          <rect x={m.x - 8} y={FINE_Y - 14} width="16" height="28" class="hit" />
          {#if m.on || m.active}
            <path d={`M${m.x} ${FINE_Y - 5.5}l5.5 5.5-5.5 5.5-5.5-5.5z`} />
          {:else}
            <path d={`M${m.x} ${FINE_Y - 3.5}l3.5 3.5-3.5 3.5-3.5-3.5z`} />
          {/if}
        </g>
      {/each}
    </svg>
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
    display: flex;
    gap: 28px;
    padding: 12px 24px 6px 32px;
    border-top: 1px solid var(--line-strong);
    background: var(--paper);
  }
  .readout {
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    width: 196px;
    padding: 0 24px 4px 0;
    border-right: 1px solid var(--line);
  }
  .readout p {
    margin: 0;
  }
  .year {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-family: var(--serif);
    line-height: 1;
  }
  .num {
    font-size: 56px;
    font-weight: 330;
    letter-spacing: -0.035em;
    font-variant-numeric: lining-nums tabular-nums;
  }
  .sign {
    font-style: italic;
    font-size: 20px;
    color: var(--muted);
    letter-spacing: 0.02em;
  }
  .readout .era {
    margin-top: 8px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    line-height: 1.3;
    color: var(--ink-2);
  }
  .readout .polities {
    margin-top: 4px;
    font-size: 13px;
    font-weight: 500;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .play {
    margin-top: 6px;
    align-self: flex-start;
  }
  .play .gz-medal,
  .play[aria-pressed="true"] .gz-medal {
    color: var(--rubric);
  }
  .instrument {
    position: relative;
    flex: 1;
    min-width: 0;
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
  .era-name {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    fill: var(--muted);
    transition: fill 200ms ease;
  }
  .era-name.current {
    fill: var(--ink);
  }
  /* The ridge is engraved: a firm horizon over the palest tint of ink. */
  .ridge {
    fill: var(--ink);
    fill-opacity: 0.06;
    stroke: var(--ink);
    stroke-opacity: 0.55;
    stroke-width: 1;
    stroke-linejoin: round;
  }
  .ridge.read {
    fill-opacity: 0.16;
    stroke-opacity: 1;
  }
  .ridge.fine {
    fill-opacity: 0.045;
    stroke-opacity: 0.4;
  }
  .over-line {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.45;
  }
  .era-span {
    stroke: var(--ink);
    stroke-width: 1.5;
  }
  .era-edge {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.55;
  }
  .jaw {
    fill: none;
    stroke: var(--rubric);
    stroke-width: 1.75;
    stroke-linecap: round;
  }
  .jaw-bar {
    stroke: var(--rubric);
    stroke-width: 2.5;
  }
  .fan-line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.32;
  }
  .fine-line {
    stroke: var(--ink);
    stroke-width: 1;
  }
  .tick {
    stroke: var(--ink);
    stroke-width: 0.75;
    opacity: 0.5;
  }
  .tick.major {
    stroke-width: 1;
    opacity: 1;
  }
  .tick-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    fill: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .tick-label.round {
    font-style: normal;
    fill: var(--ink);
  }
  .tick-label.needle-year {
    font-style: normal;
    font-weight: 500;
    fill: var(--rubric);
  }
  .leader {
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.3;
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
  .story-label.reading {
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
    stroke: var(--muted);
    stroke-width: 1;
    transition: fill 160ms ease;
  }
  .mark.on path {
    fill: var(--mark);
    stroke: var(--paper);
  }
  .mark.active path,
  .mark.hot path {
    fill: var(--rubric);
    stroke: var(--paper);
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 1.5;
  }
  .needle-head {
    fill: var(--rubric);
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
  .instrument:has(input:focus-visible) .jaw-bar {
    stroke-width: 4;
  }
  @media (max-width: 860px) {
    .scrubber {
      flex-direction: column;
      gap: 0;
      padding: 6px 12px 2px 16px;
    }
    .readout {
      width: auto;
      flex-direction: row;
      align-items: baseline;
      gap: 12px;
      padding: 0;
      border-right: 0;
    }
    .num {
      font-size: 36px;
    }
    .sign {
      font-size: 17px;
    }
    .readout .era {
      margin-top: 0;
    }
    .play {
      align-self: center;
      justify-content: center;
      min-width: 44px;
      margin: 0 0 0 auto;
    }
    .play-word,
    .era-name,
    .readout .polities {
      display: none;
    }
  }
</style>
