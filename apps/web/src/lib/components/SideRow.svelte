<script lang="ts">
import type { Snippet } from "svelte";

/** A thing to open from the column beside the map: what it looks like, its name, and a line about it. */
interface Props {
  title: string;
  note: string;
  href: string;
  onOpen: () => void;
  look?: Snippet | undefined;
  below?: Snippet | undefined;
}

const { title, note, href, onOpen, look, below }: Props = $props();

function open(ev: MouseEvent) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onOpen();
}
</script>

<li>
  <a {href} onclick={open} class:plain={!look}>
    {#if look}<span class="look">{@render look()}</span>{/if}
    <span><b>{title}</b><small>{note}</small>{@render below?.()}</span>
  </a>
</li>

<style>
  li + :global(li) {
    margin-top: 16px;
  }
  a {
    display: grid;
    grid-template-columns: 84px minmax(0, 1fr);
    gap: 16px;
    align-items: center;
    color: inherit;
    text-decoration: none;
  }
  .plain {
    grid-template-columns: minmax(0, 1fr);
  }
  .look {
    display: block;
    width: 84px;
    height: 66px;
  }
  b,
  small {
    display: block;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 420;
    line-height: 1.24;
    letter-spacing: -0.008em;
    text-wrap: balance;
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  small {
    margin-top: 2px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
</style>
