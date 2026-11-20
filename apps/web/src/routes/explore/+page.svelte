<script lang="ts">
import {
  type ArchivesIndex,
  ArchivesIndexSchema,
  type EntityRecordKind,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  HistoricalCitiesSchema,
  type HistoricalCity,
  type LanguagePoint,
  LanguagePointsSchema,
  LENS_META,
  MAP_LENSES,
  type MapLens,
  REGION_LABELS,
  type RuntimeCapabilities,
  SEARCH_KIND_LABELS,
  type SearchDocKind,
  type SearchResponse,
  WORLD_REGIONS,
  type WorldRegion,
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
  SEARCH_ERAS,
  type SearchEraId,
  searchHitHref,
} from "#lib/runtime-client.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const ENTITY_KINDS: readonly { id: EntityRecordKind; label: string }[] = [
  { id: "person", label: "People" },
  { id: "polity", label: "Polities" },
  { id: "work", label: "Works" },
  { id: "artifact", label: "Artifacts" },
  { id: "place", label: "Places" },
  { id: "event", label: "Events" },
];

let mounted = $state(false);
let query = $state("");
let selectedKind = $state<SearchDocKind | undefined>(undefined);
let selectedEra = $state<SearchEraId>("all");
let cities = $state<HistoricalCity[]>([]);
let peoples = $state<LanguagePoint[]>([]);
let loadedEntities = $state<EntitySummary[] | null>(null);
let archives = $state<ArchivesIndex | null>(null);
let archivesLoading = $state(true);
let geoLoaded = $state(false);
let caps = $state<RuntimeCapabilities | null>(null);
let searchResponse = $state<SearchResponse | null>(null);
let searchLoading = $state(false);
let searchSeq = 0;

// Discovery Matrix filters for Dossiers
let matrixRegion = $state<WorldRegion | "all">("all");
let matrixEra = $state<SearchEraId>("all");
let matrixLens = $state<MapLens | "all">("all");

// Serendipity spotlight rotation
let gemSeed = $state(0);

// Entity catalog filters & pagination
let entityQuery = $state("");
let entityKindFilter = $state<EntityRecordKind | "all">("all");
let entityRegionFilter = $state<WorldRegion | "all">("all");
let entityLimit = $state(36);

const catalogEntities = $derived(loadedEntities ?? data.featuredEntities);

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
        index: { dossiers: data.dossiers },
        trails: data.trails,
        entities: catalogEntities,
        cities,
        languages: peoples,
        archives,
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
  void fetch("/api/v1/entities-index.json")
    .then(async (res) => {
      if (!res.ok) return;
      loadedEntities = EntitySummariesSchema.parse(await res.json());
    })
    .catch(() => {});
  void fetch("/api/v1/archives.json")
    .then(async (res) => {
      if (!res.ok) return;
      archives = ArchivesIndexSchema.parse(await res.json());
    })
    .catch(() => {
      archives = null;
    })
    .finally(() => {
      archivesLoading = false;
    });
});

$effect(() => {
  if (!mounted || typeof window === "undefined") return;
  query;
  selectedKind;
  selectedEra;
  cities;
  peoples;
  archives;
  catalogEntities;
  if (caps?.d1Search) {
    const timer = setTimeout(() => {
      void runAlmanacSearch();
    }, 120);
    return () => clearTimeout(timer);
  }
  void runAlmanacSearch();
});

const serendipityPicks = $derived.by(() => {
  const dossiers = data.dossiers;
  const ents = catalogEntities;
  const pickedDossiers: typeof dossiers = [];
  const usedRegions = new Set<WorldRegion>();
  const startD = (gemSeed * 3) % Math.max(1, dossiers.length);
  for (let pass = 0; pass < 2 && pickedDossiers.length < 3; pass += 1) {
    for (let i = 0; i < dossiers.length && pickedDossiers.length < 3; i += 1) {
      const d = dossiers[(startD + i * 5) % dossiers.length];
      if (!d || pickedDossiers.some((x) => x.slug === d.slug)) continue;
      if (pass === 0 && usedRegions.has(d.region)) continue;
      usedRegions.add(d.region);
      pickedDossiers.push(d);
    }
  }
  const pickedEntities: EntitySummary[] = [];
  const startE = (gemSeed * 7 + 5) % Math.max(1, ents.length);
  for (let i = 0; i < ents.length && pickedEntities.length < 3; i += 1) {
    const e = ents[(startE + i * 11) % ents.length];
    if (!e || pickedEntities.some((x) => x.slug === e.slug)) continue;
    pickedEntities.push(e);
  }
  return { dossiers: pickedDossiers, entities: pickedEntities };
});

const filteredDossiers = $derived.by(() => {
  const bounds = eraBounds(matrixEra);
  return data.dossiers.filter((d) => {
    if (matrixRegion !== "all" && d.region !== matrixRegion) return false;
    if (matrixLens !== "all" && !d.lenses.includes(matrixLens)) return false;
    if (bounds.yearFrom !== undefined && d.focalYear < bounds.yearFrom) return false;
    if (bounds.yearTo !== undefined && d.focalYear > bounds.yearTo) return false;
    return true;
  });
});

const dossiersByRegion = $derived.by(() => {
  return WORLD_REGIONS.map((region) => ({
    region,
    label: REGION_LABELS[region],
    items: filteredDossiers
      .filter((d) => d.region === region)
      .sort((a, b) => a.focalYear - b.focalYear),
  })).filter((group) => group.items.length > 0);
});

const filteredEntities = $derived.by(() => {
  const q = entityQuery.trim().toLowerCase();
  return catalogEntities.filter((e) => {
    if (entityKindFilter !== "all" && e.kind !== entityKindFilter) return false;
    if (entityRegionFilter !== "all" && e.region !== entityRegionFilter) return false;
    if (q !== "") {
      const hay = `${e.name} ${e.nativeLabel ?? ""} ${e.subtitle} ${e.shortBlurb}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const visibleEntities = $derived(filteredEntities.slice(0, entityLimit));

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
      itemListElement: data.dossiers.map((d, i) => ({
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
  description={`Explore ${data.stats.dossiersCount} historical dossiers, ${data.stats.trailsCount} everyday origin trails, ${data.stats.citiesCount.toLocaleString()} city timelines, and ${data.stats.politiesCount.toLocaleString()} polities.`}
  canonicalPath="/explore"
  {jsonLd}
/>

<div class="explore-shell">
  <MiniNav globeHref="/" showDirectory={false} ctaHref="/" ctaLabel="← Back to 3D Globe" />

  <main class="explore-main">
    <header class="hero">
      <div class="kicker">Almanac & Archival Directory</div>
      <h1 class="serif title">Browse World Dossiers, Figures & Origin Trails</h1>
      <p class="sub tabular">
        {data.stats.politiesCount.toLocaleString()} historical polities ·
        {data.stats.citiesCount.toLocaleString()} Chandler/Modelski cities ·
        {data.stats.languagesCount.toLocaleString()} Glottolog languages ·
        {data.stats.dossiersCount} flagship dossiers ·
        {data.totalEntitiesCount.toLocaleString()} entity records ·
        {data.stats.trailsCount} origin trails ·
        {data.stats.museumCount.toLocaleString()} CC0 museum & mint works
      </p>
    </header>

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
          placeholder={`Search ${data.stats.politiesCount.toLocaleString()} polities, ${data.stats.citiesCount.toLocaleString()} cities, ${data.stats.languagesCount.toLocaleString()} languages, ${data.stats.dossiersCount} dossiers, letters, artifacts...`}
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

    <section class="serendipity-box" aria-label="Hidden Gems and Serendipity Picks">
      <div class="serendipity-head">
        <div>
          <div class="kicker">Curated Serendipity</div>
          <h2 class="serif sec-title">Hidden Gems & Unexpected Threads</h2>
        </div>
        <button type="button" class="shuffle-btn" onclick={() => (gemSeed += 1)}>
          Shuffle Picks ↻
        </button>
      </div>

      <div class="serendipity-grid">
        {#each serendipityPicks.dossiers as d (d.slug)}
          <a href={`/dossier/${d.slug}`} class="gem-card">
            <div class="gem-top tabular">
              <span class="gem-pill">Dossier</span>
              <span>{REGION_LABELS[d.region]} · {formatYear(d.focalYear)}</span>
            </div>
            <strong class="serif gem-title">{d.title}</strong>
            <span class="gem-desc">{d.subtitle}</span>
          </a>
        {/each}
        {#each serendipityPicks.entities as ent (ent.slug)}
          <a href={`/entity/${ent.slug}`} class="gem-card">
            <div class="gem-top tabular">
              <span class="gem-pill entity-pill">{ent.kind}</span>
              <span>{REGION_LABELS[ent.region]} · {ent.dateLabel}</span>
            </div>
            <strong class="serif gem-title">{ent.name} ✦</strong>
            <span class="gem-desc">{ent.subtitle}</span>
          </a>
        {/each}
      </div>
    </section>

    <section class="block">
      <div class="kicker">Everyday History</div>
      <h2 class="serif sec-title">Everyday Origin Trails</h2>
      <div class="card-grid">
        {#each data.trails as trail (trail.slug)}
          <div class="dir-card trail-accent-card" style:--accent={trail.accentColor}>
            <div class="card-meta tabular">
              {trail.everydayItem} · {trail.stops.length} stops · {formatYearSpan(trail.yearSpan[0], trail.yearSpan[1])}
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

    <section class="block" aria-label="Historical Dossiers Discovery Matrix">
      <div class="matrix-header">
        <div>
          <div class="kicker">Thematic Lens × Era × Region Matrix</div>
          <h2 class="serif sec-title">
            Historical Dossiers ({filteredDossiers.length} of {data.dossiers.length})
          </h2>
        </div>
        {#if matrixRegion !== "all" || matrixEra !== "all" || matrixLens !== "all"}
          <button
            type="button"
            class="reset-matrix-btn"
            onclick={() => {
              matrixRegion = "all";
              matrixEra = "all";
              matrixLens = "all";
            }}
          >
            Reset Matrix Filters
          </button>
        {/if}
      </div>

      <div class="matrix-bar">
        <div class="matrix-row">
          <span class="matrix-label">Lens</span>
          <div class="pill-row">
            <button
              type="button"
              class="filter-pill"
              class:active={matrixLens === "all"}
              onclick={() => (matrixLens = "all")}
            >
              All Lenses
            </button>
            {#each MAP_LENSES as lensId (lensId)}
              <button
                type="button"
                class="filter-pill"
                class:active={matrixLens === lensId}
                style:--pill-accent={LENS_META[lensId].color}
                onclick={() => (matrixLens = matrixLens === lensId ? "all" : lensId)}
              >
                <span class="pill-dot" style:background={LENS_META[lensId].color}></span>
                {LENS_META[lensId].shortLabel}
              </button>
            {/each}
          </div>
        </div>

        <div class="matrix-row">
          <span class="matrix-label">Era</span>
          <div class="pill-row">
            {#each SEARCH_ERAS as era (era.id)}
              <button
                type="button"
                class="filter-pill"
                class:active={matrixEra === era.id}
                onclick={() => (matrixEra = era.id)}
              >
                {era.shortLabel}
              </button>
            {/each}
          </div>
        </div>

        <div class="matrix-row">
          <span class="matrix-label">Region</span>
          <div class="pill-row">
            <button
              type="button"
              class="filter-pill"
              class:active={matrixRegion === "all"}
              onclick={() => (matrixRegion = "all")}
            >
              All Regions
            </button>
            {#each WORLD_REGIONS as reg (reg)}
              <button
                type="button"
                class="filter-pill"
                class:active={matrixRegion === reg}
                onclick={() => (matrixRegion = matrixRegion === reg ? "all" : reg)}
              >
                {REGION_LABELS[reg]}
              </button>
            {/each}
          </div>
        </div>
      </div>

      {#if dossiersByRegion.length === 0}
        <p class="empty-matrix">No dossiers match this exact Lens × Era × Region combination.</p>
      {:else}
        {#each dossiersByRegion as group (group.region)}
          <h3 class="region-heading">{group.label}</h3>
          <div class="card-grid">
            {#each group.items as d (d.slug)}
              <div class="dir-card">
                <div class="card-meta tabular">
                  {d.eraLabel} · Focal {formatYear(d.focalYear)} · {d.counts.entities} cards · {d.counts.voices} voices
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
      {/if}
    </section>

    <section class="block" aria-label="Historical Entity Catalog">
      <div class="matrix-header">
        <div>
          <div class="kicker">Knowledge Graph Directory</div>
          <h2 class="serif sec-title">
            Historical People, Polities, Works & Events ({filteredEntities.length} of {data.totalEntitiesCount})
          </h2>
        </div>
      </div>

      <div class="entity-controls">
        <input
          type="search"
          bind:value={entityQuery}
          placeholder="Filter people, polities, books, artifacts, cities..."
          class="entity-search-input"
          aria-label="Filter entity catalog"
          oninput={() => (entityLimit = 36)}
        />
        <select
          bind:value={entityRegionFilter}
          class="entity-select"
          aria-label="Filter entities by region"
          onchange={() => (entityLimit = 36)}
        >
          <option value="all">All Regions</option>
          {#each WORLD_REGIONS as reg (reg)}
            <option value={reg}>{REGION_LABELS[reg]}</option>
          {/each}
        </select>
      </div>

      <div class="pill-row entity-kind-bar">
        <button
          type="button"
          class="filter-pill"
          class:active={entityKindFilter === "all"}
          onclick={() => {
            entityKindFilter = "all";
            entityLimit = 36;
          }}
        >
          All Kinds
        </button>
        {#each ENTITY_KINDS as k (k.id)}
          <button
            type="button"
            class="filter-pill"
            class:active={entityKindFilter === k.id}
            onclick={() => {
              entityKindFilter = entityKindFilter === k.id ? "all" : k.id;
              entityLimit = 36;
            }}
          >
            {k.label}
          </button>
        {/each}
      </div>

      {#if visibleEntities.length === 0}
        <p class="empty-matrix">No entity records match your current filters.</p>
      {:else}
        <div class="card-grid">
          {#each visibleEntities as entity (entity.slug)}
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
        {#if filteredEntities.length > entityLimit}
          <div class="load-more-row">
            <button
              type="button"
              class="load-more-btn"
              onclick={() => (entityLimit += 48)}
            >
              Show more records ({filteredEntities.length - entityLimit} remaining)
            </button>
          </div>
        {/if}
      {/if}
    </section>

    {#if archivesLoading}
      <section class="archives-loading" aria-live="polite">
        <div class="kicker">Primary Archives & CC0 Museum Cabinet</div>
        <p>Loading CC0 museum objects, Paper Lanterns correspondence volumes, and Project Akshara books…</p>
      </section>
    {:else}
      <ArchivesGateway {archives} />
    {/if}

    <section class="block">
      <div class="kicker">Spatial Cartography</div>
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
    max-width: 1060px;
    margin: 0 auto;
    padding: 30px 24px 60px;
    display: flex;
    flex-direction: column;
    gap: 32px;
  }
  .kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--accent-peoples);
  }
  .title {
    margin: 5px 0 8px;
    font-size: clamp(30px, 3.2vw, 42px);
    line-height: 1.12;
    font-weight: 600;
  }
  .sub {
    margin: 0;
    font-size: 13.5px;
    color: var(--ink-muted);
    max-width: 78ch;
  }
  .sec-title {
    margin: 3px 0 12px;
    font-size: 24px;
    line-height: 1.2;
  }
  /* Serendipity Spotlight */
  .serendipity-box {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-top: 3px solid var(--accent-beliefs);
    border-radius: 12px;
    padding: 18px 20px;
    box-shadow: var(--shadow-sm);
  }
  .serendipity-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .serendipity-head .sec-title {
    margin-bottom: 0;
  }
  .shuffle-btn,
  .reset-matrix-btn,
  .load-more-btn {
    padding: 6px 13px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    color: var(--ink);
    font-size: 12px;
    font-weight: 600;
  }
  .shuffle-btn:hover,
  .reset-matrix-btn:hover,
  .load-more-btn:hover {
    border-color: var(--accent-peoples);
    color: var(--accent-peoples);
    background: var(--bg-surface);
  }
  .serendipity-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 10px;
  }
  .gem-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 14px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--ink);
    text-decoration: none;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .gem-card:hover {
    border-color: var(--accent-beliefs);
    background: var(--bg-surface);
    text-decoration: none;
  }
  .gem-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .gem-pill {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--wash-beliefs);
    color: var(--accent-beliefs);
  }
  .gem-pill.entity-pill {
    background: var(--wash-peoples);
    color: var(--accent-peoples);
  }
  .gem-title {
    font-size: 16.5px;
    line-height: 1.24;
  }
  .gem-desc {
    font-size: 12.5px;
    color: var(--ink-secondary);
  }
  /* Matrix Filters */
  .matrix-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .matrix-header .sec-title {
    margin-bottom: 0;
  }
  .matrix-bar {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 13px 16px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    margin-bottom: 14px;
  }
  .matrix-row {
    display: grid;
    grid-template-columns: 58px 1fr;
    align-items: center;
    gap: 10px;
  }
  @media (max-width: 600px) {
    .matrix-row {
      grid-template-columns: 1fr;
      gap: 4px;
    }
  }
  .matrix-label {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
  }
  .pill-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .filter-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--ink-secondary);
    font-size: 12px;
    font-weight: 500;
  }
  .filter-pill:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .filter-pill.active {
    background: var(--ink);
    border-color: var(--ink);
    color: #faf8f4;
  }
  .pill-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .empty-matrix {
    padding: 18px;
    border-radius: 10px;
    border: 1px dashed var(--border-strong);
    background: var(--bg-surface);
    color: var(--ink-muted);
    font-size: 13.5px;
  }
  .entity-controls {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 9px;
  }
  .entity-search-input {
    flex: 1 1 260px;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    font-size: 13.5px;
    color: var(--ink);
  }
  .entity-select {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    font-size: 13px;
    color: var(--ink);
  }
  .entity-kind-bar {
    margin-bottom: 14px;
  }
  .load-more-row {
    margin-top: 16px;
    display: flex;
    justify-content: center;
  }
  .archives-loading {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 18px 20px;
  }
  .archives-loading p {
    margin: 6px 0 0;
    font-size: 13.5px;
    color: var(--ink-muted);
  }
  .region-heading {
    margin: 18px 0 9px;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
  }
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(295px, 1fr));
    gap: 13px;
  }
  .dir-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 15px 17px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    box-shadow: var(--shadow-sm);
    transition: border-color 0.14s ease;
  }
  .dir-card:hover {
    border-color: var(--border-strong);
  }
  .trail-accent-card {
    border-left: 3.5px solid var(--accent);
  }
  .card-meta {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-muted);
    font-weight: 500;
  }
  .card-title {
    margin: 0;
    font-size: 18px;
    line-height: 1.24;
  }
  .card-title a {
    color: var(--ink);
  }
  .card-title a:hover {
    color: var(--accent-peoples);
  }
  .card-desc {
    margin: 0;
    font-size: 13.2px;
    line-height: 1.52;
    color: var(--ink-secondary);
  }
  .card-links {
    margin-top: auto;
    padding-top: 7px;
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    font-size: 12px;
    font-weight: 600;
  }
  .lens-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
    gap: 11px;
  }
  .lens-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-left: 4px solid var(--lens-color);
    border-radius: 10px;
    padding: 13px 15px;
    color: var(--ink);
    text-decoration: none;
    box-shadow: var(--shadow-sm);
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
    border-radius: 11px;
    padding: 18px 20px;
  }
  .api-links {
    margin-top: 10px;
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .api-links a,
  .api-endpoint {
    font-family: var(--font-mono);
    font-size: 11.5px;
    padding: 4px 9px;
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
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-shadow: var(--shadow-sm);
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
    padding: 10px 13px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 14px;
    outline: none;
  }
  .almanac-input:focus {
    border-color: var(--accent-peoples);
    background: var(--bg-surface);
  }
  .clear-search-btn {
    padding: 9px 13px;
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
    gap: 10px;
    margin-top: 2px;
  }
  .almanac-card {
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 11px 13px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    color: var(--ink);
    text-decoration: none;
  }
  .almanac-card:hover {
    border-color: var(--accent-peoples);
    background: var(--bg-surface);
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
    font-size: 16px;
    line-height: 1.24;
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
