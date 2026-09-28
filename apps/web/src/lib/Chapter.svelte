<script lang="ts">
  import type { Chapter } from "@palimpsest/contracts";
  import { formatHistoricalDate as formatDate } from "@palimpsest/contracts";
  import { DIMENSION_LABELS } from "./display";
  import Figure from "./Figure.svelte";
  import Paragraph from "./Paragraph.svelte";

  let { chapter }: { chapter: Chapter } = $props();
</script>

<section aria-label={chapter.title}>
  <p class="kicker">{DIMENSION_LABELS[chapter.dimension]}</p>
  <h2>{chapter.title}</h2>
  {#each chapter.paragraphs as paragraph}<Paragraph {paragraph} />{/each}
  {#if chapter.figures.length > 0}
    <ul class="figures">
      {#each chapter.figures as figure}<li><Figure {figure} /></li>{/each}
    </ul>
  {/if}
  {#if chapter.timeline}
    <ol class="timeline">
      {#each chapter.timeline as entry}
        <li><time>{formatDate(entry.date)}</time> — <Paragraph paragraph={entry.text} /></li>
      {/each}
    </ol>
  {/if}
  {#if chapter.tree}
    <ul class="tree">
      {#each chapter.tree.edges as edge}
        <li>
          <a href={`/record/${edge.from}`}>{edge.from}</a> →
          <a href={`/record/${edge.to}`}>{edge.to}</a>
        </li>
      {/each}
    </ul>
  {/if}
</section>
