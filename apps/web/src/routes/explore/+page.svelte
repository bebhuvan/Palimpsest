<script lang="ts">
import {
  formatYear,
  formatYearSpan,
  HistoricalCitiesSchema,
  type HistoricalCity,
  type LanguagePoint,
  LanguagePointsSchema,
  LENS_META,
  MAP_LENSES,
  REGION_LABELS,
  type RuntimeCapabilities,
  SEARCH_KIND_LABELS,
  type SearchDocKind,
  type SearchResponse,
  WORLD_REGIONS,
} from "@atlas/schema";
import { onMount } from "svelte";
import { SITE_URL } from "#lib/api.ts";
import ArchivesGateway from "#lib/components/ArchivesGateway.svelte";
import MiniNav from "#lib/components/MiniNav.svelte";
import SearchFacetBar from "#lib/components/SearchFacetBar.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import {
  eraBounds,
  getRuntimeCapabilities,
  loadPolitiesIndex,
  queryGlobalSearch,
  type SearchEraId,
  searchHitHref,
} from "#lib/runtime-client.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

let mounted = $state(false);
let query = $state("");
let selectedKind = $state<SearchDocKind | undefined>(undefined);
let selectedEra = $state<SearchEraId>("all");
let cities = $state<HistoricalCity[]>([]);
let peoples = $state<LanguagePoint[]>([]);
let geoLoaded = $state(false);
let caps = $state<RuntimeCapabilities | null>(null);
let searchResponse = $state<SearchResponse | null>(null);
let searchLoading = $state(false);
let searchSeq = 0;

function ensureGeoDatasetsLoaded() {
  if (typeof window === "undefined" || geoLoaded) return;
  geoLoaded = true;
  void loadPolitiesIndex();
  void Promise.all([
    fetch("/api/v1/cities.json").catch(() => null),
    fetch("/api/v1/peoples.json").catch(() => null),
  ]).then(async ([cRes, pRes]) => {
    if (cRes?.ok) {
      try {
        cities = HistoricalCitiesSchema.parse(await cRes.json());
      } catch {
        cities = [];
      }
    }
    if (pRes?.ok) {
      try {
        peoples = LanguagePointsSchema.parse(await pRes.json());
      } catch {
        peoples = [];
      }
    }
  });
}

async function runAlmanacSearch() {
  const seq = ++searchSeq;
  searchLoading = true;
  try {
    const res = await queryGlobalSearch(
      { query, kind: selectedKind, ...eraBounds(selectedEra), limit: 24 },
      {
        index: data.index,
        trails: data.trails,
        entities: data.entities,
        cities,
        languages: peoples,
        archives: data.archives,
      },
    );
    if (seq !== searchSeq) return;
    searchResponse = res;
  } finally {
    if (seq === searchSeq) searchLoading = false;
  }
}

onMount(() => {
  mounted = true;
  void getRuntimeCapabilities().then((c) => {
    caps = c;
  });
  ensureGeoDatasetsLoaded();
});

$effect(() => {
  if (!mounted || typeof window === "undefined") return;
  query;
  selectedKind;
  selectedEra;
  cities;
  peoples;
  if (caps?.d1Search) {
    const timer = setTimeout(() => {
      void runAlmanacSearch();
    }, 120);
    return () => clearTimeout(timer);
  }
  void runAlmanacSearch();
});

const dossiersByRegion = $derived.by(() => {
  return WORLD_REGIONS.map((region) => ({
    region,
    label: REGION_LABELS[region],
    items: data.index.dossiers
      .filter((d) => d.region === region)
      .sort((a, b) => a.focalYear - b.focalYear),
  })).filter((group) => group.items.length > 0);
});

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Directory of Dossiers, Regions & Origin Trails — Atlas of When",
      description:
        "Browse all curated historical dossiers, everyday commodity/knowledge origin trails, spatial lenses, and open JSON API endpoints.",
      url: `${SITE_URL}/explore`,
    },
    {
      "@type": "ItemList",
      name: "Flagship Historical Dossiers",
      itemListElement: data.index.dossiers.map((d, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}/dossier/${d.slug}`,
        name: d.title,
      })),
    },
  ],
});
</script>

<SeoHead
  title="Directory of Dossiers, Regions & Origin Trails — Atlas of When"
  description={`Explore ${data.index.stats.dossiersCount} historical dossiers, ${data.index.stats.trailsCount} everyday origin trails, ${data.index.stats.citiesCount.toLocaleString()} city timelines, and ${data.index.stats.politiesCount.toLocaleString()} polities.`}
  canonicalPath="/explore"
  {jsonLd}
/>

<div class="explore-shell">
  <MiniNav globeHref="/" showDirectory={false} ctaHref="/" ctaLabel="← Back to 3D Globe" />

  <main class="explore-main">
    <div class="hero">
      <div class="kicker">Almanac & Index</div>
      <h1 class="serif title">Browse World Dossiers & Everyday Origin Trails</h1>
      <p class="sub tabular">
        {data.index.stats.politiesCount.toLocaleString()} historical polities ·
        {data.index.stats.citiesCount.toLocaleString()} Chandler/Modelski cities ·
        {data.index.stats.languagesCount.toLocaleString()} Glottolog languages & family homelands ·
        {data.index.stats.dossiersCount} flagship dossiers ·
        {data.index.stats.entitiesCount} historical entity records ·
        {data.index.stats.trailsCount} origin trails ·
        {data.index.stats.lettersCount.toLocaleString()} digitized letters ·
        {data.index.stats.aksharaBooksCount.toLocaleString()} Akshara books ({data.index.stats.aksharaTablesCount.toLocaleString()} tables) ·
        {data.index.stats.museumCount.toLocaleString()} CC0 museum & mint works
      </p>
    </div>

    <section class="almanac-search" aria-label="Global Almanac Search">
      <div class="almanac-head">
        <div>
          <div class="kicker">Unified Search Index</div>
          <h2 class="serif sec-title">Global Almanac Search</h2>
        </div>
      </div>

      <div class="almanac-input-row">
        <input
          type="search"
          bind:value={query}
          onfocus={ensureGeoDatasetsLoaded}
          placeholder={`Search ${data.index.stats.politiesCount.toLocaleString()} polities, ${data.index.stats.citiesCount.toLocaleString()} cities, ${data.index.stats.languagesCount.toLocaleString()} languages, ${data.index.stats.dossiersCount} dossiers, letters, artifacts...`}
          class="almanac-input"
          aria-label="Search the entire historical atlas"
        />
        {#if query}
          <button type="button" class="clear-search-btn" onclick={() => (query = "")}>Clear</button>
        {/if}
      </div>

      <SearchFacetBar
        response={searchResponse}
        d1Search={caps?.d1Search ?? false}
        bind:kind={selectedKind}
        bind:era={selectedEra}
        loading={searchLoading}
      />

      {#if searchResponse}
        {#if searchResponse.hits.length === 0}
          <p class="almanac-empty">
            No matching historical records for this query and filter selection.
          </p>
        {:else}
          <div class="almanac-grid">
            {#each searchResponse.hits as hit (hit.id)}
              <a href={searchHitHref(hit)} class="almanac-card">
                <div class="almanac-meta tabular">
                  <span class="hit-kind">{SEARCH_KIND_LABELS[hit.kind]}</span>
                  <span>
                    {#if hit.region}{REGION_LABELS[hit.region]} · {/if}
                    {#if hit.year !== undefined}{formatYear(hit.year)}{/if}
                  </span>
                </div>
                <strong class="serif almanac-title">{hit.title}</strong>
                <span class="almanac-sub">{hit.subtitle}</span>
                {#if hit.snippet}
                  <span class="almanac-snippet">{hit.snippet}</span>
                {/if}
              </a>
            {/each}
          </div>
        {/if}
      {/if}
    </section>

    <ArchivesGateway archives={data.archives} />

    <section class="block">
      <h2 class="serif sec-title">Everyday Origin Trails</h2>
      <div class="card-grid">
        {#each data.index.trails as trail (trail.slug)}
          <div class="dir-card" style:--accent={trail.accentColor}>
            <div class="card-meta tabular">
              {trail.everydayItem} · {trail.stopCount} stops · {formatYearSpan(trail.yearSpan[0], trail.yearSpan[1])}
            </div>
            <h3 class="serif card-title">
              <a href={`/trail/${trail.slug}`}>{trail.title}</a>
            </h3>
            <p class="card-desc">{trail.hook}</p>
            <div class="card-links">
              <a href={`/trail/${trail.slug}`}>Read Trail Article →</a>
              <a href={`/?trail=${trail.slug}&step=1`}>Trace on 3D Globe ↗</a>
            </div>
          </div>
        {/each}
      </div>
    </section>

    <section class="block">
      <h2 class="serif sec-title">Historical Dossiers by Region</h2>
      {#each dossiersByRegion as group (group.region)}
        <h3 class="region-heading">{group.label}</h3>
        <div class="card-grid">
          {#each group.items as d (d.slug)}
            <div class="dir-card">
              <div class="card-meta tabular">
                {d.eraLabel} · Focal {formatYear(d.focalYear)} · {d.counts.entities} cards · {d.counts.voices} primary voices
              </div>
              <h4 class="serif card-title">
                <a href={`/dossier/${d.slug}`}>{d.title}</a>
              </h4>
              <p class="card-desc">{d.subtitle}</p>
              <div class="card-links">
                <a href={`/dossier/${d.slug}`}>Read Broadsheet →</a>
                <a href={`/?dossier=${d.slug}&year=${d.focalYear}`}>Open in Split Studio ↗</a>
              </div>
            </div>
          {/each}
        </div>
      {/each}
    </section>

    <section class="block">
      <h2 class="serif sec-title">
        Historical People, Polities, Works & Events ({data.entities.length})
      </h2>
      <div class="card-grid">
        {#each data.entities as entity (entity.slug)}
          <div class="dir-card">
            <div class="card-meta tabular">
              {entity.kind.toUpperCase()} · {REGION_LABELS[entity.region]} · {entity.dateLabel}
              {#if entity.qid}· {entity.qid}{/if}
            </div>
            <h3 class="serif card-title">
              <a href={`/entity/${entity.slug}`}>{entity.name}</a>
            </h3>
            <p class="card-desc">{entity.shortBlurb}</p>
            <div class="card-links">
              <a href={`/entity/${entity.slug}`}>Read Entity Record →</a>
              <a href={`/?dossier=${entity.primaryDossierSlug}&year=${entity.focalYear}`}>
                Locate in Dossier ↗
              </a>
            </div>
          </div>
        {/each}
      </div>
    </section>

    <section class="block">
      <h2 class="serif sec-title">6 Human-First Spatial Lenses</h2>
      <div class="lens-grid">
        {#each MAP_LENSES as lensId (lensId)}
          {@const meta = LENS_META[lensId]}
          <a href={`/?lens=${lensId}`} class="lens-card" style:--lens-color={meta.color}>
            <div class="lens-head">
              <span class="dot"></span>
              <strong>{meta.label}</strong>
            </div>
            <p>{meta.question}</p>
          </a>
        {/each}
      </div>
    </section>

    <section class="block api-box">
      <h2 class="serif sec-title">Headless Static Edge API v1 (Web & Mobile)</h2>
      <p class="card-desc">
        Every route consumes strict Zod-verified JSON and HTTP-Range PMTiles directly from Cloudflare static edge:
      </p>
      <div class="api-links">
        <a href="/api/v1/manifest.json">/api/v1/manifest.json</a>
        <a href="/api/v1/atlas-index.json">/api/v1/atlas-index.json</a>
        <a href="/api/v1/archives.json">/api/v1/archives.json</a>
        <a href="/api/v1/entities-index.json">/api/v1/entities-index.json</a>
        <a href="/api/v1/trails.json">/api/v1/trails.json</a>
        <a href="/api/v1/cities.json">/api/v1/cities.json</a>
        <a href="/api/v1/peoples.json">/api/v1/peoples.json</a>
        <a href="/api/v1/polities-index.json">/api/v1/polities-index.json</a>
        <a href="/api/v1/ground/manifest.json">/api/v1/ground/manifest.json</a>
        <a href="/api/v1/runtime.json">/api/v1/runtime.json</a>
        <code class="api-endpoint" title="D1 FTS5 faceted search Worker endpoint">/api/v1/search</code>
        <code class="api-endpoint" title="D1 coordinate stratigraphy drill Worker endpoint">/api/v1/ground</code>
        <a href="/sitemap.xml">/sitemap.xml</a>
      </div>
    </section>
  </main>
</div>

<style>
  .explore-shell {
    min-height: 100dvh;
    background: var(--bg-canvas);
  }
  .explore-main {
    max-width: 1040px;
    margin: 0 auto;
    padding: 26px 22px 48px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  .kicker {
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent-peoples);
  }
  .title {
    margin: 4px 0 6px;
    font-size: clamp(28px, 3vw, 38px);
    line-height: 1.15;
  }
  .sub {
    margin: 0;
    font-size: 13.5px;
    color: var(--ink-muted);
  }
  .sec-title {
    margin: 0 0 12px;
    font-size: 22px;
  }
  .region-heading {
    margin: 16px 0 8px;
    font-size: 12.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--ink-muted);
  }
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
    gap: 12px;
  }
  .dir-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .card-meta {
    font-size: 11.5px;
    color: var(--ink-muted);
    font-weight: 600;
  }
  .card-title {
    margin: 0;
    font-size: 17.5px;
    line-height: 1.25;
  }
  .card-title a {
    color: var(--ink);
  }
  .card-desc {
    margin: 0;
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .card-links {
    margin-top: auto;
    padding-top: 6px;
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    font-size: 12px;
    font-weight: 600;
  }
  .lens-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 10px;
  }
  .lens-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-left: 4px solid var(--lens-color);
    border-radius: 9px;
    padding: 11px 13px;
    color: var(--ink);
    text-decoration: none;
  }
  .lens-card:hover {
    border-color: var(--lens-color);
    text-decoration: none;
  }
  .lens-head {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 4px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lens-color);
  }
  .lens-card p {
    margin: 0;
    font-size: 12.5px;
    color: var(--ink-secondary);
  }
  .api-box {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 16px 18px;
  }
  .api-links {
    margin-top: 10px;
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .api-links a,
  .api-endpoint {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
  }
  .api-endpoint {
    color: var(--accent-routes);
  }
  .almanac-search {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .almanac-head .sec-title {
    margin: 2px 0 0;
  }
  .almanac-input-row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .almanac-input {
    flex: 1;
    padding: 9px 12px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 14px;
    outline: none;
  }
  .almanac-input:focus {
    border-color: var(--accent-peoples);
    background: #ffffff;
  }
  .clear-search-btn {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 12.5px;
    font-weight: 600;
  }
  .almanac-empty {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--ink-muted);
  }
  .almanac-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
    gap: 9px;
    margin-top: 2px;
  }
  .almanac-card {
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    color: var(--ink);
    text-decoration: none;
  }
  .almanac-card:hover {
    border-color: var(--accent-peoples);
    background: #ffffff;
    text-decoration: none;
  }
  .almanac-meta {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    font-size: 10.5px;
    color: var(--ink-muted);
    font-weight: 600;
  }
  .hit-kind {
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent-peoples);
  }
  .almanac-title {
    font-size: 15.5px;
    line-height: 1.25;
  }
  .almanac-sub {
    font-size: 12px;
    color: var(--ink-secondary);
  }
  .almanac-snippet {
    font-size: 11.5px;
    color: var(--ink-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
