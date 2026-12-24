<script lang="ts">
import type { MapLens, Year } from "@palimpsest/schema";
import { ageFor, yearLabel } from "#lib/time-bar.ts";
import CultureDoor from "./CultureDoor.svelte";
import LensPanel from "./LensPanel.svelte";

/**
 * The atlas's left column (Daylight Home): the year being read, large; the age it falls in as one
 * italic line (the time bar below the map is the only scale, so this column draws none); the six
 * lenses; and the map's key at the foot. With a story open (`compact`) the column narrows and the
 * year steps down a size.
 */
interface Props {
  year: Year;
  realms: number | null;
  lens: MapLens;
  counts: Record<MapLens, number | null>;
  compact: boolean;
  onSelectLens: (lens: MapLens) => void;
}

const { year, realms, lens, counts, compact, onSelectLens }: Props = $props();
const age = $derived(ageFor(year));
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

  <p class="year">
    <span class="digits">{Math.abs(year)}</span><span class="label era-sign">{year < 0 ? "BCE" : "CE"}</span>
  </p>

  {#if compact}
    <p class="age-line">{age.short}{#if realmWord}&nbsp;· {realmWord}{/if}</p>
  {:else}
    <p class="age-line">{age.name}, <span class="span">{yearLabel(age.from)}–{yearLabel(age.to)}</span></p>
  {/if}

  <LensPanel variant="list" {lens} {counts} {onSelectLens} />

  <!-- The doorway to the cultural almanac, beside the year it opens on. -->
  <CultureDoor {year} line="Writing, art and music" variant="column" />

  <ul class="key" aria-label="Map key">
    <li><i class="around" style:--mark={`var(--lens-${lens})`}></i>Faint: shortly before or after</li>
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
    text-wrap: balance;
  }
  .span {
    white-space: nowrap;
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
  .around {
    background: var(--mark);
    opacity: 0.4;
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
