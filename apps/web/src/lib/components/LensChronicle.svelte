<script lang="ts">
import type { MapLens, Year } from "@palimpsest/schema";
import { LENS_NAME } from "#lib/glaze.ts";
import type { ChronicleEntry } from "#lib/lens-chronicle.ts";
import { AGES, ageFor, yearLabel } from "#lib/time-bar.ts";

/**
 * Everything the lens has on record for the place in view, age by age, from the first entry to the
 * last. Each age is a row that opens; each entry takes the map to its year and place.
 */
interface Props {
  lens: MapLens;
  year: Year;
  place: string | null;
  entries: readonly ChronicleEntry[];
  onChoose: (entry: ChronicleEntry) => void;
}

const { lens, year, place, entries, onChoose }: Props = $props();

const ages = $derived(
  AGES.map((age) => ({ age, list: entries.filter((e) => ageFor(e.year) === age) })).filter(
    (a) => a.list.length > 0,
  ),
);
const first = $derived(entries[0]);
const last = $derived(entries[entries.length - 1]);
</script>

{#if first && last && entries.length > 1}
  <section class="chronicle" aria-label={`${LENS_NAME[lens]}: the whole record`}>
    <h2>{place ?? "The whole world"}, first to last</h2>
    <p class="span">
      {entries.length.toLocaleString("en")} entries, from {yearLabel(first.year)} to {yearLabel(last.year)}
    </p>
    {#each ages as { age, list } (age.id)}
      <details>
        <summary><span class="age">{age.name}</span><span class="count">{list.length}</span></summary>
        <ol>
          {#each list as e (e.item.id)}
            <li>
              <button type="button" class:now={e.year === year} onclick={() => onChoose(e)}>
                <span class="year">{yearLabel(e.year)}</span>
                <span>{e.item.title}</span>
              </button>
            </li>
          {/each}
        </ol>
      </details>
    {/each}
  </section>
{/if}

<style>
  .chronicle {
    margin-top: 44px;
  }
  h2 {
    margin: 0;
    font: var(--type-heading);
    letter-spacing: -0.01em;
  }
  .span {
    margin: var(--s-2) 0 var(--s-3);
    font-family: var(--sans);
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  details {
    border-top: 1px solid var(--line);
  }
  details:last-child {
    border-bottom: 1px solid var(--line);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: var(--touch);
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  .age {
    font: var(--type-item);
  }
  summary:hover .age,
  button:hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .count,
  .year {
    font-size: var(--fs-data);
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--muted);
  }
  ol {
    margin: 0;
    padding: 0 0 var(--s-4);
    list-style: none;
  }
  button {
    display: grid;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    align-items: baseline;
    width: 100%;
    min-height: 32px;
    padding: var(--s-1) 0;
    border: 0;
    background: none;
    color: var(--ink-2);
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.35;
    text-align: left;
    cursor: pointer;
  }
  .now .year {
    color: var(--rubric);
  }
</style>
