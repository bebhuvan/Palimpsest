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
        <blockquote class="curated-quote gz-quote">
          <p>“{q.quote}”</p>
          <footer>
            <span>{q.author} — <em>{q.workTitle}</em>{q.yearLabel ? ` (${q.yearLabel})` : ""}</span>
            <a href={q.url} target="_blank" rel="noopener noreferrer" class="text-link">
              {q.sourceLabel} ↗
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
          <div class="lit-head">
            <span class="lit-meta">{LITERATURE_REPO_LABELS[w.repository]} · {w.dateLabel} · {w.kind}</span>
            <a href={w.url} target="_blank" rel="noopener noreferrer" class="text-link">
              Read source ↗
            </a>
          </div>
          <strong class="lit-title">{w.title}</strong>
          <span class="lit-author">{byline(w.author)}</span>
          <p class="lit-excerpt">{w.excerpt}</p>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .lit-sec {
    margin-top: 32px;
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
    max-width: 44em;
  }
  .curated-quote p {
    margin: 0 0 6px;
    font-family: var(--serif);
    font-style: italic;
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
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .lit-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .lit-row {
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .lit-row:last-child {
    border-bottom: none;
  }
  .lit-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 3px;
  }
  .lit-meta {
    font: var(--type-label);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .lit-title {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
  }
  .lit-author {
    margin-left: 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .lit-excerpt {
    margin: 4px 0 0;
    max-width: 44em;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--reading, var(--ink-2));
  }
</style>
