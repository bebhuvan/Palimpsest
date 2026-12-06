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
  <header class="masthead">
    <p class="gz-kicker">Cultural almanac</p>
    <h1 class="year">
      <span class="visually-hidden">Cultural almanac for </span>{Math.abs(year)}<span class="era-sign"
        >{year < 0 ? "BCE" : "CE"}</span
      >
    </h1>
    <p class="gz-aside standfirst">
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
      <p class="gz-kicker kicker-row">
        The year in culture · {formatYear(z.year)}
        {#if z.modelMeta}
          <a class="quill" href="#year-note" title="Drafted by a language model from cited sources; see the note at the foot of the page"
            ><Icon name="quill" size={14} /><span class="visually-hidden"
              >Drafted by a language model from cited sources; see the note at the foot of the page</span
            ></a
          >
        {/if}
      </p>
      <h2 id="overview-title">{z.headline}</h2>
      <p class="lead">{z.summary}</p>
      <div class="threads">
        {#each z.crossContinentalThreads as thread (thread.title)}
          <article class="thread">
            <p class="thread-regions">
              {#each thread.regions as r, i (r)}{#if i > 0}<span class="thread-sep">{" · "}</span>{/if}<span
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
        <nav class="contents" aria-label="Kinds of work">
          {#each kindCounts as k, i (k.medium)}
            <a href={`#kind-${k.medium}`}
              ><span class="toc-n">{ROMAN[i]}</span>{CULTURE_MEDIUM_LABELS[k.medium]}
              <span class="toc-count">{k.count.toLocaleString("en")}</span></a
            >
          {/each}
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
            <h2 class="gz-numeral" id={`kind-${section.medium}-h`}>
              {ROMAN[i]}<span>{CULTURE_MEDIUM_LABELS[section.medium]}</span>
            </h2>
            {#if section.total > section.works.length}
              <button type="button" class="text-link see-all" onclick={() => selectMedium(section.medium)}>
                All {section.total.toLocaleString("en")} <span aria-hidden="true">→</span>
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
          <h2 class="gz-numeral" id="kind-one-h">
            {countLabel(totalMatches)}<span>{CULTURE_MEDIUM_LABELS[medium]}</span>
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
    max-width: 1240px;
    margin: 0 auto;
    padding: 40px 32px 72px;
  }
  .masthead .gz-kicker {
    margin: 0;
  }
  .year {
    margin: 6px 0 4px;
    font-family: var(--serif);
    font-size: clamp(64px, 9vw, 112px);
    font-weight: 330;
    line-height: 0.95;
    letter-spacing: -0.035em;
    font-variant-numeric: lining-nums;
    color: var(--ink);
  }
  .era-sign {
    margin-left: 0.18em;
    font-size: 0.26em;
    font-style: italic;
    letter-spacing: 0.02em;
    color: var(--muted);
  }
  .standfirst {
    margin: 0 0 22px;
    font-size: 20px;
    line-height: 1.4;
  }

  /* The written overview: the page's lead story, set as reading text, not a panel. */
  .overview {
    margin: 36px 0 8px;
    padding-top: 22px;
    border-top: 1px solid var(--ink);
  }
  .overview .gz-kicker {
    margin: 0;
  }
  .overview h2 {
    margin: 10px 0 14px;
    max-width: 22em;
    font-family: var(--serif);
    font-size: clamp(28px, 3.4vw, 40px);
    font-weight: 380;
    line-height: 1.12;
    letter-spacing: -0.02em;
  }
  .lead {
    margin: 0;
    font-variant-numeric: oldstyle-nums;
    text-wrap: pretty;
    max-width: 38em;
    font-family: var(--serif);
    font-size: 20px;
    line-height: 1.6;
    color: var(--reading);
  }
  .threads {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 28px 40px;
    margin-top: 32px;
  }
  .thread {
    padding-top: 14px;
    border-top: 1px solid var(--line-strong);
  }
  .thread-regions {
    margin: 0;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .thread-sep {
    color: var(--muted);
  }
  .thread h3 {
    margin: 8px 0 8px;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.25;
  }
  /* Reading text, not a caption: full ink, the site's 17px reading size, figures that sit in the line. */
  .thread p:last-child {
    margin: 0;
    font-family: var(--serif);
    font-size: 17px;
    line-height: 1.62;
    font-variant-numeric: oldstyle-nums;
    color: var(--reading);
    text-wrap: pretty;
  }
  .kicker-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .quill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    min-height: 32px;
    color: var(--rubric);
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
    font-size: 17px;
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
    font-size: 20px;
    line-height: 1;
    color: var(--muted);
  }
  .sources[open] summary::after,
  .contents-m[open] summary::after {
    content: "−";
  }
  .count {
    font-style: italic;
    font-size: 15px;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .sources ol {
    margin: 0;
    padding-left: 1.6em;
    max-width: 48em;
    font-family: var(--serif);
    font-size: 15px;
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
    color: var(--rubric);
  }
  .src-licence {
    font-family: var(--sans);
    font-size: 13px;
    font-weight: 500;
    color: var(--muted);
  }
  .intro {
    margin: 32px 0 0;
  }

  /* The almanac proper: a contents line, then one section per kind of work. */
  .almanac {
    margin-top: 44px;
    scroll-margin-top: 16px;
  }
  .finder {
    padding: 14px 0 0;
    border-top: 1px solid var(--ink);
  }
  .contents {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 28px;
    margin-bottom: 10px;
  }
  .contents a,
  .contents-m a {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    min-height: 36px;
    padding: 6px 0;
    font-family: var(--serif);
    font-size: 17px;
    color: var(--ink);
    text-decoration: none;
  }
  .contents a:hover,
  .contents-m a:hover {
    color: var(--rubric);
  }
  .toc-n {
    margin-right: 4px;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0.06em;
    color: var(--rubric);
  }
  .toc-count {
    font-style: italic;
    font-size: 15px;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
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
    font-size: 16px;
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
    font-size: 16px;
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
    font-size: 17px;
  }
  .kind {
    margin-top: 44px;
    scroll-margin-top: 16px;
  }
  .kind-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 20px;
    margin-bottom: 4px;
  }
  .kind-head .gz-numeral {
    margin: 0;
  }
  .see-all {
    min-height: 44px;
  }
  /* Entries flow down columns like a catalogue page, so a tall plate never leaves a hole. */
  .entries {
    columns: 3 300px;
    column-gap: 40px;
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
  @media (max-width: 640px) {
    .culture-page {
      padding: 20px 16px 56px;
    }
    .standfirst {
      font-size: 17px;
      margin-bottom: 16px;
    }
    .overview {
      margin-top: 28px;
      padding-top: 18px;
    }
    .lead {
      font-size: 18px;
    }
    .threads {
      gap: 28px;
      margin-top: 28px;
    }
    .thread h3 {
      font-size: 19px;
    }
    .almanac {
      margin-top: 32px;
    }
    .contents {
      display: none;
    }
    .contents-m {
      display: block;
      margin: -14px 0 10px;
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
