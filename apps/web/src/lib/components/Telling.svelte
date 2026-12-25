<script lang="ts" generics="T">
import type { Snippet } from "svelte";

/**
 * A list where each row sets a claim beside its telling. The claim takes three of the nine columns,
 * so the telling starts on the page's own seventh column.
 */
interface Props {
  items: readonly T[];
  claim: Snippet<[T, number]>;
  telling: Snippet<[T, number]>;
  /** A hairline over the first row too, where a name stands above the list. */
  ruled?: boolean;
}

const { items, claim, telling, ruled = false }: Props = $props();
</script>

<ol class:ruled>
  {#each items as item, i (i)}
    <li>
      <div class="claim">{@render claim(item, i)}</div>
      <div class="told">{@render telling(item, i)}</div>
    </li>
  {/each}
</ol>

<style>
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: calc((100% - 8 * var(--gap)) / 3 + 2 * var(--gap)) minmax(0, 1fr);
    column-gap: var(--gap);
    padding: 24px 0 30px;
    border-top: 1px solid var(--line);
  }
  ol:not(.ruled) li:first-child {
    padding-top: 0;
    border-top: 0;
  }
  .claim :global(h4) {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
    text-wrap: balance;
  }
  .claim :global(small) {
    display: block;
    margin-top: 8px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  .told :global(p) {
    max-width: 36em;
    margin: 0;
    font-family: var(--serif);
    font-size: calc(var(--fs-text) * var(--aa));
    line-height: 1.55;
    text-wrap: pretty;
  }
  .told :global(p + p) {
    margin-top: 0.8em;
  }
  .claim :global(.turn) {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-size: var(--fs-turn);
    font-weight: 300;
    line-height: 0.9;
    letter-spacing: -0.035em;
  }
  .told :global(summary) {
    width: max-content;
    padding: 12px 0;
    list-style: none;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    cursor: pointer;
    text-decoration: underline 1px var(--underline);
    text-underline-offset: 6px;
  }
  .told :global(summary::-webkit-details-marker) {
    display: none;
  }
  .told :global(summary:hover) {
    text-decoration-color: currentColor;
  }
  @media (max-width: 860px) {
    li {
      display: block;
    }
    .told {
      margin-top: 12px;
    }
  }
</style>
