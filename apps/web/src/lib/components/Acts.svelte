<script lang="ts">
import type { Snippet } from "svelte";

/** A row of things that can be done here, set as plain underlined words. */
const { children }: { children: Snippet } = $props();
</script>

<div>{@render children()}</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
  }
  div :global(.act) {
    min-height: var(--touch);
    font-size: var(--fs-ui);
    text-decoration-color: var(--underline);
  }
  div :global(.act:hover) {
    text-decoration-color: currentColor;
  }
</style>
