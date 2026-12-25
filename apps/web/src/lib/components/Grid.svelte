<script lang="ts">
import type { Snippet } from "svelte";

/** The things in a long list, set side by side: five small ones across, or three large. */
const { across, children }: { across: 3 | 5; children: Snippet } = $props();
</script>

<ol class:large={across === 3}>{@render children()}</ol>

<style>
  ol {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 38px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .large {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 52px;
  }
  ol :global(a) {
    display: block;
    color: inherit;
    text-decoration: none;
  }
  ol :global(a:hover b) {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  @media (max-width: 860px) {
    ol {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 30px 16px;
    }
    .large {
      grid-template-columns: minmax(0, 1fr);
      gap: 34px;
    }
  }
</style>
