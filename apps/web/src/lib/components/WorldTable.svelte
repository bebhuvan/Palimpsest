<script lang="ts">
/**
 * One year, every region side by side: regions down, the same four questions across. Choosing one
 * question sets all eight answers together, which is also how the table reads best on a phone.
 */
import { REGION_LABELS } from "@palimpsest/schema";
import { WORLD_COLUMNS, type WorldColumn, type WorldItem, type WorldRegionRow } from "#lib/world-view.ts";

interface Props {
  rows: readonly WorldRegionRow[];
}

const { rows }: Props = $props();

let only = $state<WorldColumn | null>(null);
const columns = WORLD_COLUMNS.filter((c) => c.id !== "stories");
const shown = $derived(only ? columns.filter((c) => c.id === only) : columns);
/** A column nobody can answer in this year is left out, not drawn as eight blanks. */
const answered = $derived(shown.filter((c) => rows.some((r) => r[c.id].length > 0)));
</script>

{#snippet lines(items: readonly WorldItem[], more = 0)}
  <ul>
    {#each items as item (item.href + item.title)}
      <li>
        {#if item.outside}<span class="outside">Nearest on record</span>{/if}
        <a href={item.href}>{item.title}</a>
        <span class="when">{item.when}</span>
        {#if item.note}<span class="note">{item.note}</span>{/if}
      </li>
    {/each}
    {#if more > 0}<li class="more">and {more} more on the map</li>{/if}
  </ul>
{/snippet}

<div class="ask" role="group" aria-label="Compare one question at a time">
  <button type="button" aria-pressed={only === null} onclick={() => (only = null)}>Everything</button>
  {#each columns as c (c.id)}
    <button type="button" aria-pressed={only === c.id} onclick={() => (only = c.id)}>{c.label}</button>
  {/each}
</div>

<table class:single={only !== null} style:--cols={answered.length}>
  <thead>
    <tr>
      <th scope="col"><span class="visually-hidden">Region</span></th>
      {#each answered as c (c.id)}
        <th scope="col"><span class="col-label">{c.label}</span><span class="col-q">{c.question}</span></th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each rows as row (row.region)}
      {@const story = row.stories[0] ?? row.nearestStory}
      <tr>
        <th scope="row">
          <span class="region">{REGION_LABELS[row.region]}</span>
          {#if story}
            <a class="story" href={story.href}>
              <span class="story-lead">{row.stories.length > 0 ? "Read the story" : "Nearest story"}, {story.when}</span>
              <span class="story-title">{story.title}</span>
            </a>
          {/if}
        </th>
        {#each answered as c (c.id)}
          <td>
            <span class="cell-label">{c.label}</span>
            {#if row[c.id].length > 0}
              {@render lines(row[c.id], c.id === "realms" ? row.moreRealms : 0)}
            {:else}
              <span class="gap">Nothing in the atlas yet</span>
            {/if}
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .ask {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--s-6);
    margin-bottom: var(--s-4);
  }
  .ask button {
    min-height: var(--touch);
    padding: 0;
    border: 0;
    background: none;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    color: var(--muted);
    white-space: nowrap;
  }
  .ask button:hover {
    color: var(--ink);
  }
  .ask button[aria-pressed="true"] {
    color: var(--ink);
    font-weight: 500;
    text-decoration: underline;
    text-decoration-color: var(--rubric);
    text-decoration-thickness: 2px;
    text-underline-offset: 8px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--paper);
    padding: var(--s-3) var(--gutter) var(--s-3) 0;
    border-bottom: 1px solid var(--ink);
    text-align: left;
    vertical-align: top;
    font-weight: 400;
  }
  thead th:first-child {
    width: 19%;
  }
  .col-label {
    display: block;
    font: var(--type-heading);
  }
  .col-q {
    display: block;
    margin-top: 2px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  tbody th,
  td {
    padding: var(--s-5) var(--gutter) var(--s-6) 0;
    border-bottom: 1px solid var(--line-strong);
    text-align: left;
    vertical-align: top;
    font-weight: 400;
  }
  .region {
    display: block;
    font: var(--type-heading);
  }
  .story {
    display: block;
    margin-top: var(--s-3);
  }
  .story-lead,
  .when {
    font-size: var(--fs-data);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .story-lead,
  .outside {
    display: block;
  }
  .outside {
    font-size: var(--fs-data);
    color: var(--faint);
  }
  .story-title {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.3;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s-3);
  }
  .single ul {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    column-gap: var(--gutter);
  }
  li a {
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.25;
  }
  li a {
    margin-right: 6px;
  }
  .when {
    white-space: nowrap;
  }
  .note {
    display: block;
    margin-top: 2px;
    font-size: var(--fs-data);
    line-height: 1.45;
    color: var(--ink-2);
  }
  .more,
  .gap {
    font-size: var(--fs-data);
    color: var(--faint);
  }
  .cell-label {
    display: none;
  }
  @media (max-width: 860px) {
    table,
    tbody,
    tr,
    th,
    td {
      display: block;
    }
    thead {
      display: none;
    }
    .ask {
      flex-wrap: nowrap;
      overflow-x: auto;
      margin-right: calc(-1 * var(--page-x));
      padding-right: var(--page-x);
      scrollbar-width: none;
    }
    tbody tr {
      padding: var(--s-6) 0;
      border-top: 1px solid var(--ink);
    }
    tbody th,
    td {
      padding: 0;
      border: 0;
    }
    td {
      margin-top: var(--s-5);
    }
    .region {
      font: var(--type-title);
    }
    .cell-label {
      display: block;
      margin-bottom: var(--s-2);
      font: var(--type-label);
      letter-spacing: 0.085em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .single .cell-label {
      display: none;
    }
    li a {
      display: inline-block;
      padding: 4px 0;
    }
  }
</style>
