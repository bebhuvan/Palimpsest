<script lang="ts">
import { formatYear, formatYearSpan, WORLD_YEARS, type Year, type YearSheet, worldYearSlug } from "@palimpsest/schema";
import { countWord, formatCompactPop } from "#lib/dossier-view.ts";
import { ARC_KIND_LABEL } from "#lib/glaze.ts";
import { polityHref } from "#lib/polity-href.ts";
import type { WorldItem, WorldYearPage } from "#lib/world-view.ts";
import Chapter from "./Chapter.svelte";
import NameRun from "./NameRun.svelte";
import Opening from "./Opening.svelte";
import PageTitle from "./PageTitle.svelte";
import Part from "./Part.svelte";
import Prose from "./Prose.svelte";
import StoryMap from "./StoryMap.svelte";
import Telling from "./Telling.svelte";
import WorldTable from "./WorldTable.svelte";

interface Props {
  world: WorldYearPage;
  sheet: YearSheet;
}

const { world, sheet }: Props = $props();
let aa = $state(1);

const name = $derived(formatYear(world.year));
const href = (year: Year) => `/world/${worldYearSlug(year)}`;
const topCity = $derived(world.cities[0]?.population ?? 1);
const placeOf = (text: string) => text.replace(/\s*\([^)]*\)\s*$/, "").split(/\s*[&/→]\s*/)[0] ?? text;
const run = (items: readonly WorldItem[]) => items.map((r) => ({ name: r.title, href: r.href, note: r.when }));
const comma = (i: number, of: number) => (i === 0 ? "" : i === of - 1 ? " and " : ", ");
const changed = $derived(world.prev !== null && world.risen.length + world.fallen.length > 0);
const chapters = $derived(
  [
    { id: "side", name: "Side by side", show: true },
    { id: "contact", name: "Who met whom", show: world.contacts.length > 0 },
    { id: "cities", name: "The largest cities", show: world.cities.length > 0 },
    { id: "change", name: "What had changed", show: changed },
    { id: "years", name: "Other years", show: true },
  ].filter((c) => c.show),
);
</script>

<article style:--aa={aa}>
  <StoryMap sheets={sheet} label={`Map of the world's realms in ${name}`} />
  <PageTitle year={world.year} name="The world, all at once">
    <span>{sheet.realms} realms on our maps.</span>
    As these are drawn, the largest {sheet.largest.length === 1 ? "was" : "were"}{" "}{#each sheet.largest as r, i (r.name)}{comma(i, sheet.largest.length)}{#if r.slug}<a href={polityHref(r.slug)}>{r.name}</a>{:else}{r.name}{/if}{/each}.
  </PageTitle>

  <Opening page={{ path: href(world.year), kind: "Year", title: `The world in ${name}`, year: world.year, sources: [] }} globeHref={`/atlas?year=${world.year}`} {chapters} bind:aa>
    {#snippet facts()}
      <dt>Takes in</dt>
      <dd>{formatYearSpan(world.window[0], world.window[1])}</dd>
      <dt>Borders</dt>
      <dd>as they are thought to have stood in {name}</dd>
      <dt>Culture</dt>
      <dd><a href={`/culture?year=${world.year}`}>Made and written then</a></dd>
    {/snippet}
    {#if world.ages.length > 0}
      <h2>
        {#each world.ages as a, i (a.href)}{comma(i, world.ages.length)}<a class="inline-door" href={a.href}>{a.name}</a> was {a.circa ? "about " : ""}{a.age}{/each}.
      </h2>
    {/if}
    <Prose><p>Eight regions, the same questions, one moment. What follows is chosen from the atlas by date and place. A gap means we have not written about it, not that nothing happened.</p></Prose>
  </Opening>

  <section id="side" aria-label="Every region, side by side"><WorldTable rows={world.rows} /></section>

  {#if world.contacts.length > 0}
    <Chapter id="contact" name="Who met whom">
      <Part>
        <Telling items={world.contacts}>
          {#snippet claim(c)}<h4>{#if c.href}<a href={c.href}>{c.label}</a>{:else}{c.label}{/if}</h4><small>{ARC_KIND_LABEL[c.kind]}, {c.span}</small>{/snippet}
          {#snippet telling(c)}<p>{c.summary}</p><p class="ends">{placeOf(c.from.name)} to {placeOf(c.to.name)}</p>{/snippet}
        </Telling>
      </Part>
    </Chapter>
  {/if}

  {#if world.cities.length > 0}
    <Chapter id="cities" name="The largest cities">
      <Part note={`Estimates by Chandler and Modelski, from the year nearest ${name}. Early figures are rough, and places they never counted are missing.`}>
        <ol class="cities">
          {#each world.cities as c (c.name)}
            <li>
              <a href={c.href}>{c.name}</a>
              <span class="bar" aria-hidden="true"><i style:width={`${(c.population / topCity) * 100}%`}></i></span>
              <span>{formatCompactPop(c.population)}</span>
            </li>
          {/each}
        </ol>
      </Part>
    </Chapter>
  {/if}

  {#if changed && world.prev !== null}
    <Chapter id="change" name="What had changed">
      {#if world.risen.length > 0}<Part name={`New on the map since ${formatYear(world.prev)}`}><NameRun items={run(world.risen)} /></Part>{/if}
      {#if world.fallen.length > 0}<Part name="Gone from it"><NameRun items={run(world.fallen)} /></Part>{/if}
    </Chapter>
  {/if}

  <Chapter id="years" name="Other years">
    <Part>
      <p class="years">
        {#each WORLD_YEARS as y (y)}<a href={href(y)} aria-current={y === world.year ? "page" : undefined}>{formatYear(y)}</a>{" "}{/each}
      </p>
    </Part>
    <Part name={`In ${countWord(WORLD_YEARS.length)} years`}><p class="fine"><a href="/world">See them all together</a></p></Part>
  </Chapter>
</article>

<style>
  article :global(.sub a),
  article :global(.claim a) {
    color: inherit;
    text-decoration: none;
  }
  article :global(.sub a:hover),
  article :global(.claim a:hover) {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  #side {
    margin: clamp(72px, 8vw, 128px) var(--page-x) 0;
    scroll-margin-top: 24px;
  }
  article :global(.told .ends) {
    margin-top: 10px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .cities {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .cities li {
    display: grid;
    grid-template-columns: calc((100% - 8 * var(--gap)) / 3 + 2 * var(--gap)) minmax(0, 1fr) 5em;
    column-gap: var(--gap);
    align-items: center;
    padding: 13px 0;
    border-top: 1px solid var(--line);
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-variant-numeric: tabular-nums;
  }
  .cities a {
    font-family: var(--serif);
    font-size: var(--fs-lead);
    line-height: 1.2;
    letter-spacing: -0.008em;
    color: inherit;
    text-decoration: none;
  }
  .cities a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  .cities li > span:last-child {
    text-align: right;
  }
  .bar i {
    display: block;
    height: 9px;
    background: var(--deep);
  }
  .years {
    max-width: none;
    margin: 0;
    line-height: 2.1;
  }
  .years a {
    margin-right: 20px;
    white-space: nowrap;
    color: var(--muted);
    text-decoration: none;
  }
  .years a:hover {
    color: var(--ink);
  }
  .years [aria-current] {
    font-weight: 600;
    color: var(--rubric);
  }
  .fine a {
    color: inherit;
  }
  @media (max-width: 860px) {
    .cities li {
      grid-template-columns: 1fr auto;
      row-gap: 10px;
    }
    .bar {
      grid-row: 2;
      grid-column: 1 / -1;
    }
  }
</style>
