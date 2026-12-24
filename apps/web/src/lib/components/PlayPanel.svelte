<script lang="ts">
import type { MapLens, Year } from "@palimpsest/schema";
import { LENS_NAME } from "#lib/glaze.ts";
import type { ChronicleEntry } from "#lib/lens-chronicle.ts";
import { yearLabel } from "#lib/time-bar.ts";

/** What the side column says while time plays: the stop time waits at, and the ones behind it. */
interface Props {
  lens: MapLens;
  year: Year;
  place: string | null;
  passed: readonly ChronicleEntry[];
  onChoose: (entry: ChronicleEntry) => void;
  onPause: () => void;
}

const { lens, year, place, passed, onChoose, onPause }: Props = $props();
const latest = $derived(passed[0]);
</script>

<section class="play" aria-label={`${LENS_NAME[lens]} through time`}>
  <div class="head">
    <h1>{LENS_NAME[lens]}{place ? `, ${place}` : ""}</h1>
    <button type="button" class="pause" onclick={onPause}>Pause</button>
  </div>

  {#if latest}
    <div class="latest" aria-live="polite">
      <p class="year">{yearLabel(latest.year)}</p>
      <p class="title">{latest.item.title}</p>
      <p class="line">{latest.item.line}</p>
    </div>
  {:else}
    <p class="year">{yearLabel(year)}</p>
  {/if}

  {#if passed.length > 1}
    <ol>
      {#each passed.slice(1) as e (e.item.id)}
        <li>
          <button type="button" class="past" onclick={() => onChoose(e)}>
            <span class="past-year">{yearLabel(e.year)}</span>
            <span>{e.item.title}</span>
          </button>
        </li>
      {/each}
    </ol>
  {/if}
</section>

<style>
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  h1 {
    margin: 0;
    font: var(--type-label);
    text-transform: uppercase;
    letter-spacing: 0.085em;
    color: var(--faint);
  }
  button {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .pause {
    font-size: var(--fs-data);
    color: var(--rubric-ink);
  }
  p {
    margin: 0;
  }
  /* Room for a long line, so the list below holds still from one stop to the next. */
  .latest {
    min-height: 15rem;
    padding-bottom: var(--s-6);
  }
  .year {
    margin-top: var(--s-6);
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-style: italic;
    color: var(--muted);
  }
  .title {
    margin-top: var(--s-2);
    font: var(--type-title);
    text-wrap: balance;
  }
  .line {
    margin-top: var(--s-4);
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--reading);
    text-wrap: pretty;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    border-top: 1px solid var(--line);
  }
  .past {
    display: grid;
    grid-template-columns: 5rem minmax(0, 1fr);
    align-items: baseline;
    width: 100%;
    min-height: var(--touch);
    padding: var(--s-3) 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .past:hover {
    color: var(--rubric-ink);
  }
  .past-year {
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--muted);
  }
</style>
