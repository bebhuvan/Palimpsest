<script lang="ts">
import type { Snippet } from "svelte";

/** Opens the rest of a list that shows only its beginning. */
interface Props {
  onclick: () => void;
  children: Snippet;
}

const { onclick, children }: Props = $props();
</script>

<button type="button" {onclick}>{@render children()}</button>

<style>
  button {
    min-height: var(--touch);
    margin-top: 12px;
    padding: 0;
    border: 0;
    background: none;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    color: var(--ink);
    text-decoration: underline 1px var(--muted);
    text-underline-offset: 6px;
    cursor: pointer;
  }
  button:hover {
    text-decoration-color: currentColor;
  }
</style>
