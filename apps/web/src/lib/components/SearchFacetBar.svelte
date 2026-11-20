<script lang="ts">
import {
  SEARCH_DOC_KINDS,
  SEARCH_KIND_LABELS,
  type SearchDocKind,
  type SearchResponse,
} from "@atlas/schema";
import { SEARCH_ERAS, type SearchEraId } from "#lib/runtime-client.ts";

interface Props {
  response: SearchResponse | null;
  d1Search: boolean;
  kind?: SearchDocKind | undefined;
  era?: SearchEraId;
  loading?: boolean;
}

let {
  response,
  d1Search,
  kind = $bindable<SearchDocKind | undefined>(undefined),
  era = $bindable<SearchEraId>("all"),
  loading = false,
}: Props = $props();

const isD1Source = $derived(response ? response.source === "d1-fts5" : d1Search);

const allFacetsTotal = $derived.by(() => {
  if (!response) return 0;
  let sum = 0;
  for (const kind of SEARCH_DOC_KINDS) {
    sum += response.facets[kind] ?? 0;
  }
  return sum > 0 ? sum : response.total;
});

const populatedKinds = $derived.by((): SearchDocKind[] => {
  if (!response) return [];
  return SEARCH_DOC_KINDS.filter((k) => (response.facets[k] ?? 0) > 0 || kind === k);
});
</script>

<div class="facet-wrap">
  <div class="status-row tabular">
    <span class="runtime-badge" class:d1={isD1Source}>
      {isD1Source ? "D1 FTS5" : "Static Index"}
    </span>
    <span class="hit-count">
      {#if loading}
        Searching…
      {:else if response}
        {response.total.toLocaleString()} {response.total === 1 ? "hit" : "hits"}
      {:else}
        Ready
      {/if}
    </span>
  </div>

  <div class="pill-row" role="group" aria-label="Filter results by category">
    <button
      type="button"
      class="filter-pill"
      class:active={kind === undefined}
      onclick={() => (kind = undefined)}
    >
      All <span class="pill-count tabular">{allFacetsTotal.toLocaleString()}</span>
    </button>
    {#each populatedKinds as itemKind (itemKind)}
      {@const count = response?.facets[itemKind] ?? 0}
      <button
        type="button"
        class="filter-pill"
        class:active={kind === itemKind}
        onclick={() => (kind = kind === itemKind ? undefined : itemKind)}
      >
        <span>{SEARCH_KIND_LABELS[itemKind]}</span>
        <span class="pill-count tabular">{count.toLocaleString()}</span>
      </button>
    {/each}
  </div>

  <div class="pill-row era-row" role="group" aria-label="Filter results by era">
    {#each SEARCH_ERAS as itemEra (itemEra.id)}
      <button
        type="button"
        class="era-pill"
        class:active={era === itemEra.id}
        title={itemEra.label}
        onclick={() => (era = itemEra.id)}
      >
        {itemEra.label}
      </button>
    {/each}
  </div>
</div>

<style>
  .facet-wrap {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .status-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .runtime-badge {
    font-weight: 700;
    padding: 1px 7px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--accent-peoples);
  }
  .runtime-badge.d1 {
    background: #e6f4f0;
    border-color: #99d5c5;
    color: var(--accent-routes);
  }
  .hit-count {
    font-weight: 600;
  }
  .pill-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .filter-pill,
  .era-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-secondary);
  }
  .filter-pill:hover,
  .era-pill:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .filter-pill.active {
    background: var(--ink);
    border-color: var(--ink);
    color: #ffffff;
  }
  .era-pill {
    font-weight: 500;
    font-size: 10.5px;
    background: var(--bg-surface);
  }
  .era-pill.active {
    background: #eef4fa;
    border-color: var(--accent-peoples);
    color: var(--accent-peoples);
    font-weight: 700;
  }
  .pill-count {
    opacity: 0.78;
    font-size: 10px;
  }
</style>
