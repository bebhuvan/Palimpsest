<script lang="ts">
import type { SourceCitation } from "@atlas/schema";

interface Props {
  sources: readonly SourceCitation[];
}

const { sources }: Props = $props();
</script>

<ol class="sources">
  {#each sources as src (src.id)}
    <li>
      {#if src.url}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>{:else}{src.title}{/if}.
      <span class="licence">{src.license}.</span>
    </li>
  {/each}
</ol>

<style>
  .sources {
    margin: 16px 0 0;
    padding-left: 22px;
    display: grid;
    gap: 10px;
    font-size: 14.5px;
    line-height: 1.55;
  }
  a {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
  }
  .licence {
    color: var(--muted);
  }
</style>
