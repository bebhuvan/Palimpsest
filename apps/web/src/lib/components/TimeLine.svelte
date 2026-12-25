<script lang="ts">
import { atlasSeaOf, type Year } from "@palimpsest/schema";
import { FIRST_YEAR, LAST_YEAR, placeOnLine, yearLabel, yearOnLine } from "#lib/time-bar.ts";

/** All of time as one line, every story stacked as a dot over its year: written up to now, faint after. */
interface Props {
  year: Year;
  /** The years that have a story, one entry for each story. */
  stories: readonly Year[];
  onInput: (year: Year) => void;
  onCommit: (year: Year) => void;
}

const { year, stories, onInput, onCommit }: Props = $props();

const HEIGHT = 92;
const BASE = 62;
let width = $state(0);

const small = $derived(width < 620);
const dot = $derived(small ? 1.9 : 2.5);
/** Dots stand in columns, so that a crowded century piles up and an empty one shows its gap. */
const columns = $derived(Math.max(1, Math.round(width / (small ? 6 : 8))));
const columnOf = (y: Year) => Math.min(columns - 1, Math.floor(placeOnLine(y) * columns));
const dots = $derived.by(() => {
  const piled = new Map<number, number>();
  return stories
    .toSorted((a, b) => a - b)
    .map((y) => {
      const column = columnOf(y);
      const under = piled.get(column) ?? 0;
      piled.set(column, under + 1);
      return { y, x: ((column + 0.5) * width) / columns, up: BASE - 7 - under * (dot * 2 + 1.6) };
    });
});
/** The dot of the very year being read is the pin's own head. */
const lit = $derived(dots.find((d) => d.y === year));
const now = $derived(lit?.x ?? Math.min(width - 1, Math.max(1, placeOnLine(year) * width)));

const MARKS = {
  wide: [-3400, -1000, 1, 500, 1000, 1250, 1500, 1650, 1800, 1900, 2000],
  small: [-3400, 1, 1000, 1500, 1800],
};
const DIGIT_PX = 7.4;
const marks = $derived.by(() => {
  let last = Number.NEGATIVE_INFINITY;
  return (small ? MARKS.small : MARKS.wide).flatMap((y) => {
    const text = y === 1 ? "1 CE" : yearLabel(y);
    const w = text.length * DIGIT_PX;
    const x = Math.max(0, Math.min(width - w, placeOnLine(y) * width - w / 2));
    if (x < last + 14) return [];
    last = x + w;
    return [{ y, text, x }];
  });
});

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -50, PageUp: 50 };
function step(ev: KeyboardEvent) {
  const by = STEPS[ev.key];
  if (by === undefined && ev.key !== "Home" && ev.key !== "End") return;
  ev.preventDefault();
  const to = by === undefined ? (ev.key === "Home" ? FIRST_YEAR : LAST_YEAR) : year + by;
  const kept = Math.max(FIRST_YEAR, Math.min(LAST_YEAR, to));
  onCommit((kept === 0 ? Math.sign(by ?? 1) : kept) as Year);
}
const read = (ev: Event & { currentTarget: HTMLInputElement }) => yearOnLine(ev.currentTarget.valueAsNumber) as Year;
</script>

<div class="line" bind:clientWidth={width} style:--deep={atlasSeaOf(year).deep}>
  {#if width > 0}
    <svg {width} height={HEIGHT} aria-hidden="true">
      <rect class="rest" y={BASE} {width} height="1" />
      <rect class="past" y={BASE - 0.5} width={now} height="2" />
      {#each dots as d, i (i)}{#if d !== lit}<circle class:past={d.y <= year} cx={d.x} cy={d.up} r={dot} />{/if}{/each}
      <rect class="now" x={now - 1} y={BASE - 3} width="2" height="14" />
      <circle class="now" cx={now} cy={lit?.up ?? BASE - 5} r={dot + 2} />
      {#each marks as m (m.y)}<text x={m.x} y={HEIGHT - 4}>{m.text}</text>{/each}
    </svg>
  {/if}
  <input
    type="range"
    min="0"
    max="1"
    step="0.0004"
    value={placeOnLine(year)}
    aria-label="Year"
    aria-valuetext={yearLabel(year)}
    onkeydown={step}
    oninput={(ev) => onInput(read(ev))}
    onchange={(ev) => onCommit(read(ev))}
  />
</div>

<style>
  .line {
    position: relative;
    height: 92px;
  }
  svg {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  .rest {
    fill: var(--line);
  }
  circle {
    fill: light-dark(#cfd3d7, #3f444c);
  }
  .past {
    fill: var(--deep);
  }
  .now {
    fill: var(--rubric);
  }
  text {
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    fill: var(--muted);
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
    touch-action: pan-y;
  }
  .line:has(input:focus-visible) {
    outline: 2px solid var(--focus-ring);
    outline-offset: 6px;
  }
</style>
