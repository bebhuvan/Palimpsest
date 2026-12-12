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
import { loadCultureDensity, loadCultureWorksById, queryCulture } from "#lib/culture-client.ts";
import { distinctWorks } from "#lib/culture-text.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";

const DEFAULT_YEAR: Year = 1605;
const PAGE_SIZE = 24;
/** Works fetched from each kind for the almanac's two parts, so every kind has a voice. */
const SECTION_SIZE = 6;
/** Pictures in "Things made" before the reader asks for a kind's whole gallery. */
const GALLERY_SIZE = 9;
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
let sourcesOpen = $state(false);
/** The works each thread of the year's overview cites, by id. */
let threadWorks = $state<Map<string, CultureWork>>(new Map());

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
        kinds.map((m) =>
          queryCulture({
            ...base,
            medium: m,
            limit: m === "art-architecture" ? GALLERY_SIZE : SECTION_SIZE,
            offset: 0,
          }),
        ),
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
    void loadThreadWorks(res);
  } finally {
    if (mine === querySeq) {
      loading = false;
      loadingMore = false;
    }
  }
}

let threadKey = "";
async function loadThreadWorks(res: CultureQueryResponse): Promise<void> {
  const ids = (res.zeitgeist?.crossContinentalThreads ?? []).flatMap((t) => t.workIds);
  const key = `${res.zeitgeist?.year ?? ""}:${ids.join(",")}`;
  if (key === threadKey) return;
  threadKey = key;
  const found = res.zeitgeist ? await loadCultureWorksById(res.zeitgeist.year, ids) : [];
  if (key === threadKey) threadWorks = new Map(found.map((w) => [w.id, w]));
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
/** A kind is shown as a gallery when at least half its works have a picture, else as a list. */
const isGallery = (list: readonly CultureWork[]) =>
  list.filter((w) => w.imageThumbUrl ?? w.imageUrl).length * 2 >= list.length;

/* The almanac's two parts, drawn from every kind's best few: things with a picture make a
   gallery, the rest a reading list by region. Each work once, best first. */
const pooled = $derived(
  distinctWorks(
    sections.flatMap((sec) => sec.works).sort((a, b) => b.importance - a.importance),
  ),
);
/* Whole rows of three, so the gallery never ends on a gap (fewer than three show as they are). */
const madeWorks = $derived.by(() => {
  const pictured = pooled.filter((w) => w.imageThumbUrl ?? w.imageUrl).slice(0, GALLERY_SIZE);
  return pictured.length > 3 ? pictured.slice(0, pictured.length - (pictured.length % 3)) : pictured;
});
const writtenByRegion = $derived.by(() => {
  const text = pooled.filter((w) => !(w.imageThumbUrl ?? w.imageUrl));
  return WORLD_REGIONS.map((r) => ({ region: r, works: text.filter((w) => w.region === r) })).filter(
    (g) => g.works.length > 0,
  );
});
const writtenCount = $derived(writtenByRegion.reduce((n, g) => n + g.works.length, 0));

const kindCounts = $derived(
  SECTION_ORDER.filter((m) => (response?.facets.media[m] ?? 0) > 0).map((m) => ({
    medium: m,
    count: response?.facets.media[m] ?? 0,
  })),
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
          {@const cited = thread.workIds.flatMap((id) => threadWorks.get(id) ?? [])}
          <article class="thread">
            <p class="thread-n">{ROMAN[i]}</p>
            <h3>{thread.title}</h3>
            <p class="thread-text">{thread.insight}</p>
            {#if cited.length > 0}
              <!-- The works the thread is made of, so the essay is also the way in. -->
              <ul class="cited" aria-label="Works in this thread">
                {#each cited as w (w.id)}
                  <li>
                    <a href={w.sourceUrl} target="_blank" rel="noopener noreferrer"
                      ><span class="cited-title">{w.title}</span><span class="cited-by">{w.creator}</span></a
                    >
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="thread-regions">{thread.regions.map((r) => REGION_LABELS[r]).join(", ")}</p>
            {/if}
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
    <!-- The finder: the kinds as words that filter, then search and region. -->
    <div class="finder">
      {#if kindCounts.length > 0}
        <nav class="kinds" aria-label="Kinds of work">
          <button type="button" class="kind-word" aria-pressed={medium === "all"} onclick={() => selectMedium("all")}
            >Everything</button
          >
          {#each kindCounts as k (k.medium)}
            <button
              type="button"
              class="kind-word"
              aria-pressed={medium === k.medium}
              onclick={() => selectMedium(k.medium)}
              >{CULTURE_MEDIUM_LABELS[k.medium]}<span class="kinds-n">{k.count.toLocaleString("en")}</span></button
            >
          {/each}
        </nav>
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
            <option value="all">All regions</option>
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
              class="text-link"
              onclick={() => handleWindowChange(windowYears < 25 ? 25 : 50)}
            >
              Widen to {windowYears < 25 ? 25 : 50} years either side
            </button>
          {/if}
          {#if hasActiveFilters}
            <button type="button" class="text-link" onclick={clearFilters}>Clear the filters</button>
          {/if}
        </div>
      </div>
    {:else if medium === "all"}
      {#if madeWorks.length > 0}
        <section class="part" aria-labelledby="part-made">
          <header class="part-head">
            <h2 id="part-made"><span class="part-n">I</span>Things made</h2>
            <p class="part-note">Paintings, objects, buildings and instruments, the best kept first</p>
          </header>
          <div class="gallery">
            {#each madeWorks as work (work.id)}
              <CultureCard {work} variant="plate" />
            {/each}
          </div>
        </section>
      {/if}

      {#if writtenCount > 0}
        <section class="part" aria-labelledby="part-written">
          <header class="part-head">
            <h2 id="part-written"><span class="part-n">{madeWorks.length > 0 ? "II" : "I"}</span>Words written</h2>
            <p class="part-note">Books, letters, poems, laws and songs, by where they were written</p>
          </header>
          {#each writtenByRegion as group (group.region)}
            <section class="region-group" style:--deep={REGION_TONE[group.region].deep} aria-label={REGION_LABELS[group.region]}>
              <h3 class="region-name">{REGION_LABELS[group.region]}</h3>
              <div class="entries list">
                {#each group.works as work (work.id)}
                  <CultureCard {work} variant="row" showRegion={false} />
                {/each}
              </div>
            </section>
          {/each}
        </section>
      {/if}
    {:else}
      <section class="part" aria-labelledby="kind-one-h">
        <header class="part-head">
          <h2 id="kind-one-h">{CULTURE_MEDIUM_LABELS[medium]}</h2>
          <p class="part-note">{countLabel(totalMatches)} from {span}</p>
        </header>
        {#if isGallery(works)}
          <div class="gallery">
            {#each distinctWorks(works) as work (work.id)}
              <CultureCard {work} variant="plate" />
            {/each}
          </div>
        {:else}
          <div class="entries list">
            {#each distinctWorks(works) as work (work.id)}
              <CultureCard {work} variant="row" />
            {/each}
          </div>
        {/if}
        {#if hasMore}
          <div class="load-more">
            <button type="button" class="text-link" disabled={loadingMore} onclick={() => void runQuery(true)}>
              {loadingMore
                ? "Loading more works…"
                : `Show more (${(totalMatches - works.length).toLocaleString("en")} remaining)`}
            </button>
          </div>
        {/if}
      </section>
    {/if}
  </section>

  <LibraryShelf
    {year}
    {windowYears}
    numeral={medium !== "all" ? undefined : madeWorks.length > 0 && writtenCount > 0 ? "III" : madeWorks.length + writtenCount > 0 ? "II" : "I"}
  />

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
  .thread-n {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-style: italic;
    color: var(--rubric-ink);
  }
  .thread h3 {
    font: var(--type-heading);
    margin: 4px 0 8px;
    letter-spacing: -0.006em;
    text-wrap: balance;
  }
  .thread-text {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    font-variant-numeric: oldstyle-nums;
    color: var(--ink-2);
    text-wrap: pretty;
  }
  /* Where the thread runs, said once and quietly at its foot. */
  .thread-regions {
    margin: 10px 0 0;
    font-size: var(--fs-data);
    line-height: 1.45;
    color: var(--faint);
  }
  /* A thread's works: each title with its maker, under a hairline, the way into the essay. */
  .cited {
    list-style: none;
    margin: var(--s-4) 0 0;
    padding: var(--s-2) 0 0;
    border-top: 1px solid var(--line);
  }
  .cited a {
    display: flex;
    flex-direction: column;
    padding: 6px 0;
    color: inherit;
    text-decoration: none;
  }
  .cited-title {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.35;
    color: var(--ink);
  }
  .cited-by {
    font-size: var(--fs-data);
    line-height: 1.4;
    color: var(--faint);
  }
  .cited a:hover .cited-title {
    color: var(--rubric-ink);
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
  .sources summary {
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
  .sources summary::-webkit-details-marker {
    display: none;
  }
  .sources summary::after {
    content: "+";
    margin-left: 4px;
    font-size: var(--fs-dek);
    line-height: 1;
    color: var(--muted);
  }
  .sources[open] summary::after {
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
  /* The finder: one sticky line under an ink rule. The kinds as words with their counts on the
     left, search and region on the right; it stays in reach while the works scroll beneath. */
  .finder {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 40px;
    padding: 6px 0;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
    background: var(--paper);
  }
  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: 0 24px;
  }
  /* Each kind a word that filters the almanac; the chosen one is underlined in vermilion. */
  .kind-word {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    min-height: 44px;
    padding: 12px 0 0;
    border: 0;
    border-bottom: 1.5px solid transparent;
    background: none;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
    white-space: nowrap;
    cursor: pointer;
  }
  .kind-word:hover {
    color: var(--ink);
  }
  .kind-word[aria-pressed="true"] {
    color: var(--ink);
    border-bottom-color: var(--rubric);
  }
  .kinds-n {
    font-family: var(--sans);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  .filters {
    flex: none;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 8px 24px;
  }
  .search {
    flex: 0 1 240px;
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
  /* A part of the almanac: its numeral and name at the title size over an ink rule, a line of
     italic beneath saying what it holds. The same head as a dossier's sections. */
  .part {
    margin-top: var(--s-10);
    scroll-margin-top: 16px;
  }
  .part-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 24px;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
    margin-bottom: var(--s-7);
  }
  .part-head h2 {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin: 0;
    font: var(--type-title);
    letter-spacing: -0.012em;
  }
  .part-n {
    font-style: italic;
    font-weight: 300;
    color: var(--rubric-ink);
  }
  .part-note {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  /* The gallery: three plates to a row on the page grid, each row's pictures sharing one frame
     height, so the eye reads across a straight line of pictures and then their captions. */
  .gallery {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--s-9) var(--gutter);
    align-items: start;
  }
  /* Words written: each region named once in its pigment, its works beneath. */
  .region-group {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gutter);
    padding-top: var(--s-5);
  }
  .region-group + .region-group {
    margin-top: var(--s-7);
  }
  .region-name {
    grid-column: 1 / 4;
    margin: 0;
    padding-top: var(--s-5);
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--deep);
  }
  .region-group .entries {
    grid-column: 4 / 13;
  }
  .entries.list > :global(.entry:first-child) {
    border-top: 0;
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
    .gallery {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .region-name,
    .region-group .entries {
      grid-column: 1 / -1;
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
    .part {
      margin-top: var(--s-9);
    }
    .part-head {
      margin-bottom: var(--s-5);
    }
    .part-head h2 {
      font: var(--type-heading);
      font-size: var(--fs-title);
    }
    .gallery {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--s-8);
    }
    .almanac {
      margin-top: 32px;
    }
    .finder {
      position: static;
      display: block;
    }
    .kinds {
      flex-wrap: nowrap;
      overflow-x: auto;
      margin: 0 calc(-1 * var(--s-5));
      padding: 0 var(--s-5);
      scrollbar-width: none;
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
  }
  @media (max-width: 640px), (pointer: coarse) {
    .search input,
    .region select,
    .clear {
      min-height: 44px;
    }
  }
</style>
