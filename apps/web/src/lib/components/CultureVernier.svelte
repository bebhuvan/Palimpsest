<script lang="ts">
import {
  addYears,
  type CultureDensity,
  type CultureDensityBin,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  SLIDER_MAX,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";

interface Props {
  year: Year;
  windowYears: number;
  density: CultureDensity | null;
  onChangeYear: (year: Year) => void;
  onChangeWindow: (windowYears: number) => void;
}

const { year, windowYears, density, onChangeYear, onChangeWindow }: Props = $props();

const WINDOW_OPTIONS = [0, 2, 10, 25, 50] as const;
const AXIS_MARKS: readonly Year[] = [-3400, -500, 500, 1400, 1800, 2024];

let jumpInput = $state("");
let hoveredBin = $state<CultureDensityBin | null>(null);


function clampToValidYear(raw: number): Year {
  const rounded = Math.round(Math.max(HISTORY_START, Math.min(HISTORY_END, raw)));
  return (rounded === 0 ? 1 : rounded) as Year;
}

function parseJumpYear(raw: string): Year | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const bceMatch = trimmed.match(/^(-?\d+)\s*(bce|bc)$/i);
  if (bceMatch?.[1]) {
    const num = Math.abs(Number.parseInt(bceMatch[1], 10));
    if (!Number.isFinite(num) || num === 0) return null;
    return clampToValidYear(-num);
  }
  const ceMatch = trimmed.match(/^(-?\d+)\s*(ce|ad)?$/i);
  if (ceMatch?.[1]) {
    const num = Number.parseInt(ceMatch[1], 10);
    if (!Number.isFinite(num)) return null;
    return clampToValidYear(num === 0 ? 1 : num);
  }
  return null;
}

function submitJump(ev: SubmitEvent) {
  ev.preventDefault();
  const parsed = parseJumpYear(jumpInput);
  jumpInput = "";
  if (parsed !== null) onChangeYear(parsed);
}

/* Prev and next turn to the nearest years that have a written overview, the almanac's
   "editions"; with none on that side they fall back to a single year. */
const prevYear = $derived.by((): Year | null => {
  const earlier = (density?.zeitgeistYears ?? []).filter((y) => y < year);
  if (earlier.length > 0) return earlier[earlier.length - 1] ?? null;
  return year > HISTORY_START ? addYears(year, -1) : null;
});
const nextYear = $derived.by((): Year | null => {
  const later = (density?.zeitgeistYears ?? []).find((y) => y > year);
  if (later !== undefined) return later;
  return year < HISTORY_END ? addYears(year, 1) : null;
});

const windowChoices = $derived(
  (WINDOW_OPTIONS as readonly number[]).includes(windowYears)
    ? WINDOW_OPTIONS
    : [...WINDOW_OPTIONS, windowYears].sort((x, y) => x - y),
);
const prevIsEssay = $derived(prevYear !== null && (density?.zeitgeistYears ?? []).includes(prevYear));
const nextIsEssay = $derived(nextYear !== null && (density?.zeitgeistYears ?? []).includes(nextYear));

const chartBins = $derived.by(() => {
  const bins = density?.bins ?? [];
  let max = 1;
  for (const b of bins) if (b.count > max) max = b.count;
  const sqrtMax = Math.sqrt(max);
  return bins.map((bin) => {
    const x0 = yearToWarpedSlider(bin.from);
    const x1 = yearToWarpedSlider(bin.to);
    const w = Math.max(2, x1 - x0 - 0.8);
    const h = bin.count === 0 ? 0 : Math.max(2, (Math.sqrt(bin.count) / sqrtMax) * 30);
    const active = bin.to >= year - windowYears && bin.from <= year + windowYears;
    return { bin, x: x0, w, h, active };
  });
});

const needleX = $derived(yearToWarpedSlider(year));

const zeitgeistTicks = $derived(
  (density?.zeitgeistYears ?? []).map((zy) => ({ year: zy, x: yearToWarpedSlider(zy) })),
);

function handleHistogramClick(ev: MouseEvent) {
  const svg = ev.currentTarget as SVGSVGElement;
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0) return;
  const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
  onChangeYear(warpedSliderToYear(ratio * SLIDER_MAX));
}

function handleHistogramKeydown(ev: KeyboardEvent) {
  if (ev.key === "ArrowLeft") {
    ev.preventDefault();
    onChangeYear(addYears(year, ev.shiftKey ? -25 : -1));
  } else if (ev.key === "ArrowRight") {
    ev.preventDefault();
    onChangeYear(addYears(year, ev.shiftKey ? 25 : 1));
  }
}
</script>

<section class="vernier" aria-label="Choose a year">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <svg
    class="hist-svg"
    viewBox={`0 0 ${SLIDER_MAX} 40`}
    preserveAspectRatio="none"
    role="slider"
    tabindex="0"
    aria-label="Year, on a scale of how many works survive from each period"
    aria-valuemin={HISTORY_START}
    aria-valuemax={HISTORY_END}
    aria-valuenow={year}
    aria-valuetext={formatYear(year)}
    onclick={handleHistogramClick}
    onkeydown={handleHistogramKeydown}
    onmouseleave={() => (hoveredBin = null)}
  >
    <line x1="0" x2={SLIDER_MAX} y1="34" y2="34" class="baseline" />
    {#each chartBins as item (item.bin.from)}
      <rect
        x={item.x}
        y={34 - item.h}
        width={item.w}
        height={item.h}
        class="bin-bar"
        class:active={item.active}
        role="presentation"
        onmouseenter={() => (hoveredBin = item.bin)}
      >
        <title>{formatYearSpan(item.bin.from, item.bin.to)}: {item.bin.count} works</title>
      </rect>
    {/each}
    {#each zeitgeistTicks as tick (tick.year)}
      <line x1={tick.x} x2={tick.x} y1="36" y2="40" class="essay-tick">
        <title>Written overview: {formatYear(tick.year)}</title>
      </line>
    {/each}
    <line x1={needleX} x2={needleX} y1="0" y2="36" class="needle" />
  </svg>

  <div class="hist-axis" aria-hidden="true">
    {#each AXIS_MARKS as mark (mark)}
      <span style:left={`${(yearToWarpedSlider(mark) / SLIDER_MAX) * 100}%`}>{formatYear(mark)}</span>
    {/each}
  </div>

  <p class="hist-status gz-meta" aria-live="polite">
    {#if hoveredBin}
      {formatYearSpan(hoveredBin.from, hoveredBin.to)}: {hoveredBin.count.toLocaleString("en")}
      {hoveredBin.count === 1 ? "work" : "works"}
    {:else}
      Touch the scale to turn the year; the short marks under the bars are years with a written overview.
    {/if}
  </p>

  <!-- The scale's two ends: the nearest years with a written overview, like an atlas page's
       running arrows. -->
  <nav class="turn" aria-label="Year and range">
    {#if prevYear !== null}
      {@const p = prevYear}
      <button type="button" class="turn-btn prev" onclick={() => onChangeYear(p)}>
        <span class="arrow" aria-hidden="true">←</span>
        <span class="turn-text">
          <span class="gz-label">{prevIsEssay ? "Earlier overview" : "Year before"}</span>
          <span class="turn-year">{formatYear(p)}</span>
        </span>
      </button>
    {/if}
    <!-- The two choices read as a sentence, each one an underlined word to change. -->
    <div class="gather">
      <label class="window">
        Works dated
        <select
          value={String(windowYears)}
          onchange={(ev) => onChangeWindow(Number(ev.currentTarget.value))}
        >
          {#each windowChoices as opt (opt)}
            <option value={String(opt)}>{opt === 0 ? `in ${formatYear(year)} itself` : `within ${opt} years of ${formatYear(year)}`}</option>
          {/each}
        </select>
      </label>
      <span class="sep" aria-hidden="true">·</span>
      <form class="jump" onsubmit={submitJump}>
        <label for="culture-year-jump">Turn to</label>
        <input
          id="culture-year-jump"
          type="text"
          bind:value={jumpInput}
          placeholder="another year"
          title="A year such as 1605 or 44 BCE; press Enter"
          enterkeyhint="go"
        />
      </form>
    </div>
    {#if nextYear !== null}
      {@const n = nextYear}
      <button type="button" class="turn-btn next" onclick={() => onChangeYear(n)}>
        <span class="turn-text">
          <span class="gz-label">{nextIsEssay ? "Later overview" : "Year after"}</span>
          <span class="turn-year">{formatYear(n)}</span>
        </span>
        <span class="arrow" aria-hidden="true">→</span>
      </button>
    {/if}
  </nav>


</section>

<style>
  .vernier {
    margin: 0 0 8px;
  }
  .hist-svg {
    display: block;
    width: 100%;
    height: 44px;
    cursor: crosshair;
    overflow: visible;
  }
  .baseline {
    stroke: var(--line-strong);
    stroke-width: 1;
  }
  .bin-bar {
    fill: var(--ink-2);
    opacity: 0.3;
    transition: opacity 120ms ease;
  }
  .bin-bar:hover {
    opacity: 0.8;
  }
  .bin-bar.active {
    fill: var(--rubric);
    opacity: 0.85;
  }
  .essay-tick {
    stroke: var(--lapis);
    stroke-width: 1.4;
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 1.6;
  }
  .hist-axis {
    position: relative;
    height: 18px;
    margin-top: 4px;
  }
  .hist-axis span {
    position: absolute;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-style: italic;
    font-variant-numeric: oldstyle-nums;
    font-size: var(--fs-data);
    color: var(--muted);
    white-space: nowrap;
  }
  .hist-axis span:first-child {
    transform: none;
  }
  .hist-axis span:last-child {
    transform: translateX(-100%);
  }
  .hist-status {
    margin: 2px 0 0;
    min-height: 1.5em;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-variant-numeric: oldstyle-nums;
  }
  .turn {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    grid-template-areas: "prev gather next";
    align-items: center;
    gap: 12px 24px;
    margin-top: 14px;
  }
  .turn-btn.prev {
    grid-area: prev;
    justify-self: start;
  }
  .turn-btn.next {
    grid-area: next;
    justify-self: end;
  }
  .gather {
    grid-area: gather;
  }
  .turn-btn {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
  }
  .turn-btn.next {
    text-align: right;
  }
  .turn-text {
    display: flex;
    flex-direction: column;
  }
  .turn-text .gz-label {
    font-size: var(--fs-data);
  }
  .turn-year {
    font: var(--type-heading);
    line-height: 1.25;
    font-variant-numeric: oldstyle-nums;
    transition: color 180ms ease;
  }
  .arrow {
    font: var(--type-heading);
    line-height: 1;
    color: var(--rubric-ink);
    transition: transform 180ms ease;
  }
  .turn-btn:hover .turn-year {
    color: var(--rubric-ink);
  }
  .turn-btn.prev:hover .arrow {
    transform: translateX(-3px);
  }
  .turn-btn.next:hover .arrow {
    transform: translateX(3px);
  }
  .gather {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 14px;
    justify-content: center;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .sep {
    color: var(--muted);
  }
  .window,
  .jump {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
  }
  .jump input,
  .window select {
    min-height: 36px;
    padding: 0 1px;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    border-radius: 0;
    background: transparent;
    font-family: var(--serif);
    font-style: normal;
    font-size: var(--fs-text);
    font-variant-numeric: oldstyle-nums;
    color: var(--ink);
    -webkit-appearance: none;
    appearance: none;
  }
  .window select {
    padding-right: 16px;
    background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%),
      linear-gradient(135deg, var(--muted) 50%, transparent 50%);
    background-position:
      right 5px center,
      right 1px center;
    background-size: 4px 4px;
    background-repeat: no-repeat;
    cursor: pointer;
  }
  .jump input {
    width: 7.5em;
  }
  .jump input::placeholder {
    font-style: italic;
    color: var(--muted);
  }
  .jump input:hover,
  .window select:hover {
    border-bottom-color: var(--ink-2);
  }
  .jump input:focus,
  .window select:focus {
    outline: 0;
    border-bottom-color: var(--rubric);
  }
  .window select option {
    background: var(--paper);
    color: var(--ink);
  }
  /* Narrower than a laptop, the arrows share a row and the sentence takes the next. */
  @media (max-width: 900px) {
    .turn {
      grid-template-columns: 1fr 1fr;
      grid-template-areas:
        "prev next"
        "gather gather";
    }
    .gather {
      justify-content: flex-start;
    }
  }
  @media (max-width: 640px) {
    /* 1800 sits a thumb's width from 2024 on the warped scale; on a phone the two names collide. */
    .hist-axis span:nth-child(2),
    .hist-axis span:nth-child(4),
    .hist-axis span:nth-child(5) {
      display: none;
    }
    .sep {
      display: none;
    }
    .window select {
      max-width: 100%;
    }
  }
  @media (max-width: 640px), (pointer: coarse) {
    .jump input,
    .window select {
      min-height: 44px;
    }
  }
</style>
