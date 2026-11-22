<script lang="ts">
import {
  type ArchivesIndex,
  ArchivesIndexSchema,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  REGION_LABELS,
  type SearchHit,
  type SearchResponse,
  WORLD_REGIONS,
  type WorldRegion,
} from "@atlas/schema";
import { onMount } from "svelte";
import { SITE_URL } from "#lib/api.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import {
  eraBounds,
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

type ResultType = "dossier" | "person" | "event" | "polity" | "object" | "place" | "archive" | "trail";
const TYPE_META: Record<ResultType, { label: string; one: string; color: string }> = {
  dossier: { label: "Dossiers", one: "Dossier", color: "var(--cobalt)" },
  person: { label: "People", one: "Person", color: "var(--kind-person)" },
  event: { label: "Events", one: "Event", color: "var(--kind-event)" },
  polity: { label: "Polities", one: "Polity", color: "var(--kind-polity)" },
  object: { label: "Objects", one: "Object", color: "var(--kind-object)" },
  place: { label: "Places", one: "Place", color: "var(--kind-polity)" },
  archive: { label: "Archive", one: "Archive", color: "var(--ink-2)" },
  trail: { label: "Trails", one: "Origin trail", color: "var(--cobalt)" },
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
let response = $state<SearchResponse | null>(null);
let loading = $state(false);
let seq = 0;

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
  const url = new URL(window.location.href);
  if (draft.trim()) url.searchParams.set("q", draft.trim());
  else url.searchParams.delete("q");
  history.pushState({}, "", url);
  readUrl();
}

async function ensureCorpus() {
  if (entities.length === 0) {
    const res = await fetch("/api/v1/entities-index.json");
    if (!res.ok) throw new Error(`entities-index.json ${res.status}`);
    entities = EntitySummariesSchema.parse(await res.json());
  }
  if (!archives) {
    const res = await fetch("/api/v1/archives.json");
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
      { query: q, ...eraBounds(era), limit: 80 },
      {
        index: { dossiers: data.dossiers },
        trails: data.trails,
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

onMount(() => {
  readUrl();
  const onPop = () => readUrl();
  window.addEventListener("popstate", onPop);
  return () => window.removeEventListener("popstate", onPop);
});

$effect(() => {
  era;
  if (query) void runSearch(query);
  else response = null;
});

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
const rest = $derived(best ? shown.slice(1) : shown);
const placed = $derived(shown.filter((r) => r.hit.coords));
const years = $derived(shown.flatMap((r) => (r.hit.year !== undefined ? [r.hit.year] : [])));
const histogram = $derived.by(() => {
  if (years.length < 2) return null;
  const min = Math.min(...years);
  const max = Math.max(...years);
  const bins = Array.from({ length: 24 }, () => 0);
  for (const y of years) {
    const i = Math.min(23, Math.floor(((y - min) / Math.max(1, max - min)) * 24));
    bins[i] = (bins[i] ?? 0) + 1;
  }
  const top = Math.max(...bins);
  return { min, max, bars: bins.map((n, i) => ({ i, h: n === 0 ? 0 : Math.max(8, (n / top) * 100) })) };
});

/** Search subtitles start with the kind ("polity · …"); the row already says it. */
function blurbOf(hit: SearchHit): string {
  return (hit.snippet ?? hit.subtitle).replace(/^(polity|event|person|work|artifact|place|city|language)\s*·\s*/i, "");
}

function dateOf(hit: SearchHit): string {
  if (hit.year === undefined) return "";
  return hit.yearEnd !== undefined && hit.yearEnd !== hit.year
    ? formatYearSpan(hit.year, hit.yearEnd)
    : formatYear(hit.year);
}

const dossiersByRegion = $derived(
  WORLD_REGIONS.map((r) => ({
    r,
    items: data.dossiers.filter((d) => d.region === r).sort((a, b) => a.focalYear - b.focalYear),
  })).filter((g) => g.items.length > 0),
);

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Explore — Atlas of When",
  description: `${data.stats.dossiersCount} dossiers and ${data.stats.trailsCount} origin trails across world history.`,
  url: `${SITE_URL}/explore`,
});
</script>

<SeoHead
  title="Explore — Atlas of When"
  description={`Search and browse ${data.stats.dossiersCount} historical dossiers, ${data.stats.trailsCount} everyday origin trails, people, polities, letters and objects.`}
  canonicalPath="/explore"
  {jsonLd}
/>

<SiteHeader current="explore" {query} />

<main class="explore">
  <form class="big-search" role="search" onsubmit={submit}>
    <a href="/" class="back" aria-label="Back to the globe">
      <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2L2 8l6 6" fill="none" stroke="#0F1A3A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    </a>
    <label class="field">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.8" fill="none" stroke="#2443C9" stroke-width="1.5"></circle><path d="M12.4 12.4l3.6 3.6" stroke="#2443C9" stroke-width="1.5" stroke-linecap="round"></path></svg>
      <span class="visually-hidden">Search the atlas</span>
      <input type="search" bind:value={draft} placeholder="Search people, places, letters, years" />
    </label>
    <button type="submit" class="gz-btn primary search-go">Search</button>
  </form>

  {#if query}
    <div class="results-head">
      <p>
        {#if loading && !response}
          Searching for <em>{query}</em>…
        {:else}
          <strong>{shown.length}</strong> of {response?.total ?? 0} results for <em>{query}</em>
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
        <button type="button" aria-pressed={type === "all"} onclick={() => (type = "all")}>
          All <span class="n tabular">{typed.length}</span>
        </button>
        {#each typeCounts as c (c.t)}
          <button type="button" aria-pressed={type === c.t} onclick={() => (type = c.t)}>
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
        {#if shown.length === 0 && !loading}
          <div class="gz-empty">
            <h2>Nothing recorded here yet</h2>
            <p>We have not found sources that match this search. That is a gap in the atlas, not in history.</p>
            <a href="/explore">Browse every dossier →</a>
          </div>
        {/if}
        {#if best}
          <a href={searchHitHref(best.hit)} class="best">
            <span class="best-meta">Best match · {TYPE_META[best.t].one}{dateOf(best.hit) ? ` · ${dateOf(best.hit)}` : ""}</span>
            <span class="best-title">{best.hit.title}</span>
            <span class="best-blurb">{blurbOf(best.hit)}</span>
            <span class="best-link">Open →</span>
          </a>
        {/if}
        <ul class="hits">
          {#each rest as r (r.hit.id)}
            <li>
              <a href={searchHitHref(r.hit)} class="hit">
                <span class="hit-main">
                  <span class="hit-meta">
                    <span class="kind" style:color={TYPE_META[r.t].color}>{TYPE_META[r.t].one}</span>{dateOf(r.hit) ? ` · ${dateOf(r.hit)}` : ""}
                  </span>
                  <span class="hit-title">{r.hit.title}</span>
                  <span class="hit-blurb">{blurbOf(r.hit)}</span>
                </span>
                {#if r.hit.region}<span class="hit-region">{REGION_LABELS[r.hit.region]}</span>{/if}
              </a>
            </li>
          {/each}
        </ul>
      </div>

      {#if shown.length > 0}
        <aside class="side">
          <section class="side-card">
            <div class="side-head">
              <h2>Where these are</h2>
              <span class="gz-meta">{placed.length} placed</span>
            </div>
            <svg viewBox="0 0 360 180" class="dotmap" role="img" aria-label={`${placed.length} results plotted by longitude and latitude`}>
              <rect width="360" height="180" rx="8" fill="#F6F8FC" />
              {#each [30, 60, 90, 120, 150] as y (y)}<line x1="0" x2="360" y1={y} y2={y} stroke="#E4E9F3" stroke-width="0.6" />{/each}
              {#each [60, 120, 180, 240, 300] as x (x)}<line y1="0" y2="180" x1={x} x2={x} stroke="#E4E9F3" stroke-width="0.6" />{/each}
              {#each placed as r (r.hit.id)}
                {#if r.hit.coords}
                  <circle cx={r.hit.coords[0] + 180} cy={90 - r.hit.coords[1]} r="3.5" fill="#FFFFFF" stroke="#2443C9" stroke-width="1.8" />
                {/if}
              {/each}
            </svg>
            {#if shown.length - placed.length > 0}
              <p class="gz-meta side-note">{shown.length - placed.length} results have no place recorded, so they are not drawn.</p>
            {/if}
          </section>
          {#if histogram}
            <section class="side-card">
              <h2>When</h2>
              <div class="hist" aria-hidden="true">
                {#each histogram.bars as b (b.i)}<span style:height={`${b.h}%`}></span>{/each}
              </div>
              <div class="hist-axis tabular gz-meta">
                <span>{formatYear(histogram.min)}</span><span>{formatYear(histogram.max)}</span>
              </div>
            </section>
          {/if}
        </aside>
      {/if}
    </div>
    <a href="/" class="globe-pill">
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="#FFFFFF" stroke-width="1.3"></circle><path d="M1.5 8h13M8 1.5c-2 2-3 4.2-3 6.5s1 4.5 3 6.5" fill="none" stroke="#FFFFFF" stroke-width="1.1"></path></svg>
      Back to the globe
    </a>
  {:else}
    <header class="dir-head">
      <h1>Explore the atlas</h1>
      <p>
        {data.stats.dossiersCount} dossiers, {data.stats.trailsCount} everyday origin trails and
        {data.stats.politiesCount.toLocaleString()} polities, from {formatYear(-3400)} to the present. Every claim
        carries its source.
      </p>
    </header>

    <section id="trails" class="dir-block">
      <h2>Where did your morning come from?</h2>
      <p class="dir-intro">Origin trails follow one everyday thing across centuries and continents.</p>
      <div class="trail-grid">
        {#each data.trails as t (t.slug)}
          <a href={`/trail/${t.slug}`} class="trail-card">
            <span class="gz-meta">{t.stops.length} stops · {formatYear(t.stops[0]?.year ?? 0)} to {formatYear(t.stops[t.stops.length - 1]?.year ?? 0)}</span>
            <span class="trail-item">{t.everydayItem}</span>
            <span class="trail-title">{t.title}</span>
          </a>
        {/each}
      </div>
    </section>

    <section id="dossiers" class="dir-block">
      <h2>Dossiers by region</h2>
      <p class="dir-intro">Each dossier is one place and moment, read through letters, objects and connections.</p>
      {#each dossiersByRegion as g (g.r)}
        <div class="region">
          <h3 class="gz-label">{REGION_LABELS[g.r]}</h3>
          <ul>
            {#each g.items as d (d.slug)}
              <li>
                <a href={`/dossier/${d.slug}`} class="dossier-row">
                  <span class="year tabular">{formatYear(d.focalYear)}</span>
                  <span class="dossier-title">{d.title}</span>
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </section>

    <section class="dir-block open-data">
      <h2>Open data</h2>
      <p class="dir-intro">
        Everything on this site is also published as static JSON. Start from
        <a href="/api/v1/manifest.json">/api/v1/manifest.json</a>.
      </p>
    </section>
  {/if}
</main>

<SiteFooter />

<style>
  .explore {
    max-width: 1240px;
    margin: 0 auto;
    padding: 32px 32px 72px;
  }
  .big-search {
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: 760px;
  }
  .back {
    display: none;
    flex: none;
    width: 44px;
    height: 44px;
    align-items: center;
    justify-content: center;
  }
  .field {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 52px;
    padding: 0 14px;
    border: 1px solid #c9d2ea;
    border-radius: 14px;
    box-shadow: 0 0 0 4px rgba(36, 67, 201, 0.07);
  }
  .field input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-size: 20px;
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
    font-size: 15px;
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
    font-size: 14px;
    color: var(--ink-2);
  }
  select {
    height: 40px;
    padding: 0 12px;
    border: 1px solid var(--line-strong);
    border-radius: 11px;
    background: var(--paper);
    font-size: 14px;
    font-weight: 500;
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
    border: 0;
    border-bottom: 2px solid transparent;
    background: none;
    color: var(--ink-2);
    font-size: 14.5px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }
  .types button:hover {
    color: var(--ink);
  }
  .types button[aria-pressed="true"] {
    color: var(--ink);
    border-bottom-color: var(--cobalt);
  }
  .n {
    font-size: 12.5px;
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
  .best {
    display: flex;
    flex-direction: column;
    padding: 22px 24px;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-card);
    color: var(--ink);
    margin-bottom: 8px;
  }
  .best:hover {
    color: var(--ink);
    border-color: #c9d2ea;
  }
  .best-meta {
    font-size: 13px;
    color: var(--muted);
  }
  .best-title {
    margin: 4px 0 6px;
    font-family: var(--serif);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.25;
  }
  .best-blurb {
    font-size: 15.5px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .best-link {
    margin-top: 12px;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--cobalt);
  }
  .hits {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .hit {
    display: flex;
    justify-content: space-between;
    gap: 20px;
    padding: 18px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .hit:hover .hit-title {
    color: var(--cobalt);
  }
  .hit-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .hit-meta {
    font-size: 13px;
    color: var(--muted);
  }
  .kind {
    font-weight: 600;
  }
  .hit-title {
    margin-top: 3px;
    font-family: var(--serif);
    font-size: 19px;
    font-weight: 500;
    line-height: 1.35;
  }
  .hit-blurb {
    margin-top: 4px;
    font-size: 15px;
    line-height: 1.55;
    color: var(--ink-2);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .hit-region {
    flex: none;
    padding-top: 2px;
    font-size: 13px;
    color: var(--muted);
    white-space: nowrap;
  }
  .side {
    flex: 0 1 340px;
    position: sticky;
    top: 24px;
    display: grid;
    gap: 16px;
  }
  .side-card {
    padding: 18px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
  }
  .side-card h2 {
    margin: 0 0 12px;
    font-size: 18px;
  }
  .side-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .dotmap {
    display: block;
    width: 100%;
    height: auto;
  }
  .side-note {
    margin: 12px 0 0;
    line-height: 1.5;
  }
  .hist {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 56px;
  }
  .hist span {
    flex: 1;
    background: #c5d1ee;
    border-radius: 2px 2px 0 0;
  }
  .hist-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 6px;
    font-size: 12px;
  }
  .globe-pill {
    display: none;
  }
  .dir-head {
    margin: 40px 0 8px;
    max-width: 760px;
  }
  .dir-head h1 {
    margin: 0 0 12px;
    font-size: clamp(32px, 4vw, 48px);
    line-height: 1.1;
  }
  .dir-head p {
    margin: 0;
    font-size: 18px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .dir-block {
    margin-top: 64px;
    scroll-margin-top: 24px;
  }
  .dir-block h2 {
    margin: 0 0 8px;
    font-size: 28px;
  }
  .dir-intro {
    margin: 0 0 24px;
    font-size: 16px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .trail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    gap: 14px;
  }
  .trail-card {
    display: flex;
    flex-direction: column;
    padding: 20px 22px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    color: var(--ink);
  }
  .trail-card:hover {
    color: var(--ink);
    border-color: var(--line-strong);
    background: var(--paper-2);
  }
  .trail-item {
    margin-top: 8px;
    font-family: var(--serif);
    font-size: 24px;
    font-weight: 500;
    text-transform: capitalize;
  }
  .trail-title {
    margin-top: 4px;
    font-size: 14.5px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .region {
    margin-bottom: 28px;
  }
  .region h3 {
    margin: 0 0 4px;
    font-family: var(--sans);
    letter-spacing: 0;
  }
  .region ul {
    list-style: none;
    margin: 0;
    padding: 0;
    columns: 2 420px;
    column-gap: 40px;
  }
  .region li {
    break-inside: avoid;
  }
  .dossier-row {
    display: grid;
    grid-template-columns: 92px minmax(0, 1fr);
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .dossier-row .year {
    font-size: 13.5px;
    color: var(--muted);
    padding-top: 3px;
  }
  .dossier-title {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    line-height: 1.35;
  }
  .dossier-row:hover .dossier-title {
    color: var(--cobalt);
  }
  @media (max-width: 900px) {
    .explore {
      padding: 12px 16px 96px;
    }
    .back {
      display: flex;
    }
    .search-go {
      display: none;
    }
    .field {
      height: 48px;
      padding-right: 8px;
    }
    .field input {
      font-size: 19px;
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
    .hit-region {
      display: none;
    }
    .best-title {
      font-size: 23px;
    }
    .hit-title {
      font-size: 17px;
    }
    .globe-pill {
      position: fixed;
      left: 50%;
      bottom: 20px;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 8px;
      height: 46px;
      padding: 0 18px;
      border-radius: 999px;
      background: var(--ink);
      color: #ffffff;
      font-size: 14.5px;
      font-weight: 500;
      box-shadow: 0 8px 24px rgba(15, 26, 58, 0.25);
    }
    .globe-pill:hover {
      color: #ffffff;
    }
    .dir-head {
      margin-top: 24px;
    }
  }
</style>
