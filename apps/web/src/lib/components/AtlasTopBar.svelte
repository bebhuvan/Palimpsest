<script lang="ts">
import {
  type ArchivesIndex,
  type AtlasIndex,
  type Coords,
  type EntitySummary,
  formatYear,
  type HistoricalCity,
  type LanguagePoint,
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
import SiteHeader from "./SiteHeader.svelte";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples?: LanguagePoint[] | undefined;
  entities: EntitySummary[];
  trails: OriginTrail[];
  archives?: ArchivesIndex | null | undefined;
  activeSlug: string | null;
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
  activeSlug,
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

<SiteHeader>
  {#snippet actions()}
    <div class="search-wrap" bind:this={searchWrapEl}>
      <button
        type="button"
        class="search-trigger"
        aria-haspopup="dialog"
        aria-expanded={searchOpen}
        onclick={() => {
          if (searchOpen) searchOpen = false;
          else openSearchPalette();
        }}
      >
        <svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.8" fill="none" stroke="currentColor" stroke-width="1.5"></circle><path d="M12.4 12.4l3.6 3.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg>
        <span class="trigger-text">Search people, places, letters, years</span>
        <kbd>/</kbd>
      </button>

      {#if searchOpen}
        <div
          class="search-popover"
          role="dialog"
          tabindex="-1"
          aria-label="Search the atlas"
          onkeydown={handlePopoverKeydown}
        >
          <label class="search-line">
            <svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.8" fill="none" stroke="#2443C9" stroke-width="1.5"></circle><path d="M12.4 12.4l3.6 3.6" stroke="#2443C9" stroke-width="1.5" stroke-linecap="round"></path></svg>
            <span class="visually-hidden">Search the atlas</span>
            <input
              bind:this={searchInput}
              bind:value={query}
              type="search"
              placeholder="Muziris, Mughal, Tipu Sultan, 1543"
              class="search-input"
            />
            <button type="button" class="close-search" aria-label="Close search" onclick={() => (searchOpen = false)}>
              <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="#3A4664" stroke-width="1.5" stroke-linecap="round"></path></svg>
            </button>
          </label>

          <div class="facet-box">
            <SearchFacetBar
              response={searchResponse}
              d1Search={caps?.d1Search ?? false}
              bind:kind={selectedKind}
              bind:era={selectedEra}
              loading={searchLoading}
            />
          </div>

          <ul bind:this={listEl} class="search-list" role="listbox" aria-label="Results">
            {#if searchResponse && searchResponse.hits.length === 0}
              <li class="empty-hits">Nothing matches yet. Try another spelling, or clear a filter.</li>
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
                    <span class="row-main">
                      <span class="row-title">{hit.title}</span>
                      <span class="row-meta">
                        {[hit.region ? REGION_LABELS[hit.region] : "", hit.year !== undefined ? formatYear(hit.year) : "", hit.subtitle]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span class="row-kind">{SEARCH_KIND_LABELS[hit.kind]}</span>
                  </button>
                </li>
              {/each}
            {/if}
          </ul>

          <div class="palette-foot">
            <span>↑↓ to move · Enter to open</span>
            <a href={`/explore?q=${encodeURIComponent(query)}`}>
              {searchResponse ? `All ${searchResponse.total.toLocaleString()} results →` : "All results →"}
            </a>
          </div>
        </div>
      {/if}
    </div>

    <button type="button" class="surprise-btn" onclick={onSurpriseMe}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v3M7 10v3M1 7h3M10 7h3M2.8 2.8l1.6 1.6M9.6 9.6l1.6 1.6M2.8 11.2l1.6-1.6M9.6 4.4l1.6-1.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path></svg>
      <span>Surprise me</span>
    </button>
  {/snippet}
</SiteHeader>

<style>
  .search-wrap {
    position: relative;
    flex: 1 1 320px;
    max-width: 520px;
  }
  .search-trigger {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 8px 0 14px;
    border: 1px solid transparent;
    border-radius: var(--r-input);
    background: var(--field);
    color: var(--muted);
    font-size: 15px;
    text-align: left;
  }
  .trigger-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  kbd {
    flex: none;
    font: inherit;
    font-size: 12px;
    color: var(--muted);
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    border: 1px solid var(--line-strong);
    background: var(--paper);
  }
  .search-popover {
    position: absolute;
    top: -1px;
    left: 0;
    right: 0;
    z-index: 60;
    min-width: 380px;
    display: flex;
    flex-direction: column;
    max-height: min(78vh, 640px);
    background: var(--paper);
    border: 1px solid #c9d2ea;
    border-radius: 14px;
    box-shadow:
      0 0 0 4px rgba(36, 67, 201, 0.08),
      0 18px 40px rgba(15, 26, 58, 0.1);
    overflow: hidden;
  }
  .search-line {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 46px;
    padding: 0 6px 0 14px;
    border-bottom: 1px solid var(--line);
  }
  .search-input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 15px;
  }
  .close-search {
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: var(--r-control);
    background: var(--field);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .facet-box {
    flex: none;
    padding: 8px 12px 4px;
    border-bottom: 1px solid var(--line);
  }
  .search-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    list-style: none;
    margin: 0;
    padding: 6px;
  }
  .empty-hits {
    padding: 18px 12px;
    font-size: 14px;
    color: var(--muted);
  }
  .search-row {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    padding: 9px 10px;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    text-align: left;
  }
  .search-row.active-nav {
    background: var(--paper-2);
  }
  .search-row.current .row-title {
    color: var(--cobalt);
  }
  .row-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .row-title {
    font-size: 14.5px;
    font-weight: 500;
    color: var(--ink);
  }
  .row-meta {
    font-size: 12.5px;
    color: var(--muted);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .row-kind {
    font-size: 12.5px;
    color: var(--muted);
  }
  .palette-foot {
    flex: none;
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
    font-size: 12.5px;
    color: var(--muted);
  }
  .palette-foot a {
    font-weight: 500;
  }
  .surprise-btn {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    padding: 0 6px;
    border: 0;
    background: transparent;
    color: var(--cobalt);
    font-size: 14.5px;
    font-weight: 500;
  }
  @media (max-width: 860px) {
    .search-wrap {
      position: static;
      flex: 0 0 44px;
    }
    .search-trigger {
      width: 44px;
      padding: 0;
      justify-content: center;
      background: transparent;
      color: var(--ink);
    }
    .trigger-text,
    kbd {
      display: none;
    }
    .search-popover {
      position: fixed;
      inset: 0;
      min-width: 0;
      max-height: none;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }
    .search-line {
      height: 60px;
    }
    .search-input {
      font-family: var(--serif);
      font-size: 19px;
    }
    .surprise-btn span {
      display: none;
    }
    .surprise-btn {
      width: 44px;
      justify-content: center;
    }
  }
</style>
