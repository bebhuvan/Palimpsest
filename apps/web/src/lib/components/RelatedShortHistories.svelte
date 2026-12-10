<script lang="ts">
import { formatYear, type ShortHistorySummary } from "@palimpsest/schema";

interface Props {
  stories: readonly ShortHistorySummary[];
}

const { stories }: Props = $props();
</script>

{#if stories.length > 0}
  <section class="related-stories" aria-label="Related short histories">
    <div class="inner">
      <p class="gz-label">Short histories</p>
      <ol>
        {#each stories as story (story.slug)}
          <li>
            <a href={`/story/${story.slug}`}>
              <span class="meta tabular">
                {formatYear(story.year)} · {story.kicker} · {story.readingMinutes} min
              </span>
              <span class="title">{story.title}</span>
              <span class="dek">{story.dek}</span>
            </a>
          </li>
        {/each}
      </ol>
    </div>
  </section>
{/if}

<style>
  .related-stories {
    background: var(--paper-2);
    border-top: 1px solid var(--line-strong);
    padding: var(--s-8) var(--page-x);
  }
  .inner {
    max-width: 960px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 200px minmax(0, 1fr);
    gap: var(--s-4) var(--s-7);
    align-items: baseline;
  }
  .inner .gz-label {
    margin: 0;
    color: var(--rubric-ink);
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    padding: var(--s-4) 0;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    padding-top: 0;
    border-top: 0;
  }
  a {
    display: flex;
    flex-direction: column;
    gap: 4px;
    text-decoration: none;
    color: var(--ink);
  }
  a:hover .title {
    color: var(--rubric-ink);
  }
  .meta {
    font-family: var(--sans);
    font-size: var(--fs-label);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .title {
    font: var(--type-heading);
    line-height: 1.25;
  }
  .dek {
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--reading);
    max-width: 38em;
  }
  @media (max-width: 720px) {
    .inner {
      grid-template-columns: 1fr;
    }
  }
</style>
