<script lang="ts">
import {
  type ArchivesIndex,
  type AtlasIndex,
  type Coords,
  type EntitySummary,
  formatYear,
  type HistoricalCity,
  type LanguagePoint,
  LENS_META,
  MAP_LENSES,
  type MapLens,
  type OriginTrail,
  REGION_LABELS,
  type RuntimeCapabilities,
  SEARCH_KIND_LABELS,
  type SearchDocKind,
  type SearchHit,
  type SearchResponse,
  type Year,
} from "@atlas/schema";
import { onMount } from "svelte";
import {
  eraBounds,
  getRuntimeCapabilities,
  queryGlobalSearch,
  type SearchEraId,
  type StaticSearchContext,
} from "#lib/runtime-client.ts";
import SearchFacetBar from "./SearchFacetBar.svelte";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples?: LanguagePoint[] | undefined;
  entities: EntitySummary[];
  trails: OriginTrail[];
  archives?: ArchivesIndex | null | undefined;
  lens: MapLens;
  activeSlug: string | null;
  onSelectLens: (lens: MapLens) => void;
  onSelectSearchHit?: ((hit: SearchHit) => void) | undefined;
  onSelectDossier?: ((slug: string, year?: Year) => void) | undefined;
  onSelectTrail?: ((slug: string) => void) | undefined;
  onSelectCity?: ((city: HistoricalCity) => void) | undefined;
  onSelectEntity?: ((entity: EntitySummary) => void) | undefined;
  onSelectArchiveSpot?: ((coords: Coords, year: Year, lens: MapLens, dossierSlug?: string) => void) | undefined;
  onSurpriseMe: () => void;
}

const {
  index,
  cities,
  peoples = [],
  entities,
  trails,
  archives = null,
  lens,
  activeSlug,
  onSelectLens,
  onSelectSearchHit,
  onSelectDossier,
  onSelectTrail,
  onSelectCity,
  onSelectEntity,
  onSelectArchiveSpot,
  onSurpriseMe,
}: Props = $props();

let query = $state("");
let searchOpen = $state(false);
let selectedKind = $state<SearchDocKind | undefined>(undefined);
let selectedEra = $state<SearchEraId>("all");
let activeIdx = $state(0);
let searchLoading = $state(false);
let searchResponse = $state<SearchResponse | null>(null);
let caps = $state<RuntimeCapabilities | null>(null);
let searchInput: HTMLInputElement | undefined = $state();
let searchWrapEl: HTMLDivElement | undefined = $state();
let listEl: HTMLUListElement | undefined = $state();
let searchSeq = 0;

onMount(() => {
  void getRuntimeCapabilities().then((c) => {
    caps = c;
  });
});

function openSearchPalette() {
  searchOpen = true;
  queueMicrotask(() => searchInput?.focus());
}

const searchCtx = $derived<StaticSearchContext>({
  index,
  trails,
  entities,
  cities,
  languages: peoples,
  archives,
});

async function runSearch() {
  const seq = ++searchSeq;
  searchLoading = true;
  try {
    const res = await queryGlobalSearch(
      { query, kind: selectedKind, ...eraBounds(selectedEra), limit: 16 },
      searchCtx,
    );
    if (seq !== searchSeq) return;
    searchResponse = res;
    activeIdx = 0;
  } finally {
    if (seq === searchSeq) searchLoading = false;
  }
}

$effect(() => {
  if (!searchOpen) return;
  query;
  selectedKind;
  selectedEra;
  cities;
  peoples;
  entities;
  archives;
  if (caps?.d1Search) {
    const timer = setTimeout(() => {
      void runSearch();
    }, 120);
    return () => clearTimeout(timer);
  }
  void runSearch();
});

function isEditable(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el as HTMLElement).isContentEditable;
}

function handleWindowKeydown(ev: KeyboardEvent) {
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
    ev.preventDefault();
    if (searchOpen && document.activeElement === searchInput) {
      searchOpen = false;
    } else {
      openSearchPalette();
    }
    return;
  }
  if (ev.key === "/" && !isEditable(document.activeElement)) {
    ev.preventDefault();
    openSearchPalette();
  } else if (ev.key === "Escape" && searchOpen) {
    searchOpen = false;
  }
}

function handleWindowClick(ev: MouseEvent) {
  if (!searchOpen) return;
  if (searchWrapEl && !searchWrapEl.contains(ev.target as Node)) {
    searchOpen = false;
  }
}

function fallbackHitAction(hit: SearchHit) {
  if (hit.kind === "trail" && hit.slug) {
    onSelectTrail?.(hit.slug);
  } else if (hit.kind === "dossier" && (hit.dossierSlug ?? hit.slug)) {
    onSelectDossier?.(hit.dossierSlug ?? hit.slug ?? "", hit.year);
  } else if (hit.kind === "entity") {
    const ent = entities.find((e) => e.slug === (hit.entitySlug ?? hit.slug));
    if (ent) onSelectEntity?.(ent);
    else if (hit.dossierSlug) onSelectDossier?.(hit.dossierSlug, hit.year);
  } else if (hit.kind === "city") {
    const city = cities.find((c) => `city:${c.name}:${c.country}` === hit.id);
    if (city) onSelectCity?.(city);
  } else if (hit.coords && hit.year !== undefined) {
    const targetLens: MapLens =
      hit.kind === "letter" || hit.kind === "volume" ? "voices" : "craft";
    onSelectArchiveSpot?.(hit.coords, hit.year, targetLens, hit.dossierSlug);
  } else if (hit.dossierSlug) {
    onSelectDossier?.(hit.dossierSlug, hit.year);
  }
}

function chooseHit(hit: SearchHit) {
  searchOpen = false;
  selectedKind = undefined;
  selectedEra = "all";
  if (onSelectSearchHit) {
    onSelectSearchHit(hit);
  } else {
    fallbackHitAction(hit);
  }
}

function scrollActiveRow() {
  queueMicrotask(() => {
    const row = listEl?.querySelector<HTMLElement>(`[data-hit-idx="${activeIdx}"]`);
    row?.scrollIntoView({ block: "nearest" });
  });
}

function handlePopoverKeydown(ev: KeyboardEvent) {
  const hits = searchResponse?.hits ?? [];
  if (ev.key === "ArrowDown") {
    ev.preventDefault();
    if (hits.length > 0) {
      activeIdx = (activeIdx + 1) % hits.length;
      scrollActiveRow();
    }
  } else if (ev.key === "ArrowUp") {
    ev.preventDefault();
    if (hits.length > 0) {
      activeIdx = (activeIdx - 1 + hits.length) % hits.length;
      scrollActiveRow();
    }
  } else if (ev.key === "Enter") {
    const picked = hits[activeIdx];
    if (picked) {
      ev.preventDefault();
      chooseHit(picked);
    }
  } else if (ev.key === "Escape") {
    ev.preventDefault();
    searchOpen = false;
  }
}
</script>

<svelte:window onkeydown={handleWindowKeydown} onclick={handleWindowClick} />

<header class="topbar">
  <div class="brand">
    <a href="/" class="brand-link">
      <span class="brand-mark">◈</span>
      <span class="serif brand-title">Atlas <em>of</em> When</span>
    </a>
    <a href="/explore" class="directory-link" title="Browse all regions, dossiers, and trails">
      Directory
    </a>
    <span class="corpus-pill tabular" title="Seeded datasets compiled offline">
      {index.stats.politiesCount.toLocaleString()} polities · {index.stats.citiesCount.toLocaleString()} cities · {index.stats.languagesCount.toLocaleString()} tongues
    </span>
  </div>

  <nav class="lens-bar" aria-label="Spatial Lenses">
    {#each MAP_LENSES as id (id)}
      {@const meta = LENS_META[id]}
      <button
        type="button"
        class="lens-btn"
        class:active={lens === id}
        style:--lens-color={meta.color}
        title={meta.question}
        onclick={() => onSelectLens(id)}
      >
        <span class="lens-dot"></span>
        <span>{meta.label}</span>
      </button>
    {/each}
  </nav>

  <div class="actions">
    <div class="search-wrap" bind:this={searchWrapEl}>
      <button
        type="button"
        class="search-trigger"
        onclick={() => {
          if (searchOpen) searchOpen = false;
          else openSearchPalette();
        }}
      >
        <span>
          {caps && caps.indexedDocs > 0
            ? `Search ${caps.indexedDocs.toLocaleString()} records`
            : "Search Atlas"}
        </span>
        <kbd>/</kbd>
      </button>

      {#if searchOpen}
        <div
          class="search-popover"
          role="dialog"
          tabindex="-1"
          aria-label="Global Faceted Search"
          onkeydown={handlePopoverKeydown}
        >
          <input
            bind:this={searchInput}
            bind:value={query}
            type="search"
            placeholder="Muziris, Mughal, Tipu Sultan, Swahili, 1543..."
            class="search-input"
            aria-label="Search polities, cities, languages, dossiers, and primary archives"
          />

          <div class="facet-box">
            <SearchFacetBar
              response={searchResponse}
              d1Search={caps?.d1Search ?? false}
              bind:kind={selectedKind}
              bind:era={selectedEra}
              loading={searchLoading}
            />
          </div>

          <ul bind:this={listEl} class="search-list" role="listbox">
            {#if searchResponse && searchResponse.hits.length === 0}
              <li class="empty-hits">
                No records match this query & filter combination. Try clearing a category or era.
              </li>
            {:else if searchResponse}
              {#each searchResponse.hits as hit, idx (hit.id)}
                <li role="option" aria-selected={idx === activeIdx}>
                  <button
                    type="button"
                    data-hit-idx={idx}
                    class="search-row"
                    class:active-nav={idx === activeIdx}
                    class:current={Boolean(activeSlug && (hit.dossierSlug === activeSlug || hit.slug === activeSlug))}
                    onclick={() => chooseHit(hit)}
                    onmouseenter={() => (activeIdx = idx)}
                  >
                    <div class="row-top">
                      <span class="kind-badge">{SEARCH_KIND_LABELS[hit.kind]}</span>
                      <span class="row-right tabular">
                        {#if hit.region}
                          <span>{REGION_LABELS[hit.region]}</span>
                        {/if}
                        {#if hit.year !== undefined}
                          <span>{formatYear(hit.year)}</span>
                        {/if}
                      </span>
                    </div>
                    <span class="row-title">{hit.title}</span>
                    <span class="row-meta">{hit.subtitle}</span>
                    {#if hit.snippet}
                      <span class="row-snippet">{hit.snippet}</span>
                    {/if}
                  </button>
                </li>
              {/each}
            {/if}
          </ul>

          <div class="palette-foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> navigate · <kbd>↵</kbd> open · <kbd>Esc</kbd> close</span>
            <span><kbd>⌘K</kbd> / <kbd>/</kbd></span>
          </div>
        </div>
      {/if}
    </div>

    <button type="button" class="surprise-btn" onclick={onSurpriseMe}>Surprise me ✦</button>
  </div>
</header>

<style>
  .topbar {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 14px;
    padding: 8px 14px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    flex-wrap: wrap;
  }
  .brand-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ink);
    text-decoration: none;
  }
  .brand-mark {
    color: var(--accent-shocks);
    font-size: 18px;
  }
  .brand-title {
    font-size: 18.5px;
    font-weight: 700;
  }
  .directory-link {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-secondary);
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
  }
  .directory-link:hover {
    border-color: var(--border-strong);
    text-decoration: none;
  }
  .corpus-pill {
    font-size: 11px;
    color: var(--ink-muted);
    background: var(--bg-subtle);
    padding: 3px 8px;
    border-radius: 999px;
  }
  .lens-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .lens-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-surface);
    font-size: 12px;
    font-weight: 500;
    color: var(--ink-secondary);
    transition: all 0.14s ease;
  }
  .lens-btn:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .lens-btn.active {
    background: var(--ink);
    color: #ffffff;
    border-color: var(--ink);
  }
  .lens-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--lens-color);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }
  .search-trigger {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg-canvas);
    color: var(--ink-muted);
    font-size: 12.5px;
  }
  .search-trigger kbd,
  .palette-foot kbd {
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    padding: 0 5px;
    font-size: 10.5px;
    background: var(--bg-surface);
  }
  .search-popover {
    position: absolute;
    top: calc(100% + 4px);
    right: 14px;
    width: min(520px, calc(100vw - 28px));
    max-height: calc(100dvh - 120px);
    display: flex;
    flex-direction: column;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: 11px;
    box-shadow: var(--shadow-lg);
    padding: 10px;
    z-index: 40;
  }
  .search-input {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 7px;
    font-size: 13.5px;
    outline: none;
  }
  .search-input:focus {
    border-color: var(--accent-peoples);
  }
  .facet-box {
    margin-top: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border);
  }
  .search-list {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    flex: 1 1 auto;
    min-height: 0;
    max-height: 330px;
    overflow-y: auto;
  }
  .empty-hits {
    padding: 14px 8px;
    font-size: 12.5px;
    color: var(--ink-muted);
    text-align: center;
  }
  .search-row {
    width: 100%;
    text-align: left;
    border: none;
    background: transparent;
    padding: 7px 8px;
    border-radius: 7px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .search-row.active-nav,
  .search-row:hover {
    background: var(--bg-subtle);
  }
  .search-row.current {
    box-shadow: inset 3px 0 0 var(--accent-shocks);
  }
  .row-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .kind-badge {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent-peoples);
  }
  .row-right {
    display: flex;
    gap: 6px;
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  .row-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
  }
  .row-meta {
    font-size: 11.5px;
    color: var(--ink-secondary);
  }
  .row-snippet {
    font-size: 11px;
    color: var(--ink-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .palette-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid var(--border);
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  .surprise-btn {
    padding: 5px 11px;
    border-radius: 7px;
    border: 1px solid var(--accent-shocks);
    background: var(--accent-shocks);
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
  }
  .surprise-btn:hover {
    filter: brightness(1.06);
  }
</style>
