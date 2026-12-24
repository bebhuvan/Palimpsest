<script lang="ts">
import {
  formatYear,
  REGION_LABELS,
  STORY_DIMENSION_LABELS,
  STORY_DIMENSIONS,
  type StoryDimension,
} from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
let selectedDimension = $state<StoryDimension | "all">("all");

const filtered = $derived(
  selectedDimension === "all"
    ? data.stories
    : data.stories.filter((s) => s.dimension === selectedDimension),
);

const availableDimensions = $derived(
  STORY_DIMENSIONS.filter((d) => data.stories.some((s) => s.dimension === d)),
);
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Short Histories — Palimpsest",
  url: `${SITE_URL}/stories`,
};
</script>

<SeoHead
  title="Short Histories — Palimpsest"
  description="Crisp, deeply sourced short histories across science, botany, astronomy, everyday objects, poetry, law, and lost archives."
  canonicalPath="/stories"
  ogCard="stories"
  {jsonLd}
/>

<SiteHeader current="explore" />

<main class="stories-page">
  <header class="page-head">
    <p class="gz-label">Short histories</p>
    <h1>Stories behind the map</h1>
    <p class="dek">
      Two-to-four-minute readings on the people, plants, instruments, laws, and accidents that braided the world together — every one anchored to the globe and open archives.
    </p>
  </header>

  {#if availableDimensions.length > 1}
    <nav class="dim-strip" aria-label="Filter short histories by theme">
      <button
        type="button"
        class="dim-btn"
        aria-pressed={selectedDimension === "all"}
        onclick={() => (selectedDimension = "all")}
      >
        All ({data.stories.length})
      </button>
      {#each availableDimensions as dim (dim)}
        <button
          type="button"
          class="dim-btn"
          aria-pressed={selectedDimension === dim}
          onclick={() => (selectedDimension = dim)}
        >
          {STORY_DIMENSION_LABELS[dim]}
        </button>
      {/each}
    </nav>
  {/if}

  {#if filtered.length === 0}
    <p class="empty">No short histories compiled yet.</p>
  {:else}
    <ol class="story-list">
      {#each filtered as story (story.slug)}
        <li class="story-row">
          <div class="row-year tabular">
            <span class="yr">{formatYear(story.year)}</span>
            <span class="mins">{story.readingMinutes} min read</span>
          </div>
          <div class="row-main">
            <p class="row-kicker">
              <span>{story.kicker}</span>
              <span>· {REGION_LABELS[story.region]}</span>
              <span>· {story.placeLabel}</span>
            </p>
            <h2><a href={`/story/${story.slug}`}>{story.title}</a></h2>
            <p class="row-dek">{story.dek}</p>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</main>

<SiteFooter />

<style>
  .stories-page {
    max-width: 980px;
    margin: 0 auto;
    padding: var(--s-9) var(--page-x) var(--s-11);
  }
  .page-head {
    padding-bottom: var(--s-7);
    border-bottom: 1px solid var(--ink);
  }
  .page-head .gz-label {
    margin: 0 0 var(--s-2);
    color: var(--rubric-ink);
  }
  .page-head h1 {
    font: var(--type-display);
    margin: 0 0 var(--s-3);
    line-height: 1.04;
  }
  .dek {
    font: var(--type-dek);
    margin: 0;
    max-width: 38em;
    color: var(--ink-2);
    line-height: 1.4;
  }
  .dim-strip {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    padding: var(--s-5) 0;
    border-bottom: 1px solid var(--line);
  }
  .dim-btn {
    min-height: 44px;
    padding: 0 var(--s-3);
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    font-family: var(--sans);
    font-size: var(--fs-data);
    cursor: pointer;
  }
  .dim-btn[aria-pressed="true"] {
    border-color: var(--ink);
    color: var(--ink);
    font-weight: 500;
  }
  .story-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .story-row {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr);
    gap: var(--s-3) var(--s-6);
    padding: var(--s-6) 0;
    border-bottom: 1px solid var(--line);
    align-items: baseline;
  }
  .row-year {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-family: var(--sans);
  }
  .yr {
    font-size: var(--fs-ui);
    font-weight: 500;
    color: var(--ink);
  }
  .mins {
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .row-kicker {
    margin: 0 0 var(--s-1);
    font-family: var(--sans);
    font-size: var(--fs-label);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    display: flex;
    flex-wrap: wrap;
    gap: 4px 6px;
  }
  .row-main h2 {
    font: var(--type-title);
    margin: 0 0 var(--s-2);
    line-height: 1.15;
  }
  .row-main h2 a {
    color: var(--ink);
    text-decoration: none;
  }
  .row-main h2 a:hover {
    color: var(--rubric-ink);
  }
  .row-dek {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.55;
    color: var(--reading);
    max-width: 36em;
  }
  .empty {
    margin: var(--s-7) 0;
    color: var(--muted);
    font-size: var(--fs-text);
  }
  @media (max-width: 640px) {
    .story-row {
      grid-template-columns: 1fr;
    }
    .row-year {
      flex-direction: row;
      gap: var(--s-3);
      align-items: baseline;
    }
  }
</style>
