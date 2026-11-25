<script lang="ts">
import {
  EntitySummariesSchema,
  type EntitySummary,
  formatYearSpan,
  type HistoricalConflict,
  HistoricalConflictsSchema,
  type PolityBrief,
  type PolityIndexEntry,
  REGION_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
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
let almanacOnly = $state(false);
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
  almanacOnly;
  visibleLimit = 80;
});

const almanacCount = $derived(directory.filter((p) => Boolean(p.slug && p.hasAlmanac)).length);

const filteredPolities = $derived.by(() => {
  const bounds = eraBounds(era);
  const q = filterText.trim().toLowerCase();
  const list = directory.filter((p) => {
    if (!p.slug) return false;
    if (almanacOnly && !p.hasAlmanac) return false;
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
const sluggedPolities = $derived(filteredPolities.slice(0, visibleLimit));

async function ensureSupportData(): Promise<void> {
  if (corpusStarted || typeof window === "undefined") return;
  corpusStarted = true;
  await Promise.all([
    fetch(dataUrl("/api/v1/conflicts.json"))
      .then(async (res) => {
        if (res.ok) conflicts = HistoricalConflictsSchema.parse(await res.json());
      })
      .catch(() => undefined),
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
        <p class="gz-label">Realm Almanac</p>
        <h1>Sovereign realms across time</h1>
        <p class="gz-intro">
          Explore ruling lines, turning points, deeper cultural cuts, and primary sources across compiled polities.
        </p>
      </header>

      <div class="dir-controls">
        <label class="dir-search">
          <span class="gz-medal"><Icon name="search" size={17} /></span>
          <span class="visually-hidden">Filter realms</span>
          <input
            type="search"
            bind:value={filterText}
            placeholder="Filter polities by name or script…"
          />
        </label>
        <div class="gz-segment" role="group" aria-label="Filter by era">
          {#each SEARCH_ERAS as preset (preset.id)}
            <button
              type="button"
              aria-pressed={era === preset.id}
              onclick={() => (era = preset.id)}
            >
              {preset.shortLabel}
            </button>
          {/each}
        </div>
      </div>

      <div class="dir-subcontrols">
        <div class="dir-chips" role="group" aria-label="Filter by region">
          <button
            type="button"
            class="dir-chip"
            aria-pressed={region === "all"}
            onclick={() => (region = "all")}
          >
            All regions
          </button>
          {#each WORLD_REGIONS as r (r)}
            <button
              type="button"
              class="dir-chip"
              aria-pressed={region === r}
              onclick={() => (region = r)}
            >
              {REGION_LABELS[r]}
            </button>
          {/each}
        </div>
        {#if almanacCount > 0}
          <button
            type="button"
            class="dir-chip dir-almanac-toggle"
            aria-pressed={almanacOnly}
            onclick={() => (almanacOnly = !almanacOnly)}
          >
            Almanac editions ({almanacCount})
          </button>
        {/if}
      </div>

      {#if dirLoading}
        <p class="dir-status">Loading polity index…</p>
      {:else if sluggedPolities.length === 0}
        <p class="dir-status">No realms matched your filter.</p>
      {:else}
        <ul class="dir-list">
          {#each sluggedPolities as entry (entry.id)}
            {@const targetSlug = entry.slug ?? ""}
            <li class="dir-row">
              <a href={`/polity?slug=${encodeURIComponent(targetSlug)}`} class="dir-link">
                <div class="dir-main">
                  <div class="dir-titleline">
                    <span class="dir-name">{entry.name}</span>
                    {#if entry.hasAlmanac}
                      <span class="dir-badge">Almanac</span>
                    {/if}
                  </div>
                  {#if entry.nativeLabel || entry.region}
                    <span class="dir-native">
                      {entry.nativeLabel ?? ""}{#if entry.nativeLabel && entry.region} · {/if}{entry.region ? REGION_LABELS[entry.region] : ""}
                    </span>
                  {/if}
                  {#if entry.summary}
                    <span class="dir-sum">{entry.summary}</span>
                  {/if}
                </div>
                <span class="dir-span tabular">{formatYearSpan(entry.from, entry.to)}</span>
              </a>
            </li>
          {/each}
        </ul>
        {#if totalMatching > visibleLimit}
          <div class="dir-more-wrap">
            <button type="button" class="gz-action" onclick={() => (visibleLimit += 80)}>
              <span class="gz-medal"><Icon name="plus" size={16} /></span>
              Show more realms ({totalMatching - visibleLimit} remaining)
            </button>
          </div>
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
  .dir-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px 28px;
    padding: 16px 0;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }
  .dir-search {
    flex: 1 1 280px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--line-strong);
  }
  .dir-search input {
    flex: 1;
    min-width: 0;
    height: 38px;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-size: 17px;
  }
  .dir-subcontrols {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .dir-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .dir-chip {
    padding: 4px 10px;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    font-family: var(--sans);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  .dir-chip:hover {
    border-color: var(--ink);
    color: var(--ink);
  }
  .dir-chip[aria-pressed="true"] {
    background: var(--ink);
    border-color: var(--ink);
    color: var(--paper);
  }
  .dir-almanac-toggle[aria-pressed="true"] {
    background: var(--rubric);
    border-color: var(--rubric);
    color: var(--paper);
  }
  .dir-status {
    margin: 28px 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--ink-2);
  }
  .dir-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .dir-row {
    border-bottom: 1px solid var(--line);
  }
  .dir-link {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 16px 0;
    color: var(--ink);
  }
  .dir-main {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .dir-titleline {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px;
  }
  .dir-badge {
    padding: 1px 7px;
    border: 1px solid var(--rubric);
    border-radius: 3px;
    font-family: var(--sans);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--rubric);
  }
  .dir-name {
    font-family: var(--serif);
    font-size: 21px;
    font-weight: 400;
    line-height: 1.25;
  }
  .dir-link:hover .dir-name {
    color: var(--rubric);
  }
  .dir-native {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    color: var(--muted);
  }
  .dir-sum {
    font-family: var(--serif);
    font-size: 15px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .dir-span {
    flex-shrink: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    color: var(--ink-2);
  }
  .dir-more-wrap {
    display: flex;
    justify-content: center;
    padding: 24px 0 0;
  }
  @media (max-width: 720px) {
    .state-box,
    .dir-page {
      padding: 28px 20px 56px;
    }
    .dir-link {
      flex-direction: column;
      gap: 4px;
    }
  }
</style>
