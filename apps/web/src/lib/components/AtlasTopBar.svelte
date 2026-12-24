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
  nearestWorldYear,
  type OriginTrail,
  type OriginTrailSummary,
  readSearchTime,
  REGION_LABELS,
  type RuntimeCapabilities,
  SEARCH_KIND_LABELS,
  type SearchDocKind,
  type SearchHit,
  type SearchResponse,
  worldYearSlug,
  type Year,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import {
  eraBounds,
  getRuntimeCapabilities,
  queryGlobalSearch,
  type SearchEraId,
  type StaticSearchContext,
} from "#lib/runtime-client.ts";
import SearchFacetBar from "./SearchFacetBar.svelte";
import Icon from "./Icon.svelte";
import SiteHeader from "./SiteHeader.svelte";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples?: LanguagePoint[] | undefined;
  entities: EntitySummary[];
  trails: readonly (OriginTrail | OriginTrailSummary)[];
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

/** A date or a named period leads to that year's side-by-side page. */
const askedTime = $derived(readSearchTime(query));
const askedYear = $derived(askedTime ? nearestWorldYear(askedTime.focus) : null);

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

<SiteHeader current="atlas" onSea onSurprise={onSurpriseMe}>
  {#snippet search()}
    <div class="search-wrap" bind:this={searchWrapEl}>
      <button
        type="button"
        class="search-line"
        aria-label="Search people, places, letters, years"
        aria-haspopup="dialog"
        aria-expanded={searchOpen}
        onclick={() => {
          if (searchOpen) searchOpen = false;
          else openSearchPalette();
        }}
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"
          ><circle cx="7" cy="7" r="5.25" /><path d="M11 11l3.5 3.5" /></svg
        >
        <span class="hint">People, places, years</span><kbd aria-hidden="true">/</kbd>
      </button>

      {#if searchOpen}
        <div
          class="search-popover"
          role="dialog"
          tabindex="-1"
          aria-label="Search the atlas"
          onkeydown={handlePopoverKeydown}
        >
          <label class="search-field">
            <Icon name="search" size={18} />
            <span class="visually-hidden">Search the atlas</span>
            <input
              bind:this={searchInput}
              bind:value={query}
              type="search"
              placeholder="Muziris, Mughal, Tipu Sultan, 1543"
              class="search-input"
            />
            <button type="button" class="gz-medal" aria-label="Close search" onclick={() => (searchOpen = false)}>
              <Icon name="close" size={14} />
            </button>
          </label>

          <div class="facet-box">
            <SearchFacetBar
              response={searchResponse}
              bind:kind={selectedKind}
              bind:era={selectedEra}
              loading={searchLoading}
            />
          </div>

          {#if askedYear !== null}
            <a class="year-door" href={`/world/${worldYearSlug(askedYear)}`}>
              <span class="row-title">The world in {formatYear(askedYear)}</span>
              <span class="row-meta">Every region side by side</span>
            </a>
          {/if}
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

  {/snippet}
</SiteHeader>

<style>
  .year-door {
    display: grid;
    gap: 2px;
    padding: var(--s-3) var(--s-4);
    border-bottom: 1px solid var(--line);
  }
  .search-wrap {
    position: relative;
    flex: none;
  }
  .search-popover {
    /* The page's own white, not the sea the header stands on. */
    --paper: #ffffff;
    --line: #eceef1;
    --paper-2: #f5f7fa;
    position: absolute;
    top: 0;
    right: 0;
    z-index: 60;
    width: min(460px, calc(100vw - 40px));
    display: flex;
    flex-direction: column;
    max-height: min(78vh, 640px);
    background: var(--paper);
    border-radius: var(--r-card);
    box-shadow: var(--shadow-float), var(--shadow-pop);
    overflow: hidden;
  }
  .search-field {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 52px;
    padding: 0 6px 0 16px;
    border-bottom: 1px solid var(--ink);
    color: var(--muted);
  }
  .search-input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--ink);
    font-family: var(--serif);
    font-size: var(--fs-small);
  }
  .search-input::placeholder {
    color: var(--faint);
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
    font-size: var(--fs-small);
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
    color: var(--rubric-ink);
  }
  .row-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .row-title {
    font-size: var(--fs-small);
    font-weight: 500;
    color: var(--ink);
  }
  .row-meta {
    font-size: var(--fs-data);
    color: var(--muted);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .row-kind {
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .palette-foot {
    flex: none;
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .palette-foot a {
    font-weight: 500;
  }
  @media (max-width: 760px) {
    .search-wrap {
      position: static;
    }
    .search-popover {
      position: fixed;
      inset: 0;
      width: auto;
      padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
        env(safe-area-inset-left);
      min-width: 0;
      max-height: none;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }
    .search-field {
      height: 60px;
    }
    .search-field .gz-medal {
      --medal-size: 44px;
    }
  }
</style>
