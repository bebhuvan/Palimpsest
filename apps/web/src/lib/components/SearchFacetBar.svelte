<script lang="ts">
import {
  SEARCH_DOC_KINDS,
  SEARCH_KIND_LABELS,
  type SearchDocKind,
  type SearchResponse,
} from "@palimpsest/schema";
import { SEARCH_ERAS, type SearchEraId } from "#lib/runtime-client.ts";

interface Props {
  response: SearchResponse | null;
  kind?: SearchDocKind | undefined;
  era?: SearchEraId;
  loading?: boolean;
}

let {
  response,
  kind = $bindable<SearchDocKind | undefined>(undefined),
  era = $bindable<SearchEraId>("all"),
  loading = false,
}: Props = $props();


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

<div class="facets">
  <div class="tabs" role="group" aria-label="Filter results by category">
    <button type="button" aria-pressed={kind === undefined} onclick={() => (kind = undefined)}>
      All <span class="n tabular">{allFacetsTotal.toLocaleString()}</span>
    </button>
    {#each populatedKinds as itemKind (itemKind)}
      <button
        type="button"
        aria-pressed={kind === itemKind}
        onclick={() => (kind = kind === itemKind ? undefined : itemKind)}
      >
        {SEARCH_KIND_LABELS[itemKind]} <span class="n tabular">{(response?.facets[itemKind] ?? 0).toLocaleString()}</span>
      </button>
    {/each}
  </div>
  <label class="era">
    <span class="visually-hidden">Time</span>
    <select bind:value={era} aria-busy={loading}>
      {#each SEARCH_ERAS as itemEra (itemEra.id)}
        <option value={itemEra.id}>{itemEra.id === "all" ? "Any time" : itemEra.shortLabel}</option>
      {/each}
    </select>
  </label>
</div>

<style>
  .facets {
    display: flex;
    align-items: flex-end;
    gap: 12px;
  }
  .tabs {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: 18px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tabs::-webkit-scrollbar {
    display: none;
  }
  .tabs button {
    flex: none;
    min-height: 36px;
    padding: 0;
    border: 0;
    border-bottom: 2px solid transparent;
    background: none;
    color: var(--muted);
    font-size: var(--fs-data);
    font-weight: 500;
    white-space: nowrap;
  }
  .tabs button:hover {
    color: var(--ink);
  }
  .tabs button[aria-pressed="true"] {
    color: var(--ink);
    border-bottom-color: var(--lapis);
  }
  .n {
    margin-left: 2px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .era select {
    height: 32px;
    margin-bottom: 4px;
    padding: 0 8px;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    border-radius: 0;
    background: transparent;
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  /* iOS Safari zooms the whole page into any field set under 16px; on phones, set it at 16. */
  @media (max-width: 860px) {
    .era select {
      height: 44px;
      font-size: var(--fs-data);
    }
  }
</style>
