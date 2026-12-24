<script lang="ts">
import { formatYear, formatYearSpan, nearestWorldYear, worldYearSlug, yearsBetween } from "@palimpsest/schema";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import { citationNumbers, roman } from "#lib/dossier-view.ts";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import RabbitHoleStrip from "#lib/components/RabbitHoleStrip.svelte";
import KeepButton from "#lib/components/KeepButton.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import WhereNext from "#lib/components/WhereNext.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import SourceList from "#lib/components/SourceList.svelte";
import { keptSources } from "#lib/notebook.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const trail = $derived(data.trail);
let step = $state(0);
let storyEl: HTMLElement | undefined = $state();

$effect(() => {
  trail.slug;
  step = 0;
});

/** The globe follows whichever stop is being read; re-observed when another trail opens. */
$effect(() => {
  trail.slug;
  if (!storyEl) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) step = Number((e.target as HTMLElement).dataset.stop ?? 0);
      }
    },
    { rootMargin: "-40% 0px -50% 0px" },
  );
  for (const el of storyEl.querySelectorAll("[data-stop]")) io.observe(el);
  return () => io.disconnect();
});

const active = $derived(trail.stops[step] ?? trail.stops[0]);
const legs = $derived(trail.stops.flatMap((s) => (s.arcToNext ? [s.arcToNext] : [])));
const shortName = (name: string) => name.split(/[,(&]/)[0]?.trim() ?? name;

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    articleLd({
      headline: trail.title,
      description: trail.summary,
      path: `/trail/${trail.slug}`,
      from: trail.yearSpan[0],
      to: trail.yearSpan[1],
      sources: trail.sources,
    }),
    {
      "@type": "ItemList",
      name: trail.title,
      itemListElement: trail.stops.map((stop) => ({
        "@type": "ListItem",
        position: stop.step,
        name: `${stop.placeName} (${formatYear(stop.year)}) — ${stop.headline}`,
      })),
    },
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Explore", path: "/explore" },
      { name: trail.title, path: `/trail/${trail.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${trail.title} — Palimpsest`}
  description={trail.hook}
  canonicalPath={`/trail/${trail.slug}`}
  ogCard={`trail/${trail.slug}`}
  ogType="article"
  {jsonLd}
/>

<SiteHeader current="trails" />

<main class="trail">
  <header class="hero">
    <p class="kicker"><span class="gz-kicker">Origin trail</span><span class="item">{trail.everydayItem}</span></p>
    <h1 class="gz-display" class:long={trail.title.length > 40}>{trail.title}</h1>
    <p class="summary">{trail.summary}</p>
    <!-- The itinerary: each stop with its year, and the years between stops in a quiet line. -->
    <section class="itinerary" aria-label="The itinerary">
      <div class="it-head">
        <span class="it-title">The itinerary</span>
        <span class="it-count">{trail.stops.length} stops, {formatYearSpan(trail.yearSpan[0], trail.yearSpan[1])}</span>
      </div>
      <ol>
        {#each trail.stops as st, i (st.step)}
          {@const next = trail.stops[i + 1]}
          <li class="it-stop">
            <a href={`#stop-${i + 1}`}>
              <span class="it-year">{formatYear(st.year)}</span>
              <span class="it-place">{st.placeName.split(",")[0]}</span>
              <span class="it-era">{st.eraLabel}</span>
            </a>
          </li>
          {#if next}
            {@const gap = yearsBetween(st.year, next.year)}
            <li class="it-gap">
              {gap === 0 ? "The same year" : `${gap} ${gap === 1 ? "year" : "years"}`}{#if st.arcToNext}<em>, {st.arcToNext.label}</em>{/if}
            </li>
          {/if}
        {/each}
      </ol>
      <div class="acts">
        <a href={`/atlas?trail=${trail.slug}&step=1`} class="act primary">Follow it on the globe →</a>
        <KeepButton page={{ path: `/trail/${trail.slug}`, kind: "Origin trail", title: trail.title, year: trail.yearSpan[0], sources: keptSources(trail.sources) }} />
      </div>
    </section>
  </header>

  <div class="layout">
    <div class="story" bind:this={storyEl}>
      {#each trail.stops as s, i (s.step)}
        <section id={`stop-${i + 1}`} class="stop" class:current={i === step} data-stop={i} aria-label={`${formatYear(s.year)}, ${s.placeName}`}>
          <span class="waypoint" aria-hidden="true"></span>
          <p class="cover-year year">{Math.abs(s.year)}<span class="cover-era">{s.year < 0 ? "BCE" : "CE"}</span></p>
          <div class="place"><span class="stop-n gz-n">{roman(i + 1)}</span>{s.placeName}</div>
          <div class="era">{s.eraLabel}</div>
          <h2>{s.headline}</h2>
          <p class="detail">
            {s.detail}<sup>{#each citationNumbers(s.citations, trail.sources) as n, k (n)}{k > 0 ? "," : ""}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{/each}</sup>
          </p>
          <div class="stop-doors">
            {#if s.dossierSlug}
              <a href={`/dossier/${s.dossierSlug}`} class="text-link">Read the dossier for this stop →</a>
            {/if}
            {#if s.entitySlug}
              <a href={`/entity/${s.entitySlug}`} class="text-link">Open record →</a>
            {/if}
            <a href={`/world/${worldYearSlug(nearestWorldYear(s.year))}`} class="text-link">The world in {formatYear(nearestWorldYear(s.year))} →</a>
          </div>
        </section>
        {#if s.arcToNext && i < trail.stops.length - 1}
          <p class="interlude">
            <span>{s.arcToNext.label}</span>
            <span class="tabular">{formatYearSpan(s.arcToNext.yearSpan[0], s.arcToNext.yearSpan[1])}</span>
          </p>
        {/if}
      {/each}
    </div>

    {#if active}
      <figure class="route">
        <MiniGlobe
          center={active.coords}
          arcs={legs}
          pins={trail.stops.map((s) => ({ name: shortName(s.placeName), coords: s.coords }))}
          label={`Globe centred on ${active.placeName}, showing the trail's route`}
        />
        <figcaption>
          <span class="gz-meta">{active.placeName}, {formatYear(active.year)}</span>
        </figcaption>
      </figure>
    {/if}
  </div>

  <RabbitHoleStrip wikiLinks={trail.wikiLinks} />
  <section id="sources" class="sources">
    <h2>Sources</h2>
    <SourceList sources={trail.sources} />
  </section>

</main>

{#if data.next.length > 0}
  <WhereNext
    heading="Where next"
    items={data.next.map(({ trail: t, why }) => ({
      href: `/trail/${t.slug}`,
      kicker: t.everydayItem,
      title: t.title,
      meta: formatYearSpan(t.yearSpan[0], t.yearSpan[1]),
      ...(why ? { note: why } : {}),
    }))}
  />
{/if}
<SiteFooter />

<style>
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 24px;
  }
  .trail {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 72px var(--page-x) 80px;
  }
  .hero {
    max-width: 820px;
  }
  .kicker {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 14px;
    margin: 0;
  }
  .kicker .gz-kicker {
    color: var(--rubric-ink);
  }
  .kicker .item {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    color: var(--ink-2);
  }
  h1 {
    font: var(--type-display);
    margin: 18px 0 20px;
    letter-spacing: -0.02em;
  }
  .summary {
    font: var(--type-dek);
    margin: 0;
    max-width: 32em;
    line-height: 1.38;
    color: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .itinerary {
    margin-top: 40px;
  }
  .it-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--ink);
  }
  .it-title {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .it-count {
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .itinerary ol {
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
  }
  .it-stop a {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr);
    column-gap: 8px;
    padding: 16px 0 18px;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .it-year {
    grid-row: 1 / span 2;
    padding-top: 6px;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 600;
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--rubric-ink);
  }
  .it-place {
    font: var(--type-heading);
    transition: color 180ms ease;
  }
  .it-stop a:hover .it-place {
    color: var(--rubric-ink);
  }
  .it-era {
    margin-top: 4px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .it-gap {
    padding: 8px 0 8px 84px;
    border-bottom: 1px solid var(--line);
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .it-gap em {
    font-family: var(--serif);
    font-size: var(--fs-small);
  }
  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 480px);
    gap: 80px;
    align-items: start;
    margin-top: 80px;
  }
  /* The story is one journey: a single route line runs down the text, a waypoint at every stop.
     Every stop stays in full ink; only the year being read turns vermilion. */
  .story {
    position: relative;
    padding-left: 44px;
  }
  .story::before {
    content: "";
    position: absolute;
    left: 6px;
    top: 34px;
    bottom: 40px;
    width: 1px;
    background: var(--line-strong);
  }
  .stop {
    position: relative;
    padding: 8px 0;
  }
  .waypoint {
    position: absolute;
    left: -44px;
    top: 34px;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--paper);
    border: 1.5px solid var(--ink-2);
    box-shadow: 0 0 0 4px var(--paper);
    transition:
      background 220ms ease,
      border-color 220ms ease;
  }
  .stop.current .waypoint {
    background: var(--rubric);
    border-color: var(--rubric);
  }
  .stop-n {
    margin-right: 12px;
    font-size: var(--fs-dek);
  }
  /* The stop's year is the cover year one step down, its era beside it, so four figures fit a phone. */
  .year {
    font: var(--type-yearstop);
    margin: 0;
    transition: color 220ms ease;
  }
  .place {
    font: var(--type-label);
    margin-top: 22px;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .era {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    font-weight: 400;
    color: var(--ink-2);
  }
  .stop h2 {
    font: var(--type-title);
    margin: 20px 0 14px;
    line-height: 1.15;
  }
  .detail {
    margin: 0 0 12px;
    max-width: 34em;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.66;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
    text-wrap: pretty;
  }
  sup {
    margin-left: 2px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 600;
  }
  sup a {
    color: var(--rubric-ink);
  }
  .stop-doors {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 20px;
  }
  .interlude {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 20px 0 36px;
    padding: 14px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    font-weight: 400;
    color: var(--ink-2);
  }
  .interlude span:last-child {
    font-family: var(--sans);
    font-style: normal;
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--muted);
  }
  .route {
    position: sticky;
    top: 40px;
    margin: 0;
  }
  .route figcaption {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 8px;
  }
  .sources {
    max-width: 760px;
    margin-top: 72px;
    padding-top: 20px;
    border-top: 1px solid var(--ink);
  }
  .sources h2 {
    font: var(--type-title);
    margin: 0;
    line-height: 1.12;
  }
  @media (max-width: 900px) {
    .trail {
      padding: 32px 20px 56px;
    }
    .layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
      margin-top: 32px;
    }
    .route {
      position: sticky;
      top: 0;
      z-index: 2;
      order: -1;
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 8px 0;
      background: var(--paper);
    }
    .route :global(.plate) {
      flex: none;
      width: 104px;
    }
    .route figcaption {
      align-items: flex-start;
      margin: 0;
      text-align: left;
    }
    .summary {
      font-size: var(--fs-dek);
    font-weight: 400;
    }
    .stop h2 {
      font: var(--type-title);
    }
    .detail {
      font-size: var(--fs-text);
    font-weight: 400;
    }
  }
</style>
