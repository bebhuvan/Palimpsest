<script lang="ts">
import type { Snippet } from "svelte";

/** One part of the column beside the map, under its own small heading. */
const { name, note, children }: { name: string; note?: string | undefined; children: Snippet } = $props();
</script>

<section>
  <h3>{name}</h3>
  {#if note}<p>{note}</p>{/if}
  {@render children()}
</section>

<style>
  section {
    margin-top: 38px;
  }
  h3 {
    margin: 0 0 14px;
    font: var(--type-heading);
    letter-spacing: -0.01em;
  }
  p {
    margin: -6px 0 14px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
</style>
