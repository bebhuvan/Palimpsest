<script lang="ts">
import { ARC_KIND_META, formatYear, formatYearSpan, LENS_META } from "@atlas/schema";
import { breadcrumbLd, SITE_URL } from "#lib/api.ts";
import MiniNav from "#lib/components/MiniNav.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SourcesFooter from "#lib/components/SourcesFooter.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: data.trail.title,
      description: data.trail.summary,
      url: `${SITE_URL}/trail/${data.trail.slug}`,
      temporalCoverage: `${data.trail.yearSpan[0]}/${data.trail.yearSpan[1]}`,
      citation: data.trail.sources.map((s) => s.title),
    },
    {
      "@type": "ItemList",
      name: data.trail.title,
      itemListElement: data.trail.stops.map((stop) => ({
        "@type": "ListItem",
        position: stop.step,
        name: `${stop.placeName} (${formatYear(stop.year)}) — ${stop.headline}`,
      })),
    },
    breadcrumbLd([
      { name: "Atlas of When", path: "/" },
      { name: "Directory", path: "/explore" },
      { name: data.trail.title, path: `/trail/${data.trail.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${data.trail.title} (${data.trail.everydayItem}) — Atlas of When`}
  description={data.trail.hook}
  canonicalPath={`/trail/${data.trail.slug}`}
  ogType="article"
  {jsonLd}
/>

<div class="trail-shell">
  <MiniNav
    globeHref={`/?trail=${data.trail.slug}&step=1`}
    ctaHref={`/?trail=${data.trail.slug}&step=1`}
    ctaLabel="Trace Live on 3D Globe ↗"
  />

  <main class="trail-main">
    <div class="hero">
      <div class="eyebrow" style:--accent={data.trail.accentColor}>
        Everyday Origin Trail · {data.trail.everydayItem} · {formatYearSpan(data.trail.yearSpan[0], data.trail.yearSpan[1])}
      </div>
      <h1 class="serif title">{data.trail.title}</h1>
      <p class="lead">{data.trail.summary}</p>
      <div class="lens-tags">
        {#each data.trail.lenses as lensId (lensId)}
          <span class="lens-tag">{LENS_META[lensId].label}</span>
        {/each}
      </div>
    </div>

    <ol class="stop-list">
      {#each data.trail.stops as stop (stop.step)}
        <li class="stop-card">
          <div class="stop-top">
            <span class="step-num" style:background={data.trail.accentColor}>Step {stop.step}</span>
            <span class="stop-when tabular">
              {stop.placeName} · {formatYear(stop.year)} · {stop.eraLabel}
            </span>
          </div>
          <h2 class="serif stop-title">{stop.headline}</h2>
          <p class="stop-detail">{stop.detail}</p>

          {#if stop.arcToNext}
            <div class="arc-hop">
              <span class="hop-kind" style:background={ARC_KIND_META[stop.arcToNext.kind].color}>
                {ARC_KIND_META[stop.arcToNext.kind].label}
              </span>
              <strong>{stop.arcToNext.from.name} → {stop.arcToNext.to.name}</strong>
              <span>— {stop.arcToNext.summary}</span>
            </div>
          {/if}

          <div class="stop-links">
            <a href={`/?trail=${data.trail.slug}&step=${stop.step}`} class="globe-step-link">
              Inspect stop on globe →
            </a>
            {#if stop.dossierSlug}
              <a href={`/dossier/${stop.dossierSlug}`} class="dossier-step-link">
                Open Connected Dossier →
              </a>
            {/if}
          </div>
        </li>
      {/each}
    </ol>

    <SourcesFooter sources={data.trail.sources} />
  </main>
</div>

<style>
  .trail-shell {
    min-height: 100dvh;
    background: var(--bg-canvas);
  }
  .trail-main {
    max-width: 880px;
    margin: 0 auto;
    background: var(--bg-surface);
    border-left: 1px solid var(--border);
    border-right: 1px solid var(--border);
    padding: 26px 24px 40px;
  }
  .eyebrow {
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent);
  }
  .title {
    margin: 6px 0 8px;
    font-size: clamp(26px, 3vw, 36px);
    line-height: 1.15;
  }
  .lead {
    margin: 0 0 12px;
    font-size: 16px;
    color: var(--ink-secondary);
  }
  .lens-tags {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .lens-tag {
    font-size: 11.5px;
    padding: 2px 9px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--ink-secondary);
  }
  .stop-list {
    list-style: none;
    margin: 24px 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .stop-card {
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 15px 18px;
    background: var(--bg-canvas);
  }
  .stop-top {
    display: flex;
    align-items: center;
    gap: 9px;
    flex-wrap: wrap;
    margin-bottom: 6px;
  }
  .step-num {
    font-size: 11px;
    font-weight: 700;
    color: #ffffff;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .stop-when {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink-muted);
  }
  .stop-title {
    margin: 0 0 6px;
    font-size: 20px;
    line-height: 1.25;
  }
  .stop-detail {
    margin: 0 0 10px;
    color: var(--ink-secondary);
  }
  .arc-hop {
    padding: 8px 11px;
    border-radius: 7px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    font-size: 12.5px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
    margin-bottom: 10px;
  }
  .hop-kind {
    color: #ffffff;
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    padding: 1px 6px;
    border-radius: 4px;
  }
  .stop-links {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    font-size: 12.5px;
    font-weight: 600;
  }
  .dossier-step-link {
    color: var(--accent-shocks);
  }
</style>
