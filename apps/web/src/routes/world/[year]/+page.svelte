<script lang="ts">
import { formatYear, formatYearSpan, worldYearSlug, type Year } from "@palimpsest/schema";
import KeepButton from "#lib/components/KeepButton.svelte";
import PlateMap from "#lib/components/PlateMap.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import WhereNext from "#lib/components/WhereNext.svelte";
import WorldTable from "#lib/components/WorldTable.svelte";
import { countWord, formatCompactPop } from "#lib/dossier-view.ts";
import { ARC_KIND_LABEL } from "#lib/glaze.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { WorldItem } from "#lib/world-view.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const world = $derived(data.world);
const name = $derived(formatYear(world.year));
const worldHref = (year: Year) => `/world/${worldYearSlug(year)}`;
const topCity = $derived(world.cities[0]?.population ?? 1);

const mapName = (text: string) => text.replace(/\s*\([^)]*\)\s*$/, "").split(/\s*[&/→]\s*/)[0] ?? text;
const stops = $derived.by(() => {
  const seen = new Map<string, { name: string; coords: [number, number] }>();
  for (const c of world.contacts) {
    for (const end of [c.from, c.to]) {
      const short = mapName(end.name);
      if (!seen.has(short)) seen.set(short, { name: short, coords: end.coords });
    }
  }
  return [...seen.values()];
});
const legs = $derived(
  world.contacts.map((c) => ({
    from: c.from.coords,
    to: c.to.coords,
    dashed: c.kind === "conflict" || c.kind === "plague",
  })),
);

const pageTitle = $derived(`The world in ${name}: every region side by side — Palimpsest`);
const agesText = $derived(
  world.ages.map((a) => `${a.name} was ${a.circa ? "about " : ""}${a.age}`).join(", "),
);
const description = $derived(
  `Who ruled, who was alive, what happened and what was made in ${name}, across eight regions of the world.${agesText ? ` ${agesText}.` : ""}`,
);
const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Years side by side", path: "/world" },
      { name: `The world in ${name}`, path: worldHref(world.year) },
    ]),
  ],
});

const next = $derived([
  ...(world.prev !== null
    ? [{ href: worldHref(world.prev), kicker: "Earlier", title: `The world in ${formatYear(world.prev)}` }]
    : []),
  ...(world.next !== null
    ? [{ href: worldHref(world.next), kicker: "Later", title: `The world in ${formatYear(world.next)}` }]
    : []),
  { href: `/atlas?year=${world.year}`, kicker: "On the globe", title: `The map of ${name}` },
  { href: `/culture?year=${world.year}`, kicker: "Culture", title: `Made, sung and printed around ${name}` },
]);
</script>

<SeoHead title={pageTitle} {description} canonicalPath={worldHref(world.year)} {jsonLd} />

<SiteHeader current="world" />

{#snippet realmList(items: readonly WorldItem[])}
  <ul class="realm-list">
    {#each items as r (r.href)}<li><a href={r.href}>{r.title}</a> <span class="when">{r.when}</span></li>{/each}
  </ul>
{/snippet}

<main class="world">
  <header class="cover-text">
    <h1>
      <span class="label">The world in</span>
      <span class="year">{Math.abs(world.year)}<span class="era">{world.year < 0 ? "BCE" : "CE"}</span></span>
    </h1>
    <div class="opening">
      {#if world.ages.length > 0}
        <p class="ages">
          {#each world.ages as a, i (a.href)}{i === 0 ? "" : i === world.ages.length - 1 ? " and " : ", "}<a class="inline-door" href={a.href}>{a.name}</a> was {a.circa ? "about " : ""}{a.age}{/each}.
        </p>
      {/if}
      <p class="scope">
        Eight regions, the same questions, one moment. Each page takes in the years around it, here
        {formatYearSpan(world.window[0], world.window[1])}.
      </p>
      <nav class="steps" aria-label="Other years">
        {#if world.prev !== null}<a class="act" href={worldHref(world.prev)}>← {formatYear(world.prev)}</a>{/if}
        <a class="act" href="/world">All years</a>
        {#if world.next !== null}<a class="act" href={worldHref(world.next)}>{formatYear(world.next)} →</a>{/if}
        <KeepButton page={{ path: worldHref(world.year), kind: "Year", title: `The world in ${name}`, year: world.year, sources: [] }} />
      </nav>
    </div>
  </header>

  <section aria-labelledby="side">
    <h2 id="side" class="visually-hidden">Every region, side by side</h2>
    <WorldTable rows={world.rows} />
    <p class="method">
      Chosen from the atlas by date and place, using each record's own words. A gap means we have not
      written about it, not that nothing happened. Ages are counted in whole years from the recorded birth.
    </p>
  </section>

  {#if world.contacts.length > 0}
    <section class="block" aria-labelledby="contact">
      <h2 id="contact">Who was in touch with whom</h2>
      <div class="plate">
        <PlateMap
          mode="night"
          year={world.year}
          tiles={data.plateTiles}
          {stops}
          {legs}
          label={`Map of ${name} with ${countWord(world.contacts.length)} recorded long-distance links`}
        />
      </div>
      <p class="caption">Borders as in {name}, from Cliopatria. Lines join recorded places; the roads between them are not drawn.</p>
      <ol class="contacts">
        {#each world.contacts as c (c.id)}
          <li>
            <p class="contact-kind"><span>{ARC_KIND_LABEL[c.kind]}</span><span class="when">{c.span}</span></p>
            <h3>{#if c.href}<a href={c.href}>{c.label}</a>{:else}{c.label}{/if}</h3>
            <p class="ends">{mapName(c.from.name)} to {mapName(c.to.name)}</p>
            <p class="contact-note">{c.summary}</p>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if world.cities.length > 0}
    <section class="block split" aria-labelledby="cities">
      <div>
        <h2 id="cities">The largest cities</h2>
        <p class="aside">
          Estimates by Chandler and Modelski, taken from the year nearest {name}. Early figures are rough, and
          places they never counted are missing.
        </p>
      </div>
      <ol class="cities">
        {#each world.cities as c (c.name)}
          <li>
            <a href={c.href}>{c.name}</a>
            <span class="bar" aria-hidden="true"><i style:width={`${(c.population / topCity) * 100}%`}></i></span>
            <span class="pop">{formatCompactPop(c.population)}</span>
            <span class="when">{formatYear(c.sampleYear)}</span>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if world.prev !== null && world.risen.length + world.fallen.length > 0}
    <section class="block split" aria-labelledby="change">
      <h2 id="change">Since {formatYear(world.prev)}</h2>
      <div class="change">
        {#if world.risen.length > 0}<div><h3>New on the map</h3>{@render realmList(world.risen)}</div>{/if}
        {#if world.fallen.length > 0}<div><h3>Gone from it</h3>{@render realmList(world.fallen)}</div>{/if}
      </div>
    </section>
  {/if}
</main>

<WhereNext items={next} />
<SiteFooter />

<style>
  .world {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 72px var(--page-x) 40px;
  }
  .cover-text {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--s-8);
    align-items: end;
    padding-bottom: var(--s-9);
  }
  h1 {
    margin: 0;
  }
  h1 .label {
    display: block;
    margin-bottom: var(--s-5);
    color: var(--muted);
  }
  .year {
    display: block;
    font: var(--type-numeral);
    letter-spacing: -0.045em;
    font-variant-numeric: lining-nums;
  }
  .era {
    margin-left: 0.6em;
    font: var(--type-dek);
    letter-spacing: 0;
    vertical-align: top;
    color: var(--rubric-ink);
  }
  .ages {
    margin: 0 0 var(--s-4);
    font: var(--type-lead);
  }
  .scope,
  .aside {
    margin: 0;
    max-width: 34em;
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  .steps {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--s-6);
    margin-top: var(--s-3);
  }
  .method,
  .caption {
    margin: var(--s-4) 0 0;
    max-width: 56em;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .block {
    margin-top: var(--s-11);
  }
  h2 {
    margin: 0 0 var(--s-5);
    font: var(--type-title);
  }
  .when {
    font-size: var(--fs-data);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .plate {
    height: clamp(300px, 40vw, 560px);
  }
  .plate :global(.plate) {
    height: 100%;
  }
  .contacts {
    list-style: none;
    margin: var(--s-7) 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    gap: var(--s-7) var(--s-8);
  }
  .contacts li {
    border-top: 1px solid var(--line-strong);
    padding-top: var(--s-3);
  }
  .contact-kind {
    display: flex;
    justify-content: space-between;
    margin: 0 0 var(--s-2);
    font-size: var(--fs-data);
  }
  h3 {
    margin: 0;
    font: var(--type-heading);
  }
  .ends {
    margin: 4px 0 var(--s-2);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .contact-note {
    margin: 0;
    font-size: var(--fs-ui);
    color: var(--ink-2);
  }
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: var(--s-6) var(--s-8);
  }
  .cities {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .cities li {
    display: grid;
    grid-template-columns: minmax(0, 11em) minmax(0, 1fr) 4.5em 5.5em;
    gap: var(--s-4);
    align-items: center;
    padding: var(--s-2) 0;
    border-bottom: 1px solid var(--line);
  }
  .cities a {
    font-family: var(--serif);
    font-size: var(--fs-small);
  }
  .bar i {
    display: block;
    height: 6px;
    background: var(--bar);
  }
  .pop {
    text-align: right;
    font-size: var(--fs-ui);
    font-variant-numeric: tabular-nums;
  }
  .cities .when {
    text-align: right;
  }
  .change {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: var(--s-7) var(--s-8);
  }
  .realm-list {
    list-style: none;
    margin: var(--s-3) 0 0;
    padding: 0;
  }
  .realm-list li {
    display: flex;
    justify-content: space-between;
    gap: var(--s-4);
    padding: var(--s-2) 0;
    border-top: 1px solid var(--line);
    font-family: var(--serif);
    font-size: var(--fs-small);
  }
  @media (max-width: 860px) {
    .world {
      padding-top: 40px;
    }
    .cover-text,
    .split {
      grid-template-columns: minmax(0, 1fr);
    }
    .cities li {
      grid-template-columns: minmax(0, 8em) minmax(0, 1fr) 3.5em;
    }
    .cities .when {
      display: none;
    }
  }
</style>
