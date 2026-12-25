<script lang="ts">
import type { Snippet } from "svelte";

/** A list set three across, and one under another on a phone. */
const { children }: { children: Snippet } = $props();
</script>

<ul>{@render children()}</ul>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 36px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  @media (max-width: 860px) {
    ul {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }
  }
</style>
