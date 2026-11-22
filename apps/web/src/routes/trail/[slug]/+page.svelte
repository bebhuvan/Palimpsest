<script lang="ts">
import { formatYear, formatYearSpan } from "@atlas/schema";
import { breadcrumbLd, SITE_URL } from "#lib/api.ts";
import { citationNumbers } from "#lib/dossier-view.ts";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const trail = $derived(data.trail);
let step = $state(0);

$effect(() => {
  trail.slug;
  step = 0;
});

const active = $derived(trail.stops[step] ?? trail.stops[0]);
const legs = $derived(trail.stops.flatMap((s) => (s.arcToNext ? [s.arcToNext] : [])));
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
      { name: "Atlas of When", path: "/" },
      { name: "Explore", path: "/explore" },
      { name: trail.title, path: `/trail/${trail.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${trail.title} — Atlas of When`}
  description={trail.summary}
  canonicalPath={`/trail/${trail.slug}`}
  ogType="article"
  {jsonLd}
/>

<SiteHeader current="trails" />

<main class="trail">
  <div class="layout">
    <div class="story">
      <div class="meta">
        <span class="label">Everyday origin trail</span>
        <span class="tabular">{trail.everydayItem}, {formatYearSpan(trail.yearSpan[0], trail.yearSpan[1])}, {trail.stops.length} stops</span>
      </div>
      <h1>{trail.title}</h1>
      <p class="summary">{trail.summary}</p>

      <ol class="stops">
        {#each trail.stops as s, i (s.step)}
          <li class:on={i === step} class:passed={i < step}>
            <button type="button" class="stop" aria-current={i === step ? "step" : undefined} onclick={() => (step = i)}>
              <span class="num">{s.step}</span>
              <span class="stop-body">
                <span class="stop-meta"><strong class="tabular">{formatYear(s.year)}</strong> {s.placeName}</span>
                <span class="stop-era">{s.eraLabel}</span>
                <span class="stop-head">{s.headline}</span>
                {#if i === step}
                  <span class="stop-detail">
                    {s.detail}
                    <sup>{#each citationNumbers(s.citations, trail.sources) as n, k (n)}{k > 0 ? "," : ""}<a href="#sources">{n}</a>{/each}</sup>
                  </span>
                {/if}
              </span>
            </button>
            {#if i === step && s.dossierSlug}
              <a href={`/dossier/${s.dossierSlug}`} class="dossier-link">Open the dossier for this stop →</a>
            {/if}
          </li>
        {/each}
      </ol>

      <div class="nav">
        <button type="button" class="gz-btn" disabled={step === 0} onclick={() => (step -= 1)}>← Previous stop</button>
        <button type="button" class="gz-btn dark" disabled={step >= trail.stops.length - 1} onclick={() => (step += 1)}>Next stop →</button>
        <a href={`/?trail=${trail.slug}&step=${step + 1}`} class="globe-link">Follow it on the globe</a>
      </div>
    </div>

    {#if active}
      <figure class="route">
        <MiniGlobe
          center={active.coords}
          arcs={legs}
          pins={trail.stops.map((s) => ({ name: `${s.step} ${shortName(s.placeName)}`, coords: s.coords }))}
          label={`Globe centred on ${active.placeName}, showing the trail's route`}
        />
        <figcaption class="gz-meta">
          {#if step > 0 && trail.stops[step - 1]?.arcToNext}
            {@const leg = trail.stops[step - 1]?.arcToNext}
            {leg?.label}, {leg ? formatYearSpan(leg.yearSpan[0], leg.yearSpan[1]) : ""}
          {:else}
            Choose a stop to turn the globe to it
          {/if}
        </figcaption>
      </figure>
    {/if}
  </div>

  <section id="sources" class="sources">
    <h2>Sources</h2>
    <ol>
      {#each trail.sources as src (src.id)}
        <li>
          {#if src.url}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>{:else}{src.title}{/if}.
          <span class="gz-meta">{src.license}.</span>
        </li>
      {/each}
    </ol>
  </section>

  {#if data.others.length > 0}
    <section class="others">
      <h2>Other everyday things with long journeys</h2>
      <div class="grid">
        {#each data.others as t (t.slug)}
          <a href={`/trail/${t.slug}`} class="card">
            <span class="gz-meta">{t.everydayItem}, {formatYearSpan(t.yearSpan[0], t.yearSpan[1])}</span>
            <span class="card-title">{t.title}</span>
            <span class="gz-meta">{t.stops.length} stops</span>
          </a>
        {/each}
      </div>
    </section>
  {/if}
</main>

<SiteFooter />

<style>
  .trail {
    max-width: 1240px;
    margin: 0 auto;
    padding: 48px 32px 72px;
  }
  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 520px);
    gap: 56px;
    align-items: start;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    font-size: 14px;
    color: var(--muted);
  }
  .label {
    color: var(--same-sky);
    font-weight: 600;
  }
  h1 {
    margin: 16px 0 14px;
    font-size: clamp(34px, 4.2vw, 54px);
    line-height: 1.1;
    letter-spacing: -0.018em;
  }
  .summary {
    margin: 0 0 28px;
    max-width: 34em;
    font-family: var(--serif);
    font-size: 20px;
    line-height: 1.6;
    color: var(--reading);
  }
  .stops {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .stops li {
    position: relative;
    padding-bottom: 8px;
  }
  .stops li:not(:last-child)::before {
    content: "";
    position: absolute;
    left: 31px;
    top: 52px;
    bottom: 0;
    width: 1px;
    background: var(--line-strong);
  }
  .stop {
    width: 100%;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 16px;
    padding: 12px;
    border: 1px solid transparent;
    border-radius: var(--r-card);
    background: transparent;
    text-align: left;
  }
  .on .stop {
    border-color: var(--line-strong);
    background: var(--paper);
  }
  .num {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid var(--same-sky);
    color: var(--same-sky);
    background: var(--paper);
    font-family: var(--serif);
    font-size: 18px;
  }
  .on .num,
  .passed .num {
    background: var(--same-sky);
    color: #ffffff;
  }
  .stop-body {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .stop-meta {
    font-size: 14px;
    color: var(--ink-2);
  }
  .stop-meta strong {
    font-weight: 600;
    color: var(--ink);
    margin-right: 4px;
  }
  .stop-era {
    font-size: 13px;
    color: var(--muted);
  }
  .stop-head {
    margin-top: 6px;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 500;
    line-height: 1.35;
  }
  .stop-detail {
    margin-top: 8px;
    font-size: 16px;
    line-height: 1.65;
    color: var(--ink-2);
  }
  sup {
    margin-left: 2px;
    font-size: 11px;
    font-weight: 600;
  }
  .dossier-link {
    display: inline-block;
    margin: 4px 0 8px 68px;
    font-size: 14.5px;
    font-weight: 500;
  }
  .nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    margin-top: 20px;
  }
  .nav button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .globe-link {
    font-size: 14.5px;
    font-weight: 500;
  }
  .route {
    position: sticky;
    top: 24px;
    margin: 0;
  }
  .route figcaption {
    margin-top: 8px;
    text-align: center;
  }
  .sources {
    max-width: 760px;
    margin-top: 64px;
    padding-top: 24px;
    border-top: 1px solid var(--line);
  }
  .sources h2,
  .others h2 {
    margin: 0 0 12px;
    font-size: 26px;
  }
  .sources ol {
    margin: 0;
    padding-left: 22px;
    display: grid;
    gap: 8px;
    font-size: 14.5px;
    line-height: 1.55;
  }
  .sources a {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: #c9cfdb;
  }
  .others {
    margin-top: 64px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    gap: 14px;
    margin-top: 18px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 20px 22px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    color: var(--ink);
  }
  .card:hover {
    color: var(--ink);
    border-color: var(--line-strong);
    background: var(--paper-2);
  }
  .card-title {
    font-family: var(--serif);
    font-size: 18px;
    font-weight: 500;
    line-height: 1.35;
  }
  @media (max-width: 900px) {
    .trail {
      padding: 20px 20px 56px;
    }
    .layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
    }
    .route {
      position: sticky;
      top: 0;
      z-index: 2;
      order: -1;
      max-width: 240px;
      margin: 0 auto;
      padding: 6px 0;
      background: var(--paper);
    }
    h1 {
      font-size: 32px;
    }
    .summary {
      font-size: 17px;
    }
    .stop {
      padding: 10px 4px;
    }
    .dossier-link {
      margin-left: 60px;
    }
  }
</style>
