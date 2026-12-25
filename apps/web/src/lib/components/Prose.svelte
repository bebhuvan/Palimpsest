<script lang="ts">
import type { Snippet } from "svelte";

/** Running text at the page's reading size, a comfortable line wide. */
const { children }: { children: Snippet } = $props();
</script>

<div class="prose">{@render children()}</div>

<style>
  .prose > :global(p) {
    max-width: 36em;
    margin: 0;
    font-family: var(--serif);
    font-size: calc(var(--fs-page) * var(--aa));
    line-height: 1.62;
    text-wrap: pretty;
  }
  .prose > :global(p + p) {
    margin-top: 1.15em;
  }
</style>
