<script lang="ts">
import {
  formatYearSpan,
  type PolityIndexEntry,
  REGION_LABELS,
  SLIDER_MAX,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import Icon from "#lib/components/Icon.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { polityHref } from "#lib/polity-href.ts";
import { eraBounds, loadPolitiesIndex, SEARCH_ERAS, type SearchEraId } from "#lib/runtime-client.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

let directory = $state<PolityIndexEntry[]>([]);
let dirLoading = $state(true);
let filterText = $state("");
let era = $state<SearchEraId>("all");
let region = $state<WorldRegion | "all">("all");
let visibleLimit = $state(80);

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
const realmCount = $derived(data.letters.reduce((n, group) => n + group.realms.length, 0));
/** Where a span sits in all of history, on the home timeline's stretched scale. */
const placeOf = (from: Year, to: Year) => {
  const a = (yearToWarpedSlider(from) / SLIDER_MAX) * 100;
  const b = (yearToWarpedSlider(to) / SLIDER_MAX) * 100;
  return { left: `${a}%`, width: `max(2px, ${b - a}%)` };
};
const sluggedPolities = $derived(filteredPolities.slice(0, visibleLimit));

onMount(() => {
  // Old shared links used /polity?slug=…; the Worker 301s them, this covers client-side arrivals.
  const legacySlug = (new URL(window.location.href).searchParams.get("slug") ?? "").trim();
  if (legacySlug) {
    void goto(`${polityHref(legacySlug)}${window.location.hash}`, { replaceState: true });
    return;
  }
  void loadPolitiesIndex()
    .then((list) => (directory = list))
    .finally(() => (dirLoading = false));
});

const pageTitle = "Realms: every kingdom and empire in world history — Palimpsest";
const pageDesc =
  "Over 1,500 kingdoms, empires, republics and confederacies from 3400 BCE to today, each with its rulers, wars, cities and cited sources.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Realms — Palimpsest",
      description: pageDesc,
      url: `${SITE_URL}/polity`,
    },
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Realms", path: "/polity" },
    ]),
  ],
};
</script>

<SeoHead
  title={pageTitle}
  description={pageDesc}
  canonicalPath="/polity"
  ogCard="polity"
  {jsonLd}
/>

<SiteHeader current="realms" />

<main>
    <section class="dir-page">
      <header class="dir-head">
        <p class="gz-kicker">Realms</p>
        <h1>Every realm, from its rise to its fall.</h1>
        <p class="gz-intro">
          {realmCount.toLocaleString("en")} kingdoms, empires, republics and confederacies,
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
              <a href={polityHref(entry.slug ?? "")} class="dir-link">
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

      <!-- Every realm as a plain link in the page itself: the register above needs scripts and shows
           80 at a time, which search engines do not press through. -->
      <details class="dir-az">
        <summary class="text-link">All {realmCount.toLocaleString("en")} realms, A to Z</summary>
        {#each data.letters as group (group.letter)}
          <h2>{group.letter}</h2>
          <ul>
            {#each group.realms as [slug, name] (slug)}<li><a href={polityHref(slug)}>{name}</a></li>{/each}
          </ul>
        {/each}
      </details>
    </section>
</main>


<SiteFooter />

<style>
  .dir-page {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 56px var(--page-x) 72px;
  }
  .dir-head h1 {
    font: var(--type-display);
    margin: 12px 0 14px;
    line-height: 1.05;
  }
  .dir-head .gz-kicker {
    color: var(--rubric-ink);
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
    font-size: var(--fs-text);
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
    font-size: var(--fs-text);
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
    font-size: var(--fs-text);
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
    font: var(--type-heading);
    line-height: 1.25;
    transition: color 180ms ease;
  }
  .dir-link:hover .dir-name {
    color: var(--rubric-ink);
  }
  .dir-native {
    margin-top: 3px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    color: var(--ink-2);
  }
  .dir-sum {
    margin-top: 6px;
    max-width: 42em;
    font-family: var(--serif);
    font-size: var(--fs-text);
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
  .dir-az {
    margin-top: 48px;
    padding-top: 18px;
    border-top: 1px solid var(--ink);
  }
  .dir-az summary {
    cursor: pointer;
  }
  .dir-az h2 {
    font: var(--type-heading);
    margin: 28px 0 8px;
  }
  .dir-az ul {
    list-style: none;
    margin: 0;
    padding: 0;
    columns: 220px;
    column-gap: 32px;
  }
  .dir-az li {
    break-inside: avoid;
  }
  .dir-az a {
    display: block;
    padding: 4px 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.35;
    color: var(--ink);
  }
  .dir-az a:hover {
    color: var(--rubric-ink);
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
      font-size: var(--fs-text);
    }
  }
</style>
