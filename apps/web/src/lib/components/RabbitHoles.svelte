<script lang="ts">
import type { PolityRabbitHole } from "@palimpsest/schema";
import { peekOnClick } from "#lib/peek.ts";

/** Where a passage can be followed further, here or on Wikipedia. */
interface Props {
  holes: readonly PolityRabbitHole[] | undefined;
  onPeekEntity: (slug: string) => void;
}

const { holes = [], onPeekEntity }: Props = $props();
</script>

{#if holes.length > 0}
  <ul>
    {#each holes as h (h.label)}
      {@const slug = h.entitySlug}
      <li>
        {#if slug}<a href={`/entity/${slug}`} onclick={peekOnClick(slug, onPeekEntity)}>{h.label}</a>
        {:else}<a href={h.url} target="_blank" rel="noopener noreferrer">{h.label}</a>{/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 20px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.6;
  }
  a {
    color: var(--muted);
    text-decoration: underline 1px var(--underline);
    text-underline-offset: 4px;
  }
  a:hover {
    color: var(--ink);
    text-decoration-color: currentColor;
  }
</style>
