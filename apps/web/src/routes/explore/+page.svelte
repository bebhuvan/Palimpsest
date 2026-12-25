<script lang="ts">
import { type ArchivesIndex, ArchivesIndexSchema, AtlasIndexSchema, EntitySummariesSchema, type EntitySummary, formatYear, formatYearSpan, nearestWorldYear, readSearchTime, REGION_LABELS, type SearchHit, type SearchResponse, TrailsIndexSchema, worldYearSlug } from "@palimpsest/schema";
import { onMount } from "svelte";
import { afterNavigate, goto } from "$app/navigation";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import Choices from "#lib/components/Choices.svelte";
import DeepThemes from "#lib/components/DeepThemes.svelte";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { nearNames } from "#lib/near-spelling.ts";
import { eraBounds, queryGlobalSearch, SEARCH_ERAS, type SearchEraId, searchHitHref } from "#lib/runtime-client.ts";
import { PLACES, type Place } from "#lib/sift.ts";
import { breadcrumbLd, CONTENT_LICENSE, PUBLISHER } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

const { data }: { data: PageData } = $props();

const TYPES = {
  dossier: ["Stories", "Story"],
  person: ["People", "Person"],
  event: ["Events", "Event"],
  polity: ["Realms", "Realm"],
  object: ["Things", "Thing"],
  place: ["Places", "Place"],
  archive: ["Archives", "Archive"],
  trail: ["Trails", "Trail"],
} as const;
type ResultType = keyof typeof TYPES;
const TRY = ["Samarkand", "pepper", "Ibn Battuta", "smallpox", "Benin", "1600"];
/** Parts this page used to hold, which old links still name. */
const MOVED: Readonly<Record<string, string>> = {
  "#dossiers": "/dossier",
  "#trails": "/trail",
  "#literature": "/culture#read",
};

interface Corpus {
  dossiers: ReturnType<typeof AtlasIndexSchema.parse>["dossiers"];
  trails: ReturnType<typeof TrailsIndexSchema.parse>["trails"];
  entities: EntitySummary[];
  archives: ArchivesIndex;
}

let query = $state("");
let draft = $state("");
let type = $state<ResultType | "all">("all");
let place = $state<Place>("all");
let era = $state<SearchEraId>("all");
let sort = $state<"best" | "early" | "late">("best");
let corpus = $state.raw<Corpus | null>(null);
let response = $state.raw<SearchResponse | null>(null);
let trouble = $state(false);
let held: Promise<Corpus> | null = null;
let turn = 0;
let wait: ReturnType<typeof setTimeout> | undefined;

async function read(name: string): Promise<unknown> {
  const res = await fetch(dataUrl(`/api/v1/${name}`));
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  return res.json();
}

/** Everything that can be found, fetched once, when somebody first looks for something. */
function loadCorpus(): Promise<Corpus> {
  held ??= Promise.all([
    read("atlas-index.json"),
    read("trails-index.json"),
    read("entities-index.json"),
    read("archives.json"),
  ])
    .then(([atlas, trails, entities, archives]) => ({
      dossiers: AtlasIndexSchema.parse(atlas).dossiers,
      trails: TrailsIndexSchema.parse(trails).trails,
      entities: EntitySummariesSchema.parse(entities),
      archives: ArchivesIndexSchema.parse(archives),
    }))
    .catch((err: unknown) => {
      held = null;
      throw err;
    });
  return held;
}

const entityBySlug = $derived(new Map(corpus?.entities.map((e) => [e.slug, e])));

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

function look(q: string, replace: boolean) {
  clearTimeout(wait);
  void goto(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore", { replace, reset: false });
}

function typing() {
  clearTimeout(wait);
  wait = setTimeout(() => look(draft.trim(), true), 260);
}

async function run(q: string) {
  const mine = ++turn;
  trouble = false;
  try {
    const all = await loadCorpus();
    const { dossiers, ...rest } = all;
    const found = await queryGlobalSearch(
      { query: q, ...eraBounds(era), limit: 100 },
      { index: { dossiers }, cities: [], languages: [], ...rest },
    );
    if (mine !== turn) return;
    corpus = all;
    response = found;
  } catch (err) {
    console.error("Search failed", err);
    if (mine === turn) trouble = true;
  }
}

// Runs on first load and on every client navigation (header search, back/forward, links).
afterNavigate(() => {
  const q = new URL(window.location.href).searchParams.get("q") ?? "";
  query = q.trim();
  if (draft.trim() !== query) draft = q;
});

onMount(() => {
  const moved = MOVED[window.location.hash];
  if (moved) void goto(moved, { replace: true });
  return () => clearTimeout(wait);
});

$effect(() => {
  era;
  if (query) void run(query);
  else response = null;
});

/** A search for a date or a named period opens on every region side by side in those years. */
const asked = $derived(query ? readSearchTime(query) : null);
const askedYear = $derived(asked ? nearestWorldYear(asked.focus) : null);

/** When a search finds nothing: names in these pages spelled almost the same way. */
const near = $derived(
  response?.total === 0 && corpus
    ? nearNames(query, [
        ...corpus.entities.map((e) => ({ name: e.name, note: e.dateLabel, href: `/entity/${e.slug}` })),
        ...corpus.dossiers.map((d) => ({ name: d.title, note: "Story", href: `/dossier/${d.slug}` })),
      ])
    : [],
);

const typed = $derived(
  (response?.hits ?? [])
    .map((hit) => ({ hit, t: typeOf(hit) }))
    .filter((r) => place === "all" || r.hit.region === place),
);
const types = $derived([
  { id: "all" as const, label: `Everything ${typed.length}` },
  ...(Object.keys(TYPES) as ResultType[]).flatMap((id) => {
    const n = typed.filter((r) => r.t === id).length;
    return n > 0 || type === id ? [{ id, label: `${TYPES[id][0]} ${n}` }] : [];
  }),
]);
const shown = $derived.by(() => {
  const list = typed.filter((r) => type === "all" || r.t === type);
  if (sort === "best") return list;
  const way = sort === "early" ? 1 : -1;
  const last = Number.POSITIVE_INFINITY;
  return list.toSorted((a, b) => ((a.hit.year ?? last * way) - (b.hit.year ?? last * way)) * way);
});
const pins = $derived(
  shown.flatMap(({ hit }) => (hit.coords ? [{ name: hit.title, coords: hit.coords }] : [])).slice(0, 40),
);
const total = $derived(response?.total ?? 0);
const found = $derived.by(() => {
  if (trouble) return "The search could not be reached. Try again in a moment.";
  if (!response) return "Looking.";
  const n = total > shown.length ? `${shown.length} of ${total.toLocaleString("en")}` : `${shown.length}`;
  return `${n} found${asked?.exact ? ", nearest first" : ""}`;
});

const eras = SEARCH_ERAS.map((e) => ({ id: e.id, label: e.id === "all" ? "Any time" : e.shortLabel }));
const SORTS = [
  { id: "best", label: "Best first" },
  { id: "early", label: "Oldest first" },
  { id: "late", label: "Newest first" },
] as const;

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

/** A story's title ends in its year, "(1575 CE)", which stands beside it already. */
const titleOf = (hit: SearchHit) => hit.title.replace(/\s*\(\d{1,4}\s*(BCE|CE)\)$/, "");

function dateOf({ year, yearEnd }: SearchHit): string {
  if (year === undefined) return "";
  return yearEnd === undefined || yearEnd === year ? formatYear(year) : formatYearSpan(year, yearEnd);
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

<SeoHead
  title="Explore — Palimpsest"
  description={`Search ${data.stats.dossiersCount} stories, ${data.stats.trailsCount} trails of everyday things, and the people, realms, letters and objects of world history.`}
  canonicalPath="/explore"
  ogCard="explore"
  {jsonLd}
/>

<SiteHeader current="explore" />
<main>
  <h1 class="visually-hidden">Search</h1>
  <form class="ask" role="search" action="/explore" onsubmit={(ev) => { ev.preventDefault(); look(draft.trim(), false); }}>
    <label class="visually-hidden" for="q">A place, a person, a year</label>
    <input id="q" name="q" type="search" bind:value={draft} oninput={typing} placeholder="A place, a person, a year" autocomplete="off" />
  </form>

  {#if query}
    <div class="narrow">
      <Choices label="Kind" options={types} bind:value={type} />
      <Choices label="Part of the world" options={PLACES} bind:value={place} />
      <Choices label="Order" options={SORTS} bind:value={sort} />
      <Choices label="Time" options={eras} bind:value={era} />
    </div>
    <div class="found">
      <div class="hits">
        <p class="count" aria-live="polite">{found}</p>
        {#if askedYear !== null && asked}
          <a class="hit" href={`/world/${worldYearSlug(askedYear)}`}>
            <span class="when">{formatYear(askedYear)}</span>
            <span><b>The world in {formatYear(askedYear)}</b><small>Every region side by side: who ruled, who was alive, what was made.{asked.exact ? "" : ` The nearest page to the middle of ${asked.label}, ${formatYearSpan(asked.from, asked.to)}.`}</small></span>
          </a>
        {/if}
        {#each shown as { hit, t } (hit.id)}
          {@const blurb = blurbOf(hit)}
          <a class="hit" href={searchHitHref(hit)}>
            <span class="when">{dateOf(hit)}</span>
            <span><b>{titleOf(hit)}</b><small>{TYPES[t][1]}{#if hit.region}, {REGION_LABELS[hit.region]}{/if}{#if blurb && blurb !== titleOf(hit)}. {blurb}{/if}</small></span>
          </a>
        {/each}
        {#if response && shown.length === 0}
          <p class="none">Nothing here is called that. That is a gap in these pages, not in history.</p>
          {#if near.length > 0}
            <p class="count">Close in spelling</p>
            {#each near as n (n.href)}
              <a class="hit" href={n.href}><span class="when">{n.note}</span><span><b>{n.name}</b></span></a>
            {/each}
          {/if}
        {/if}
      </div>
      {#if pins[0]}
        <aside>
          <MiniGlobe center={pins[0].coords} fit lettered={false} {pins} label={`${pins.length} of these marked on a globe`} />
          {#if shown.length > pins.length}<p>{pins.length} of these {shown.length} have a place to mark.</p>{/if}
        </aside>
      {/if}
    </div>
  {:else}
    <p class="try">{#each TRY as word (word)}<a href={`/explore?q=${encodeURIComponent(word)}`}>{word}</a>{" "}{/each}</p>
    <DeepThemes />
  {/if}
</main>
<SiteFooter />

<style>
  .ask {
    margin: 0 var(--page-x);
    padding-top: clamp(60px, 8vw, 136px);
  }
  .ask input {
    width: 100%;
    padding: 0 0 0.16em;
    border: 0;
    border-bottom: 1px solid var(--ink);
    border-radius: 0;
    background: none;
    font-family: var(--serif);
    font-size: var(--fs-way);
    font-weight: 320;
    line-height: 1.1;
    letter-spacing: -0.04em;
    color: var(--ink);
    appearance: none;
  }
  .ask input::placeholder {
    color: var(--muted);
    opacity: 1;
  }
  .try {
    margin: 26px var(--page-x) clamp(40px, 5vw, 88px);
    font-family: var(--serif);
    font-size: var(--fs-run);
    font-weight: 340;
    line-height: 1.4;
    letter-spacing: -0.02em;
  }
  .try a {
    display: inline-block;
    margin-right: 0.6em;
    color: inherit;
    text-decoration: none;
  }
  .try a:hover,
  .hit:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 6px;
  }
  .narrow {
    margin: 18px var(--page-x) 0;
  }
  .found {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: 30px var(--page-x) 0;
  }
  .hits {
    grid-column: 1 / 9;
  }
  aside {
    --page-sea: light-dark(#dde6eb, #1d2429);
    --page-land: light-dark(#fff, #434a50);
    position: sticky;
    top: 40px;
    grid-column: 9 / 13;
    align-self: start;
    padding-left: clamp(0px, 3vw, 56px);
  }
  aside p,
  .count {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
  .count {
    padding-bottom: 10px;
  }
  .hit {
    display: grid;
    grid-template-columns: 10em minmax(0, 1fr);
    column-gap: var(--gap);
    align-items: baseline;
    padding: 11px 0;
    color: inherit;
    text-decoration: none;
  }
  .when,
  small {
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.45;
    color: var(--muted);
  }
  b,
  small {
    display: block;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-next);
    font-weight: 380;
    line-height: 1.18;
    letter-spacing: -0.018em;
  }
  small {
    max-width: 46em;
    margin-top: 3px;
  }
  .none {
    margin: 12px 0 36px;
    font-family: var(--serif);
    font-size: var(--fs-lead);
  }
  @media (max-width: 860px) {
    .ask input {
      font-size: var(--fs-title);
    }
    .ask {
      padding-top: 40px;
    }
    .found {
      display: block;
    }
    aside {
      display: none;
    }
    .hit {
      display: block;
    }
  }
</style>
