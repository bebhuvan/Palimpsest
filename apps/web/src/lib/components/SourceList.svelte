<script lang="ts">
import type { SourceCitation } from "@palimpsest/schema";

interface Props {
  sources: readonly Pick<SourceCitation, "id" | "title" | "url" | "license">[];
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
    margin: 18px 0 0;
    padding-left: 26px;
    display: grid;
    gap: 12px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink);
    font-variant-numeric: oldstyle-nums;
  }
  .sources ::marker {
    color: var(--rubric-ink);
    font-size: var(--fs-small);
  }
  a {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
    transition:
      color 180ms ease,
      text-decoration-color 180ms ease;
  }
  a:hover {
    color: var(--rubric-ink);
    text-decoration-color: currentColor;
  }
  .licence {
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
</style>
