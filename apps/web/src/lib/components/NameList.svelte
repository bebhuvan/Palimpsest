<script lang="ts" module>
/** Someone or something named, with a line on when and where and a line on why. */
export interface Named {
  name: string;
  href: string | null;
  /** Set where a plain click should open a card in place of the page. */
  peek?: string | undefined;
  note: string;
  text?: string;
}
</script>

<script lang="ts">
import { peekOnClick } from "#lib/peek.ts";
import Threes from "./Threes.svelte";

interface Props {
  items: readonly Named[];
  onPeek: (slug: string) => void;
}

const { items, onPeek }: Props = $props();
</script>

<Threes>
  {#each items as item, i (i)}
    {@const peek = item.peek}
    <li>
      <b>{#if item.href}<a href={item.href} onclick={peek ? peekOnClick(peek, onPeek) : undefined}>{item.name}</a>{:else}{item.name}{/if}</b>
      <small>{item.note}</small>
      {#if item.text}<p>{item.text}</p>{/if}
    </li>
  {/each}
</Threes>

<style>
  a {
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  b {
    display: block;
    font-family: var(--serif);
    font-size: var(--fs-lead);
    font-weight: 420;
    line-height: 1.22;
    letter-spacing: -0.008em;
  }
  small {
    display: block;
    margin-top: 4px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  p {
    margin: 8px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
  }
</style>
