<script lang="ts">
import type { SourceCitation } from "@atlas/schema";

interface Props {
  sources: SourceCitation[];
}

const { sources }: Props = $props();
</script>

<footer class="provenance-footer" aria-label="Evidence and citations">
  <div class="footer-head">
    <div class="section-label">Evidence & Citations</div>
    <span class="source-count tabular">{sources.length} verified</span>
  </div>
  <ol class="source-list">
    {#each sources as src, idx (src.id)}
      <li class="source-item">
        <span class="source-num tabular">{String(idx + 1).padStart(2, "0")}</span>
        <div class="source-body">
          <div class="source-top">
            <span class="source-kind">{src.source}</span>
            <span class="source-title">{src.title}</span>
          </div>
          <div class="source-meta">
            <span class="source-license">{src.license}</span>
            {#if src.note}
              <span>{src.note}</span>
            {/if}
            {#if src.url}
              <a href={src.url} target="_blank" rel="noopener noreferrer" class="source-link">
                Verify source ↗
              </a>
            {/if}
          </div>
        </div>
      </li>
    {/each}
  </ol>
</footer>

<style>
  .provenance-footer {
    border-top: 1px solid var(--border);
    padding-top: 18px;
  }
  .footer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
  }
  .section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--ink-muted);
  }
  .source-count {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-muted);
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    padding: 1px 8px;
    border-radius: 999px;
  }
  .source-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .source-item {
    display: grid;
    grid-template-columns: 24px 1fr;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    font-size: 12px;
  }
  .source-num {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--ink-muted);
    padding-top: 2px;
  }
  .source-body {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .source-top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
  }
  .source-kind {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--accent-peoples);
    background: var(--wash-peoples);
    padding: 1px 6px;
    border-radius: 4px;
  }
  .source-title {
    color: var(--ink);
    font-weight: 500;
  }
  .source-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    font-size: 11.5px;
    color: var(--ink-muted);
  }
  .source-license {
    font-style: italic;
  }
  .source-link {
    font-weight: 600;
    color: var(--accent-peoples);
    margin-left: auto;
  }
</style>
