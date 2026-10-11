<script lang="ts">
  import type { Block as BlockData, Chapter } from "@palimpsest/contracts";
  import Block from "./Block.svelte";
  import { formatHistoricalDate as formatDate } from "@palimpsest/contracts";
  import { DIMENSION_LABELS } from "./display";
  import RecordLink from "./RecordLink.svelte";
  import Figure from "./Figure.svelte";
  import Paragraph from "./Paragraph.svelte";

  let {
    chapter,
    blocks,
  }: { chapter: Chapter; blocks: Map<string, { heading: string; block: BlockData }> } = $props();
  const featured = $derived(
    (chapter.featured ?? []).flatMap((record) => {
      const found = blocks.get(record);
      return found === undefined ? [] : [found];
    }),
  );
</script>

<section aria-label={chapter.title}>
  <p class="kicker">{DIMENSION_LABELS[chapter.dimension]}</p>
  <h2>{chapter.title}</h2>
  {#each chapter.paragraphs as paragraph, index}
    <Paragraph {paragraph} />
    <!-- Featured blocks sit after the chapter's opening paragraph, beside the prose they illustrate. -->
    {#if index === 0}
      <!-- Pictures come straight after the opening, before the blocks, so the chapter reads
           prose, figures, prose rather than a wall of text and tables. -->
      {#if chapter.figures.length > 0}
        <ul class="figures">
          {#each chapter.figures as figure}<li><Figure {figure} /></li>{/each}
        </ul>
      {/if}
      {#each featured as entry}<Block block={entry.block} heading={entry.heading} />{/each}
    {/if}
  {/each}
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
          <RecordLink record={edge.from} text={edge.from} /> →
          <RecordLink record={edge.to} text={edge.to} />
        </li>
      {/each}
    </ul>
  {/if}
</section>
