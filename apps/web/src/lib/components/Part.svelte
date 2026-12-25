<script lang="ts">
import type { Snippet } from "svelte";

/** One part of a chapter, with a small name over it where it needs one. */
interface Props {
  id?: string;
  name?: string;
  note?: string;
  children: Snippet;
}

const { id, name, note, children }: Props = $props();
</script>

<div {id} class="part">
  {#if name}<h3>{name}</h3>{/if}
  {#if note}<p>{note}</p>{/if}
  {@render children()}
</div>

<style>
  .part {
    scroll-margin-top: 24px;
  }
  /* Every part after the first in its chapter. */
  :global(.part) + .part {
    margin-top: clamp(64px, 6vw, 96px);
  }
  h3 {
    margin: 0 0 18px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.4;
  }
  .part > :global(.fine) {
    max-width: 42em;
    margin: 12px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
  p {
    max-width: 42em;
    margin: -12px 0 22px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
</style>
