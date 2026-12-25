<script lang="ts">
import type { MapLens, Year } from "@palimpsest/schema";
import { yearLabel } from "#lib/time-bar.ts";
import LensIcon from "./LensIcon.svelte";

/** Dated things in the order they came, each with the mark of the kind of thing it was. */
interface Item {
  lens: MapLens;
  year: Year;
  name: string;
}
const { items, onChoose }: { items: readonly Item[]; onChoose: (item: Item) => void } = $props();
</script>

<ol>
  {#each items as item, i (i)}
    <li>
      <span class="mark"><LensIcon lens={item.lens} /></span>
      <button type="button" onclick={() => onChoose(item)}><small>{yearLabel(item.year)}</small><b>{item.name}</b></button>
    </li>
  {/each}
</ol>

<style>
  ol {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  ol::before {
    content: "";
    position: absolute;
    inset: 6px auto 14px 10.5px;
    width: 1px;
    background: var(--line);
  }
  li {
    position: relative;
    padding: 0 0 18px 42px;
  }
  .mark {
    position: absolute;
    left: 0;
    top: 0;
    padding: 3px 0;
    background: var(--paper);
  }
  button {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  small,
  b {
    display: block;
  }
  small {
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 420;
    line-height: 1.24;
    letter-spacing: -0.008em;
  }
  button:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
</style>
