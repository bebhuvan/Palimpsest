<script lang="ts">
import { formatModelDisplayName } from "@palimpsest/schema";
import { countWord } from "#lib/dossier-view.ts";
import Icon from "./Icon.svelte";

interface SecondaryAttribution {
  label: string;
  model: string;
  promptVersion?: string | undefined;
}

interface Props {
  /** True when a language model drafted the passage from the cited evidence. */
  drafted: boolean;
  sources: number;
  href: string;
  model?: string | undefined;
  promptVersion?: string | undefined;
  secondary?: SecondaryAttribution | undefined;
  extras?: readonly SecondaryAttribution[] | undefined;
}

const { drafted, sources, href, model, promptVersion, secondary, extras = [] }: Props = $props();
const count = $derived(countWord(sources));
const noun = $derived(sources === 1 ? "source" : "sources");
const actor = $derived.by(() => {
  if (!model) return "a language model";
  const name = formatModelDisplayName(model);
  return promptVersion ? `${name} (${promptVersion})` : name;
});
const secondaryText = $derived.by(() => {
  const list = [...(secondary ? [secondary] : []), ...extras];
  if (list.length === 0) return "";
  return list
    .map((item) => {
      const name = formatModelDisplayName(item.model);
      const ver = item.promptVersion ? ` (${item.promptVersion})` : "";
      return ` · ${item.label} by ${name}${ver}`;
    })
    .join("");
});
</script>

<p class="seal">
  <span class="gz-medal"><Icon name="quill" size={16} /></span>
  <span class="text">
    <em>
      {#if drafted}
        Drafted by {actor} from {count} cited {noun}{secondaryText}, and checked that every citation points to {sources === 1 ? "it" : "one of them"}.
      {:else}
        Written from {count} cited {noun}.
      {/if}
    </em>
    <a {href} class="text-link">See the evidence</a>
    {#if drafted}<a href="/ai" class="text-link">How AI is used</a>{/if}
  </span>
</p>

<style>
  .seal {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 0;
  }
  .gz-medal {
    --medal-size: 24px;
    color: var(--muted);
  }
  .text {
    max-width: 36em;
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  em {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--ink-2);
  }
  a {
    margin-right: 14px;
    white-space: nowrap;
  }
</style>
