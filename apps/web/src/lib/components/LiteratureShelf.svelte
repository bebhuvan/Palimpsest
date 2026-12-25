<script lang="ts">
import type { CuratedFairUseQuote, LiteratureWork, WorldRegion, Year } from "@palimpsest/schema";
import { untrack } from "svelte";
import {
  LITERATURE_REPO_LABELS,
  loadLiteratureArchives,
  selectRelevantLiterature,
} from "#lib/literature-client.ts";

interface Props {
  dossierSlug?: string | undefined;
  politySlug?: string | undefined;
  region: WorldRegion;
  from: Year;
  to: Year;
  quotes?: readonly CuratedFairUseQuote[] | undefined;
  limit?: number | undefined;
  lazyLoad?: boolean | undefined;
}

const {
  dossierSlug,
  politySlug,
  region,
  from,
  to,
  quotes = [],
  limit = 6,
  lazyLoad = true,
}: Props = $props();

let works = $state<LiteratureWork[]>([]);
let loading = $state(false);
let loadError = $state(false);
let loadSeq = 0;

async function fetchWorks(seq: number) {
  loading = true;
  loadError = false;
  try {
    const shard = await loadLiteratureArchives();
    if (seq !== loadSeq) return;
    works = selectRelevantLiterature(shard.works, {
      dossierSlug,
      politySlug,
      region,
      from,
      to,
      limit,
    });
  } catch {
    if (seq === loadSeq) loadError = true;
  } finally {
    if (seq === loadSeq) loading = false;
  }
}

$effect(() => {
  dossierSlug;
  politySlug;
  region;
  from;
  to;
  limit;
  if (!lazyLoad || typeof window === "undefined") return;
  untrack(() => {
    const seq = ++loadSeq;
    works = [];
    void fetchWorks(seq);
  });
});

/** "by Homer", but "Compiled by …" as it stands. */
const byline = (author: string) => (/^(compiled|edited|translated|by) /i.test(author) ? author : `by ${author}`);
</script>

{#if quotes.length > 0}
  <section class="lit-sec" aria-label="Curated historical quotations">
    <h3 class="gz-label">Further reading &amp; fair-use excerpts</h3>
    <div class="quote-list">
      {#each quotes as q (q.id)}
        <blockquote class="curated-quote">
          <p>“{q.quote}”</p>
          <footer>
            <span>{q.author} — <em>{q.workTitle}</em>{q.yearLabel ? ` (${q.yearLabel})` : ""}</span>
            <a href={q.url} target="_blank" rel="noopener noreferrer" class="text-link">
              {q.sourceLabel}
            </a>
          </footer>
        </blockquote>
      {/each}
    </div>
  </section>
{/if}

<section class="lit-sec" aria-label="Primary literature and editions">
  <h3 class="gz-label">Primary works, letters &amp; books</h3>
  {#if loading}
    <p class="lit-status">Loading primary editions…</p>
  {:else if loadError}
    <p class="lit-status">Primary editions archive could not be loaded right now.</p>
  {:else if works.length === 0}
    <p class="lit-status">No matching primary books indexed for this span yet.</p>
  {:else}
    <ul class="lit-list">
      {#each works as w (w.id)}
        <li class="lit-row">
          <div>
            <strong class="lit-title">{w.title}</strong>
            <span class="lit-meta">{byline(w.author)}, {w.dateLabel}</span>
          </div>
          <div>
            <p class="lit-excerpt">{w.excerpt}</p>
            <a href={w.url} target="_blank" rel="noopener noreferrer" class="text-link">Read it at {LITERATURE_REPO_LABELS[w.repository]}</a>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .lit-sec {
    container-type: inline-size;
    margin-top: clamp(40px, 5vw, 72px);
  }
  .lit-sec:first-child {
    margin-top: 0;
  }
  .lit-sec .gz-label {
    margin: 0 0 10px;
  }
  .quote-list {
    display: grid;
    gap: 24px;
  }
  .curated-quote {
    margin: 0;
    max-width: 44em;
  }
  .curated-quote p {
    margin: 0 0 6px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink);
  }
  .curated-quote footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px 12px;
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  .lit-status {
    margin: 6px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .lit-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .lit-row {
    display: grid;
    gap: 8px var(--gap);
    padding: 18px 0 22px;
    border-top: 1px solid var(--line);
  }
  .lit-title {
    display: block;
    font: var(--type-heading);
    text-wrap: balance;
  }
  .lit-meta {
    display: block;
    margin-top: 4px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  .lit-excerpt {
    margin: 0 0 8px;
    max-width: 36em;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  /* On a full page a work's name takes the page's own three columns. */
  @container (min-width: 700px) {
    .lit-row {
      grid-template-columns: calc((100% - 8 * var(--gap)) / 3 + 2 * var(--gap)) minmax(0, 1fr);
    }
  }
</style>
