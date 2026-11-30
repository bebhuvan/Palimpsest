<script lang="ts">
import {
  EntitySummariesSchema,
  type EntitySummary,
  formatYearSpan,
  type HistoricalConflict,
  type PolityBrief,
  type PolityIndexEntry,
  REGION_LABELS,
  SLIDER_MAX,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { afterNavigate, goto } from "$app/navigation";
import { breadcrumbLd, dataUrl, SITE_URL } from "#lib/api.ts";
import Icon from "#lib/components/Icon.svelte";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import PolityPage from "#lib/components/PolityPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import {
  eraBounds,
  findPolityEntry,
  loadAllConflicts,
  loadPolitiesIndex,
  loadPolityBrief,
  SEARCH_ERAS,
  type SearchEraId,
} from "#lib/runtime-client.ts";

let slug = $state("");
let brief = $state<PolityBrief | null>(null);
let loading = $state(false);
let notFound = $state(false);
let conflicts = $state<HistoricalConflict[]>([]);
let entities = $state<EntitySummary[]>([]);
let directory = $state<PolityIndexEntry[]>([]);
let dirLoading = $state(false);
let filterText = $state("");
let era = $state<SearchEraId>("all");
let region = $state<WorldRegion | "all">("all");
let visibleLimit = $state(80);
let peekSlug = $state<string | null>(null);

let loadSeq = 0;
let corpusStarted = false;

const peekSummary = $derived(
  peekSlug ? entities.find((e) => e.slug === peekSlug) : undefined,
);

$effect(() => {
  filterText;
  era;
  region;
  visibleLimit = 80;
});


const filteredPolities = $derived.by(() => {
  const bounds = eraBounds(era);
  const q = filterText.trim().toLowerCase();
  const list = directory.filter((p) => {
    if (!p.slug) return false;
    if (region !== "all" && p.region !== region) return false;
    if (bounds.yearFrom !== undefined && p.to < bounds.yearFrom) return false;
    if (bounds.yearTo !== undefined && p.from > bounds.yearTo) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.nativeLabel?.toLowerCase().includes(q) ?? false) ||
      (p.summary?.toLowerCase().includes(q) ?? false)
    );
  });
  return [...list].sort(
    (a, b) =>
      Number(Boolean(b.hasAlmanac)) - Number(Boolean(a.hasAlmanac)) ||
      Number(Boolean(b.summary)) - Number(Boolean(a.summary)) ||
      b.maxAreaKm2 - a.maxAreaKm2,
  );
});

const totalMatching = $derived(filteredPolities.length);
const realmCount = $derived(directory.filter((p) => p.slug).length);
/** Where a span sits in all of history, on the home timeline's stretched scale. */
const placeOf = (from: Year, to: Year) => {
  const a = (yearToWarpedSlider(from) / SLIDER_MAX) * 100;
  const b = (yearToWarpedSlider(to) / SLIDER_MAX) * 100;
  return { left: `${a}%`, width: `max(2px, ${b - a}%)` };
};
const sluggedPolities = $derived(filteredPolities.slice(0, visibleLimit));

async function ensureSupportData(): Promise<void> {
  if (corpusStarted || typeof window === "undefined") return;
  corpusStarted = true;
  await Promise.all([
    loadAllConflicts().then((parsed) => {
      if (parsed) conflicts = parsed;
    }),
    fetch(dataUrl("/api/v1/entities-index.json"))
      .then(async (res) => {
        if (res.ok) entities = EntitySummariesSchema.parse(await res.json());
      })
      .catch(() => undefined),
  ]);
}

async function openBrief(targetSlug: string): Promise<void> {
  const seq = ++loadSeq;
  loading = true;
  notFound = false;
  brief = null;
  void ensureSupportData();
  try {
    const loaded = await loadPolityBrief(targetSlug);
    if (seq !== loadSeq) return;
    brief = loaded;
    notFound = loaded === null;
  } finally {
    if (seq === loadSeq) loading = false;
  }
}

async function openDirectory(): Promise<void> {
  const seq = ++loadSeq;
  brief = null;
  notFound = false;
  loading = false;
  if (directory.length > 0) return;
  dirLoading = true;
  try {
    const list = await loadPolitiesIndex();
    if (seq !== loadSeq) return;
    directory = list;
  } finally {
    if (seq === loadSeq) dirLoading = false;
  }
}

function readUrl(): void {
  if (typeof window === "undefined") return;
  const nextSlug = (new URL(window.location.href).searchParams.get("slug") ?? "").trim();
  if (nextSlug === slug && (brief !== null || directory.length > 0 || loading)) return;
  slug = nextSlug;
  peekSlug = null;
  if (nextSlug) {
    void openBrief(nextSlug);
  } else {
    void openDirectory();
  }
}

onMount(() => readUrl());
afterNavigate(() => readUrl());

async function handleSelectPolity(slugOrName: string): Promise<void> {
  const clean = slugOrName.trim();
  if (!clean) return;
  const entry = await findPolityEntry(clean);
  const targetSlug = entry?.slug ?? (/^[a-z0-9-]+$/.test(clean) ? clean : "");
  if (targetSlug) {
    await goto(`/polity?slug=${encodeURIComponent(targetSlug)}`);
  } else {
    await goto(`/?polity=${encodeURIComponent(clean)}`);
  }
}

function handleSelectDossier(dSlug: string, y?: Year): void {
  const query = y !== undefined ? `?year=${y}` : "";
  void goto(`/dossier/${dSlug}${query}`);
}

function handleJumpYear(y: Year): void {
  if (!brief) return;
  void goto(`/?polity=${encodeURIComponent(brief.slug)}&year=${y}`);
}

const pageTitle = $derived(
  brief ? `${brief.name} — Realm Almanac — Palimpsest` : "Realm Almanac — Palimpsest",
);
const pageDesc = $derived(
  brief
    ? brief.headline
    : "Browse sovereign polities, ruling lines, wars, and deeper cultural histories across world history.",
);
const canonical = $derived(brief ? `/polity?slug=${brief.slug}` : "/polity");

const jsonLd = $derived(
  brief
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            headline: brief.name,
            description: brief.headline,
            url: `${SITE_URL}/polity?slug=${brief.slug}`,
            temporalCoverage: `${brief.from}/${brief.to}`,
            spatialCoverage: {
              "@type": "Place",
              name: REGION_LABELS[brief.region],
              geo: {
                "@type": "GeoCoordinates",
                longitude: brief.coords[0],
                latitude: brief.coords[1],
              },
            },
          },
          breadcrumbLd([
            { name: "Palimpsest", path: "/" },
            { name: "Realm Almanac", path: "/polity" },
            { name: brief.name, path: `/polity?slug=${brief.slug}` },
          ]),
        ],
      }
    : {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Realm Almanac — Palimpsest",
        description: pageDesc,
        url: `${SITE_URL}/polity`,
      },
);
</script>

<SeoHead
  title={pageTitle}
  description={pageDesc}
  canonicalPath={canonical}
  ogType={brief ? "article" : "website"}
  {jsonLd}
/>

<SiteHeader current="realms" />

<main>
  {#if slug}
    {#if loading && !brief}
      <section class="state-box" aria-live="polite">
        <p class="gz-label">Realm Almanac</p>
        <h1>Opening realm broadsheet…</h1>
        <p class="gz-intro">Gathering sovereign timeline, rulers, wars, deeper cuts, and primary citations.</p>
      </section>
    {:else if notFound || !brief}
      <section class="state-box">
        <p class="gz-label">Realm Almanac</p>
        <h1>Realm record not found</h1>
        <p class="gz-intro">No compiled realm brief matched “{slug}”.</p>
        <div class="state-actions">
          <a href="/polity" class="gz-action primary">
            <span class="gz-medal"><Icon name="arrow" size={18} /></span>Browse all realms
          </a>
          <a href="/explore" class="text-link">Search the atlas →</a>
        </div>
      </section>
    {:else}
      <PolityPage
        {brief}
        {conflicts}
        {entities}
        onPeekEntity={(s) => (peekSlug = s)}
        onSelectPolity={(s) => void handleSelectPolity(s)}
        onSelectDossier={handleSelectDossier}
        onJumpYear={handleJumpYear}
      />
    {/if}
  {:else}
    <section class="dir-page">
      <header class="dir-head">
        <p class="gz-kicker">Realms</p>
        <h1>Every realm, from its rise to its fall.</h1>
        <p class="gz-intro">
          {realmCount > 0 ? realmCount.toLocaleString("en") : "Over a thousand"} kingdoms, empires, republics and confederacies,
          each with its rulers, its wars and its turning points. The line under each one places it in all of
          recorded history.
        </p>
      </header>

      <div class="dir-controls">
        <label class="dir-search">
          <span class="gz-medal"><Icon name="search" size={17} /></span>
          <span class="visually-hidden">Filter realms</span>
          <input type="search" bind:value={filterText} placeholder="Find a realm by name or script" />
        </label>
        <div class="dir-tabs" role="group" aria-label="Filter by era">
          {#each SEARCH_ERAS as preset (preset.id)}
            <button type="button" class="gz-tab" aria-pressed={era === preset.id} onclick={() => (era = preset.id)}>
              {preset.shortLabel}
            </button>
          {/each}
        </div>
        <div class="dir-tabs" role="group" aria-label="Filter by region">
          <button type="button" class="gz-tab" aria-pressed={region === "all"} onclick={() => (region = "all")}>
            Every region
          </button>
          {#each WORLD_REGIONS as r (r)}
            <button type="button" class="gz-tab" aria-pressed={region === r} onclick={() => (region = r)}>
              {REGION_LABELS[r]}
            </button>
          {/each}
        </div>
      </div>

      {#if dirLoading}
        <p class="dir-status">Opening the register of realms…</p>
      {:else if sluggedPolities.length === 0}
        <p class="dir-status">No realm matches. Try another name, era or region.</p>
      {:else}
        <p class="dir-status">{totalMatching.toLocaleString("en")} {totalMatching === 1 ? "realm" : "realms"}</p>
        <ol class="dir-list">
          {#each sluggedPolities as entry (entry.id)}
            {@const at = placeOf(entry.from, entry.to)}
            <li>
              <a href={`/polity?slug=${encodeURIComponent(entry.slug ?? "")}`} class="dir-link">
                <span class="dir-span">{formatYearSpan(entry.from, entry.to)}</span>
                <span class="dir-main">
                  <span class="dir-name">{entry.name}</span>
                  {#if entry.nativeLabel || entry.region}
                    <span class="dir-native"
                      >{entry.nativeLabel ?? ""}{#if entry.nativeLabel && entry.region}, {/if}{entry.region
                        ? REGION_LABELS[entry.region]
                        : ""}</span
                    >
                  {/if}
                  {#if entry.summary}<span class="dir-sum">{entry.summary}</span>{/if}
                  <span class="dir-when" aria-hidden="true"><span style:left={at.left} style:width={at.width}></span></span>
                </span>
              </a>
            </li>
          {/each}
        </ol>
        {#if totalMatching > visibleLimit}
          <p class="dir-more-wrap">
            <button type="button" class="text-link" onclick={() => (visibleLimit += 80)}>
              Show {Math.min(80, totalMatching - visibleLimit)} more of {totalMatching - visibleLimit} remaining
            </button>
          </p>
        {/if}
      {/if}
    </section>
  {/if}
</main>

{#if peekSlug !== null}
  <PeekCardPopover
    slug={peekSlug}
    initialSummary={peekSummary}
    standalone={true}
    onClose={() => (peekSlug = null)}
    onSelectEntity={(next) => (peekSlug = next)}
    onSelectDossier={(dSlug, y) => handleSelectDossier(dSlug, y)}
    onFlyTo={(coords) => {
      const lat = Math.round(coords[1] * 1000) / 1000;
      const lon = Math.round(coords[0] * 1000) / 1000;
      const yr = brief ? `&year=${brief.peakYear}` : "";
      void goto(`/?ground=${lat},${lon}${yr}`);
    }}
  />
{/if}

<SiteFooter />

<style>
  .state-box,
  .dir-page {
    max-width: 1080px;
    margin: 0 auto;
    padding: 56px 32px 72px;
  }
  .state-box h1,
  .dir-head h1 {
    margin: 12px 0 14px;
    font-size: clamp(32px, 4.5vw, 56px);
    font-weight: 380;
    line-height: 1.05;
  }
  .state-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 24px;
  }
  .dir-head .gz-kicker {
    color: var(--rubric);
  }
  .dir-head .gz-intro {
    max-width: 36em;
  }
  .dir-controls {
    display: grid;
    gap: 14px;
    margin-top: 36px;
    padding: 18px 0 16px;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }
  .dir-search {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 520px;
    border-bottom: 1px solid var(--line-strong);
  }
  .dir-search input {
    flex: 1;
    min-width: 0;
    height: 38px;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--ink);
    font-family: var(--serif);
    font-style: italic;
    font-size: 18px;
  }
  .dir-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 22px;
  }
  .dir-tabs .gz-tab {
    padding: 4px 0 5px;
    cursor: pointer;
  }
  .dir-status {
    margin: 22px 0 10px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--muted);
  }
  /* The register: years in the margin, the realm, and a hairline of all history with its span firm. */
  .dir-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .dir-link {
    display: grid;
    grid-template-columns: 132px minmax(0, 1fr);
    column-gap: 24px;
    padding: 18px 0 20px;
    border-top: 1px solid var(--line);
    color: var(--ink);
  }
  .dir-list li:first-child .dir-link {
    border-top-color: var(--ink);
  }
  .dir-span {
    padding-top: 4px;
    font-family: var(--serif);
    font-size: 16px;
    line-height: 1.35;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .dir-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .dir-name {
    font-family: var(--serif);
    font-size: 22px;
    line-height: 1.25;
    letter-spacing: -0.01em;
    transition: color 180ms ease;
  }
  .dir-link:hover .dir-name {
    color: var(--rubric);
  }
  .dir-native {
    margin-top: 3px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--ink-2);
  }
  .dir-sum {
    margin-top: 6px;
    max-width: 42em;
    font-family: var(--serif);
    font-size: 16.5px;
    line-height: 1.55;
    color: var(--ink-2);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .dir-when {
    position: relative;
    display: block;
    height: 5px;
    margin-top: 12px;
    max-width: 42em;
  }
  .dir-when::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 2px;
    border-top: 1px solid var(--line-strong);
  }
  .dir-when span {
    position: absolute;
    top: 1px;
    height: 3px;
    background: var(--ink);
    transition: background 180ms ease;
  }
  .dir-link:hover .dir-when span {
    background: var(--rubric);
  }
  .dir-more-wrap {
    margin: 28px 0 0;
  }
  /* Finger-sized filters on phones and tablets; each word grows upward so its underline stays put. */
  @media (max-width: 600px), (pointer: coarse) {
    .dir-tabs {
      row-gap: 0;
    }
    .dir-tabs .gz-tab {
      display: inline-flex;
      align-items: flex-end;
      min-height: 44px;
    }
    .dir-search input {
      height: 44px;
    }
  }
  @media (max-width: 600px) {
    .dir-link {
      grid-template-columns: 1fr;
    }
    .dir-span {
      padding: 0 0 2px;
      font-size: 14px;
    }
  }
</style>
