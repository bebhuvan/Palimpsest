<script lang="ts">
import type { Snippet } from "svelte";

/** A chapter on the page's twelve columns: its name in the first three, its parts in the other nine. */
const { id, name, children }: { id: string; name: string; children: Snippet } = $props();
</script>

<section {id} class="chapter" aria-labelledby={`${id}-name`}>
  <h2 id={`${id}-name`}>{name}</h2>
  <div class="parts">{@render children()}</div>
</section>

<style>
  .chapter {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: clamp(88px, 9vw, 144px) var(--page-x) 0;
    padding-top: 26px;
    border-top: 1px solid var(--ink);
    scroll-margin-top: 0;
  }
  h2 {
    position: sticky;
    top: 26px;
    grid-column: 1 / 4;
    align-self: start;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-chapter);
    font-weight: 360;
    line-height: 1.08;
    letter-spacing: -0.024em;
    text-wrap: balance;
  }
  .parts {
    grid-column: 4 / 13;
    min-width: 0;
  }
  @media (max-width: 860px) {
    .chapter {
      display: block;
      margin-top: 72px;
      padding-top: 20px;
    }
    h2 {
      position: static;
      margin-bottom: 26px;
      font-size: var(--fs-title);
    }
  }
</style>
