<script lang="ts">
import type { SourceCitation } from "@atlas/schema";

interface Props {
  sources: SourceCitation[];
}

const { sources }: Props = $props();
</script>

<footer class="provenance-footer">
  <div class="section-label">Evidence & Citations</div>
  <ul class="source-list">
    {#each sources as src (src.id)}
      <li>
        <strong>[{src.source}]</strong> {src.title} — <em>{src.license}</em>
        {#if src.url}
          <a href={src.url} target="_blank" rel="noreferrer">source ↗</a>
        {/if}
      </li>
    {/each}
  </ul>
</footer>

<style>
  .provenance-footer {
    border-top: 1px solid var(--border);
    padding-top: 14px;
  }
  .section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
    margin-bottom: 8px;
  }
  .source-list {
    margin: 0;
    padding-left: 16px;
    font-size: 12px;
    color: var(--ink-muted);
  }
  .source-list li + li {
    margin-top: 4px;
  }
</style>
