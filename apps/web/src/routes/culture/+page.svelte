<script lang="ts">
import {
  CULTURE_MEDIA,
  CULTURE_MEDIUM_LABELS,
  type CultureDensity,
  type CultureMedium,
  type CultureQueryResponse,
  type CultureWork,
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
import LibraryShelf from "#lib/components/LibraryShelf.svelte";
import ProvenanceSeal from "#lib/components/ProvenanceSeal.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import Threes from "#lib/components/Threes.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import Acts from "#lib/components/Acts.svelte";
import Band from "#lib/components/Band.svelte";
import Choices from "#lib/components/Choices.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import Part from "#lib/components/Part.svelte";
import PrimaryWorks from "#lib/components/PrimaryWorks.svelte";
import Sift from "#lib/components/Sift.svelte";
import { loadCultureDensity, loadCultureWorksById, queryCulture } from "#lib/culture-client.ts";
import { distinctWorks } from "#lib/culture-text.ts";
import type { Place } from "#lib/sift.ts";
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
}

function handleSearchInput(next: string): void {
  draftQ = next;
  if (searchTimer !== null) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    q = draftQ.trim();
    refresh();
  }, 180);
}

function selectPlace(next: Place): void {
  region = next;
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
const kinds = $derived([
  { id: "all" as const, label: "Everything" },
  ...SECTION_ORDER.flatMap((id) => {
    const n = response?.facets.media[id] ?? 0;
    return n > 0 || medium === id
      ? [{ id, label: `${CULTURE_MEDIUM_LABELS[id]} ${n.toLocaleString("en")}` }]
      : [];
  }),
]);
const zeitgeist = $derived(response?.zeitgeist);
const zeitgeistSources = $derived.by(() => {
  const ids = new Set(zeitgeist?.citations ?? []);
  return (response?.sources ?? []).filter((s) => ids.has(s.id));
});

function countLabel(n: number): string {
  return `${n.toLocaleString("en")} ${n === 1 ? "work" : "works"}`;
}

const found = $derived(
  response && !loading
    ? `${countLabel(totalMatches)}${hasActiveFilters ? " match" : ""} from ${span}`
    : `Gathering works from ${span}`,
);

const pageTitle = $derived(`The library in ${formatYear(year)} — Palimpsest`);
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
<main>
  <ListHead title={density ? `${density.totalWorks.toLocaleString("en")} works` : "The library"}>
    Books, letters, poems, films and objects, gathered round one year at a time. Every title leads to the archive that keeps it.
  </ListHead>

  <div class="years">
    <CultureVernier {year} {windowYears} {density} onChangeYear={handleYearChange} onChangeWindow={handleWindowChange} />
  </div>

  {#if zeitgeist}
    {@const z = zeitgeist}
    <Band name={formatYear(z.year)}>
      <h2>{z.headline}</h2>
      <p class="lead">{z.summary}</p>
      <Threes>
        {#each z.crossContinentalThreads as thread (thread.title)}
          {@const cited = thread.workIds.flatMap((id) => threadWorks.get(id) ?? [])}
          <li class="thread">
            <h3>{thread.title}</h3>
            <p>{thread.insight}</p>
            {#if cited.length > 0}
              <ul aria-label="Works in this thread">
                {#each cited as w (w.id)}
                  <li><a href={w.sourceUrl} target="_blank" rel="noopener noreferrer">{w.title}</a>, {w.creator}</li>
                {/each}
              </ul>
            {:else}
              <p class="fine">{thread.regions.map((r) => REGION_LABELS[r]).join(", ")}</p>
            {/if}
          </li>
        {/each}
      </Threes>
    </Band>
  {/if}

  <Sift what="a work" bind:words={() => draftQ, handleSearchInput} bind:place={() => region, selectPlace} found="">
    {#snippet more()}<Choices label="Kind" options={kinds} bind:value={() => medium, selectMedium} />{/snippet}
  </Sift>
  <p class="found" aria-live="polite">{found}{#if hasActiveFilters}. <button type="button" class="text-link" onclick={clearFilters}>Clear</button>{/if}</p>

  {#if isEmpty}
    <Band name="Nothing here">
      <p class="lead">
        {hasActiveFilters ? `Nothing of this kind, place or name is held from ${span}.` : `Nothing is held from ${span}.`}
        The years may be too few, or it may be a gap in the collections gathered so far.
      </p>
      {#if windowYears < 50}
        {@const wider = windowYears < 25 ? 25 : 50}
        <Acts><button type="button" class="act" onclick={() => handleWindowChange(wider)}>Look {wider} years either side</button></Acts>
      {/if}
    </Band>
  {:else if medium === "all"}
    {#if madeWorks.length > 0}
      <Band name="Things made">
        <div class="gallery">
          {#each madeWorks as work (work.id)}<CultureCard {work} variant="plate" />{/each}
        </div>
      </Band>
    {/if}
    {#if writtenByRegion.length > 0}
      <Band name="Words written">
        {#each writtenByRegion as group (group.region)}
          <Part name={REGION_LABELS[group.region]}>
            {#each group.works as work (work.id)}<CultureCard {work} variant="row" showRegion={false} />{/each}
          </Part>
        {/each}
      </Band>
    {/if}
  {:else}
    <Band name={CULTURE_MEDIUM_LABELS[medium]}>
      <div class:gallery={isGallery(works)}>
        {#each distinctWorks(works) as work (work.id)}<CultureCard {work} variant={isGallery(works) ? "plate" : "row"} />{/each}
      </div>
      {#if hasMore}
        <Acts>
          <button type="button" class="act" disabled={loadingMore} onclick={() => void runQuery(true)}>
            {loadingMore ? "Bringing more" : `More, of ${totalMatches.toLocaleString("en")}`}
          </button>
        </Acts>
      {/if}
    </Band>
  {/if}

  <LibraryShelf {year} {windowYears} />
  <PrimaryWorks />

  {#if zeitgeist}
    {@const z = zeitgeist}
    <div id="year-note">
      <Band name="How sure we are">
        <ProvenanceSeal
          drafted={Boolean(z.modelMeta)}
          sources={z.citations.length}
          href="#year-sources"
          model={z.modelMeta?.model}
          promptVersion={z.modelMeta?.promptVersion}
        />
        {#if zeitgeistSources.length > 0}
          <details id="year-sources" bind:open={sourcesOpen}>
            <summary>The sources, {zeitgeistSources.length}</summary>
            <ol>
              {#each zeitgeistSources as src (src.id)}
                <li>{#if src.url}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>{:else}{src.title}{/if}, {src.license}</li>
              {/each}
            </ol>
          </details>
        {/if}
      </Band>
    </div>
  {/if}
</main>
<SiteFooter />

<style>
  .years {
    margin: 0 var(--page-x);
  }
  h2 {
    max-width: 22em;
    margin: 0 0 20px;
    font-family: var(--serif);
    font-size: var(--fs-title);
    font-weight: 340;
    line-height: 1.1;
    letter-spacing: -0.026em;
    text-wrap: balance;
  }
  .lead {
    max-width: 36em;
    margin: 0 0 44px;
    font-family: var(--serif);
    font-size: var(--fs-lead);
    line-height: 1.45;
    text-wrap: pretty;
  }
  .thread h3 {
    margin: 0 0 8px;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
    text-wrap: balance;
  }
  .thread p {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .thread .fine,
  .thread ul {
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.5;
    color: var(--muted);
  }
  .thread li + li {
    margin-top: 4px;
  }
  .thread a,
  details a {
    color: var(--ink);
    text-decoration-color: var(--underline);
    text-underline-offset: 3px;
  }
  .found {
    margin: 22px var(--page-x) 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  .gallery {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 56px var(--gap);
  }
  details {
    margin-top: 18px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
  }
  summary {
    min-height: var(--touch);
    cursor: pointer;
  }
  details ol {
    margin: 0;
    padding-left: 1.6em;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .gallery {
      grid-template-columns: minmax(0, 1fr);
      gap: 40px;
    }
  }
</style>
