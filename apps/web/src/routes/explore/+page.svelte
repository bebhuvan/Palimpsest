<script lang="ts">
import {
  type ArchivesIndex,
  ArchivesIndexSchema,
  AtlasIndexSchema,
  type DossierSummary,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  type LiteratureWork,
  nearestWorldYear,
  ORIGIN_TRAIL_THEMES,
  readSearchTime,
  type OriginTrailSummary,
  type OriginTrailTheme,
  REGION_LABELS,
  SLIDER_MAX,
  THEMATIC_INSIGHT_META,
  THEMATIC_INSIGHT_THEMES,
  type ThematicInsightEntry,
  type ThematicInsightTheme,
  TrailsIndexSchema,
  yearToWarpedSlider,
  type SearchHit,
  type SearchResponse,
  TRAIL_THEME_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  worldYearSlug,
  type Year,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { afterNavigate, goto } from "$app/navigation";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import { breadcrumbLd, CONTENT_LICENSE, PUBLISHER } from "#lib/structured-data.ts";
import AtlasPlate from "#lib/components/AtlasPlate.svelte";
import Icon from "#lib/components/Icon.svelte";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { countWord, roman, shortTitle, titleParts } from "#lib/dossier-view.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import {
  findNextCrossThemeHop,
  type InsightTrailHop,
  loadThematicInsightShard,
  recordInsightTrailHop,
} from "#lib/insights-client.ts";
import { LITERATURE_REPO_LABELS, loadLiteratureArchives } from "#lib/literature-client.ts";
import {
  eraBounds,
  queryGlobalSearch,
  SEARCH_ERAS,
  type SearchEraId,
  searchHitHref,
} from "#lib/runtime-client.ts";
import { nearNames } from "#lib/near-spelling.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

type ResultType = "dossier" | "person" | "event" | "polity" | "object" | "place" | "archive" | "trail";
const TYPE_META: Record<ResultType, { label: string; one: string; color: string }> = {
  dossier: { label: "Dossiers", one: "Dossier", color: "var(--lapis)" },
  person: { label: "People", one: "Person", color: "var(--kind-person)" },
  event: { label: "Events", one: "Event", color: "var(--kind-event)" },
  polity: { label: "Polities", one: "Polity", color: "var(--kind-polity)" },
  object: { label: "Objects", one: "Object", color: "var(--kind-object)" },
  place: { label: "Places", one: "Place", color: "var(--kind-polity)" },
  archive: { label: "Archive", one: "Archive", color: "var(--ink-2)" },
  trail: { label: "Trails", one: "Origin trail", color: "var(--lapis)" },
};
const TYPE_ORDER: ResultType[] = ["dossier", "person", "event", "polity", "object", "place", "archive", "trail"];

let query = $state("");
let draft = $state("");
let type = $state<ResultType | "all">("all");
let region = $state<WorldRegion | "all">("all");
let era = $state<SearchEraId>("all");
let sort = $state<"best" | "early" | "late">("best");
let entities = $state<EntitySummary[]>([]);
let archives = $state<ArchivesIndex | null>(null);
let fetchedDossiers = $state<DossierSummary[] | null>(null);
let fetchedTrails = $state<OriginTrailSummary[] | null>(null);
const allDossiers = $derived(fetchedDossiers ?? data.featuredDossiers);
const allTrails = $derived(fetchedTrails ?? data.featuredTrails);
let catalogLoaded = $state(false);
let catalogPromise: Promise<void> | null = null;
let response = $state<SearchResponse | null>(null);
let loading = $state(false);
let seq = 0;

function ensureCatalog(): Promise<void> {
  if (catalogLoaded) return Promise.resolve();
  if (catalogPromise) return catalogPromise;
  catalogPromise = Promise.all([
    fetch(dataUrl("/api/v1/atlas-index.json")).then(async (res) => {
      if (!res.ok) throw new Error(`atlas-index.json ${res.status}`);
      fetchedDossiers = AtlasIndexSchema.parse(await res.json()).dossiers;
    }),
    fetch(dataUrl("/api/v1/trails-index.json")).then(async (res) => {
      if (!res.ok) throw new Error(`trails-index.json ${res.status}`);
      fetchedTrails = TrailsIndexSchema.parse(await res.json()).trails;
    }),
  ])
    .then(() => {
      catalogLoaded = true;
    })
    .catch((err) => {
      catalogPromise = null;
      throw err;
    });
  return catalogPromise;
}

onMount(() => {
  void ensureCatalog();
  const themeParam = new URL(window.location.href).searchParams.get("theme");
  if (themeParam && (THEMATIC_INSIGHT_THEMES as readonly string[]).includes(themeParam)) {
    void openInsightTheme(themeParam as ThematicInsightTheme);
  }
});

const entityBySlug = $derived(new Map(entities.map((e) => [e.slug, e])));

function typeOf(hit: SearchHit): ResultType {
  if (hit.kind === "dossier") return "dossier";
  if (hit.kind === "trail") return "trail";
  if (hit.kind === "polity") return "polity";
  if (hit.kind === "artifact") return "object";
  if (hit.kind === "city" || hit.kind === "language") return "place";
  if (hit.kind === "entity") {
    const kind = entityBySlug.get(hit.entitySlug ?? hit.slug ?? "")?.kind;
    if (kind === "person") return "person";
    if (kind === "event") return "event";
    if (kind === "polity") return "polity";
    if (kind === "place") return "place";
    return "object";
  }
  return "archive";
}

function readUrl() {
  const q = new URL(window.location.href).searchParams.get("q") ?? "";
  query = q.trim();
  draft = q;
}

function submit(ev: SubmitEvent) {
  ev.preventDefault();
  const q = draft.trim();
  void goto(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
}

async function ensureCorpus() {
  await ensureCatalog();
  if (entities.length === 0) {
    const res = await fetch(dataUrl("/api/v1/entities-index.json"));
    if (!res.ok) throw new Error(`entities-index.json ${res.status}`);
    entities = EntitySummariesSchema.parse(await res.json());
  }
  if (!archives) {
    const res = await fetch(dataUrl("/api/v1/archives.json"));
    if (!res.ok) throw new Error(`archives.json ${res.status}`);
    archives = ArchivesIndexSchema.parse(await res.json());
  }
}

async function runSearch(q: string) {
  const mine = ++seq;
  loading = true;
  try {
    await ensureCorpus();
    const res = await queryGlobalSearch(
      { query: q, ...eraBounds(era), limit: 100 },
      {
        index: { dossiers: allDossiers },
        trails: allTrails,
        entities,
        cities: [],
        languages: [],
        archives,
      },
    );
    if (mine === seq) response = res;
  } finally {
    if (mine === seq) loading = false;
  }
}

// Runs on first load and on every client navigation (header search, back/forward, links).
afterNavigate(() => readUrl());

$effect(() => {
  era;
  if (query) void runSearch(query);
  else response = null;
});

/** A search for a date or a named period opens on every region side by side in those years. */
const asked = $derived(query ? readSearchTime(query) : null);
const askedYear = $derived(asked ? nearestWorldYear(asked.focus) : null);

/** When a search finds nothing: names in the atlas spelled almost the same way. */
const near = $derived(
  response && response.total === 0 && query
    ? nearNames(query, [
        ...entities.map((e) => ({ name: e.name, note: e.dateLabel, href: `/entity/${e.slug}` })),
        ...allDossiers.map((d) => ({ name: d.title, note: "Dossier", href: `/dossier/${d.slug}` })),
      ])
    : [],
);

const typed = $derived(
  (response?.hits ?? [])
    .map((hit) => ({ hit, t: typeOf(hit) }))
    .filter((r) => region === "all" || r.hit.region === region),
);
const typeCounts = $derived(
  TYPE_ORDER.map((t) => ({ t, n: typed.filter((r) => r.t === t).length })).filter((c) => c.n > 0),
);
const shown = $derived.by(() => {
  const list = typed.filter((r) => type === "all" || r.t === type);
  if (sort === "best") return list;
  const dir = sort === "early" ? 1 : -1;
  return [...list].sort((a, b) => ((a.hit.year ?? 99999) - (b.hit.year ?? 99999)) * dir);
});
const best = $derived(sort === "best" ? shown[0] : undefined);
const placed = $derived(shown.filter((r) => r.hit.coords));
const pins = $derived(
  placed.flatMap((r) => (r.hit.coords ? [{ name: r.hit.title, coords: r.hit.coords }] : [])).slice(0, 40),
);
const years = $derived(shown.flatMap((r) => (r.hit.year !== undefined ? [r.hit.year] : [])));
/** Each result's year as a stroke on one ruler, like the stories on the home timeline. */
const histogram = $derived.by(() => {
  if (years.length < 2) return null;
  const min = Math.min(...years);
  const max = Math.max(...years);
  const xs = years.map((y) => 2 + ((y - min) / Math.max(1, max - min)) * 296);
  return { min, max, xs };
});

const DATE_PART = /^(c\.\s*)?\d{1,4}(\s*(BCE|CE))?(\s*[–-]\s*\d{1,4}(\s*(BCE|CE))?)?(\s*\([^)]*\))?$/;
/**
 * Search subtitles chain kind, region, dates and Wikidata ids with middots. The row already shows the
 * kind, region and date in their own places, so only the words that describe the thing are kept.
 */
function blurbOf(hit: SearchHit): string {
  const region = hit.region ? REGION_LABELS[hit.region] : "";
  const parts = (hit.snippet ?? hit.subtitle)
    .split(/\s*·\s*/)
    .filter((part) => part && !/^Q\d+$/.test(part) && !DATE_PART.test(part) && part !== region)
    .filter((part) => !/^(polity|event|person|work|artifact|place|city|language)$/i.test(part));
  return parts.join(", ");
}

/** Dossier titles end in their focal year, "(1575 CE)"; the margin already gives the date. */
function titleOf(hit: SearchHit): string {
  return hit.title.replace(/\s*\(\d{1,4}\s*(BCE|CE)\)$/, "");
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function dateOf(hit: SearchHit): string {
  if (hit.year === undefined) return "";
  return hit.yearEnd !== undefined && hit.yearEnd !== hit.year
    ? formatYearSpan(hit.year, hit.yearEnd)
    : formatYear(hit.year);
}

/** The trail being read in the list, traced on the chart beside it. */
let tracedTrail = $state<string | null>(null);
let trailTheme = $state<OriginTrailTheme | "all">("all");
const trailThemeCounts = $derived(
  ORIGIN_TRAIL_THEMES.map((theme) => ({
    theme,
    n: allTrails.filter((item) => item.theme === theme).length,
  })).filter((entry) => entry.n > 0),
);
const filteredTrails = $derived(
  trailTheme === "all" ? allTrails : allTrails.filter((item) => item.theme === trailTheme),
);

const dossiersByRegion = $derived(
  WORLD_REGIONS.map((r) => {
    const items = allDossiers.filter((d) => d.region === r).sort((a, b) => a.focalYear - b.focalYear);
    // The globe turns to the middle of the region's stories; a plain mean is fine within one region.
    const lon = items.reduce((sum, d) => sum + d.coords[0], 0) / Math.max(1, items.length);
    const lat = items.reduce((sum, d) => sum + d.coords[1], 0) / Math.max(1, items.length);
    return { r, items, center: [lon, lat] as [number, number] };
  }).filter((g) => g.items.length > 0),
);
/** Where a year sits on the home timeline's stretched scale, as a percentage. */
const atPct = (y: number) => (yearToWarpedSlider(y as Year) / SLIDER_MAX) * 100;
const ERA_KEY = [
  { label: "Ancient", from: -3400 },
  { label: "Medieval", from: 500 },
  { label: "Early modern", from: 1500 },
  { label: "Modern", from: 1800 },
] as const;
let hoverDossier = $state<string | null>(null);
let showLiterature = $state(false);
let litWorks = $state<LiteratureWork[]>([]);
let litLoading = $state(false);
let litRegion = $state<WorldRegion | "all">("all");
let litRepo = $state<LiteratureWork["repository"] | "all">("all");
let litKind = $state<LiteratureWork["kind"] | "all">("all");

async function openLiteratureView() {
  showLiterature = !showLiterature;
  if (!showLiterature || litWorks.length > 0 || litLoading) return;
  litLoading = true;
  try {
    const shard = await loadLiteratureArchives();
    litWorks = shard.works;
  } finally {
    litLoading = false;
  }
}

const filteredLitWorks = $derived(
  litWorks.filter(
    (w) =>
      (litRegion === "all" || w.region === litRegion) &&
      (litRepo === "all" || w.repository === litRepo) &&
      (litKind === "all" || w.kind === litKind),
  ),
);
const litRepos = $derived([...new Set(litWorks.map((w) => w.repository))]);
const litKinds = $derived([...new Set(litWorks.map((w) => w.kind))].sort());

let activeInsightTheme = $state<ThematicInsightTheme | null>(null);
let insightEntries = $state<ThematicInsightEntry[]>([]);
let insightLoading = $state(false);
let insightError = $state<string | null>(null);
let insightRegion = $state<WorldRegion | "all">("all");
let insightEra = $state<SearchEraId>("all");
let insightQuery = $state("");
let surpriseInsight = $state<InsightTrailHop | null>(null);
let surpriseLoading = $state(false);
let threadLoading = $state(false);
let sessionTrail = $state<InsightTrailHop[]>([]);
let spotlightEl = $state<HTMLElement | null>(null);
const INSIGHT_REGION_OPTIONS: ReadonlyArray<{ id: WorldRegion | "all"; label: string }> = [
  { id: "all", label: "All regions" },
  ...WORLD_REGIONS.map((r) => ({ id: r, label: REGION_LABELS[r] })),
];

function resetInsightFilters() {
  insightRegion = "all";
  insightEra = "all";
  insightQuery = "";
}

async function loadActiveThemeEntries(theme: ThematicInsightTheme) {
  insightLoading = true;
  insightError = null;
  try {
    const shard = await loadThematicInsightShard(theme);
    if (activeInsightTheme === theme) insightEntries = shard.entries;
  } catch {
    if (activeInsightTheme === theme) {
      insightEntries = [];
      insightError = "This thematic archive has not been compiled yet.";
    }
  } finally {
    if (activeInsightTheme === theme) insightLoading = false;
  }
}

async function openInsightTheme(theme: ThematicInsightTheme) {
  if (activeInsightTheme === theme) {
    activeInsightTheme = null;
    return;
  }
  activeInsightTheme = theme;
  await loadActiveThemeEntries(theme);
}

async function pickSurpriseInsight() {
  if (surpriseLoading || threadLoading) return;
  surpriseLoading = true;
  try {
    const pool = [...THEMATIC_INSIGHT_THEMES];
    const visitedIds = new Set(sessionTrail.map((h) => h.entry.id));
    const pickedTheme = pool[Math.floor(Math.random() * pool.length)] ?? THEMATIC_INSIGHT_THEMES[0];
    const shard = await loadThematicInsightShard(pickedTheme);
    const unseen = shard.entries.filter(
      (e) => e.id !== surpriseInsight?.entry.id && !visitedIds.has(e.id),
    );
    const candidates =
      unseen.length > 0 ? unseen : shard.entries.filter((e) => e.id !== surpriseInsight?.entry.id);
    const entry = candidates[Math.floor(Math.random() * candidates.length)] ?? shard.entries[0];
    if (entry) {
      const hop: InsightTrailHop = {
        theme: pickedTheme,
        entry,
        reason: "Surprise me",
      };
      surpriseInsight = hop;
      sessionTrail = recordInsightTrailHop(sessionTrail, hop);
      activeInsightTheme = pickedTheme;
      insightEntries = shard.entries;
      insightError = null;
      resetInsightFilters();
    }
  } catch {
    insightError = "Could not load a surprise insight shard right now.";
  } finally {
    surpriseLoading = false;
  }
}

async function pullNextThread(
  sourceTheme: ThematicInsightTheme,
  sourceEntry: ThematicInsightEntry,
  scrollToSpotlight = false,
) {
  if (threadLoading || surpriseLoading) return;
  threadLoading = true;
  insightError = null;
  try {
    const baseTrail = sessionTrail.some((h) => h.entry.id === sourceEntry.id)
      ? sessionTrail
      : recordInsightTrailHop(sessionTrail, { theme: sourceTheme, entry: sourceEntry });
    const match = await findNextCrossThemeHop({
      currentTheme: sourceTheme,
      currentEntry: sourceEntry,
      trail: baseTrail,
    });
    if (!match) {
      insightError = "No additional thematic archives are available to hop to yet.";
      return;
    }
    const hop: InsightTrailHop = {
      theme: match.theme,
      entry: match.entry,
      reason: match.reason,
    };
    sessionTrail = recordInsightTrailHop(baseTrail, hop);
    surpriseInsight = hop;
    activeInsightTheme = match.theme;
    insightEntries = match.shard.entries;
    insightLoading = false;
    resetInsightFilters();
    if (scrollToSpotlight && spotlightEl && spotlightEl.getBoundingClientRect().top < 0) {
      spotlightEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  } catch {
    insightError = "Could not follow the next thematic thread right now.";
  } finally {
    threadLoading = false;
  }
}

async function jumpToTrailHop(hop: InsightTrailHop) {
  surpriseInsight = hop;
  activeInsightTheme = hop.theme;
  resetInsightFilters();
  await loadActiveThemeEntries(hop.theme);
}

function clearSessionTrail() {
  sessionTrail = [];
  if (surpriseInsight) {
    surpriseInsight = { theme: surpriseInsight.theme, entry: surpriseInsight.entry };
  }
}

const filteredInsightEntries = $derived.by(() => {
  const { yearFrom, yearTo } = eraBounds(insightEra);
  const needle = insightQuery.trim().toLowerCase();
  return insightEntries.filter((e) => {
    if (insightRegion !== "all" && e.region !== insightRegion) return false;
    if (yearFrom !== undefined && e.year < yearFrom) return false;
    if (yearTo !== undefined && e.year > yearTo) return false;
    if (!needle) return true;
    return (
      e.angle.toLowerCase().includes(needle) ||
      e.title.toLowerCase().includes(needle) ||
      e.insight.toLowerCase().includes(needle) ||
      (e.primaryHook?.toLowerCase().includes(needle) ?? false)
    );
  });
});

function insightHref(e: ThematicInsightEntry): string {
  if (e.dossierSlug) return `/dossier/${e.dossierSlug}`;
  if (e.entitySlug) return `/entity/${e.entitySlug}`;
  if (e.politySlug) return `/atlas?polity=${e.politySlug}`;
  return `/explore?q=${encodeURIComponent(e.title)}`;
}

function insightDoorLabel(e: ThematicInsightEntry): string {
  if (e.dossierSlug) return "Open Dossier →";
  if (e.entitySlug) return "Open Entity →";
  if (e.politySlug) return "Open on Globe →";
  return "Search Atlas →";
}

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Explore — Palimpsest",
      description: `${data.stats.dossiersCount} dossiers and ${data.stats.trailsCount} origin trails across world history.`,
      url: `${SITE_URL}/explore`,
    },
    {
      "@type": "Dataset",
      name: "Palimpsest Historical Atlas & Primary Archive Corpus",
      description: `Open-licensed historical dataset covering ${data.stats.politiesCount} polities, ${data.stats.citiesCount} cities, ${data.stats.languagesCount} languages, ${data.stats.dossiersCount} dossiers, ${data.stats.entitiesCount} entities, ${data.stats.trailsCount} origin trails, ${data.stats.lettersCount} primary letters, ${data.stats.aksharaBooksCount} archival books, and ${data.stats.museumCount} museum items.`,
      url: `${SITE_URL}/explore`,
      // ISO 8601 counts a year zero, so 3400 BCE is -3399.
      temporalCoverage: "-3399/2024",
      license: CONTENT_LICENSE,
      creator: PUBLISHER,
      publisher: PUBLISHER,
      isAccessibleForFree: true,
      distribution: [
        {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${SITE_URL}/api/v1/manifest.json`,
        },
        {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${SITE_URL}/api/v1/atlas-index.json`,
        },
      ],
    },
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Explore", path: "/explore" },
    ]),
  ],
});
</script>

<!-- Stands in until the full catalogue loads and joins the lists above. -->
{#snippet plainLinks(base: string, links: readonly [slug: string, title: string][])}
  <ul class="plain-links">
    {#each links as [slug, title] (slug)}<li><a href={base + slug}>{title}</a></li>{/each}
  </ul>
{/snippet}

<SeoHead
  title="Explore — Palimpsest"
  description={`Search and browse ${data.stats.dossiersCount} historical dossiers, ${data.stats.trailsCount} everyday origin trails, people, polities, letters and objects.`}
  canonicalPath="/explore"
  ogCard="explore"
  {jsonLd}
/>

<SiteHeader current="explore" />

<main class="explore">
  <form class="big-search" role="search" onsubmit={submit}>
    <label class="field">
      <span class="gz-medal"><Icon name="search" size={17} /></span>
      <span class="visually-hidden">Search the atlas</span>
      <input type="search" bind:value={draft} placeholder="Search people, places, letters, years" />
    </label>
    <button type="submit" class="gz-action primary search-go" aria-label="Search">
      <span class="gz-medal"><Icon name="arrow" size={18} /></span><span class="go-label">Search</span>
    </button>
  </form>

  {#if query}
    <div class="results-head">
      <p>
        {#if loading && !response}
          Searching for <em>{query}</em>…
        {:else}
          {#if (response?.total ?? 0) > shown.length}<strong>{shown.length}</strong> of {response?.total.toLocaleString("en")} results{:else}<strong>{shown.length}</strong> {shown.length === 1 ? "result" : "results"}{/if} for <em>{query}</em>{#if asked?.exact}, nearest first{/if}
        {/if}
      </p>
      <label class="sort">
        Sort
        <select bind:value={sort}>
          <option value="best">Best match</option>
          <option value="early">Earliest first</option>
          <option value="late">Latest first</option>
        </select>
      </label>
    </div>

    <div class="filters">
      <nav class="types" aria-label="Filter by type">
        <button type="button" class="gz-tab" aria-pressed={type === "all"} onclick={() => (type = "all")}>
          All <span class="n tabular">{typed.length}</span>
        </button>
        {#each typeCounts as c (c.t)}
          <button type="button" class="gz-tab" aria-pressed={type === c.t} onclick={() => (type = c.t)}>
            {TYPE_META[c.t].label} <span class="n tabular">{c.n}</span>
          </button>
        {/each}
      </nav>
      <div class="selects">
        <label>
          <span class="visually-hidden">Region</span>
          <select bind:value={region}>
            <option value="all">Any region</option>
            {#each WORLD_REGIONS as r (r)}<option value={r}>{REGION_LABELS[r]}</option>{/each}
          </select>
        </label>
        <label>
          <span class="visually-hidden">Time</span>
          <select bind:value={era}>
            {#each SEARCH_ERAS as e (e.id)}<option value={e.id}>{e.id === "all" ? "Any time" : e.shortLabel}</option>{/each}
          </select>
        </label>
      </div>
    </div>

    <div class="results-layout">
      <div class="results">
        {#if askedYear !== null && asked}
          <a class="year-door" href={`/world/${worldYearSlug(askedYear)}`}>
            <span class="yd-title">The world in {formatYear(askedYear)}</span>
            <span class="yd-note">Every region side by side: who ruled, who was alive, what was made.{asked.exact ? "" : ` The nearest page to the middle of ${asked.label}, ${formatYearSpan(asked.from, asked.to)}.`}</span>
          </a>
        {/if}
        {#if shown.length === 0 && !loading}
          <div class="gz-empty">
            <h2>Nothing recorded here yet</h2>
            <p>We have not found sources that match this search. That is a gap in the atlas, not in history.</p>
            {#if near.length > 0}
              <p>Close in spelling:</p>
              <ul class="near">
                {#each near as n (n.href)}<li><a href={n.href}>{n.name}</a> <span>{n.note}</span></li>{/each}
              </ul>
            {/if}
            <a href="/explore">Browse every dossier →</a>
          </div>
        {/if}
        <!-- An index of the atlas: the date in the margin, then what it is and where, in one line. -->
        <ol class="hits">
          {#each shown as r, i (r.hit.id)}
            {@const blurb = blurbOf(r.hit)}
            <li>
              <a href={searchHitHref(r.hit)} class="hit" class:best={best !== undefined && i === 0}>
                <span class="hit-date">{dateOf(r.hit)}</span>
                <span class="hit-main">
                  <span class="hit-title">{titleOf(r.hit)}</span>
                  <span class="hit-what"
                    >{TYPE_META[r.t].one}{#if r.hit.region}, {REGION_LABELS[r.hit.region]}{/if}{#if best !== undefined && i === 0}<span class="best-tag">, {asked?.exact ? "nearest" : "best match"}</span>{/if}</span
                  >
                  {#if blurb && blurb !== titleOf(r.hit)}<span class="hit-blurb">{blurb}</span>{/if}
                </span>
              </a>
            </li>
          {/each}
        </ol>
      </div>

      {#if shown.length > 0}
        <aside class="side">
          <section class="side-card">
            <div class="side-head">
              <h2 class="gz-kicker">Where these are</h2>
              <span class="gz-aside">{countWord(placed.length)} placed</span>
            </div>
            {#if pins[0]}
              <div class="side-globe">
                <MiniGlobe center={pins[0].coords} fit lettered={false} pins={pins} label={`${pins.length} results marked on a globe`} />
              </div>
            {/if}
            {#if shown.length - placed.length > 0}
              <p class="gz-meta side-note">{plural(shown.length - placed.length, "result")} with no place recorded {shown.length - placed.length === 1 ? "is" : "are"} not drawn.</p>
            {/if}
          </section>
          {#if histogram}
            <section class="side-card">
              <h2 class="gz-kicker">When</h2>
              <svg class="hist" viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true">
                <line x1="0" x2="300" y1="20" y2="20" class="hist-rule" />
                {#each histogram.xs as x, i (i)}<line x1={x} x2={x} y1="20" y2="6" class="hist-mark" />{/each}
              </svg>
              <div class="hist-axis gz-aside">
                <span>{formatYear(histogram.min)}</span><span>{formatYear(histogram.max)}</span>
              </div>
            </section>
          {/if}
        </aside>
      {/if}
    </div>
    <a href="/" class="globe-medal gz-medal" aria-label="Back to the globe" title="Back to the globe">
      <Icon name="globe" size={22} />
    </a>
  {:else}
    <header class="dir-head">
      <p class="gz-kicker">The atlas, {formatYear(-3400)} to the present</p>
      <h1 class="gz-display">Explore the atlas</h1>
      <p class="lede">
        {data.stats.dossiersCount} dossiers, {data.stats.trailsCount} everyday origin trails and
        {data.stats.politiesCount.toLocaleString("en")} polities. Every claim carries its source.
      </p>
    </header>

    <section id="trails" class="dir-block">
      <h2>Origin trails</h2>
      <p class="gz-intro">Nothing we eat, wear, count, or read arrived untouched: follow everyday things across borders and centuries.</p>
      <div class="filters trail-filters">
        <nav class="types" aria-label="Filter braided origin trails by theme">
          <button type="button" class="gz-tab" aria-pressed={trailTheme === "all"} onclick={() => (trailTheme = "all")}>
            All <span class="n tabular">{catalogLoaded ? allTrails.length : data.stats.trailsCount}</span>
          </button>
          {#each trailThemeCounts as entry (entry.theme)}
            <button type="button" class="gz-tab" aria-pressed={trailTheme === entry.theme} onclick={() => (trailTheme = entry.theme)}>
              {TRAIL_THEME_LABELS[entry.theme]} <span class="n tabular">{entry.n}</span>
            </button>
          {/each}
        </nav>
      </div>
      <div class="trails">
        <div class="trails-plate">
          <AtlasPlate
            routes={filteredTrails.map((t) => ({ slug: t.slug, label: t.title, stops: t.stopCoords ?? [] }))}
            highlight={tracedTrail}
            onHover={(slug) => (tracedTrail = slug)}
          />
        </div>
        <ol class="trail-list">
          {#each filteredTrails as t, i (t.slug)}
            <li>
              <a
                href={`/trail/${t.slug}`}
                class:on={tracedTrail === t.slug}
                onmouseenter={() => (tracedTrail = t.slug)}
                onmouseleave={() => (tracedTrail = null)}
                onfocus={() => (tracedTrail = t.slug)}
                onblur={() => (tracedTrail = null)}
              >
                <span class="trail-n">{roman(i + 1)}</span>
                <span class="trail-item">{t.everydayItem}</span>
                <span class="trail-span">{formatYearSpan(t.yearSpan[0], t.yearSpan[1])}, {countWord(t.stopCount)} stops</span>
              </a>
            </li>
          {/each}
        </ol>
      </div>
      {#if !catalogLoaded}{@render plainLinks("/trail/", data.otherTrails)}{/if}
    </section>

    <section id="dossiers" class="dir-block">
      <h2>Every dossier, in its place and time</h2>
      <p class="gz-intro">Each dossier is one place and moment, read through letters, objects and connections.</p>
      <!-- One era key serves every region's ruler below it. -->
      <div class="era-key" aria-hidden="true">
        {#each ERA_KEY as e (e.label)}<span style:left={`${atPct(e.from)}%`}>{e.label}</span>{/each}
      </div>
      {#each dossiersByRegion as g (g.r)}
        <div class="region">
          <div class="region-head">
            <span class="region-globe">
              <MiniGlobe
                center={g.center}
                pins={g.items.map((d) => ({ name: d.slug, coords: d.coords }))}
                label={`Where the ${REGION_LABELS[g.r]} stories are`}
                locator
              />
            </span>
            <h3 class="region-name">
              <span class="region-label">{REGION_LABELS[g.r]}</span>
              <span class="region-count"
                >{countWord(g.items.length)} {g.items.length === 1 ? "story" : "stories"}, {formatYear(g.items[0]?.focalYear ?? 0)} to {formatYear(
                  g.items.at(-1)?.focalYear ?? 0,
                )}</span
              >
            </h3>
          </div>
          <div class="region-ruler" aria-hidden="true">
            {#each ERA_KEY.slice(1) as e (e.label)}<span class="era-edge" style:left={`${atPct(e.from)}%`}></span>{/each}
            {#each g.items as d (d.slug)}<span class="tick" class:on={hoverDossier === d.slug} style:left={`${atPct(d.focalYear)}%`}></span>{/each}
          </div>
          <ol class="region-list">
            {#each g.items as d (d.slug)}
              {@const parts = titleParts(d.title)}
              <li>
                <a
                  href={`/dossier/${d.slug}`}
                  class="dossier-row"
                  onmouseenter={() => (hoverDossier = d.slug)}
                  onmouseleave={() => (hoverDossier = null)}
                  onfocus={() => (hoverDossier = d.slug)}
                  onblur={() => (hoverDossier = null)}
                >
                  <span class="year">{formatYear(d.focalYear)}</span>
                  <span class="dossier-text">
                    <span class="dossier-title">{parts.place}</span>
                    {#if parts.theme}<span class="dossier-theme">{parts.theme}</span>{/if}
                  </span>
                </a>
              </li>
            {/each}
          </ol>
        </div>
      {/each}
      {#if !catalogLoaded}{@render plainLinks("/dossier/", data.otherDossiers)}{/if}
    </section>

    <section id="literature" class="dir-block">
      <div class="lit-dir-head">
        <div>
          <h2>Literature &amp; Primary Works</h2>
          <p class="gz-intro">Vetted primary texts, chronicles, poetry, treatises, letters, and economic books across Gutenberg, Wikisource, Standard Ebooks, Internet Archive, Paper Lanterns, and Akshara.</p>
        </div>
        <button type="button" class="gz-action" onclick={openLiteratureView}>
          <span class="gz-medal"><Icon name="arrow" size={16} /></span>
          {showLiterature ? "Hide primary library" : "Browse primary library"}
        </button>
      </div>
      {#if showLiterature}
        <div class="filters">
          <div class="selects">
            <label>
              <span class="visually-hidden">Region</span>
              <select bind:value={litRegion}>
                <option value="all">All regions</option>
                {#each WORLD_REGIONS as r (r)}<option value={r}>{REGION_LABELS[r]}</option>{/each}
              </select>
            </label>
            <label>
              <span class="visually-hidden">Repository</span>
              <select bind:value={litRepo}>
                <option value="all">All repositories</option>
                {#each litRepos as repo (repo)}<option value={repo}>{LITERATURE_REPO_LABELS[repo]}</option>{/each}
              </select>
            </label>
            <label>
              <span class="visually-hidden">Kind</span>
              <select bind:value={litKind}>
                <option value="all">All genres</option>
                {#each litKinds as kind (kind)}<option value={kind}>{kind}</option>{/each}
              </select>
            </label>
          </div>
          <span class="gz-aside tabular">{filteredLitWorks.length} works</span>
        </div>
        {#if litLoading}
          <p class="gz-intro">Loading primary works archive…</p>
        {:else}
          <ol class="hits">
            {#each filteredLitWorks.slice(0, 80) as w (w.id)}
              <li>
                <a href={w.url} target="_blank" rel="noopener noreferrer" class="hit">
                  <span class="hit-date">{w.dateLabel}</span>
                  <span class="hit-main">
                    <span class="hit-title">{w.title} ↗</span>
                    <span class="hit-what">{w.author} · {LITERATURE_REPO_LABELS[w.repository]} · {REGION_LABELS[w.region]}</span>
                    <span class="hit-blurb">{w.excerpt}</span>
                  </span>
                </a>
              </li>
            {/each}
          </ol>
        {/if}
      {/if}
    </section>

    <section id="insights" class="dir-block">
      <div class="lit-dir-head">
        <div>
          <h2>Deep themes</h2>
          <p class="gz-intro">Eleven subjects followed across regions, from love and private life to food, law, satire and everyday inventions.</p>
        </div>
        <button type="button" class="gz-action" onclick={pickSurpriseInsight} disabled={surpriseLoading || threadLoading}>
          <span class="gz-medal"><Icon name="wander" size={16} /></span>
          {surpriseLoading ? "Pulling a thread…" : "Surprise me"}
        </button>
      </div>
      {#if sessionTrail.length > 0}
        <nav class="trail-crumbs" aria-label="Session discovery trail">
          <span class="gz-label crumbs-label">Session thread</span>
          <ol class="crumbs-list">
            {#each sessionTrail as hop, i (hop.entry.id)}
              {@const active = surpriseInsight?.entry.id === hop.entry.id}
              <li class="crumb-item">
                {#if i > 0}<span class="crumb-sep" aria-hidden="true">→</span>{/if}
                <button
                  type="button"
                  class="crumb-btn"
                  class:active
                  aria-current={active ? "step" : undefined}
                  title={`${hop.entry.angle} — ${hop.entry.title}`}
                  onclick={() => void jumpToTrailHop(hop)}
                >
                  <span class="crumb-num">{roman(i + 1)}.</span>
                  <span>{THEMATIC_INSIGHT_META[hop.theme].label}</span>
                  <span class="crumb-year">({hop.entry.dateLabel})</span>
                </button>
              </li>
            {/each}
          </ol>
          <button type="button" class="text-link crumbs-clear" onclick={clearSessionTrail}>
            Clear trail
          </button>
        </nav>
      {/if}
      {#if surpriseInsight}
        {@const se = surpriseInsight.entry}
        {@const st = surpriseInsight.theme}
        <div class="surprise-spotlight" bind:this={spotlightEl}>
          <div class="hit-title-row">
            <span class="spotlight-meta">
              <span class="insight-lens">{THEMATIC_INSIGHT_META[st].label} · {se.dateLabel}</span>
              {#if surpriseInsight.reason}
                <span class="hop-reason">{surpriseInsight.reason}</span>
              {/if}
            </span>
            <div class="insight-doors">
              <a href={insightHref(se)} class="door-badge">{insightDoorLabel(se)}</a>
              <a href={`/atlas?year=${se.year}`} class="door-badge globe-door">Globe ({se.dateLabel}) →</a>
            </div>
          </div>
          <p class="surprise-angle">{se.angle}</p>
          <p class="hit-what">{se.title} · {REGION_LABELS[se.region]}</p>
          <p class="hit-blurb">{se.insight}</p>
          {#if se.primaryHook}<p class="hit-hook">Primary: {se.primaryHook}</p>{/if}
          <div class="spotlight-foot">
            <button
              type="button"
              class="thread-pull-btn"
              onclick={() => void pullNextThread(st, se)}
              disabled={threadLoading || surpriseLoading}
            >
              <Icon name="wander" size={14} />
              <span>{threadLoading ? "Pulling next thread…" : "Pull next thread →"}</span>
            </button>
          </div>
        </div>
      {/if}
      <div class="insight-grid" role="group" aria-label="Select thematic insight archive">
        {#each THEMATIC_INSIGHT_THEMES as theme (theme)}
          {@const meta = THEMATIC_INSIGHT_META[theme]}
          {@const active = activeInsightTheme === theme}
          <button
            type="button"
            class="insight-card"
            class:active
            aria-pressed={active}
            onclick={() => openInsightTheme(theme)}
          >
            <span class="insight-card-top">
              <span class="insight-lens">{meta.lens}</span>
              <span class="insight-toggle">{active ? "Close ×" : "Open →"}</span>
            </span>
            <span class="insight-card-title">{meta.label}</span>
            <span class="insight-card-sub">{meta.subtitle}</span>
          </button>
        {/each}
      </div>
      {#if activeInsightTheme}
        {@const activeMeta = THEMATIC_INSIGHT_META[activeInsightTheme]}
        <div class="insight-panel">
          <div class="insight-panel-head">
            <div>
              <span class="insight-lens">{activeMeta.lens}</span>
              <h3>{activeMeta.label}</h3>
              <p class="gz-intro">{activeMeta.subtitle}</p>
            </div>
            <span class="gz-aside tabular">{filteredInsightEntries.length} insights</span>
          </div>
          <div class="filters insight-filters">
            <label class="insight-search">
              <span class="visually-hidden">Filter insights by keyword</span>
              <input
                type="search"
                bind:value={insightQuery}
                placeholder="Filter by thinker, place, or keyword"
              />
            </label>
            <div class="selects">
              <label>
                <span class="visually-hidden">Region filter</span>
                <select aria-label="Region filter" bind:value={insightRegion}>
                  {#each INSIGHT_REGION_OPTIONS as opt (opt.id)}
                    <option value={opt.id}>{opt.label}</option>
                  {/each}
                </select>
              </label>
              <label>
                <span class="visually-hidden">Era</span>
                <select bind:value={insightEra}>
                  {#each SEARCH_ERAS as e (e.id)}<option value={e.id}>{e.id === "all" ? "All eras" : e.shortLabel}</option>{/each}
                </select>
              </label>
            </div>
          </div>
          {#if insightLoading}
            <p class="gz-intro">Loading {activeMeta.label}…</p>
          {:else if insightError}
            <p class="gz-intro">{insightError}</p>
          {:else if filteredInsightEntries.length === 0}
            <p class="gz-intro">No thematic briefs match this selection yet.</p>
          {:else}
            <ol class="hits insight-hits">
              {#each filteredInsightEntries.slice(0, 72) as e (e.id)}
                <li>
                  <div class="hit insight-hit" class:focused={surpriseInsight?.entry.id === e.id}>
                    <span class="hit-date">{e.dateLabel}</span>
                    <span class="hit-main">
                      <span class="hit-title-row">
                        <a href={insightHref(e)} class="hit-title">{e.angle}</a>
                        <span class="insight-doors">
                          <a href={insightHref(e)} class="door-badge">{insightDoorLabel(e)}</a>
                          <a href={`/atlas?year=${e.year}`} class="door-badge globe-door">Globe ({e.dateLabel}) →</a>
                          {#if activeInsightTheme}
                            {@const currentTheme = activeInsightTheme}
                            <button
                              type="button"
                              class="door-badge thread-door"
                              onclick={() => void pullNextThread(currentTheme, e, true)}
                              disabled={threadLoading || surpriseLoading}
                            >
                              Pull next thread →
                            </button>
                          {/if}
                        </span>
                      </span>
                      <span class="hit-what">{e.title} · {REGION_LABELS[e.region]}{e.contrastLangs?.length ? ` · ${e.contrastLangs.join(" / ").toUpperCase()}` : ""}</span>
                      <span class="hit-blurb">{e.insight}</span>
                      {#if e.primaryHook}<span class="hit-hook">Primary: {e.primaryHook}</span>{/if}
                    </span>
                  </div>
                </li>
              {/each}
            </ol>
          {/if}
        </div>
      {/if}
    </section>

  {/if}
</main>

<SiteFooter />

<style>
  .year-door {
    display: grid;
    gap: var(--s-1);
    padding: var(--s-3) 0 var(--s-5);
    border-bottom: 1px solid var(--ink);
  }
  .yd-title {
    font: var(--type-title);
  }
  .year-door:hover .yd-title {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.18em;
  }
  .yd-note {
    font: var(--type-label);
    color: var(--ink-2);
  }
  .near {
    list-style: none;
    margin: 0 0 var(--s-5);
    padding: 0;
    display: grid;
    gap: var(--s-2);
  }
  .near span {
    color: var(--ink-2);
  }
  .plain-links {
    list-style: none;
    margin: 24px 0 0;
    padding: 0;
    columns: 280px;
    column-gap: 32px;
  }
  .plain-links li {
    break-inside: avoid;
    padding: 4px 0;
  }
  .explore {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 32px var(--page-x) 72px;
  }
  .big-search {
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: 760px;
  }
  .field {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    height: 56px;
    padding: 0 2px;
    border: 0;
    border-bottom: 1px solid var(--ink-2);
    border-radius: 0;
  }
  .field input {
    font: var(--type-dek);
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
  }
  .search-go {
    min-height: 52px;
  }
  .results-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 28px;
  }
  .results-head p {
    margin: 0;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .results-head strong {
    color: var(--ink);
    font-weight: 600;
  }
  .results-head em {
    font-family: var(--serif);
  }
  .sort {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  select {
    height: 38px;
    padding: 0 18px 0 0;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    border-radius: 0;
    background: none;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 12px;
    align-items: flex-end;
    margin: 12px 0 24px;
    border-bottom: 1px solid var(--line);
  }
  .types {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 24px;
  }
  .types button {
    height: 44px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }
  .n {
    font-size: var(--fs-data);
    letter-spacing: 0;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .selects {
    display: flex;
    gap: 8px;
    padding-bottom: 8px;
  }
  .results-layout {
    display: flex;
    align-items: flex-start;
    gap: 48px;
  }
  .results {
    flex: 999 1 560px;
    min-width: 0;
  }
  .hits {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .hit {
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr);
    column-gap: 24px;
    padding: 18px 0 19px;
    border-top: 1px solid var(--line);
    color: var(--ink);
  }
  .hits li:first-child .hit {
    border-top-color: var(--ink);
  }
  .hit-date {
    padding-top: 4px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.35;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .hit-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .hit-title {
    font: var(--type-heading);
    line-height: 1.28;
    transition: color 180ms ease;
  }
  .best .hit-title {
    font: var(--type-title);
  }
  .hit:hover .hit-title {
    color: var(--rubric-ink);
  }
  .hit-what {
    margin-top: 3px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    color: var(--ink-2);
  }
  .best-tag {
    color: var(--rubric-ink);
  }
  .hit-blurb {
    margin-top: 6px;
    max-width: 40em;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.55;
    color: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  @media (max-width: 600px) {
    .hit {
      grid-template-columns: 1fr;
    }
    .hit-date {
      padding: 0 0 2px;
      font-size: var(--fs-text);
    }
  }
  .side {
    flex: 0 1 340px;
    position: sticky;
    top: 24px;
    display: grid;
    gap: 16px;
  }
  .side-card {
    padding: 16px 0 0;
    border-top: 1px solid var(--ink);
  }
  .side-card h2 {
    margin: 0 0 12px;
  }
  .side-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .side-note {
    margin: 12px 0 0;
    line-height: 1.5;
  }
  .hist {
    display: block;
    width: 100%;
    height: 22px;
  }
  .hist-rule {
    stroke: var(--ink);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .hist-mark {
    stroke: var(--rubric);
    stroke-width: 1.4;
    opacity: 0.8;
    vector-effect: non-scaling-stroke;
  }
  .hist-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 6px;
    font-size: var(--fs-data);
  }
  .globe-medal {
    display: none;
  }
  .dir-head .gz-kicker {
    color: var(--rubric-ink);
  }
  .dir-head {
    margin: 40px 0 8px;
    max-width: 760px;
  }
  .dir-head .lede {
    font: var(--type-dek);
    margin-top: 6px;
    max-width: 32em;
    line-height: 1.38;
    color: var(--ink-2);
  }
  .side-globe {
    max-width: 300px;
    margin: 4px auto 0;
  }
  .search-go .gz-medal {
    --medal-size: 40px;
  }
  .dir-head h1 {
    font: var(--type-display);
    margin: 20px 0 20px;
    line-height: 0.98;
  }
  .dir-head p {
    margin: 0;
  }
  .dir-block {
    margin-top: 64px;
    scroll-margin-top: 24px;
  }
  .dir-block h2 {
    font: var(--type-title);
    margin: 0 0 10px;
    line-height: 1.12;
  }
  .trails {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 40px;
    align-items: start;
    margin-top: 8px;
  }
  .trail-list {
    list-style: none;
    margin: 0;
    padding: 0 6px 0 0;
    border-top: 1px solid var(--ink);
    max-height: 540px;
    overflow-y: auto;
  }
  .trail-filters {
    margin: 8px 0 20px;
  }
  .trail-list a {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    padding: 9px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .trail-n {
    grid-row: 1 / span 2;
    padding-top: 5px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    letter-spacing: 0.04em;
    color: var(--rubric-ink);
  }
  .trail-item {
    font: var(--type-heading);
    line-height: 1.25;
    transition: color 160ms ease;
  }
  .trail-list a.on .trail-item,
  .trail-list a:hover .trail-item {
    color: var(--rubric-ink);
  }
  .trail-span {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  @media (max-width: 900px) {
    .trails {
      grid-template-columns: 1fr;
      gap: 16px;
    }
  }
  /* Each region: a locator globe and its name, a ruler of all history with a stroke per story,
     and the stories as an index beneath. Hovering a story lights its stroke. */
  .era-key {
    position: relative;
    height: 22px;
    margin: 34px 0 0 0;
  }
  .era-key span {
    font: var(--type-label);
    position: absolute;
    top: 0;
    padding-left: 6px;
    border-left: 1px solid var(--line-strong);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
    white-space: nowrap;
  }
  .region {
    padding: 26px 0 34px;
    border-top: 1px solid var(--ink);
  }
  .region-head {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .region-globe {
    flex: none;
    width: 56px;
  }
  .region-name {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    font-weight: 400;
  }
  .region-label {
    font: var(--type-heading);
    color: var(--ink);
  }
  .region-count {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .region-ruler {
    position: relative;
    height: 18px;
    margin: 18px 0 14px;
    border-bottom: 1px solid var(--line-strong);
  }
  .region-ruler .era-edge {
    position: absolute;
    bottom: 0;
    height: 18px;
    border-left: 1px dotted var(--line-strong);
  }
  .region-ruler .tick {
    position: absolute;
    bottom: 0;
    width: 1.5px;
    height: 10px;
    background: var(--map-label);
    transition: height 160ms ease, background 160ms ease;
  }
  .region-ruler .tick.on {
    height: 18px;
    background: var(--rubric);
  }
  .region-list {
    list-style: none;
    margin: 0;
    padding: 0;
    columns: 2 320px;
    column-gap: 40px;
  }
  .region-list li {
    break-inside: avoid;
  }
  .dossier-row {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr);
    column-gap: 14px;
    padding: 7px 0 8px;
    color: var(--ink);
  }
  .dossier-row .year {
    padding-top: 2px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .dossier-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .dossier-title {
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.3;
    transition: color 160ms ease;
  }
  .dossier-theme {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.35;
    color: var(--ink-2);
  }
  .dossier-row:hover .dossier-title,
  .dossier-row:focus-visible .dossier-title {
    color: var(--rubric-ink);
  }
  @media (max-width: 900px) {
    .explore {
      padding: 12px 16px 96px;
    }
    .go-label {
      display: none;
    }
    .field {
      height: 48px;
      padding-right: 8px;
    }
    .field input {
      font-size: var(--fs-dek);
    font-weight: 400;
    }
    /* iOS Safari zooms the whole page into any field set under 16px. */
    select,
    .insight-search input {
      height: 44px;
      font-size: var(--fs-text);
    }
    .region {
      grid-template-columns: 1fr;
      gap: 16px;
    }
    .filters {
      margin: 12px -16px 0;
      padding: 0 16px 12px;
    }
    .types {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .types::-webkit-scrollbar {
      display: none;
    }
    .side {
      display: none;
    }
    .hit-title {
      font: var(--type-heading);
    }
    .globe-medal {
      --medal-size: 52px;
      position: fixed;
      right: calc(18px + env(safe-area-inset-right));
      bottom: calc(20px + env(safe-area-inset-bottom));
      display: inline-grid;
      background: var(--paper);
      color: var(--rubric-ink);
      box-shadow: var(--shadow-pop);
    }
    .dir-head {
      margin-top: 24px;
    }
  }
  .lit-dir-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px 24px;
    margin-bottom: 14px;
  }
  .lit-dir-head h2 {
    margin: 0 0 6px;
  }
  .lit-dir-head .gz-intro {
    margin: 0;
  }
  .insight-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 14px;
    margin-top: 20px;
  }
  .insight-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 15px 16px 16px;
    text-align: left;
    background: transparent;
    border: 1px solid var(--line-strong);
    border-top: 2px solid var(--ink);
    color: var(--ink);
    cursor: pointer;
    transition: border-color 160ms ease, background-color 160ms ease;
  }
  .insight-card:hover,
  .insight-card:focus-visible {
    border-color: var(--rubric);
  }
  .insight-card.active {
    border-color: var(--rubric);
    border-top-color: var(--rubric);
    background: color-mix(in srgb, var(--rubric) 5%, transparent);
  }
  .insight-card-top {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .insight-lens {
    font: var(--type-label);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--rubric-ink);
  }
  .insight-toggle {
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .insight-card-title {
    font: var(--type-heading);
    line-height: 1.22;
  }
  .insight-card-sub {
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.45;
    color: var(--ink-2);
  }
  .insight-panel {
    margin-top: 28px;
    padding-top: 22px;
    border-top: 2px solid var(--ink);
  }
  .insight-panel-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px 24px;
  }
  .insight-panel-head h3 {
    font: var(--type-heading);
    margin: 4px 0 6px;
  }
  .insight-panel-head .gz-intro {
    margin: 0;
    max-width: 56em;
  }
  .insight-filters {
    margin-top: 14px;
  }
  .insight-search {
    flex: 1 1 240px;
    min-width: 0;
  }
  .insight-search input {
    width: 100%;
    height: 38px;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    background: transparent;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink);
    outline: 0;
  }
  .hit-title-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px 14px;
  }
  .door-badge {
    flex: none;
    text-decoration: none;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--lapis);
    border: 1px solid color-mix(in srgb, var(--lapis) 35%, transparent);
    padding: 2px 8px;
    border-radius: 2px;
  }
  .door-badge:hover {
    color: var(--rubric-ink);
    border-color: var(--rubric);
  }
  .insight-doors {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .globe-door {
    color: var(--ink-2);
    border-color: var(--line-strong);
  }
  .surprise-spotlight {
    margin: 18px 0 6px;
    padding: 18px 20px;
    border: 1px solid var(--rubric);
    border-left: 4px solid var(--rubric);
    background: color-mix(in srgb, var(--rubric) 4%, transparent);
    scroll-margin-top: 24px;
  }
  .spotlight-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
  }
  .hop-reason {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  .spotlight-foot {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid color-mix(in srgb, var(--rubric) 25%, transparent);
    display: flex;
    justify-content: flex-end;
  }
  .thread-pull-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 12px;
    border: 1px solid var(--rubric);
    border-radius: 2px;
    background: transparent;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--rubric-ink);
    transition: background-color 160ms ease, color 160ms ease;
  }
  .thread-pull-btn:hover:not(:disabled) {
    background: color-mix(in srgb, var(--rubric) 10%, transparent);
  }
  .thread-pull-btn:disabled,
  .thread-door:disabled {
    opacity: 0.55;
    cursor: default;
  }
  .thread-door {
    background: transparent;
    color: var(--rubric-ink);
    border-color: color-mix(in srgb, var(--rubric) 45%, transparent);
    cursor: pointer;
  }
  .thread-door:hover:not(:disabled) {
    background: color-mix(in srgb, var(--rubric) 8%, transparent);
    border-color: var(--rubric);
  }
  .trail-crumbs {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px 14px;
    margin: 14px 0 8px;
    padding: 10px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .crumbs-label {
    flex: none;
  }
  .crumbs-list {
    flex: 1 1 320px;
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
  }
  .crumb-item {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
  }
  .crumb-sep {
    font-family: var(--serif);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .crumb-btn {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    padding: 2px 0;
    border: 0;
    border-bottom: 1px solid transparent;
    background: transparent;
    text-align: left;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
    transition: color 160ms ease, border-color 160ms ease;
  }
  .crumb-num {
    font-size: var(--fs-data);
    color: var(--rubric-ink);
  }
  .crumb-year {
    font-style: italic;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .crumb-btn:hover,
  .crumb-btn.active {
    color: var(--ink);
    border-bottom-color: var(--rubric);
  }
  .crumb-btn.active {
    font-weight: 500;
  }
  .crumbs-clear {
    flex: none;
    font-size: var(--fs-data);
  }
  .insight-hit.focused {
    border-left: 3px solid var(--rubric);
    padding-left: 14px;
  }
  .surprise-angle {
    font: var(--type-heading);
    margin: 6px 0 4px;
    line-height: 1.25;
  }
  .insight-hit .hit-blurb {
    display: block;
    -webkit-line-clamp: unset;
    line-clamp: unset;
    overflow: visible;
    max-width: 50em;
  }
  .hit-hook {
    margin-top: 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
</style>
