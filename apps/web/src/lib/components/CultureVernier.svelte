<script lang="ts">
import {
  addYears,
  CULTURE_ERA_BOUNDS,
  CULTURE_SHARD_ERAS,
  type CultureDensity,
  type CultureDensityBin,
  type CultureShardEra,
  cultureShardEraForYear,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  SLIDER_MAX,
  warpedSliderToYear,
  type Year,
  yearToWarpedSlider,
  yearsBetween,
} from "@palimpsest/schema";

interface Props {
  year: Year;
  windowYears: number;
  density: CultureDensity | null;
  onChangeYear: (year: Year) => void;
  onChangeWindow: (windowYears: number) => void;
}

const { year, windowYears, density, onChangeYear, onChangeWindow }: Props = $props();

const STEP_DELTAS = [-25, -10, -1, 1, 10, 25] as const;
const WINDOW_OPTIONS = [0, 2, 10, 25, 50] as const;
const AXIS_MARKS: readonly Year[] = [-3400, -500, 500, 1400, 1800, 2024];

let jumpInput = $state("");
let hoveredBin = $state<CultureDensityBin | null>(null);

$effect(() => {
  jumpInput = formatYear(year);
});

const activeEra = $derived(cultureShardEraForYear(year));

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
  if (parsed !== null) {
    onChangeYear(parsed);
  } else {
    jumpInput = formatYear(year);
  }
}

function jumpToEra(era: CultureShardEra) {
  const bounds = CULTURE_ERA_BOUNDS[era];
  const half = Math.round(yearsBetween(bounds.from, bounds.to) / 2);
  onChangeYear(addYears(bounds.from, half));
}

const maxBinCount = $derived.by(() => {
  const bins = density?.bins ?? [];
  let max = 1;
  for (const b of bins) {
    if (b.count > max) max = b.count;
  }
  return max;
});

const chartBins = $derived.by(() => {
  const bins = density?.bins ?? [];
  const sqrtMax = Math.sqrt(maxBinCount);
  return bins.map((bin) => {
    const x0 = yearToWarpedSlider(bin.from);
    const x1 = yearToWarpedSlider(bin.to);
    const w = Math.max(2, x1 - x0 - 0.8);
    const h = bin.count === 0 ? 0 : Math.max(2, (Math.sqrt(bin.count) / sqrtMax) * 40);
    const active = bin.to >= year - windowYears && bin.from <= year + windowYears;
    return { bin, x: x0, w, h, active };
  });
});

const needleX = $derived(yearToWarpedSlider(year));

const windowBand = $derived.by(() => {
  const lo = clampToValidYear(year - windowYears);
  const hi = clampToValidYear(year + windowYears);
  const x0 = yearToWarpedSlider(lo);
  const x1 = yearToWarpedSlider(hi);
  return { x: x0, width: Math.max(3, x1 - x0) };
});

const zeitgeistTicks = $derived.by(() =>
  (density?.zeitgeistYears ?? []).map((zy) => ({
    year: zy,
    x: yearToWarpedSlider(zy),
  })),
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

<section class="vernier" aria-label="Time and era vernier">
  <div class="vernier-top">
    <div class="focal-readout">
      <p class="reading" aria-live="polite">
        {Math.abs(year)}<span class="sign">{year < 0 ? "BCE" : "CE"}</span>
      </p>
      <div class="focal-meta">
        <span class="era-name">{CULTURE_ERA_BOUNDS[activeEra].label}</span>
        <span class="window-summary">
          {windowYears === 0 ? "Exact year" : `±${windowYears} years`}
        </span>
      </div>
    </div>

    <div class="step-controls" role="group" aria-label="Step year">
      {#each STEP_DELTAS as delta (delta)}
        <button
          type="button"
          class="step-btn tabular"
          onclick={() => onChangeYear(addYears(year, delta))}
        >
          {delta > 0 ? `+${delta}y` : `${delta}y`}
        </button>
      {/each}
    </div>

    <form class="jump-form" onsubmit={submitJump}>
      <label class="jump-label" for="culture-year-jump">Jump</label>
      <input
        id="culture-year-jump"
        type="text"
        bind:value={jumpInput}
        placeholder="1605 or 44 BCE"
        aria-label="Jump to year (e.g. 1605 or 44 BCE)"
      />
      <button type="submit" class="jump-go">Go</button>
    </form>
  </div>

  <div class="hist-wrap">
    <div class="hist-head">
      <span class="gz-label">Cultural density across time</span>
      <span class="hist-status gz-aside">
        {#if hoveredBin}
          {formatYearSpan(hoveredBin.from, hoveredBin.to)} · {hoveredBin.count.toLocaleString("en")}
          {hoveredBin.count === 1 ? "work" : "works"}
        {:else if density}
          {density.totalWorks.toLocaleString("en")} catalogued works · click anywhere on the scale to jump
        {:else}
          Click anywhere on the scale to scrub through history
        {/if}
      </span>
    </div>

    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg
      class="hist-svg"
      viewBox={`0 0 ${SLIDER_MAX} 54`}
      preserveAspectRatio="none"
      role="slider"
      tabindex="0"
      aria-label="Historical cultural density scale"
      aria-valuemin={HISTORY_START}
      aria-valuemax={HISTORY_END}
      aria-valuenow={year}
      aria-valuetext={formatYear(year)}
      onclick={handleHistogramClick}
      onkeydown={handleHistogramKeydown}
      onmouseleave={() => (hoveredBin = null)}
    >
      <rect x={windowBand.x} y="4" width={windowBand.width} height="42" class="window-band" />
      <line x1="0" x2={SLIDER_MAX} y1="46" y2="46" class="baseline" />

      {#each chartBins as item (item.bin.from)}
        <rect
          x={item.x}
          y={46 - item.h}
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
        <circle cx={tick.x} cy="50" r="2.2" class="zeitgeist-dot">
          <title>Year in Culture essay: {formatYear(tick.year)}</title>
        </circle>
      {/each}

      <line x1={needleX} x2={needleX} y1="2" y2="48" class="needle" />
      <path d={`M${needleX - 4.5} 2h9l-4.5 5z`} class="needle-head" />
    </svg>

    <div class="hist-axis" aria-hidden="true">
      {#each AXIS_MARKS as mark (mark)}
        <span style:left={`${(yearToWarpedSlider(mark) / SLIDER_MAX) * 100}%`}>
          {formatYear(mark)}
        </span>
      {/each}
    </div>
  </div>

  <div class="vernier-rows">
    <div class="era-row" role="group" aria-label="Era presets">
      <span class="row-label gz-label">Era</span>
      <div class="era-pills">
        {#each CULTURE_SHARD_ERAS as era (era)}
          {@const bounds = CULTURE_ERA_BOUNDS[era]}
          <button
            type="button"
            class="gz-tab era-pill"
            aria-pressed={activeEra === era}
            onclick={() => jumpToEra(era)}
          >
            {bounds.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="window-row" role="group" aria-label="Time window">
      <span class="row-label gz-label">Window</span>
      <div class="window-chips">
        {#each WINDOW_OPTIONS as opt (opt)}
          <button
            type="button"
            class="window-chip tabular"
            aria-pressed={windowYears === opt}
            onclick={() => onChangeWindow(opt)}
          >
            ±{opt}y
          </button>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .vernier {
    padding: 20px 0 18px;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }
  .vernier-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px 24px;
  }
  .focal-readout {
    display: flex;
    align-items: baseline;
    gap: 16px;
  }
  .reading {
    margin: 0;
    font-family: var(--serif);
    font-size: clamp(36px, 4.2vw, 52px);
    font-weight: 330;
    line-height: 0.95;
    letter-spacing: -0.03em;
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--ink);
  }
  .reading .sign {
    margin-left: 6px;
    font-size: 18px;
    font-style: italic;
    letter-spacing: 0.02em;
    color: var(--muted);
  }
  .focal-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .era-name {
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    color: var(--ink-2);
  }
  .window-summary {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--rubric);
  }
  .step-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .step-btn {
    min-height: 34px;
    padding: 0 9px;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-control);
    background: transparent;
    color: var(--ink-2);
    font-family: var(--sans);
    font-size: 12.5px;
    font-weight: 600;
    transition:
      border-color 150ms ease,
      color 150ms ease;
  }
  .step-btn:hover {
    border-color: var(--ink);
    color: var(--ink);
  }
  .jump-form {
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--line-strong);
    padding-bottom: 2px;
  }
  .jump-form:focus-within {
    border-bottom-color: var(--ink);
  }
  .jump-label {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .jump-form input {
    width: 112px;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-size: 16px;
    color: var(--ink);
  }
  .jump-go {
    padding: 4px 6px;
    border: 0;
    background: none;
    font-family: var(--sans);
    font-size: 12.5px;
    font-weight: 600;
    color: var(--rubric);
  }
  .hist-wrap {
    margin-top: 18px;
  }
  .hist-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 6px;
  }
  .hist-status {
    font-size: 14px;
  }
  .hist-svg {
    display: block;
    width: 100%;
    height: 62px;
    cursor: crosshair;
    overflow: visible;
  }
  .window-band {
    fill: color-mix(in srgb, var(--rubric) 13%, transparent);
  }
  .baseline {
    stroke: var(--line-strong);
    stroke-width: 1;
  }
  .bin-bar {
    fill: var(--ink-2);
    opacity: 0.35;
    transition: opacity 120ms ease;
  }
  .bin-bar:hover {
    opacity: 0.85;
  }
  .bin-bar.active {
    fill: var(--rubric);
    opacity: 0.8;
  }
  .zeitgeist-dot {
    fill: var(--lapis);
  }
  .needle {
    stroke: var(--rubric);
    stroke-width: 1.8;
  }
  .needle-head {
    fill: var(--rubric);
  }
  .hist-axis {
    position: relative;
    height: 20px;
    margin-top: 2px;
  }
  .hist-axis span {
    position: absolute;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-style: italic;
    font-size: 12.5px;
    color: var(--muted);
    white-space: nowrap;
  }
  .hist-axis span:first-child {
    transform: none;
  }
  .hist-axis span:last-child {
    transform: translateX(-100%);
  }
  .vernier-rows {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px 24px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .era-row,
  .window-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
  }
  .era-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
  }
  .era-pill {
    padding: 4px 0;
    cursor: pointer;
  }
  .window-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .window-chip {
    min-height: 30px;
    padding: 0 9px;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-control);
    background: transparent;
    font-family: var(--sans);
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-2);
    transition:
      border-color 140ms ease,
      color 140ms ease,
      background-color 140ms ease;
  }
  .window-chip:hover {
    border-color: var(--ink);
    color: var(--ink);
  }
  .window-chip[aria-pressed="true"] {
    border-color: var(--rubric);
    color: var(--rubric);
    background: color-mix(in srgb, var(--rubric) 8%, transparent);
  }
  @media (max-width: 640px) {
    /* 1800 sits a thumb's width from 2024 on the warped scale; on a phone the two names collide. */
    .hist-axis span:nth-child(2),
    .hist-axis span:nth-child(4),
    .hist-axis span:nth-child(5) {
      display: none;
    }
  }
  /* Phones and tablets: every control a finger can hit. Words-only choices grow upward, so their
     underline keeps its place under the word. */
  @media (max-width: 640px), (pointer: coarse) {
    .step-btn,
    .window-chip,
    .jump-go,
    .jump-form input {
      min-height: 44px;
    }
    .jump-go {
      min-width: 44px;
    }
    .era-pills {
      row-gap: 0;
    }
    .era-pill {
      display: inline-flex;
      align-items: flex-end;
      min-height: 44px;
    }
  }
</style>
