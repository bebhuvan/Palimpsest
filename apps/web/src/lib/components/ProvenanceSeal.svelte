<script lang="ts">
import { countWord } from "#lib/dossier-view.ts";
import Icon from "./Icon.svelte";

interface Props {
  /** True when a language model drafted the passage from the cited evidence. */
  drafted: boolean;
  sources: number;
  href: string;
}

const { drafted, sources, href }: Props = $props();
const count = $derived(countWord(sources));
</script>

<p class="seal">
  <span class="gz-medal"><Icon name="quill" size={16} /></span>
  <span class="text">
    <em>
      {#if drafted}Drafted by a language model from {count} cited sources, and checked that every citation points to one of them.{:else}Written from {count} cited sources.{/if}
    </em>
    <a {href} class="text-link">See the evidence</a>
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
    --medal-size: 24px;
    color: var(--rubric);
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
    font-weight: 400;
    color: var(--ink-2);
  }
  a {
    margin-left: 6px;
    white-space: nowrap;
  }
</style>
