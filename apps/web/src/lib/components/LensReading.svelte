<script lang="ts">
import type { MapLens, Year } from "@palimpsest/schema";
import { LENS_NAME } from "#lib/glaze.ts";
import type { CargoLeg, LensReading, ReadingItem, ReadingTurn } from "#lib/lens-reading.ts";
import { yearLabel } from "#lib/time-bar.ts";

/**
 * What the chosen lens has to say about the year and the place on screen: a short account, the
 * entries behind it (numbered as they are on the map), the everyday things then on their way, and
 * the years either side where the picture next changes.
 */
interface Props {
  lens: MapLens;
  year: Year;
  reading: LensReading;
  /** The lens's records are still on their way. */
  loading: boolean;
  onHover: (id: string | null) => void;
  onChoose: (item: ReadingItem) => void;
  onFollow: (leg: CargoLeg) => void;
  onTravel: (year: Year) => void;
  onWholeWorld: () => void;
}

const { lens, year, reading, loading, onHover, onChoose, onFollow, onTravel, onWholeWorld }: Props = $props();

/** The one question each lens is for, asked before it is answered. */
const QUESTION: Record<MapLens, string> = {
  peoples: "Who ruled, and what was rising or falling?",
  routes: "What was moving, and how far did it go?",
  beliefs: "Where did people pray, study and write?",
  shocks: "What was breaking people’s lives apart?",
  craft: "What were people making and working out?",
  voices: "Who can we still hear?",
};
</script>

{#snippet turn(t: ReadingTurn, label: string)}
  <button type="button" class="turn" onclick={() => onTravel(t.year)}>
    <span class="turn-label">{label}, {yearLabel(t.year)}</span>
    <span class="turn-title">{t.title}</span>
  </button>
{/snippet}

<section class="reading" style:--pin={`var(--lens-${lens})`} aria-label={`${LENS_NAME[lens]} in ${yearLabel(year)}`} aria-busy={loading}>
  <div class="head">
    <h1 class="label">{LENS_NAME[lens]}, {yearLabel(year)}</h1>
  </div>

  {#if reading.place}
    <p class="place">
      In view: {reading.place}
      <button type="button" class="reset" onclick={onWholeWorld}>Show the whole world</button>
    </p>
  {/if}

  <p class="question">{QUESTION[lens]}</p>

  {#if loading}
    <p class="lead waiting">Reading the map…</p>
  {:else}
    <p class="lead">{reading.lead}</p>

    {#if reading.items.length > 0}
      <ol class="entries">
        {#each reading.items as item, i (item.id)}
          <li>
            <button
              type="button"
              onclick={() => onChoose(item)}
              onpointerenter={() => onHover(item.id)}
              onpointerleave={() => onHover(null)}
              onfocus={() => onHover(item.id)}
              onblur={() => onHover(null)}
            >
              <span class="pin" class:near={!item.now} aria-hidden="true">{i + 1}</span>
              <span class="words">
                <span class="title">{item.title}</span>
                <span class="line">{item.line} <span class="when">{item.when}</span></span>
              </span>
            </button>
          </li>
        {/each}
      </ol>
    {/if}

    {#if reading.cargo.length > 0}
      <h2 class="label sub">On their way in {yearLabel(year)}</h2>
      <ul class="cargo">
        {#each reading.cargo as leg (leg.slug)}
          <li>
            <button type="button" onclick={() => onFollow(leg)}>
              <span class="title">{leg.label}</span>
              <span class="line">{leg.line}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}

    {#if reading.previous || reading.next}
      <nav class="turns" aria-label="Where the picture changes">
        {#if reading.previous}{@render turn(reading.previous, "Before")}{:else}<span></span>{/if}
        {#if reading.next}{@render turn(reading.next, "After")}{/if}
      </nav>
    {/if}
  {/if}
</section>

<style>
  .reading {
    margin-bottom: var(--s-9);
  }
  .label {
    font: var(--type-label);
    text-transform: uppercase;
    letter-spacing: 0.085em;
    color: var(--faint);
    margin: 0;
  }
  .head {
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  button {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .place {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--s-4);
    margin: var(--s-3) 0 0;
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  .reset {
    color: var(--muted);
    text-decoration: underline;
    text-decoration-color: var(--underline);
    text-underline-offset: 4px;
  }
  .reset:hover {
    color: var(--rubric-ink);
  }
  .question {
    margin: var(--s-4) 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-style: italic;
    color: var(--muted);
  }
  .lead {
    margin: var(--s-2) 0 var(--s-2);
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--reading);
    text-wrap: pretty;
  }
  .waiting {
    color: var(--faint);
    font-style: italic;
  }
  .entries,
  .cargo {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .entries li + li,
  .cargo li + li {
    border-top: 1px solid var(--line);
  }
  .entries button {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr);
    column-gap: var(--s-4);
    width: 100%;
    padding: var(--s-4) 0;
  }
  .pin {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1.5px solid var(--pin);
    border-radius: 50%;
    font: var(--type-label);
    font-variant-numeric: lining-nums tabular-nums;
  }
  .pin.near {
    border-style: dashed;
    color: var(--muted);
  }
  .entries button:hover .pin {
    background: var(--pin);
    color: #fff;
  }
  .words {
    display: flex;
    flex-direction: column;
  }
  .title {
    font: var(--type-item);
    letter-spacing: -0.008em;
    text-wrap: balance;
    transition: color var(--t-quick) var(--ease);
  }
  button:hover .title,
  .turn:hover .turn-title {
    color: var(--rubric-ink);
  }
  .line {
    margin-top: var(--s-1);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .when {
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-style: italic;
    color: var(--muted);
  }
  .sub {
    margin-top: var(--s-6);
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--line);
  }
  .cargo button {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: var(--s-3) 0;
  }
  .turns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s-6);
    margin-top: var(--s-4);
    padding-top: var(--s-4);
    border-top: 1px solid var(--ink);
  }
  .turn {
    display: flex;
    flex-direction: column;
    gap: var(--s-1);
    min-height: var(--touch);
  }
  .turn:last-child:nth-child(2) {
    text-align: right;
  }
  .turn-label {
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .turn-title {
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.3;
    text-wrap: balance;
  }
</style>
