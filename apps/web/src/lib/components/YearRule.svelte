<script lang="ts">
import { formatYear } from "@palimpsest/schema";
import type { HomeStory } from "#lib/home.ts";

/** Every story as one stroke on a line, oldest to newest; drag along it to move through them. */
interface Props {
  stories: readonly HomeStory[];
  at: number;
  onMove: (index: number) => void;
}

const { stories, at, onMove }: Props = $props();

let width = $state(0);
const open = $derived(stories[at]);
const last = $derived(Math.max(1, stories.length - 1));
/** On a phone the strokes would run together, so two in three are left out. */
const skip = $derived(width > 0 && width / stories.length < 3 ? 3 : 1);
const x = (index: number) => (index / last) * 100;
const height = (index: number) => 10 + Math.max(0, 15 - Math.abs(index - at) * 1.5);

const YEARS = [-2000, 1, 1000, 1500, 1800, 1900];
const marks = $derived.by(() => {
  const out: { year: number; at: number }[] = [];
  for (const year of YEARS) {
    const spot = x(stories.findIndex((s) => s.year >= year));
    const before = out.at(-1);
    if (before && ((spot - before.at) / 100) * width < 64) continue;
    if (spot >= 0 && (1 - spot / 100) * width > 40) out.push({ year, at: spot });
  }
  return out;
});
</script>

<div class="rule" bind:clientWidth={width}>
  <svg aria-hidden="true">
    {#each stories as s, i (s.slug)}
      {#if i !== at && i % skip === 0}
        <line x1={`${x(i)}%`} x2={`${x(i)}%`} y1={46 - height(i)} y2="46" />
      {/if}
    {/each}
    <line class="here" x1={`${x(at)}%`} x2={`${x(at)}%`} y1="0" y2="46" />
  </svg>
  {#each marks as m (m.year)}
    <span class="mark" style:left={`${m.at}%`}>{m.year === 1 || m.year < 0 ? formatYear(m.year) : m.year}</span>
  {/each}
  <input
    type="range"
    min="0"
    max={last}
    step="1"
    value={at}
    aria-label="Move through the stories by year"
    aria-valuetext={open ? `${formatYear(open.year)}, ${open.title}` : undefined}
    oninput={(ev) => onMove(ev.currentTarget.valueAsNumber)}
  />
</div>

<style>
  .rule {
    position: relative;
    height: 68px;
  }
  svg {
    position: absolute;
    inset: 0 0 22px;
    width: 100%;
    height: 46px;
    overflow: visible;
  }
  line {
    stroke: currentColor;
    stroke-width: 1;
    shape-rendering: crispEdges;
  }
  .here {
    stroke: var(--rubric);
    stroke-width: 2;
  }
  .mark {
    position: absolute;
    bottom: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    line-height: 1;
    white-space: nowrap;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .rule:has(input:focus-visible) {
    outline: 2px solid currentColor;
    outline-offset: 6px;
  }
</style>
