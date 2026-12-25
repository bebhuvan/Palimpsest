<script lang="ts">
/**
 * Many names run on, the first of them shown and the rest one press away. All are in the page from
 * the start, so that a search engine can follow them.
 */
interface Props {
  items: readonly { name: string; href: string; note: string }[];
  /** "in Africa": finishes "All 214". */
  all: string;
  /** Show everything: the list has been narrowed. */
  whole?: boolean;
}

const { items, all, whole = false }: Props = $props();
const FIRST = 24;
let asked = $state(false);
const open = $derived(whole || asked || items.length <= FIRST + 10);
</script>

{#if items.length > 0}
  <p class="run">
    {#each items as item, i (item.href)}<a href={item.href} hidden={!open && i >= FIRST}>{item.name}<sup>{item.note}</sup></a>{" "}{/each}
  </p>
{/if}
{#if !open}<button type="button" onclick={() => (asked = true)}>All {items.length} {all}</button>{/if}

<style>
  .run {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-next);
    font-weight: 380;
    line-height: 1.42;
    letter-spacing: -0.014em;
  }
  a {
    margin-right: 0.28em;
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  sup {
    position: relative;
    top: -0.85em;
    margin-left: 0.3em;
    font-family: var(--sans);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0;
    vertical-align: baseline;
    white-space: nowrap;
    color: var(--muted);
  }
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
