<script lang="ts">
import {
  type MapLens,
  SLIDER_MAX,
  type StoryBeacon,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import { AGES, ageFor, binMax, FIRST_YEAR, LAST_YEAR, windowAround, yearLabel } from "#lib/time-bar.ts";

/**
 * The Daylight time bar (BUILD_PLAN §13.7). A bar for each year (or each few years, in deep time)
 * around the year being read, its height how much the atlas holds then; stories stand on it as a
 * dot and a stem with their names; the year read is the vermilion bar, and the window slides with
 * it, so it stays in the middle. Under it, the overview strip holds the whole of history, on the
 * same warped scale the atlas has always used (recent centuries wider, where the stories are).
 */
interface Props {
  year: Year;
  lens: MapLens;
  beacons: StoryBeacon[];
  activeSlug: string | null;
  /** Realms standing in the year read, once the index has loaded. */
  realms: number | null;
  /** Entries alive in each year of history (index 0 is FIRST_YEAR), from `coverage()`. */
  density: Int32Array;
  onInputYear: (year: Year) => void;
  onCommitYear: (year: Year) => void;
  onSelectBeacon: (beacon: StoryBeacon) => void;
}

const { year, lens, beacons, activeSlug, realms, density, onInputYear, onCommitYear, onSelectBeacon }: Props =
  $props();

/** Average advance of an italic Newsreader character at the name size, for laying names out. */
const NAME_CHAR = 6.7;
const STRIP_COLS = 240;

let width = $state(1100);
let playing = $state(false);
let drag: { x: number; year: number; moved: boolean; strip: boolean } | null = null;

const clampYear = (y: number): Year => {
  const r = Math.round(Math.max(FIRST_YEAR, Math.min(LAST_YEAR, y)));
  return (r === 0 ? 1 : r) as Year;
};

const phone = $derived(width < 560); // a 600px window leaves the box 560px wide
/** Vertical layout in px; a phone drops the story names and tightens everything. */
const L = $derived(
  phone
    ? { base: 54, tall: 24, cur: 30, nums: 60, strip: 84, stripH: 12, rows: [] as number[] }
    : { base: 108, tall: 40, cur: 48, nums: 117, strip: 140, stripH: 16, rows: [30, 52] },
);

const win = $derived(windowAround(year, width));
const span = $derived(win.to - win.from);
const bins = $derived(Math.max(12, Math.round(width / 10)));
const step = $derived(Math.max(1, Math.round(span / bins)));
const ppy = $derived(width / span);
const X = (y: number) => (y - win.from + 0.5) * ppy;
const binOf = (y: number) => Math.floor((y - win.from) / step);

const age = $derived(ageFor(year));
const caption = $derived(
  `${yearLabel(win.from)}–${yearLabel(win.to)}${realms === null ? "" : ` · ${realms.toLocaleString("en")} realms`}`,
);
const ageName = $derived(age.name.replace(/ age$/, " world"));

const inWindow = $derived.by(() => {
  const seen = new Set<string>();
  const out: StoryBeacon[] = [];
  for (const b of beacons) {
    const key = b.dossierSlug ?? b.id;
    if (b.year < win.from || b.year >= win.to || seen.has(key)) continue;
    seen.add(key);
    out.push(b);
  }
  return out;
});

/** The bars: grey, darker where a story stands, ink beside the year read; the year read is drawn apart. */
const bars = $derived.by(() => {
  const heights = binMax(density, win.from, win.to, step);
  // Long spans make the counts a high, slow swell; measuring from the window's own floor shows
  // where the record thickens instead of a row of near-equal bars.
  const floor = Math.min(...heights);
  const range = Math.max(1, Math.max(...heights) - floor);
  const storyBins = new Set(inWindow.map((b) => binOf(b.year)));
  const cur = binOf(year);
  return heights.map((h, i) => ({
    x: X(win.from + i * step + (step - 1) / 2),
    h: h === 0 ? 3 : 6 + Math.round(((h - floor) / range) * (L.tall - 6)),
    tone: i === cur ? "cur" : Math.abs(i - cur) <= 2 ? "near" : storyBins.has(i) ? "story" : "",
  }));
});

/** Numbered ticks under the baseline: the roundest step that leaves room for a numeral. */
const ticks = $derived.by(() => {
  const s = [10, 20, 25, 50, 100, 200, 250, 500, 1000].find((v) => v * ppy >= (phone ? 64 : 86)) ?? 1000;
  const out: { y: number; x: number }[] = [];
  for (let y = Math.ceil(win.from / s) * s; y < win.to; y += s) out.push({ y, x: X(y) });
  return out;
});

/** The year's own story, named above its bar: the open one if it is here, else one of this year. */
const here = $derived(
  inWindow.find((b) => b.dossierSlug === activeSlug && binOf(b.year) === binOf(year)) ??
    inWindow.find((b) => b.year === year) ??
    null,
);
const headX = $derived.by(() => {
  const w = 52 + (here ? here.title.length * NAME_CHAR + 8 : 0);
  return Math.max(w / 2, Math.min(width - w / 2, X(year)));
});

/** Story names, nearest first, in two rows, never over each other or the edges. */
const names = $derived.by(() => {
  const cx = X(year);
  const taken: { row: number; lo: number; hi: number }[] = [{ row: 1, lo: cx - 8, hi: cx + 8 }];
  const order = [...inWindow].sort(
    (p, q) =>
      Number(q.dossierSlug === activeSlug) - Number(p.dossierSlug === activeSlug) ||
      Math.abs(p.year - year) - Math.abs(q.year - year),
  );
  const out: { b: StoryBeacon; x: number; row: number; left: boolean }[] = [];
  for (const b of order) {
    if (here && b === here) continue;
    if (out.length >= Math.floor(width / 150)) break;
    const x = X(b.year);
    const w = b.title.length * NAME_CHAR + 10;
    for (const [row, left] of [
      [0, false],
      [0, true],
      [1, false],
      [1, true],
    ] as const) {
      if (row >= L.rows.length) continue;
      const lo = left ? x - w : x - 3;
      const hi = left ? x + 3 : x + w;
      if (lo < 0 || hi > width) continue;
      if (taken.some((t) => t.row === row && lo < t.hi + 12 && hi > t.lo - 12)) continue;
      // An upper name's stem falls through the row below, so it needs clear air there too.
      if (row === 0 && taken.some((t) => t.row === 1 && x > t.lo - 6 && x < t.hi + 6)) continue;
      taken.push({ row, lo, hi });
      if (row === 0) taken.push({ row: 1, lo: x + 6, hi: x - 6 });
      out.push({ b, x, row, left });
      break;
    }
  }
  return out;
});

/** The overview strip's silhouette: the greatest count in each column of the warped scale. */
const strip = $derived.by(() => {
  const cols: number[] = [];
  for (let i = 0; i < STRIP_COLS; i += 1) {
    const a = warpedSliderToYear((i / STRIP_COLS) * SLIDER_MAX);
    const b = warpedSliderToYear(((i + 1) / STRIP_COLS) * SLIDER_MAX);
    cols.push(binMax(density, a, Math.max(a + 1, b), Math.max(1, b - a))[0] ?? 0);
  }
  const peak = Math.max(1, ...cols.map((c) => Math.sqrt(c)));
  let d = `M0 16`;
  cols.forEach((c, i) => {
    const y = 15 - (Math.sqrt(c) / peak) * 13;
    d += ` L${(i / STRIP_COLS) * 1000} ${y.toFixed(1)} L${((i + 1) / STRIP_COLS) * 1000} ${y.toFixed(1)}`;
  });
  return `${d} L1000 16 Z`;
});
const pos = (y: number) => (yearToWarpedSlider(clampYear(y)) / SLIDER_MAX) * 100;
const stripLabels = $derived(
  AGES.slice(0, 2).map((a) => ({ text: a.short, at: (pos(a.from) + pos(a.to)) / 2 })),
);

function travel(y: number) {
  playing = false;
  const to = clampYear(y);
  onInputYear(to);
  onCommitYear(to);
}

/** The nearest story before or after the year read (the ‹ and › buttons). */
function storyStep(dir: -1 | 1) {
  let best: number | null = null;
  for (const b of beacons) {
    if (dir < 0 ? b.year < year && (best === null || b.year > best) : b.year > year && (best === null || b.year < best))
      best = b.year;
  }
  if (best !== null) travel(best);
}

function onPointerDown(ev: PointerEvent, strip: boolean) {
  playing = false;
  (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
  drag = { x: ev.clientX, year, moved: false, strip };
  if (strip) stripTo(ev);
}

function stripTo(ev: PointerEvent) {
  const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
  onInputYear(warpedSliderToYear(((ev.clientX - r.left) / r.width) * SLIDER_MAX));
}

function onPointerMove(ev: PointerEvent) {
  if (!drag) return;
  if (Math.abs(ev.clientX - drag.x) > 3) drag.moved = true;
  // The strip travels to where the pointer is; the bars slide under it like a ruler.
  if (drag.strip) stripTo(ev);
  else if (drag.moved) onInputYear(clampYear(drag.year + (drag.x - ev.clientX) / ppy));
}

function onPointerUp(ev: PointerEvent) {
  if (!drag) return;
  if (!drag.strip && !drag.moved && ev.type === "pointerup") {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    onInputYear(clampYear(win.from + (ev.clientX - r.left) / ppy - 0.5));
  }
  drag = null;
  onCommitYear(year);
}

function onKey(ev: KeyboardEvent) {
  const big = Math.max(10, step * 10);
  const moves: Record<string, number> = {
    ArrowLeft: ev.shiftKey ? -big : -step,
    ArrowDown: ev.shiftKey ? -big : -step,
    ArrowRight: ev.shiftKey ? big : step,
    ArrowUp: ev.shiftKey ? big : step,
    PageDown: -span / 2,
    PageUp: span / 2,
  };
  if (ev.key === "Home") travel(FIRST_YEAR);
  else if (ev.key === "End") travel(LAST_YEAR);
  else if (ev.key in moves) onInputYear(clampYear(year + (moves[ev.key] ?? 0)));
  else return;
  ev.preventDefault();
}

$effect(() => {
  if (!playing) return;
  const id = setInterval(() => {
    const next = yearToWarpedSlider(year) + 3;
    if (next >= SLIDER_MAX) {
      playing = false;
      onCommitYear(LAST_YEAR as Year);
      return;
    }
    onInputYear(warpedSliderToYear(next));
  }, 160);
  return () => clearInterval(id);
});

function togglePlay() {
  if (playing) {
    playing = false;
    onCommitYear(year);
    return;
  }
  if (year >= LAST_YEAR) onInputYear(FIRST_YEAR as Year);
  playing = true;
}
</script>

<footer class="time-bar" style:--mark={`var(--lens-${lens})`}>
  <div class="controls">
    <div class="buttons">
      <button type="button" class="round" aria-label="Earlier story" title="Earlier story" onclick={() => storyStep(-1)}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M8.5 3 4.5 7l4 4" /></svg>
      </button>
      <button
        type="button"
        class="round play"
        aria-pressed={playing}
        aria-label={playing ? "Pause" : "Play through time"}
        title={playing ? "Pause" : "Play through time"}
        onclick={togglePlay}
      >
        {#if playing}
          <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1.5h3v11H2zM7 1.5h3v11H7z" /></svg>
        {:else}
          <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1.5 11 7 2 12.5z" /></svg>
        {/if}
      </button>
      <button type="button" class="round" aria-label="Later story" title="Later story" onclick={() => storyStep(1)}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m5.5 3 4 4-4 4" /></svg>
      </button>
    </div>
    <div class="caption">
      <p class="age">{ageName}</p>
      <p class="label span">{caption}</p>
    </div>
  </div>

  <div class="bars-box" bind:clientWidth={width}>
    <!-- The bars are one slider: drag them like a ruler, tap a year, or use the arrow keys. -->
    <div
      class="bars"
      role="slider"
      tabindex="0"
      aria-label="Year"
      aria-valuemin={FIRST_YEAR}
      aria-valuemax={LAST_YEAR}
      aria-valuenow={year}
      aria-valuetext={here ? `${yearLabel(year)}, ${here.title}` : yearLabel(year)}
      style:height={`${L.nums + 20}px`}
      onpointerdown={(e) => onPointerDown(e, false)}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      onkeydown={onKey}
      onkeyup={(e) => e.key.startsWith("Arrow") || e.key.startsWith("Page") ? onCommitYear(year) : undefined}
    >
      <i class="band" style:left={`${X(year - 2.5 * step)}px`} style:width={`${5 * step * ppy}px`} style:top={`${L.base - L.tall - 38}px`} style:height={`${L.tall + 38}px`}></i>
      {#each bars as b, i (i)}
        {#if b.tone !== "cur"}
          <i class={`bar ${b.tone}`} style:left={`${b.x}px`} style:top={`${L.base - b.h}px`} style:height={`${b.h}px`}></i>
        {/if}
      {/each}
      <i class="bar cur" style:left={`${X(year)}px`} style:top={`${L.base - L.cur}px`} style:height={`${L.cur}px`}></i>
      <i class="baseline" style:top={`${L.base}px`}></i>
      {#each ticks as t (t.y)}
        <i class="tick" style:left={`${t.x}px`} style:top={`${L.base}px`}></i>
        <span class="num" style:left={`${t.x}px`} style:top={`${L.nums}px`}>{yearLabel(t.y)}</span>
      {/each}
      <svg class="caret" width="12" height="8" viewBox="0 0 12 8" style:left={`${X(year)}px`} style:top={`${L.base + 2}px`} aria-hidden="true"><path d="M6 0 12 8H0z" /></svg>
    </div>

    {#each names as n (n.b.id)}
      {@const top = L.rows[n.row] ?? 0}
      <i class="dot" class:on={n.b.lenses.includes(lens)} style:left={`${n.x}px`} style:top={`${top + 7}px`}></i>
      <i class="stem" style:left={`${n.x}px`} style:top={`${top + 13}px`} style:height={`${L.base - L.tall + 1 - (top + 13)}px`}></i>
      <button
        type="button"
        class="name"
        class:left={n.left}
        style:left={`${n.x}px`}
        style:top={`${top}px`}
        onclick={() => onSelectBeacon(n.b)}
      >{n.b.title}</button>
    {/each}

    <div class="head" style:left={`${headX}px`} aria-hidden="true">
      <span class="head-year">{yearLabel(year)}</span>
      {#if here}<span class="head-title">{here.title}</span>{/if}
    </div>

    <!-- All of history, the window in view outlined: press or drag to travel. -->
    <div
      class="strip"
      style:top={`${L.strip}px`}
      style:height={`${L.stripH}px`}
      role="presentation"
      onpointerdown={(e) => onPointerDown(e, true)}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
    >
      <svg viewBox="0 0 1000 16" preserveAspectRatio="none" aria-hidden="true"><path d={strip} /></svg>
      <i class="window" style:left={`${pos(win.from)}%`} style:width={`${Math.max(0.8, pos(win.to) - pos(win.from))}%`}></i>
      {#if !phone}
        <span class="label end" style:left="2px">{yearLabel(FIRST_YEAR)}</span>
        {#each stripLabels as s (s.text)}<span class="label mid" style:left={`${s.at}%`}>{s.text}</span>{/each}
      {/if}
      {#if pos(win.to) < 93}<span class="label end" style:right="2px">{LAST_YEAR}</span>{/if}
    </div>
  </div>
</footer>

<style>
  .time-bar {
    display: grid;
    grid-template-columns: 196px minmax(0, 1fr);
    column-gap: var(--s-8);
    align-items: center;
    height: 180px;
    padding: 0 var(--s-8);
    border-top: 1px solid var(--line);
    background: var(--paper);
    color: var(--ink);
    user-select: none;
  }
  .controls {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .buttons {
    display: flex;
    gap: var(--s-2);
  }
  .round {
    display: grid;
    place-items: center;
    width: var(--touch);
    height: var(--touch);
    padding: 0;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: var(--paper);
    color: var(--ink);
    cursor: pointer;
    transition: border-color var(--t-quick) var(--ease);
  }
  .round:hover {
    border-color: var(--ink);
  }
  .round svg path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
  }
  /* Play is the same quiet ring as its neighbours (no filled button); only its glyph is solid. */
  .round.play svg path {
    fill: currentColor;
    stroke: none;
  }
  .caption p {
    margin: 0;
  }
  .age {
    font-family: var(--serif);
    font-size: var(--fs-item);
    white-space: nowrap;
    letter-spacing: -0.01em;
    line-height: 1.1;
  }
  .label {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  .span {
    margin-top: 6px;
  }

  /* Heights in CSS, not from the measured width, so the dock is its final height on first paint. */
  .bars-box {
    position: relative;
    height: 158px;
  }
  .bars {
    position: absolute;
    inset: 0 0 auto;
    cursor: grab;
    touch-action: pan-y;
  }
  .bars:active {
    cursor: grabbing;
  }
  .bars i,
  .bars span,
  .bars svg,
  .bars-box > i,
  .bars-box > button,
  .head {
    position: absolute;
  }
  .band {
    background: var(--select);
    border-radius: 3px;
  }
  .bar {
    width: 2px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--bar);
  }
  .bar.story {
    background: var(--map-label);
  }
  .bar.near {
    background: var(--ink);
  }
  .bar.cur {
    width: 3px;
    margin-left: -1.5px;
    background: var(--rubric);
  }
  .baseline {
    left: 0;
    right: 0;
    height: 1px;
    background: var(--ink);
  }
  .tick {
    width: 1px;
    height: 6px;
    background: var(--ink);
  }
  .num {
    transform: translateX(-50%);
    font-family: var(--serif);
    font-size: var(--fs-ui);
    font-variant-numeric: lining-nums;
    color: var(--muted);
    white-space: nowrap;
  }
  .caret {
    margin-left: -6px;
    fill: var(--rubric);
  }
  .dot {
    width: 5px;
    height: 5px;
    margin-left: -2.5px;
    border-radius: 50%;
    background: var(--map-label);
  }
  .dot.on {
    width: 7px;
    height: 7px;
    margin: -1px 0 0 -3.5px;
    background: var(--mark);
  }
  .stem {
    width: 1px;
    background: var(--line-strong);
  }
  .name {
    padding: 0;
    border: 0;
    background: none;
    transform: translateX(8px);
    font-family: var(--serif);
    font-size: var(--fs-ui);
    font-style: italic;
    line-height: 1.1;
    color: var(--map-label);
    white-space: nowrap;
    cursor: pointer;
  }
  .name.left {
    transform: translateX(calc(-100% - 8px));
  }
  .name:hover {
    color: var(--rubric-ink);
  }
  .head {
    top: 0;
    display: flex;
    align-items: baseline;
    gap: var(--s-2);
    transform: translateX(-50%);
    white-space: nowrap;
    pointer-events: none;
  }
  .head-year {
    font-family: var(--serif);
    font-size: var(--fs-heading);
    letter-spacing: -0.02em;
    line-height: 1;
    color: var(--rubric-ink);
  }
  .head-title {
    font-family: var(--serif);
    font-size: var(--fs-ui);
    font-style: italic;
  }
  .strip {
    position: absolute;
    left: 0;
    right: 0;
    cursor: pointer;
    touch-action: none;
  }
  .strip svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .strip path {
    fill: var(--line-strong);
  }
  /* The years in view: a vermilion wash over the strip with a rule beneath, not a box. */
  .window {
    position: absolute;
    top: 0;
    bottom: -2px;
    border-bottom: 2px solid var(--rubric);
    background: color-mix(in srgb, var(--rubric) 16%, transparent);
    pointer-events: none;
  }
  .strip .label {
    position: absolute;
    top: 2px;
    font-size: var(--fs-micro);
    line-height: 1.2;
    color: var(--muted);
    text-shadow:
      0 0 3px var(--paper),
      0 0 3px var(--paper);
    pointer-events: none;
  }
  .strip .mid {
    transform: translateX(-50%);
  }

  /* The same 560px the script uses to switch to the phone layout inside the box. */
  @media (max-width: 599px), (max-width: 860px) and (max-height: 500px) and (orientation: landscape) {
    .bars-box {
      height: 98px;
    }
  }
  @media (max-width: 760px), (max-width: 860px) and (max-height: 500px) and (orientation: landscape) {
    .time-bar {
      grid-template-columns: minmax(0, 1fr);
      row-gap: var(--s-2);
      height: auto;
      padding: 0 var(--s-5) var(--s-2);
    }
    .controls {
      flex-direction: row-reverse;
      justify-content: space-between;
      align-items: center;
    }
    .round {
      width: 40px;
      height: 40px;
    }
    .buttons {
      gap: 6px;
    }
    .age {
      font-size: var(--fs-ui);
    }
    .span {
      margin-top: 2px;
    }
  }
</style>
