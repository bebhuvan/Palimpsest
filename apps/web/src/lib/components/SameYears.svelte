<script lang="ts">
/**
 * What a record's own years held elsewhere: one life from each other region, drawn on one scale of
 * years beside this one. Sharing years is not contact, and the note under the chart says so.
 */
import { formatYear, REGION_LABELS, worldYearSlug, yearsBetween, type Year } from "@palimpsest/schema";
import type { RecordYears } from "#lib/world-view.ts";

interface Props {
  name: string;
  years: RecordYears;
}

const { name, years }: Props = $props();

const year = $derived(years.year);
const life = $derived(years.life);
const people = $derived([...years.contemporaries].sort((a, b) => a.from - b.from));
const start = $derived(Math.min(...people.map((p) => p.from), life?.from ?? year) as Year);
const end = $derived(Math.max(...people.map((p) => p.to), life?.to ?? year) as Year);
const width = $derived(Math.max(1, yearsBetween(start, end)));
const at = (y: Year) => (yearsBetween(start, y) / width) * 100;
const bar = (from: Year, to: Year) => `left:${at(from)}%;width:${Math.max(0.6, at(to) - at(from))}%`;
const worldHref = $derived(`/world/${worldYearSlug(years.worldYear)}`);
const dates = (p: { from: Year; to: Year; circa: boolean }) =>
  `${p.circa ? "c. " : ""}${Math.abs(p.from)}–${p.to < 0 || p.from > 0 ? Math.abs(p.to) : formatYear(p.to)}`;
</script>

<!-- One life beside another is a coincidence; it takes a few to show an age. -->
{#if people.length > 2}
  <section class="same-years" aria-labelledby="same-years">
    <div class="head">
      <h2 id="same-years">{life ? "Alive at the same time" : `Alive in ${formatYear(year)}`}</h2>
      <a class="act" href={worldHref}>The whole world in {formatYear(years.worldYear)} →</a>
    </div>
    <ol>
      {#if life}
        <li class="self">
          <span class="who"><span class="name">{name}</span></span>
          <span class="track" aria-hidden="true"><i style={bar(life.from, life.to)}></i></span>
          <span class="shared">{dates(life)}</span>
        </li>
      {/if}
      {#each people as p (p.href)}
        <li>
          <span class="who">
            <a class="name" href={p.href}>{p.name}</a>
            <span class="what">{REGION_LABELS[p.region]}. {p.subtitle}</span>
          </span>
          <span class="track" aria-hidden="true">
            <i style={bar(p.from, p.to)}></i>
            {#if life}<b style={bar(Math.max(p.from, life.from) as Year, Math.min(p.to, life.to) as Year)}></b>
            {:else}<em style={`left:${at(year)}%`}></em>{/if}
          </span>
          <span class="shared">{#if life}{p.shared} years shared{:else if p.shared !== null}aged {p.circa ? "about " : ""}{p.shared}{/if}</span>
        </li>
      {/each}
    </ol>
    <p class="note">
      {formatYear(start)} to {formatYear(end)}, drawn to scale. Sharing years does not mean they met or knew of each other.
    </p>
  </section>
{/if}

{#if people.length <= 2}
  <p class="door"><a class="act" href={worldHref}>The whole world in {formatYear(years.worldYear)} →</a></p>
{/if}

{#if years.moments.length > 0}
  <section class="moments" aria-labelledby="lifetime">
    <h2 id="lifetime">In the same region, in this lifetime</h2>
    <ol>
      {#each years.moments as m (m.href + m.title)}
        <li>
          <span class="age"><span class="m-year">{m.when}</span>aged {life?.circa ? "about " : ""}{m.age}</span>
          <span class="m-text"><a class="name" href={m.href}>{m.title}</a><span class="what">{m.note}</span></span>
        </li>
      {/each}
    </ol>
  </section>
{/if}

<style>
  .door {
    margin: var(--s-6) 0 0;
  }
  section {
    margin-top: var(--s-10);
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 0 var(--s-6);
    border-bottom: 1px solid var(--ink);
  }
  h2 {
    margin: 0 0 var(--s-3);
    font: var(--type-title);
  }
  .moments h2 {
    padding-bottom: var(--s-3);
    margin: 0;
    border-bottom: 1px solid var(--ink);
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .same-years li {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr) 7.5em;
    gap: var(--s-5);
    align-items: center;
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
  }
  .name {
    display: block;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.3;
  }
  .self .name {
    font-weight: 500;
  }
  .what {
    display: block;
    margin-top: 2px;
    font-size: var(--fs-data);
    line-height: 1.45;
    color: var(--muted);
  }
  .track {
    position: relative;
    height: 12px;
  }
  .track i,
  .track b,
  .track em {
    position: absolute;
    top: 5px;
    height: 2px;
    background: var(--bar);
  }
  .track b,
  .self .track i {
    top: 4px;
    height: 4px;
    background: var(--ink);
  }
  .track em {
    top: 0;
    width: 2px;
    height: 12px;
    background: var(--rubric);
  }
  .shared {
    text-align: right;
    font-size: var(--fs-data);
    font-variant-numeric: tabular-nums;
    color: var(--ink-2);
  }
  .note {
    margin: var(--s-3) 0 0;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .moments li {
    display: grid;
    grid-template-columns: 7em minmax(0, 1fr);
    gap: var(--s-5);
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
  }
  .age {
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .m-year {
    display: block;
    font-size: var(--fs-ui);
    font-variant-numeric: tabular-nums;
    color: var(--ink);
  }
  @media (max-width: 700px) {
    .same-years li {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: var(--s-1) var(--s-4);
    }
    .track {
      grid-column: 1 / -1;
      grid-row: 2;
    }
  }
</style>
