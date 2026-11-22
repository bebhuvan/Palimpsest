<script lang="ts">
import Icon from "./Icon.svelte";

interface Props {
  /** True when a language model drafted the passage from the cited evidence. */
  drafted: boolean;
  sources: number;
  href: string;
}

const { drafted, sources, href }: Props = $props();
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const count = $derived(WORDS[sources] ?? String(sources));
</script>

<p class="seal">
  <span class="gz-medal"><Icon name="quill" size={16} /></span>
  <span class="text">
    <em>
      {#if drafted}Drafted by a language model from {count} cited sources, and checked that every citation points to one of them.{:else}Written from {count} cited sources.{/if}
    </em>
    <a {href}>See the evidence <Icon name="arrow" size={14} /></a>
  </span>
</p>

<style>
  .seal {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin: 0;
  }
  .gz-medal {
    --medal-size: 30px;
    color: var(--deep, var(--ink-2));
    border-color: currentColor;
    background: transparent;
  }
  .text {
    max-width: 36em;
    padding-top: 4px;
    font-size: 14px;
    line-height: 1.5;
  }
  em {
    font-family: var(--serif);
    font-size: 15px;
    color: var(--ink-2);
  }
  a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: 4px;
    font-weight: 500;
    white-space: nowrap;
  }
</style>
