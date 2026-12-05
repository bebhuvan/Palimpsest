<script lang="ts">
import {
  CULTURE_MEDIA,
  CULTURE_MEDIUM_LABELS,
  type CultureDensity,
  type CultureMedium,
  type CultureQueryResponse,
  type CultureWork,
  defaultCultureWindowForYear,
  formatModelDisplayName,
  formatYear,
  REGION_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { afterNavigate, replaceState } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";
import CultureCard from "#lib/components/CultureCard.svelte";
import CultureVernier from "#lib/components/CultureVernier.svelte";
import Icon from "#lib/components/Icon.svelte";
import LibraryShelf from "#lib/components/LibraryShelf.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { loadCultureDensity, queryCulture } from "#lib/culture-client.ts";
import { REGION_TONE } from "#lib/glaze.ts";

const DEFAULT_YEAR: Year = 1605;
const PAGE_SIZE = 24;

let year = $state<Year>(DEFAULT_YEAR);
let windowYears = $state<number>(defaultCultureWindowForYear(DEFAULT_YEAR));
let medium = $state<CultureMedium | "all">("all");
let region = $state<WorldRegion | "all">("all");
let q = $state("");
let draftQ = $state("");

let density = $state<CultureDensity | null>(null);
let response = $state<CultureQueryResponse | null>(null);
let works = $state<CultureWork[]>([]);
let loading = $state(false);
let loadingMore = $state(false);

let querySeq = 0;
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let initialized = false;

function isCultureMedium(value: string | null): value is CultureMedium {
  return value !== null && (CULTURE_MEDIA as readonly string[]).includes(value);
}

function isWorldRegion(value: string | null): value is WorldRegion {
  return value !== null && (WORLD_REGIONS as readonly string[]).includes(value);
}

function readUrlState(): void {
  if (typeof window === "undefined") return;
  const sp = new URL(window.location.href).searchParams;
  const rawYear = sp.get("year");
  const parsedYear = rawYear !== null ? YearSchema.safeParse(Number(rawYear)) : null;
  const nextYear = parsedYear?.success ? parsedYear.data : DEFAULT_YEAR;

  const rawWindow = sp.get("window");
  const parsedWindow = rawWindow !== null ? Number.parseInt(rawWindow, 10) : Number.NaN;
  const nextWindow =
    Number.isInteger(parsedWindow) && parsedWindow >= 0 && parsedWindow <= 500
      ? parsedWindow
      : defaultCultureWindowForYear(nextYear);

  const rawMedium = sp.get("medium");
  const nextMedium: CultureMedium | "all" = isCultureMedium(rawMedium) ? rawMedium : "all";

  const rawRegion = sp.get("region");
  const nextRegion: WorldRegion | "all" = isWorldRegion(rawRegion) ? rawRegion : "all";

  const nextQ = (sp.get("q") ?? "").trim();

  year = nextYear;
  windowYears = nextWindow;
  medium = nextMedium;
  region = nextRegion;
  q = nextQ;
  draftQ = nextQ;
}

function syncUrl(): void {
  if (typeof window === "undefined") return;
  const sp = new URLSearchParams();
  sp.set("year", String(year));
  sp.set("window", String(windowYears));
  if (medium !== "all") sp.set("medium", medium);
  if (region !== "all") sp.set("region", region);
  if (q.trim()) sp.set("q", q.trim());
  const target = `/culture?${sp.toString()}`;
  const current = `${window.location.pathname}${window.location.search}`;
  if (target !== current) {
    replaceState(target, {});
  }
}

async function runQuery(append: boolean): Promise<void> {
  const mine = ++querySeq;
  if (append) {
    loadingMore = true;
  } else {
    loading = true;
  }
  try {
    const res = await queryCulture({
      year,
      window: windowYears,
      medium,
      region,
      q,
      limit: PAGE_SIZE,
      offset: append ? works.length : 0,
    });
    if (mine !== querySeq) return;
    response = res;
    if (append) {
      const seen = new Set(works.map((w) => w.id));
      works = [...works, ...res.works.filter((w) => !seen.has(w.id))];
    } else {
      works = res.works;
    }
  } finally {
    if (mine === querySeq) {
      loading = false;
      loadingMore = false;
    }
  }
}

function handleYearChange(nextYear: Year): void {
  year = nextYear;
  syncUrl();
  void runQuery(false);
}

function handleWindowChange(nextWindow: number): void {
  windowYears = nextWindow;
  syncUrl();
  void runQuery(false);
}

function selectMedium(nextMedium: CultureMedium | "all"): void {
  medium = nextMedium;
  syncUrl();
  void runQuery(false);
}

function selectRegion(nextRegion: WorldRegion | "all"): void {
  region = nextRegion;
  syncUrl();
  void runQuery(false);
}

function handleSearchInput(): void {
  if (searchTimer !== null) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    q = draftQ.trim();
    syncUrl();
    void runQuery(false);
  }, 180);
}

function handleSearchSubmit(ev: SubmitEvent): void {
  ev.preventDefault();
  if (searchTimer !== null) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  q = draftQ.trim();
  syncUrl();
  void runQuery(false);
}

function clearFilters(): void {
  medium = "all";
  region = "all";
  q = "";
  draftQ = "";
  syncUrl();
  void runQuery(false);
}

function widenWindow(target: number): void {
  windowYears = target;
  syncUrl();
  void runQuery(false);
}

onMount(() => {
  initialized = true;
  readUrlState();
  void loadCultureDensity().then((d) => {
    density = d;
  });
  void runQuery(false);
  return () => {
    if (searchTimer !== null) clearTimeout(searchTimer);
  };
});

afterNavigate(() => {
  if (!initialized) return;
  readUrlState();
  void runQuery(false);
});

const hasActiveFilters = $derived(medium !== "all" || region !== "all" || q.trim().length > 0);
const totalMatches = $derived(response?.total ?? 0);
const hasMore = $derived(works.length < totalMatches);
const totalMediaMatches = $derived(
  response
    ? Object.values(response.facets.media).reduce((sum, count) => sum + count, 0)
    : 0,
);
const totalRegionMatches = $derived(
  response
    ? Object.values(response.facets.regions).reduce((sum, count) => sum + count, 0)
    : 0,
);

const pageTitle = $derived(`Cultural Almanac (${formatYear(year)}) — Palimpsest`);
const pageDesc =
  "Browse primary-source literature, poetry, art, architecture, music, audio, early cinema, and science across world history.";
const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Cultural Almanac across Time — Palimpsest",
      description: pageDesc,
      url: `${SITE_URL}/culture`,
    },
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Culture", path: "/culture" },
    ]),
  ],
});
</script>

<SeoHead
  title={pageTitle}
  description={pageDesc}
  canonicalPath="/culture"
  ogCard="culture"
  {jsonLd}
/>

<SiteHeader current="culture" />

<main class="culture-page">
  <header class="masthead">
    <p class="gz-kicker">Culture &amp; Primary Works</p>
    <h1 class="gz-display">Cultural Almanac across Time</h1>
    <p class="gz-intro">
      What people were writing, singing, painting, building, filming, and measuring around the same historical moment — each piece grounded in an open public-domain repository.
    </p>
  </header>

  <CultureVernier
    {year}
    {windowYears}
    {density}
    onChangeYear={handleYearChange}
    onChangeWindow={handleWindowChange}
  />

  <section class="controls" aria-label="Filter cultural works">
    <div class="control-row">
      <nav class="tab-strip" aria-label="Filter by medium">
        <button
          type="button"
          class="gz-tab"
          aria-pressed={medium === "all"}
          onclick={() => selectMedium("all")}
        >
          All media
          {#if response}<span class="count tabular">{totalMediaMatches}</span>{/if}
        </button>
        {#each CULTURE_MEDIA as item (item)}
          {@const count = response?.facets.media[item] ?? 0}
          <button
            type="button"
            class="gz-tab"
            aria-pressed={medium === item}
            onclick={() => selectMedium(item)}
          >
            {CULTURE_MEDIUM_LABELS[item]}
            {#if response}<span class="count tabular">{count}</span>{/if}
          </button>
        {/each}
      </nav>

      <form class="search-box" role="search" onsubmit={handleSearchSubmit}>
        <span class="gz-medal"><Icon name="search" size={16} /></span>
        <label class="visually-hidden" for="culture-search">Filter by title, creator, or place</label>
        <input
          id="culture-search"
          type="search"
          bind:value={draftQ}
          oninput={handleSearchInput}
          placeholder="Search title, creator, place"
        />
      </form>
    </div>

    <nav class="region-strip" aria-label="Filter by world region">
      <button
        type="button"
        class="region-pill"
        aria-pressed={region === "all"}
        onclick={() => selectRegion("all")}
      >
        All regions
        {#if response}<span class="count tabular">{totalRegionMatches}</span>{/if}
      </button>
      {#each WORLD_REGIONS as r (r)}
        {@const count = response?.facets.regions[r] ?? 0}
        <button
          type="button"
          class="region-pill"
          style:--deep={REGION_TONE[r].deep}
          aria-pressed={region === r}
          onclick={() => selectRegion(r)}
        >
          {REGION_LABELS[r]}
          {#if response}<span class="count tabular">{count}</span>{/if}
        </button>
      {/each}
    </nav>
  </section>

  {#if response?.zeitgeist}
    {@const z = response.zeitgeist}
    <section class="zeitgeist" aria-label={`Year in Culture: ${formatYear(z.year)}`}>
      <div class="zeitgeist-head">
        <p class="gz-kicker">Year in Culture · {formatYear(z.year)}</p>
        {#if z.modelMeta}
          <span class="gz-meta">
            Synthesized by {formatModelDisplayName(z.modelMeta.model)} from {z.citations.length} cited
            {z.citations.length === 1 ? "source" : "sources"}
          </span>
        {/if}
      </div>
      <h2>{z.headline}</h2>
      <p class="zeitgeist-summary">{z.summary}</p>
      <div class="threads-grid">
        {#each z.crossContinentalThreads as thread (thread.title)}
          <article class="thread-card">
            <p class="thread-regions">
              {thread.regions.map((r) => REGION_LABELS[r]).join(" · ")}
            </p>
            <h3>{thread.title}</h3>
            <p class="thread-insight">{thread.insight}</p>
          </article>
        {/each}
      </div>
    </section>
  {/if}

  <section class="results" aria-live="polite">
    <div class="results-bar">
      <p class="results-count">
        {#if loading && works.length === 0}
          Opening cultural archive around <em>{formatYear(year)}</em>…
        {:else}
          Showing <strong>{works.length.toLocaleString("en")}</strong> of
          <strong>{totalMatches.toLocaleString("en")}</strong>
          {totalMatches === 1 ? "work" : "works"}
          within {windowYears === 0 ? formatYear(year) : `${formatYear(year)} ±${windowYears}y`}
        {/if}
      </p>
      {#if hasActiveFilters}
        <button type="button" class="text-link" onclick={clearFilters}>Clear filters</button>
      {/if}
    </div>

    {#if !loading && works.length === 0}
      <div class="gz-empty empty-state">
        <h2>No catalogued works in this window</h2>
        <p>
          {#if hasActiveFilters}
            No works matched your current medium, region, or text filter around {formatYear(year)}.
          {:else}
            No works are indexed within {windowYears === 0 ? formatYear(year) : `±${windowYears} years of ${formatYear(year)}`}.
          {/if}
          That may reflect a narrower date window or an open gap in the current repository harvest.
        </p>
        <div class="empty-actions">
          {#if windowYears < 50}
            <button
              type="button"
              class="gz-btn primary"
              onclick={() => widenWindow(windowYears < 25 ? 25 : 50)}
            >
              Widen window to ±{windowYears < 25 ? 25 : 50}y
            </button>
          {/if}
          {#if hasActiveFilters}
            <button type="button" class="gz-btn" onclick={clearFilters}>Reset filters</button>
          {/if}
        </div>
      </div>
    {:else}
      <div class="cards-grid">
        {#each works as work (work.id)}
          <CultureCard {work} />
        {/each}
      </div>

      {#if hasMore}
        <div class="load-more-wrap">
          <button
            type="button"
            class="gz-btn primary"
            disabled={loadingMore}
            onclick={() => void runQuery(true)}
          >
            {loadingMore
              ? "Loading more works…"
              : `Load more (${(totalMatches - works.length).toLocaleString("en")} remaining)`}
          </button>
        </div>
      {/if}
    {/if}
  </section>

  <LibraryShelf {year} {windowYears} />
</main>

<SiteFooter />

<style>
  .culture-page {
    max-width: 1240px;
    margin: 0 auto;
    padding: 40px 32px 72px;
  }
  .masthead {
    margin-bottom: 26px;
  }
  .masthead .gz-kicker {
    margin: 0;
    color: var(--rubric);
  }
  .masthead h1 {
    margin: 12px 0 14px;
    font-size: clamp(34px, 4.8vw, 60px);
    line-height: 1.03;
  }
  .masthead .gz-intro {
    margin: 0;
    max-width: 42em;
  }
  .controls {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px 0 16px;
    border-bottom: 1px solid var(--line);
  }
  .control-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px 24px;
  }
  .tab-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 20px;
  }
  .tab-strip button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 38px;
    padding: 0;
    cursor: pointer;
    white-space: nowrap;
  }
  .count {
    font-size: 12px;
    letter-spacing: 0;
    color: var(--muted);
  }
  .search-box {
    flex: 0 1 300px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--line-strong);
  }
  .search-box:focus-within {
    border-bottom-color: var(--ink);
  }
  .search-box .gz-medal {
    --medal-size: 24px;
  }
  .search-box input {
    flex: 1;
    min-width: 0;
    height: 34px;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
  }
  .search-box input:focus {
    font-style: normal;
  }
  .region-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
  }
  .region-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 0;
    border: 0;
    border-bottom: 1.5px solid transparent;
    background: none;
    font-family: var(--sans);
    font-size: 12px;
    font-weight: 600;
    color: var(--deep, var(--ink-2));
    opacity: 0.78;
    transition:
      opacity 140ms ease,
      border-color 140ms ease;
  }
  .region-pill:hover {
    opacity: 1;
  }
  .region-pill[aria-pressed="true"] {
    opacity: 1;
    border-bottom-color: var(--deep, var(--rubric));
  }
  .zeitgeist {
    margin-top: 28px;
    padding: 22px 24px;
    border-top: 2px solid var(--ink);
    border-bottom: 1px solid var(--line-strong);
    background: var(--paper-2);
  }
  .zeitgeist-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px 16px;
  }
  .zeitgeist-head .gz-kicker {
    margin: 0;
    color: var(--rubric);
  }
  .zeitgeist h2 {
    margin: 8px 0 10px;
    font-size: clamp(24px, 2.8vw, 32px);
    font-weight: 400;
    line-height: 1.15;
  }
  .zeitgeist-summary {
    margin: 0;
    max-width: 68ch;
    font-family: var(--serif);
    font-size: 17.5px;
    line-height: 1.6;
    color: var(--reading);
  }
  .threads-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px 24px;
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }
  .thread-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .thread-regions {
    margin: 0;
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--lapis);
  }
  .thread-card h3 {
    margin: 0;
    font-family: var(--serif);
    font-size: 18px;
    font-weight: 420;
    line-height: 1.25;
  }
  .thread-insight {
    margin: 0;
    font-family: var(--serif);
    font-size: 14.5px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .results {
    margin-top: 24px;
  }
  .results-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px 16px;
    margin-bottom: 14px;
  }
  .results-count {
    margin: 0;
    font-size: 14px;
    color: var(--ink-2);
  }
  .results-count strong {
    color: var(--ink);
  }
  .results-count em {
    font-family: var(--serif);
  }
  .cards-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 24px 32px;
    align-items: start;
  }
  .empty-state {
    padding: 28px 0;
    border-top: 1px solid var(--ink);
  }
  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 24px;
    margin-top: 8px;
  }
  .load-more-wrap {
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid var(--line);
    display: flex;
    justify-content: center;
  }
  @media (max-width: 640px) {
    .culture-page {
      padding: 24px 16px 56px;
    }
    .zeitgeist {
      padding: 16px;
    }
    .cards-grid {
      grid-template-columns: 1fr;
    }
  }
  /* Finger-sized filters on phones and tablets; the words-only regions grow upward so their
     underline stays put. */
  @media (max-width: 640px), (pointer: coarse) {
    .tab-strip {
      row-gap: 0;
    }
    .tab-strip button {
      min-height: 44px;
    }
    .region-strip {
      row-gap: 0;
    }
    .region-pill {
      align-items: flex-end;
      min-height: 44px;
    }
  }
</style>
