<script lang="ts">
import { formatYear, formatYearSpan } from "@palimpsest/schema";
import { breadcrumbLd, SITE_URL } from "#lib/api.ts";
import { citationNumbers, countWord, roman } from "#lib/dossier-view.ts";
import Icon from "#lib/components/Icon.svelte";
import Ornament from "#lib/components/Ornament.svelte";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import RabbitHoleStrip from "#lib/components/RabbitHoleStrip.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import SourceList from "#lib/components/SourceList.svelte";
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
const sentence = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const shortName = (name: string) => name.split(/[,(&]/)[0]?.trim() ?? name;

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: trail.title,
      description: trail.summary,
      url: `${SITE_URL}/trail/${trail.slug}`,
      temporalCoverage: `${trail.yearSpan[0]}/${trail.yearSpan[1]}`,
      citation: trail.sources.map((s) => s.title),
    },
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
  description={trail.summary}
  canonicalPath={`/trail/${trail.slug}`}
  ogType="article"
  {jsonLd}
/>

<SiteHeader current="trails" />

<main class="trail">
  <header class="hero">
    <p class="kicker"><span class="gz-kicker">Origin trail</span><span class="item">{trail.everydayItem}</span></p>
    <h1 class="gz-display" class:long={trail.title.length > 40}>{trail.title}</h1>
    <p class="summary">{trail.summary}</p>
    <div class="hero-foot">
      <span class="gz-aside">{sentence(countWord(trail.stops.length))} stops, {formatYearSpan(trail.yearSpan[0], trail.yearSpan[1])}</span>
      <a href={`/?trail=${trail.slug}&step=1`} class="gz-action primary">
        <span class="gz-medal"><Icon name="globe" /></span><span>Follow it on the globe</span>
      </a>
    </div>
    <!-- The journey drawn to scale in time: long silences between stops show as long stretches. -->
    <figure class="journey" aria-label="The stops placed on a line of years">
      <div class="journey-line">
        {#each trail.stops as st, i (st.step)}
          {@const at = ((st.year - trail.yearSpan[0]) / Math.max(1, trail.yearSpan[1] - trail.yearSpan[0])) * 100}
          {@const next = trail.stops[i + 1]}
          {#if next}
            {@const to = ((next.year - trail.yearSpan[0]) / Math.max(1, trail.yearSpan[1] - trail.yearSpan[0])) * 100}
            <span class="leg" style:left={`${at}%`} style:width={`${to - at}%`}></span>
          {/if}
          <span class="mark" class:low={i % 2 === 1} style:left={`${at}%`}><span class="mark-n">{roman(i + 1)}</span></span>
        {/each}
      </div>
      <ol class="journey-key">
        {#each trail.stops as st, i (st.step)}
          <li><span class="key-n">{roman(i + 1)}</span>{formatYear(st.year)} <em>{st.placeName.split(",")[0]}</em></li>
        {/each}
      </ol>
    </figure>
  </header>

  <div class="layout">
    <div class="story" bind:this={storyEl}>
      {#each trail.stops as s, i (s.step)}
        <section class="stop" class:current={i === step} data-stop={i} aria-label={`${formatYear(s.year)}, ${s.placeName}`}>
          <span class="waypoint" aria-hidden="true"></span>
          <div class="year">{formatYear(s.year)}</div>
          <div class="place"><span class="stop-n">{roman(i + 1)}</span>{s.placeName}</div>
          <div class="era">{s.eraLabel}</div>
          <h2>{s.headline}</h2>
          <p class="detail">
            {s.detail}<sup>{#each citationNumbers(s.citations, trail.sources) as n, k (n)}{k > 0 ? "," : ""}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{/each}</sup>
          </p>
          {#if s.dossierSlug || s.entitySlug}
            <div class="stop-doors">
              {#if s.dossierSlug}
                <a href={`/dossier/${s.dossierSlug}`} class="gz-action">
                  <span class="gz-medal"><Icon name="arrow" size={18} /></span><span>Read the dossier for this stop</span>
                </a>
              {/if}
              {#if s.entitySlug}
                <a href={`/entity/${s.entitySlug}`} class="text-link">Open record →</a>
              {/if}
            </div>
          {/if}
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
          <span class="cap-year tabular">{formatYear(active.year)}</span>
          <span class="gz-meta">{active.placeName}</span>
        </figcaption>
      </figure>
    {/if}
  </div>

  <RabbitHoleStrip wikiLinks={trail.wikiLinks} />
  <div class="trail-ornament"><Ornament /></div>
  <section id="sources" class="sources">
    <h2>Sources</h2>
    <SourceList sources={trail.sources} />
  </section>

  {#if data.others.length > 0}
    <section class="others">
      <h2>Other everyday things with long journeys</h2>
      <ul>
        {#each data.others as t (t.slug)}
          <li>
            <a href={`/trail/${t.slug}`}>
              <span class="o-item">{t.everydayItem}</span>
              <span class="o-title">{t.title}</span>
              <span class="gz-aside">{formatYearSpan(t.yearSpan[0], t.yearSpan[1])}</span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</main>

<SiteFooter />

<style>
  .trail {
    max-width: 1240px;
    margin: 0 auto;
    padding: 72px 32px 80px;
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
    color: var(--rubric);
  }
  .kicker .item {
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--ink-2);
  }
  h1 {
    margin: 20px 0 22px;
    font-size: clamp(40px, 5.6vw, 88px);
    font-weight: 380;
    line-height: 0.98;
    letter-spacing: -0.034em;
  }
  .summary {
    margin: 0;
    max-width: 32em;
    font-family: var(--serif);
    font-style: italic;
    font-size: 25px;
    font-weight: 380;
    line-height: 1.38;
    color: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .hero-foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 28px;
    margin-top: 36px;
    padding: 12px 0;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }
  .hero-foot .gz-aside {
    font-size: 17px;
    font-weight: 400;
  }
  .trail-ornament {
    max-width: 760px;
    margin-top: 96px;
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
    background: var(--ink);
    opacity: 0.5;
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
    background: var(--paper);
    border: 1.5px solid var(--ink);
    transform: rotate(45deg);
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
    color: var(--rubric);
  }
  .year {
    font-family: var(--serif);
    font-size: 80px;
    font-weight: 330;
    line-height: 0.95;
    letter-spacing: -0.035em;
    font-variant-numeric: lining-nums;
  }
  .stop.current .year {
    color: var(--rubric);
  }
  .place {
    margin-top: 14px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--ink);
  }
  .era {
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .stop h2 {
    margin: 20px 0 14px;
    font-size: 36px;
    font-weight: 380;
    line-height: 1.15;
    letter-spacing: -0.022em;
  }
  .detail {
    margin: 0 0 12px;
    max-width: 34em;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.66;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
    text-wrap: pretty;
  }
  sup {
    margin-left: 2px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
  }
  sup a {
    color: var(--rubric);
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
    margin: 28px 0 28px 12px;
    padding: 18px 0 18px 28px;
    border-left: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .interlude span:last-child {
    font-family: var(--sans);
    font-style: normal;
    font-size: 13px;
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
  .cap-year {
    font-family: var(--serif);
    font-size: 28px;
    font-weight: 330;
    color: var(--rubric);
  }
  .sources {
    max-width: 760px;
    margin-top: 36px;
  }
  .sources h2,
  .others h2 {
    margin: 0;
    font-size: 36px;
    font-weight: 380;
    line-height: 1.12;
    letter-spacing: -0.024em;
  }
  .others {
    margin-top: 80px;
  }
  .others ul {
    list-style: none;
    margin: 20px 0 0;
    padding: 0;
    columns: 2 420px;
    column-gap: 56px;
  }
  .others li {
    break-inside: avoid;
  }
  .others a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 16px;
    padding: 16px 0;
    border-top: 1px solid var(--line);
    color: var(--ink);
  }
  .others li:first-child a {
    border-top-color: var(--ink);
  }
  .o-item {
    font-family: var(--serif);
    font-size: 24px;
    font-weight: 380;
    text-transform: capitalize;
    transition: color 180ms ease;
  }
  .others a:hover .o-item {
    color: var(--rubric);
  }
  .o-title {
    grid-column: 1;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .others .gz-aside {
    grid-row: 1;
    grid-column: 2;
    align-self: baseline;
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
      background: linear-gradient(var(--paper) 85%, transparent);
    }
    .route :global(svg) {
      width: 120px;
    }
    .route figcaption {
      align-items: flex-start;
      margin: 0;
    }
    .cap-year {
      display: none;
    }
    .summary {
      font-size: 20px;
    font-weight: 400;
    }
    .year {
      font-size: 56px;
    font-weight: 330;
    }
    .stop h2 {
      font-size: 28px;
    font-weight: 380;
    }
    .detail {
      font-size: 17px;
    font-weight: 400;
    }
  }
  .journey {
    margin: 30px 0 0;
    padding: 36px 6px 0;
  }
  .journey-line {
    position: relative;
    height: 1px;
    background: var(--line-strong);
  }
  .leg {
    position: absolute;
    top: -1px;
    height: 3px;
    background: var(--rubric);
    opacity: 0.85;
  }
  .mark {
    position: absolute;
    top: -5px;
    width: 11px;
    height: 11px;
    margin-left: -5.5px;
    border: 1.6px solid var(--rubric);
    border-radius: 50%;
    background: var(--paper);
  }
  .mark-n {
    position: absolute;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-size: 14px;
    color: var(--rubric);
  }
  .mark.low .mark-n {
    bottom: auto;
    top: 16px;
  }
  .journey-key {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 26px;
    margin: 44px 0 0;
    padding: 0;
    list-style: none;
    font-family: var(--serif);
    font-size: 15.5px;
    font-variant-numeric: oldstyle-nums;
    color: var(--ink);
  }
  .journey-key em {
    color: var(--ink-2);
  }
  .key-n {
    margin-right: 8px;
    color: var(--rubric);
  }
</style>
