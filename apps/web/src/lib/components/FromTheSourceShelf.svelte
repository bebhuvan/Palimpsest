<script lang="ts">
import {
  formatModelDisplayName,
  formatYear,
  type PrimarySourceNote,
  type SourceCitation,
  type Year,
} from "@palimpsest/schema";
import { citationNumbers, parseNoteYear } from "#lib/dossier-view.ts";
import Icon from "./Icon.svelte";

interface Props {
  notes: readonly PrimarySourceNote[];
  focalYear: Year;
  sources?: readonly SourceCitation[] | undefined;
  sourcesHref?: string | undefined;
  compact?: boolean | undefined;
}

const { notes, focalYear, sources = [], sourcesHref, compact = false }: Props = $props();
</script>

{#if notes.length > 0}
  <section class="source-shelf" class:compact aria-label="From the primary sources">
    <h3 class="gz-label shelf-heading">From the source</h3>
    <ol class="shelf-list">
      {#each notes as note (note.id)}
        {@const cultureYear = parseNoteYear(note.yearLabel, focalYear)}
        {@const citeNums = sources.length > 0 ? citationNumbers([note.citationId], sources) : []}
        {@const citeNum = citeNums[0]}
        {@const sourceTitle = citeNum ? sources[citeNum - 1]?.title : undefined}
        <li class="shelf-entry">
          <header class="entry-head">
            <strong class="entry-work">{note.workTitle}</strong>
            <span class="entry-by">{note.author} · <span class="tabular">{note.yearLabel}</span></span>
          </header>

          <blockquote class="entry-quote">
            <p>“{note.passage}”</p>
          </blockquote>

          <p class="entry-insight">{note.insight}</p>

          {#if note.modelMeta}
            <p class="entry-model">
              <Icon name="quill" size={13} />
              <span>Model-drafted synthesis · {formatModelDisplayName(note.modelMeta.model)}</span>
            </p>
          {/if}

          <footer class="entry-links">
            <a href={`/culture?year=${cultureYear}`} class="text-link">
              Explore {formatYear(cultureYear)} culture ↗
            </a>
            <a href={note.sourceUrl} target="_blank" rel="noopener noreferrer" class="text-link">
              Primary text ↗
            </a>
            {#if sourcesHref}
              <a href={sourcesHref} class="text-link cite-anchor tabular" title={sourceTitle}>
                {citeNum ? `Source [${citeNum}]` : "Cited source"}
              </a>
            {/if}
          </footer>
        </li>
      {/each}
    </ol>
  </section>
{/if}

<style>
  .source-shelf {
    margin-top: 18px;
  }
  .source-shelf.compact {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .shelf-heading {
    margin: 0 0 12px;
    color: var(--rubric-ink);
  }
  .shelf-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 18px;
  }
  .source-shelf.compact .shelf-list {
    gap: 14px;
  }
  .shelf-entry {
    padding-bottom: 18px;
    border-bottom: 1px solid var(--line);
    display: grid;
    gap: 8px;
  }
  .shelf-entry:last-child {
    padding-bottom: 0;
    border-bottom: none;
  }
  .source-shelf.compact .shelf-entry {
    padding-bottom: 14px;
    gap: 6px;
  }
  .source-shelf.compact .shelf-entry:last-child {
    padding-bottom: 0;
  }
  .entry-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
  }
  .entry-work {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    line-height: 1.3;
    color: var(--ink);
  }
  .source-shelf.compact .entry-work {
    font-size: var(--fs-small);
  }
  .entry-by {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .source-shelf.compact .entry-by {
    font-size: var(--fs-data);
  }
  .entry-quote {
    margin: 2px 0;
    padding: 4px 0 4px 14px;
    border-left: 2px solid var(--rubric);
  }
  .entry-quote p {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.58;
    color: var(--reading, var(--ink));
  }
  .source-shelf.compact .entry-quote {
    padding-left: 12px;
  }
  .source-shelf.compact .entry-quote p {
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .entry-insight {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--ink-2);
  }
  .source-shelf.compact .entry-insight {
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .entry-model {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .entry-links {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 16px;
    font-size: var(--fs-data);
  }
  .cite-anchor {
    color: var(--muted);
  }
</style>
