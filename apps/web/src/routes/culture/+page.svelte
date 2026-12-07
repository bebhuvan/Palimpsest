<script lang="ts">
import {
  CULTURE_ERA_BOUNDS,
  CULTURE_MEDIA,
  CULTURE_MEDIUM_LABELS,
  type CultureDensity,
  type CultureMedium,
  type CultureQueryResponse,
  type CultureWork,
  cultureShardEraForYear,
  defaultCultureWindowForYear,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  REGION_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { afterNavigate, replaceState } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import CultureCard from "#lib/components/CultureCard.svelte";
import CultureVernier from "#lib/components/CultureVernier.svelte";
import Icon from "#lib/components/Icon.svelte";
import LibraryShelf from "#lib/components/LibraryShelf.svelte";
import ProvenanceSeal from "#lib/components/ProvenanceSeal.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { loadCultureDensity, queryCulture } from "#lib/culture-client.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";

const DEFAULT_YEAR: Year = 1605;
const PAGE_SIZE = 24;
/** Works shown in each kind's section of the almanac before "See all". */
const SECTION_SIZE = 6;
/** Pictures lead: the kinds most likely to carry a plate come first. */
const SECTION_ORDER: readonly CultureMedium[] = [
  "art-architecture",
  "map-science",
  "book",
  "poem-essay-speech",
  "letter",
  "document",
  "music-audio",
  "cinema",
];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"] as const;

interface Section {
  medium: CultureMedium;
  works: CultureWork[];
  total: number;
}

let year = $state<Year>(DEFAULT_YEAR);
let windowYears = $state<number>(defaultCultureWindowForYear(DEFAULT_YEAR));
let medium = $state<CultureMedium | "all">("all");
let region = $state<WorldRegion | "all">("all");
let q = $state("");
let draftQ = $state("");

let density = $state<CultureDensity | null>(null);
let response = $state<CultureQueryResponse | null>(null);
let sections = $state<Section[]>([]);
let works = $state<CultureWork[]>([]);
let loading = $state(false);
let loadingMore = $state(false);
let contentsOpen = $state(false);
let sourcesOpen = $state(false);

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
  const rawRegion = sp.get("region");
  const nextQ = (sp.get("q") ?? "").trim();

  year = nextYear;
  windowYears = nextWindow;
  medium = isCultureMedium(rawMedium) ? rawMedium : "all";
  region = isWorldRegion(rawRegion) ? rawRegion : "all";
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

/*
 * One kind chosen: a flat list with "Load more". All kinds: the first answer gives the counts,
 * then each kind with works fetches its own best few, so a year rich in books still shows its
 * paintings and letters.
 */
async function runQuery(append: boolean): Promise<void> {
  const mine = ++querySeq;
  if (append) loadingMore = true;
  else loading = true;
  const base = { year, window: windowYears, region, q };
  try {
    const res = await queryCulture({
      ...base,
      medium,
      limit: medium === "all" ? 1 : PAGE_SIZE,
      offset: append ? works.length : 0,
    });
    if (mine !== querySeq) return;
    if (medium === "all") {
      const kinds = SECTION_ORDER.filter((m) => (res.facets.media[m] ?? 0) > 0);
      const parts = await Promise.all(
        kinds.map((m) => queryCulture({ ...base, medium: m, limit: SECTION_SIZE, offset: 0 })),
      );
      if (mine !== querySeq) return;
      sections = kinds.map((m, i) => ({
        medium: m,
        works: parts[i]?.works ?? [],
        total: parts[i]?.total ?? 0,
      }));
      works = [];
    } else if (append) {
      const seen = new Set(works.map((w) => w.id));
      works = [...works, ...res.works.filter((w) => !seen.has(w.id))];
    } else {
      works = res.works;
      sections = [];
    }
    response = res;
  } finally {
    if (mine === querySeq) {
      loading = false;
      loadingMore = false;
    }
  }
}

function refresh(): void {
  syncUrl();
  void runQuery(false);
}

function handleYearChange(nextYear: Year): void {
  year = nextYear;
  refresh();
}

function handleWindowChange(nextWindow: number): void {
  windowYears = nextWindow;
  refresh();
}

function selectMedium(nextMedium: CultureMedium | "all"): void {
  medium = nextMedium;
  refresh();
  document.getElementById("works")?.scrollIntoView({ block: "start" });
}

function handleSearchInput(): void {
  if (searchTimer !== null) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    q = draftQ.trim();
    refresh();
  }, 180);
}

function handleSearchSubmit(ev: SubmitEvent): void {
  ev.preventDefault();
  if (searchTimer !== null) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  q = draftQ.trim();
  refresh();
}

function clearFilters(): void {
  medium = "all";
  region = "all";
  q = "";
  draftQ = "";
  refresh();
}

/* "See the evidence" points at the folded source list; arriving there opens it. */
function openSourcesOnHash(): void {
  if (window.location.hash === "#year-sources") sourcesOpen = true;
}

onMount(() => {
  initialized = true;
  readUrlState();
  void loadCultureDensity().then((d) => {
    density = d;
  });
  void runQuery(false);
  window.addEventListener("hashchange", openSourcesOnHash);
  return () => {
    if (searchTimer !== null) clearTimeout(searchTimer);
    window.removeEventListener("hashchange", openSourcesOnHash);
  };
});

afterNavigate(() => {
  if (!initialized) return;
  readUrlState();
  void runQuery(false);
});

const hasActiveFilters = $derived(medium !== "all" || region !== "all" || q.trim().length > 0);
const totalMatches = $derived(response?.total ?? 0);
const hasMore = $derived(medium !== "all" && works.length < totalMatches);
const isEmpty = $derived(!loading && response !== null && totalMatches === 0);
/* Named eras ("Early Modern") help; the numbered ones ("1900–1929") only repeat the year. */
const eraLabel = $derived.by(() => {
  const label = CULTURE_ERA_BOUNDS[cultureShardEraForYear(year)].label;
  return /\d/.test(label) ? null : label;
});
const span = $derived.by(() => {
  const lo = Math.max(HISTORY_START, year - windowYears);
  const hi = Math.min(HISTORY_END, year + windowYears);
  return formatYearSpan((lo === 0 ? 1 : lo) as Year, (hi === 0 ? -1 : hi) as Year);
});
const kindCounts = $derived(
  SECTION_ORDER.filter((m) => (response?.facets.media[m] ?? 0) > 0).map((m) => ({
    medium: m,
    count: response?.facets.media[m] ?? 0,
  })),
);
const regionTotal = $derived(
  response ? Object.values(response.facets.regions).reduce((sum, n) => sum + n, 0) : 0,
);
const zeitgeist = $derived(response?.zeitgeist);
const zeitgeistSources = $derived.by(() => {
  const ids = new Set(zeitgeist?.citations ?? []);
  return (response?.sources ?? []).filter((s) => ids.has(s.id));
});

function countLabel(n: number): string {
  return `${n.toLocaleString("en")} ${n === 1 ? "work" : "works"}`;
}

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
  <!-- The cover, as on a dossier (§13.7): a label line over an ink rule, the year large with its
       era in italic vermilion, then the standfirst. -->
  <header class="masthead">
    <p class="cover-label"><span>Cultural almanac</span><span class="dates">{span}</span></p>
    <h1 class="cover-year">
      <span class="visually-hidden">Cultural almanac for </span>{Math.abs(year)}<span class="cover-era"
        >{year < 0 ? "BCE" : "CE"}</span
      >
    </h1>
    <p class="standfirst">
      {#if eraLabel}{eraLabel} ·{/if}
      {#if response && !loading}
        {countLabel(totalMatches)}{hasActiveFilters ? " match" : ""} from {span}
      {:else}
        gathering works from {span}…
      {/if}
    </p>
  </header>

  <CultureVernier
    {year}
    {windowYears}
    {density}
    onChangeYear={handleYearChange}
    onChangeWindow={handleWindowChange}
  />

  {#if zeitgeist}
    {@const z = zeitgeist}
    <section class="overview" aria-labelledby="overview-title">
      <div class="rail">
        <p class="label">The year in culture</p>
        <p class="rail-year">{formatYear(z.year)}</p>
        {#if z.modelMeta}
          <a class="quill" href="#year-note"
            ><Icon name="quill" size={14} /><span>Drafted from {z.citations.length} cited sources</span></a
          >
        {/if}
      </div>
      <div class="overview-body">
        <h2 id="overview-title">{z.headline}</h2>
        <p class="lead">{z.summary}</p>
      </div>
      <div class="threads">
        {#each z.crossContinentalThreads as thread, i (thread.title)}
          <article class="thread">
            <p class="thread-regions">
              <span class="thread-n">{ROMAN[i]}</span>
              {#each thread.regions as r, j (r)}{#if j > 0}<span class="thread-sep">{" · "}</span>{/if}<span
                  style:color={REGION_TONE[r].deep}>{REGION_LABELS[r]}</span
                >{/each}
            </p>
            <h3>{thread.title}</h3>
            <p>{thread.insight}</p>
          </article>
        {/each}
      </div>
    </section>
  {:else if response && !loading}
    <p class="gz-intro intro">
      What people were writing, singing, painting, building, filming and measuring around {formatYear(year)}, each
      piece kept in an open public-domain collection.
    </p>
  {/if}

  <section class="almanac" id="works" aria-label={`Works from ${span}`}>
    <div class="finder">
      {#if medium === "all" && kindCounts.length > 0}
        <nav class="contents" aria-labelledby="contents-h">
          <h2 class="label contents-h" id="contents-h">
            <span>Contents</span><span>{countLabel(totalMatches)}</span>
          </h2>
          <ol>
            {#each kindCounts as k, i (k.medium)}
              <li>
                <a href={`#kind-${k.medium}`}
                  ><span class="toc-n">{ROMAN[i]}</span><span class="toc-name">{CULTURE_MEDIUM_LABELS[k.medium]}</span>
                  <span class="toc-count">{k.count.toLocaleString("en")}</span></a
                >
              </li>
            {/each}
          </ol>
        </nav>
        <!-- A phone folds the kinds into one line, so the works start on the first screens. -->
        <details class="contents-m" bind:open={contentsOpen}>
          <summary>Contents <span class="count">{kindCounts.length} kinds of work</span></summary>
          <ol>
            {#each kindCounts as k, i (k.medium)}
              <li>
                <a href={`#kind-${k.medium}`} onclick={() => (contentsOpen = false)}
                  ><span class="toc-n">{ROMAN[i]}</span>{CULTURE_MEDIUM_LABELS[k.medium]}
                  <span class="toc-count">{k.count.toLocaleString("en")}</span></a
                >
              </li>
            {/each}
          </ol>
        </details>
      {/if}

      <div class="filters">
        <form class="search" role="search" onsubmit={handleSearchSubmit}>
          <Icon name="search" size={16} />
          <label class="visually-hidden" for="culture-search">Search by title, creator or place</label>
          <input
            id="culture-search"
            type="search"
            bind:value={draftQ}
            oninput={handleSearchInput}
            placeholder="Search title, creator, place"
          />
        </form>
        <label class="region">
          <span class="visually-hidden">Region of the world</span>
          <select
            value={region}
            style:color={region === "all" ? undefined : REGION_TONE[region].deep}
            onchange={(ev) => {
              const v = ev.currentTarget.value;
              region = isWorldRegion(v) ? v : "all";
              refresh();
            }}
          >
            <option value="all">All regions{response ? ` (${regionTotal})` : ""}</option>
            {#each WORLD_REGIONS as r (r)}
              <option value={r}>{REGION_LABELS[r]}{response ? ` (${response.facets.regions[r] ?? 0})` : ""}</option>
            {/each}
          </select>
        </label>
        {#if hasActiveFilters}
          <button type="button" class="text-link clear" onclick={clearFilters}>Clear</button>
        {/if}
      </div>
    </div>

    {#if loading && sections.length === 0 && works.length === 0}
      <p class="status gz-aside">Opening the almanac for {formatYear(year)}…</p>
    {:else if isEmpty}
      <div class="gz-empty empty-state">
        <h2>No catalogued works in this window</h2>
        <p>
          {#if hasActiveFilters}
            Nothing matched this kind, region or search between {span}.
          {:else}
            No works are indexed between {span}.
          {/if}
          That may reflect a narrow window or a gap in the collections gathered so far.
        </p>
        <div class="empty-actions">
          {#if windowYears < 50}
            <button
              type="button"
              class="gz-btn primary"
              onclick={() => handleWindowChange(windowYears < 25 ? 25 : 50)}
            >
              Widen to {windowYears < 25 ? 25 : 50} years either side
            </button>
          {/if}
          {#if hasActiveFilters}
            <button type="button" class="gz-btn" onclick={clearFilters}>Clear the filters</button>
          {/if}
        </div>
      </div>
    {:else if medium === "all"}
      {#each sections as section, i (section.medium)}
        <section class="kind" id={`kind-${section.medium}`} aria-labelledby={`kind-${section.medium}-h`}>
          <header class="kind-head">
            <h2 class="kind-title" id={`kind-${section.medium}-h`}>
              <span class="kind-n">{ROMAN[i]}</span>{CULTURE_MEDIUM_LABELS[section.medium]}
              <span class="kind-count">{section.total.toLocaleString("en")}</span>
            </h2>
            {#if section.total > section.works.length}
              <button type="button" class="text-link see-all" onclick={() => selectMedium(section.medium)}>
                See all <span aria-hidden="true">→</span>
              </button>
            {/if}
          </header>
          <div class="entries">
            {#each section.works as work (work.id)}
              <CultureCard {work} />
            {/each}
          </div>
        </section>
      {/each}
    {:else}
      <section class="kind" aria-labelledby="kind-one-h">
        <header class="kind-head">
          <h2 class="kind-title" id="kind-one-h">
            {CULTURE_MEDIUM_LABELS[medium]}<span class="kind-count">{countLabel(totalMatches)}</span>
          </h2>
          <button type="button" class="text-link see-all" onclick={() => selectMedium("all")}>
            <span aria-hidden="true">←</span> Every kind of work
          </button>
        </header>
        <div class="entries">
          {#each works as work (work.id)}
            <CultureCard {work} />
          {/each}
        </div>
        {#if hasMore}
          <div class="load-more">
            <button
              type="button"
              class="gz-btn primary"
              disabled={loadingMore}
              onclick={() => void runQuery(true)}
            >
              {loadingMore
                ? "Loading more works…"
                : `Show more (${(totalMatches - works.length).toLocaleString("en")} remaining)`}
            </button>
          </div>
        {/if}
      </section>
    {/if}
  </section>

  <LibraryShelf {year} {windowYears} />

  {#if zeitgeist}
    {@const z = zeitgeist}
    <!-- The overview's provenance, at the foot of the page where it does not interrupt reading. -->
    <section class="colophon" id="year-note" aria-label="How the year's overview was written">
      <div>
        <ProvenanceSeal
          drafted={Boolean(z.modelMeta)}
          sources={z.citations.length}
          href="#year-sources"
          model={z.modelMeta?.model}
          promptVersion={z.modelMeta?.promptVersion}
        />
      </div>
      {#if zeitgeistSources.length > 0}
        <details class="sources" id="year-sources" bind:open={sourcesOpen}>
          <summary>The sources <span class="count">{zeitgeistSources.length}</span></summary>
          <ol>
            {#each zeitgeistSources as src (src.id)}
              <li>
                {#if src.url}
                  <a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>
                {:else}
                  {src.title}
                {/if}
                <span class="src-licence">· {src.license}</span>
              </li>
            {/each}
          </ol>
        </details>
      {/if}
    </section>
  {/if}
</main>

<SiteFooter />

<style>
  /* The site balances heading lines; short headings here read better filling the first line,
     with only a lone last word avoided. */
  .culture-page :is(h2, h3) {
    text-wrap: pretty;
  }
  .culture-page {
    max-width: 1312px;
    margin: 0 auto;
    padding: var(--s-10) var(--page-x) 72px;
  }
  .standfirst {
    margin: var(--s-6) 0 var(--s-6);
    max-width: 36em;
    font: var(--type-dek);
    color: var(--ink-2);
  }

  /* The written overview, on the atlas grid (§13): its label and year in the first three
     columns, the headline and lead across the rest, then the threads as three short essays. */
  .overview {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gutter);
    margin: var(--s-10) 0 0;
    padding-top: var(--s-5);
    border-top: 1px solid var(--ink);
  }
  .rail {
    grid-column: 1 / 4;
  }
  .rail .label {
    margin: 0;
    color: var(--faint);
  }
  .rail-year {
    margin: 6px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-heading);
    font-style: italic;
    font-weight: 300;
    color: var(--rubric-ink);
  }
  .overview-body {
    grid-column: 4 / 13;
  }
  .overview h2 {
    font: var(--type-title);
    margin: 0 0 var(--s-5);
    max-width: 20em;
    letter-spacing: -0.012em;
    text-wrap: balance;
  }
  .lead {
    margin: 0;
    max-width: 34em;
    font: var(--type-lead);
    font-weight: 350;
    font-variant-numeric: oldstyle-nums;
    text-wrap: pretty;
    color: var(--reading);
  }
  .threads {
    grid-column: 4 / 13;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: var(--s-7) var(--s-8);
    margin-top: var(--s-9);
  }
  .thread {
    padding-top: var(--s-3);
    border-top: 1px solid var(--line-strong);
  }
  .thread-regions {
    font: var(--type-label);
    margin: 0;
    letter-spacing: 0.085em;
    text-transform: uppercase;
  }
  .thread-n {
    margin-right: 8px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-style: italic;
    letter-spacing: 0;
    text-transform: none;
    color: var(--rubric-ink);
  }
  .thread-sep {
    color: var(--muted);
  }
  .thread h3 {
    font: var(--type-heading);
    margin: 10px 0 8px;
    letter-spacing: -0.006em;
    text-wrap: balance;
  }
  .thread p:last-child {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    font-variant-numeric: oldstyle-nums;
    color: var(--ink-2);
    text-wrap: pretty;
  }
  .quill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    margin-top: var(--s-3);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .quill :global(svg) {
    color: var(--rubric-ink);
  }
  .quill:hover {
    color: var(--ink);
  }
  .colophon {
    margin-top: 56px;
    padding-top: 18px;
    border-top: 1px solid var(--line);
    scroll-margin-top: 16px;
  }
  .sources {
    margin-top: 6px;
  }
  .sources summary,
  .contents-m summary {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-height: 44px;
    padding: 10px 0;
    list-style: none;
    cursor: pointer;
    font-family: var(--serif);
    font-size: var(--fs-text);
    color: var(--ink);
  }
  .sources summary {
    display: inline-flex;
  }
  .sources summary::-webkit-details-marker,
  .contents-m summary::-webkit-details-marker {
    display: none;
  }
  .sources summary::after,
  .contents-m summary::after {
    content: "+";
    margin-left: 4px;
    font-size: var(--fs-dek);
    line-height: 1;
    color: var(--muted);
  }
  .sources[open] summary::after,
  .contents-m[open] summary::after {
    content: "−";
  }
  .count {
    font-style: italic;
    font-size: var(--fs-small);
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .sources ol {
    margin: 0;
    padding-left: 1.6em;
    max-width: 48em;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .sources li {
    padding: 3px 0;
  }
  .sources a {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  .sources a:hover {
    color: var(--rubric-ink);
  }
  .src-licence {
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--muted);
  }
  .intro {
    margin: 32px 0 0;
  }

  /* The almanac proper: a contents line, then one section per kind of work. */
  .almanac {
    margin-top: var(--s-10);
    scroll-margin-top: 16px;
  }
  .finder {
    padding: 0;
  }
  /* Contents, like a book's: a label over an ink rule, then each kind as a numbered row with
     its count, in three columns. */
  .contents-h {
    display: flex;
    justify-content: space-between;
    margin: 0;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--ink);
    color: var(--faint);
    font-variant-numeric: tabular-nums;
  }
  .contents ol {
    list-style: none;
    margin: 0 0 var(--s-6);
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: var(--s-8);
  }
  .contents li {
    border-bottom: 1px solid var(--line);
  }
  .contents a,
  .contents-m a {
    display: flex;
    align-items: baseline;
    gap: 12px;
    min-height: 44px;
    padding: 10px 0;
    font-family: var(--serif);
    font-size: var(--fs-item);
    color: var(--ink);
    text-decoration: none;
  }
  .contents a:hover,
  .contents-m a:hover {
    color: var(--rubric-ink);
  }
  .toc-n {
    flex: none;
    width: 2.2em;
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--rubric-ink);
  }
  .toc-name {
    flex: 1;
  }
  .toc-count {
    font: var(--type-label);
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  .contents-m {
    display: none;
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 28px;
  }
  .search {
    flex: 1 1 260px;
    max-width: 420px;
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: 1px solid var(--line-strong);
    color: var(--muted);
  }
  .search:focus-within {
    border-bottom-color: var(--ink);
  }
  .search input {
    flex: 1;
    min-width: 0;
    height: 40px;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    color: var(--ink);
  }
  .search input:focus {
    font-style: normal;
  }
  .region select {
    min-height: 40px;
    max-width: 100%;
    padding: 0 2px;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    border-radius: 0;
    background: transparent;
    font-family: var(--serif);
    font-size: var(--fs-text);
    color: var(--ink);
    cursor: pointer;
  }
  .region select:focus {
    outline: 0;
    border-bottom-color: var(--ink);
  }
  .region select option {
    background: var(--paper);
    color: var(--ink);
  }
  .clear {
    min-height: 40px;
  }
  .status {
    margin: 28px 0;
    font-size: var(--fs-text);
  }
  .kind {
    margin-top: var(--s-10);
    scroll-margin-top: 16px;
  }
  /* A kind's head: its numeral and name at the title size over an ink rule, its count beside. */
  .kind-head {
    display: flex;
    flex-wrap: nowrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 20px;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  .kind-title {
    display: flex;
    flex-wrap: wrap;
    min-width: 0;
    align-items: baseline;
    gap: 14px;
    margin: 0;
    font: var(--type-title);
    letter-spacing: -0.012em;
  }
  .kind-n {
    font-style: italic;
    font-weight: 300;
    color: var(--rubric-ink);
  }
  .kind-count {
    font: var(--type-label);
    letter-spacing: 0.085em;
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  .see-all {
    flex: none;
    min-height: 44px;
  }
  /* Entries flow down columns like a catalogue page, so a tall plate never leaves a hole. */
  .entries {
    columns: 3 280px;
    column-gap: var(--s-8);
  }
  .empty-state {
    padding: 28px 0;
  }
  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 24px;
    margin-top: 8px;
  }
  .load-more {
    margin-top: 24px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    display: flex;
    justify-content: center;
  }
  @media (max-width: 1023px) {
    .contents ol {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .rail {
      grid-column: 1 / 4;
    }
  }
  @media (max-width: 900px) {
    .rail,
    .overview-body,
    .threads {
      grid-column: 1 / -1;
    }
    .rail {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 12px;
      margin-bottom: var(--s-4);
    }
    .rail .quill {
      flex-basis: 100%;
      margin-top: 0;
    }
  }
  @media (max-width: 640px) {
    .culture-page {
      padding: var(--s-6) var(--s-5) 56px;
    }
    .cover-year {
      margin-top: var(--s-5);
    }
    .standfirst {
      margin: var(--s-4) 0;
    }
    .overview {
      margin-top: var(--s-8);
    }
    .threads {
      gap: var(--s-6);
      margin-top: var(--s-7);
    }
    .kind-title {
      font: var(--type-heading);
      font-size: var(--fs-title);
    }
    .almanac {
      margin-top: 32px;
    }
    .contents {
      display: none;
    }
    .contents-m {
      display: block;
      margin: 0 0 10px;
      border-top: 1px solid var(--ink);
      border-bottom: 1px solid var(--line);
    }
    .contents-m .count {
      margin-left: auto;
    }
    .contents-m ol {
      list-style: none;
      margin: 0;
      padding: 0 0 10px;
    }
    .contents-m a {
      display: flex;
      min-height: 44px;
      align-items: center;
    }
    .contents-m .toc-count {
      margin-left: auto;
    }
    .filters {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 4px 16px;
    }
    .search {
      grid-column: 1 / -1;
      max-width: none;
    }
    .region {
      min-width: 0;
    }
    .region select {
      width: 100%;
    }
    .kind {
      margin-top: 36px;
    }
  }
  @media (max-width: 640px), (pointer: coarse) {
    .search input,
    .region select,
    .clear {
      min-height: 44px;
    }
  }
</style>
