<script lang="ts">
import {
  type ArchivesIndex,
  ArchivesIndexSchema,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  ORIGIN_TRAIL_THEMES,
  type OriginTrailTheme,
  REGION_LABELS,
  type SearchHit,
  type SearchResponse,
  TRAIL_THEME_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
} from "@atlas/schema";
import { afterNavigate, goto } from "$app/navigation";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import AtlasPlate from "#lib/components/AtlasPlate.svelte";
import ChronicleChart from "#lib/components/ChronicleChart.svelte";
import Icon from "#lib/components/Icon.svelte";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { countWord, roman, shortTitle, titleParts } from "#lib/dossier-view.ts";
import { REGION_TONE } from "#lib/glaze.ts";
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
  const q = draft.trim();
  void goto(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
}

async function ensureCorpus() {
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

// Runs on first load and on every client navigation (header search, back/forward, links).
afterNavigate(() => readUrl());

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
const pins = $derived(
  placed.flatMap((r) => (r.hit.coords ? [{ name: r.hit.title, coords: r.hit.coords }] : [])).slice(0, 40),
);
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
  const pts = bins.map((n, i) => [((i + 0.5) / bins.length) * 300, 56 - (n / top) * 50] as const);
  let ridge = `M0 56L${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}L300 56`;
  ridge = ridge.replace(/L/g, " L");
  return { min, max, ridge };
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

/** The trail being read in the list, traced on the chart beside it. */
let tracedTrail = $state<string | null>(null);
let trailTheme = $state<OriginTrailTheme | "all">("all");
const trailThemeCounts = $derived(
  ORIGIN_TRAIL_THEMES.map((theme) => ({
    theme,
    n: data.trails.filter((item) => item.theme === theme).length,
  })).filter((entry) => entry.n > 0),
);
const filteredTrails = $derived(
  trailTheme === "all" ? data.trails : data.trails.filter((item) => item.theme === trailTheme),
);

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
        {#if shown.length === 0 && !loading}
          <div class="gz-empty">
            <h2>Nothing recorded here yet</h2>
            <p>We have not found sources that match this search. That is a gap in the atlas, not in history.</p>
            <a href="/explore">Browse every dossier →</a>
          </div>
        {/if}
        {#if best}
          <a href={searchHitHref(best.hit)} class="best">
            <span class="best-meta"><span class="gz-kicker">Best match, {TYPE_META[best.t].one}</span>{#if dateOf(best.hit)}<span class="gz-aside">{dateOf(best.hit)}</span>{/if}</span>
            <span class="best-title">{best.hit.title}</span>
            <span class="best-blurb">{blurbOf(best.hit)}</span>
            <span class="best-link">Open <Icon name="arrow" size={15} /></span>
          </a>
        {/if}
        <ul class="hits">
          {#each rest as r (r.hit.id)}
            <li>
              <a href={searchHitHref(r.hit)} class="hit">
                <span class="hit-main">
                  <span class="hit-meta">
                    <span class="kind" style:color={TYPE_META[r.t].color}>{TYPE_META[r.t].one}</span>
                    {#if dateOf(r.hit)}<span class="gz-aside">{dateOf(r.hit)}</span>{/if}
                  </span>
                  <span class="hit-title">{r.hit.title}</span>
                  <span class="hit-blurb">{blurbOf(r.hit)}</span>
                </span>
                {#if r.hit.region}<span class="hit-region gz-aside">{REGION_LABELS[r.hit.region]}</span>{/if}
              </a>
            </li>
          {/each}
        </ul>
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
              <p class="gz-meta side-note">{shown.length - placed.length} results have no place recorded, so they are not drawn.</p>
            {/if}
          </section>
          {#if histogram}
            <section class="side-card">
              <h2 class="gz-kicker">When</h2>
              <svg class="hist" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true">
                <path d={`${histogram.ridge} Z`} class="hist-fill" />
                <path d={histogram.ridge} class="hist-line" vector-effect="non-scaling-stroke" />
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
      <h2>How We Are Braided — Everyday Origin Trails</h2>
      <p class="gz-intro">Nothing we eat, wear, count, or read arrived untouched: follow everyday things across borders and centuries.</p>
      <div class="filters trail-filters">
        <nav class="types" aria-label="Filter braided origin trails by theme">
          <button type="button" class="gz-tab" aria-pressed={trailTheme === "all"} onclick={() => (trailTheme = "all")}>
            All <span class="n tabular">{data.trails.length}</span>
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
    </section>

    <section id="dossiers" class="dir-block">
      <h2>Every dossier, in its place and time</h2>
      <p class="gz-intro">Each dossier is one place and moment, read through letters, objects and connections.</p>
      <div class="plate-wrap"><ChronicleChart dossiers={data.dossiers} /></div>
      {#each dossiersByRegion as g (g.r)}
        <div class="region" style:--deep={REGION_TONE[g.r].deep}>
          <h3 class="region-name">
            <span class="gz-kicker">{REGION_LABELS[g.r]}</span>
            <span class="region-count">{countWord(g.items.length)} {g.items.length === 1 ? "story" : "stories"}</span>
          </h3>
          <ul>
            {#each g.items as d (d.slug)}
              {@const parts = titleParts(d.title)}
              <li>
                <a href={`/dossier/${d.slug}`} class="dossier-row">
                  <span class="year">{formatYear(d.focalYear)}</span>
                  <span class="dossier-title">{parts.place}</span>
                  {#if parts.theme}<span class="dossier-theme">{parts.theme}</span>{/if}
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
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
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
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
    font-size: 14px;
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
    height: 38px;
    padding: 0 18px 0 0;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    border-radius: 0;
    background: none;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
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
    font-size: 13px;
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
  .best {
    display: flex;
    flex-direction: column;
    color: var(--ink);
    padding: 4px 0 28px;
    border-bottom: 1px solid var(--line);
  }
  .best:hover {
    color: var(--ink);
  }
  .best:hover .best-title {
    color: var(--rubric);
  }
  .best-meta {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }
  .best-title {
    margin: 8px 0 8px;
    font-family: var(--serif);
    font-size: 36px;
    font-weight: 380;
    line-height: 1.12;
    letter-spacing: -0.024em;
    transition: color 180ms ease;
  }
  .best-blurb {
    max-width: 38em;
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .best-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    font-size: 14px;
    font-weight: 600;
    color: var(--rubric);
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
    padding: 20px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .hit:hover .hit-title {
    color: var(--rubric);
  }
  .hit-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .hit-meta {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 13px;
  }
  .kind {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .hit-title {
    margin-top: 4px;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.3;
    letter-spacing: -0.008em;
    transition: color 180ms ease;
  }
  .hit-blurb {
    margin-top: 4px;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .hit-region {
    flex: none;
    padding-top: 2px;
    font-size: 14px;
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
    height: 56px;
  }
  .hist-fill {
    fill: var(--ink);
    opacity: 0.08;
  }
  .hist-line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.25;
    stroke-linejoin: round;
  }
  .hist-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 6px;
    font-size: 13px;
  }
  .globe-medal {
    display: none;
  }
  .dir-head .gz-kicker,
  .best-meta .gz-kicker {
    color: var(--rubric);
  }
  .dir-head {
    margin: 40px 0 8px;
    max-width: 760px;
  }
  .dir-head .lede {
    margin-top: 6px;
    max-width: 32em;
    font-family: var(--serif);
    font-style: italic;
    font-size: 25px;
    font-weight: 380;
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
    margin: 20px 0 20px;
    font-size: clamp(40px, 5.6vw, 88px);
    font-weight: 380;
    line-height: 0.98;
    letter-spacing: -0.034em;
  }
  .dir-head p {
    margin: 0;
  }
  .dir-block {
    margin-top: 64px;
    scroll-margin-top: 24px;
  }
  .dir-block h2 {
    margin: 0 0 10px;
    font-size: 36px;
    font-weight: 380;
    line-height: 1.12;
    letter-spacing: -0.024em;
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
    font-size: 14px;
    letter-spacing: 0.04em;
    color: var(--rubric);
  }
  .trail-item {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.25;
    transition: color 160ms ease;
  }
  .trail-list a.on .trail-item,
  .trail-list a:hover .trail-item {
    color: var(--rubric);
  }
  .trail-span {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--ink-2);
  }
  @media (max-width: 900px) {
    .trails {
      grid-template-columns: 1fr;
      gap: 16px;
    }
  }
  .plate-wrap {
    margin: 8px 0 44px;
  }
  .region {
    display: grid;
    grid-template-columns: 200px minmax(0, 1fr);
    gap: 0 32px;
    padding: 26px 0 30px;
    border-top: 1px solid var(--ink);
  }
  .region-name {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
  }
  .region-count {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .region ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 30px 36px;
  }
  .dossier-row {
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }
  .dossier-row .year {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    color: var(--deep);
  }
  .dossier-row .year::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--line-strong);
    transition: background 180ms ease;
  }
  .dossier-row:hover .year::after {
    background: var(--rubric);
  }
  .dossier-title {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.01em;
    text-wrap: balance;
    transition: color 180ms ease;
  }
  .dossier-theme {
    margin-top: 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.4;
    color: var(--ink-2);
    text-wrap: pretty;
  }
  .dossier-row:hover .dossier-title {
    color: var(--rubric);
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
      font-size: 20px;
    font-weight: 400;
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
    .hit-region {
      display: none;
    }
    .best-title {
      font-size: 24px;
    font-weight: 380;
    }
    .hit-title {
      font-size: 17px;
    font-weight: 400;
    }
    .globe-medal {
      --medal-size: 52px;
      position: fixed;
      right: 18px;
      bottom: 20px;
      display: inline-grid;
      background: var(--paper);
      color: var(--rubric);
      box-shadow: var(--shadow-pop);
    }
    .dir-head {
      margin-top: 24px;
    }
  }
</style>
