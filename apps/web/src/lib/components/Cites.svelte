<script lang="ts">
import type { SourceCitation } from "@palimpsest/schema";
import { citationNumbers } from "#lib/dossier-view.ts";

/** Which of the page's numbered sources a passage rests on. */
const { ids, sources }: { ids: readonly string[]; sources: readonly SourceCitation[] } = $props();

const nums = $derived(citationNumbers(ids, sources));
</script>

{#if nums.length > 0}<sup>{#each nums as n, i (n)}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{i < nums.length - 1 ? ", " : ""}{/each}</sup>{/if}

<style>
  sup {
    margin-left: 3px;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    line-height: 0;
    white-space: nowrap;
  }
  a {
    color: var(--muted);
    text-decoration: none;
  }
  a:hover {
    color: var(--ink);
    text-decoration: underline;
  }
</style>
