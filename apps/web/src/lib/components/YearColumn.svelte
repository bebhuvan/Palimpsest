<script lang="ts">
import type { MapLens, Year } from "@palimpsest/schema";
import { ageFor, ageProgress, yearLabel } from "#lib/time-bar.ts";
import CultureDoor from "./CultureDoor.svelte";
import LensPanel from "./LensPanel.svelte";

/**
 * The atlas's left column (Daylight Home): the year being read, large; the age it falls in as an
 * era bar; the six lenses; and the map's key at the foot. With a story open (`compact`) the column
 * narrows, the year steps down a size and the era bar gives way to one italic line.
 */
interface Props {
  year: Year;
  realms: number | null;
  lens: MapLens;
  counts: Record<MapLens, number>;
  compact: boolean;
  onSelectLens: (lens: MapLens) => void;
}

const { year, realms, lens, counts, compact, onSelectLens }: Props = $props();
const age = $derived(ageFor(year));
const progress = $derived(ageProgress(year));
const realmWord = $derived(realms === null ? "" : `${realms.toLocaleString("en")} realms`);
</script>

<section class="year-col" class:compact aria-label="The year on the map">
  {#if compact}
    <div class="label head">The world in</div>
  {:else}
    <div class="head ruled">
      <span class="label">The world in</span>
      {#if realmWord}<span class="label count">{realmWord}</span>{/if}
    </div>
  {/if}

  <p class="year" aria-live="polite">
    <span class="digits">{Math.abs(year)}</span><span class="label era-sign">{year < 0 ? "BCE" : "CE"}</span>
  </p>

  {#if compact}
    <p class="age-line">{age.short}{#if realmWord}&nbsp;· {realmWord}{/if}</p>
  {:else}
    <div class="era-bar" role="img" aria-label={`${age.name}, ${yearLabel(age.from)} to ${yearLabel(age.to)}`}>
      <i class="track"></i>
      <i class="fill" style:width={`${progress * 100}%`}></i>
      <i class="tick start"></i>
      <i class="tick end"></i>
      <i class="point" style:left={`${progress * 100}%`}></i>
      <span class="label from">{yearLabel(age.from)}</span>
      <span class="age">{age.name}</span>
      <span class="label to">{yearLabel(age.to)}</span>
    </div>
  {/if}

  <LensPanel variant="list" {lens} {counts} {onSelectLens} />

  <!-- The doorway to the cultural almanac, beside the year it opens on. -->
  <CultureDoor {year} line="Writing, art and music" variant="column" />

  <ul class="key" aria-label="Map key">
    <li><i class="ring"></i>A story to open</li>
    <li><i class="here"></i>The story you have open</li>
  </ul>
</section>

<style>
  .year-col {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: var(--s-8) 28px 28px 48px;
    overflow-y: auto;
    scrollbar-width: none;
  }
  .year-col > :global(*) {
    flex-shrink: 0;
  }
  .year-col.compact {
    padding: var(--s-8) var(--s-6) 28px var(--s-8);
  }
  .label {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }
  .head {
    color: var(--muted);
  }
  .compact .head {
    color: var(--faint);
  }
  .ruled {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .count {
    font-size: var(--fs-micro);
    color: var(--map-label);
  }
  .year {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 18px 0 0;
    color: var(--ink);
  }
  .digits {
    font: var(--type-year);
    letter-spacing: -0.05em;
    font-variant-numeric: lining-nums proportional-nums;
  }
  .compact .year {
    margin-top: var(--s-6);
  }
  .compact .digits {
    font-size: var(--fs-yearsm);
    letter-spacing: -0.045em;
  }
  .era-sign {
    margin-top: 4px;
    font-size: var(--fs-micro);
    letter-spacing: 0.12em;
    color: var(--rubric-ink);
  }
  .compact .era-sign {
    display: none;
  }
  .age-line {
    margin: 14px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--map-label);
  }

  /* The era bar: the age from end to end, ink up to the year, a vermilion point at the year. */
  .era-bar {
    position: relative;
    height: 34px;
    margin-top: var(--s-5);
  }
  .era-bar i {
    position: absolute;
    display: block;
  }
  .track {
    left: 0;
    right: 0;
    top: 5px;
    height: 1px;
    background: var(--line-strong);
  }
  .fill {
    left: 0;
    top: 4.5px;
    height: 2px;
    border-radius: 1px;
    background: var(--ink);
  }
  .tick {
    top: 1px;
    width: 1px;
    height: 9px;
  }
  .tick.start {
    left: 0;
    background: var(--ink);
  }
  .tick.end {
    right: 0;
    background: var(--ghost);
  }
  .point {
    top: 5.5px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--rubric);
    transform: translate(-50%, -50%);
    box-shadow:
      0 0 0 2.5px var(--paper),
      0 0 0 3.5px var(--rubric);
    transition: left var(--t-base) var(--ease);
  }
  .from,
  .to {
    position: absolute;
    top: 17px;
    font-size: var(--fs-micro);
    color: var(--muted);
  }
  .from {
    left: 0;
  }
  .to {
    right: 0;
  }
  .age {
    position: absolute;
    left: 50%;
    top: 14px;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-ui);
    white-space: nowrap;
    color: var(--map-label);
  }

  .key {
    list-style: none;
    margin: auto 0 0;
    padding: var(--s-6) 0 0;
    display: flex;
    flex-direction: column;
    gap: 9px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .key li {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .key i {
    display: block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
  .ring {
    border: 2px solid var(--faint);
  }
  .here {
    background: var(--rubric);
    box-shadow:
      0 0 0 2px var(--paper),
      0 0 0 3px var(--rubric);
  }
</style>
