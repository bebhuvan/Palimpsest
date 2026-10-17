<script lang="ts">
  import type { Chapter } from "@palimpsest/contracts";
  import BattleSpecimen from "./BattleSpecimen.svelte";
  import Block from "./Block.svelte";
  import Credit from "./Credit.svelte";
  import { DIMENSION_LABELS } from "./display";
  import Paragraph from "./Paragraph.svelte";
  import { paragraphKey, pullQuotes } from "./page-notes";
  import ProseRow from "./ProseRow.svelte";
  import { datedLine, type RegisterEntry } from "./records";
  import Sequence from "./Sequence.svelte";
  import { bestParagraph } from "./specimen";
  import WorkSpecimen from "./WorkSpecimen.svelte";

  let {
    chapter,
    index,
    register,
    notes,
    sequence,
  }: {
    chapter: Chapter;
    index: number;
    register: ReadonlyMap<string, RegisterEntry>;
    notes: ReadonlyMap<string, RegisterEntry[]>;
    sequence: RegisterEntry[];
  } = $props();

  const featuredIds = $derived(new Set(chapter.featured ?? []));
  const doored = $derived(
    new Set(chapter.paragraphs.flatMap((paragraph) => paragraph.doors.map((door) => door.record))),
  );
  // The plate is the chapter's first picture of a thing rather than a person (a portrait belongs
  // beside the paragraph that names its sitter); people the prose never names form the strip.
  const plate = $derived(
    chapter.figures.find(
      (figure) =>
        figure.image !== undefined &&
        register.get(figure.record)?.kind !== "person" &&
        !featuredIds.has(figure.record),
    ),
  );
  const strip = $derived(
    chapter.figures.filter(
      (figure) =>
        figure !== plate &&
        figure.image !== undefined &&
        !doored.has(figure.record) &&
        !featuredIds.has(figure.record),
    ),
  );
  // A featured specimen sits after the paragraph that tells it (bestParagraph decides).
  const specimensAfter = $derived.by(() => {
    const placed = new Map<number, RegisterEntry[]>();
    for (const record of chapter.featured ?? []) {
      const entry = register.get(record);
      if (entry?.block === undefined) continue;
      const at = bestParagraph(entry, chapter.paragraphs);
      placed.set(at, [...(placed.get(at) ?? []), entry]);
    }
    return placed;
  });
  const stripAfter = $derived(chapter.paragraphs.length > 1 ? 1 : 0);
  const notesAt = (paragraphIndex: number) => notes.get(paragraphKey(chapter.dimension, paragraphIndex)) ?? [];
  const quotes = $derived(
    pullQuotes(
      chapter.paragraphs.map((paragraph) => paragraph.text),
      new Set([
        ...specimensAfter.keys(),
        ...(sequence.length > 0 ? [0] : []),
        ...(strip.length > 0 ? [stripAfter] : []),
      ]),
      (paragraphIndex) => notesAt(paragraphIndex).length === 0 && !(paragraphIndex === 0 && plate),
    ),
  );
</script>

<section class="section chapter" id={`ch-${index + 1}`}>
  <div class="grid section-head ch-head">
    <div class="rail">Chapter {index + 1}<b>{DIMENSION_LABELS[chapter.dimension]}</b></div>
    <h2 class="main">{chapter.title}</h2>
    <div class="side"></div>
  </div>
  {#each chapter.paragraphs as paragraph, paragraphIndex}
    <ProseRow
      {paragraph}
      notes={notesAt(paragraphIndex)}
      quote={quotes.get(paragraphIndex)}
      plate={paragraphIndex === 0 ? plate : undefined}
    />
    {#each specimensAfter.get(paragraphIndex) ?? [] as entry}
      <div class="grid">
        {#if entry.block?.kind === "battle"}
          <BattleSpecimen {entry} />
        {:else if entry.block?.kind === "work"}
          <WorkSpecimen {entry} />
        {:else if entry.block}
          <div class="wide"><Block block={entry.block} heading={entry.heading} /></div>
        {/if}
      </div>
    {/each}
    {#if paragraphIndex === 0 && sequence.length > 0}<Sequence entries={sequence} />{/if}
    {#if paragraphIndex === stripAfter && strip.length > 0}
      <div class="grid">
        <div class="strip wide">
          <p class="label strip-label">In this chapter</p>
          {#each strip as figure}
            {#if figure.image}
              {@const entry = register.get(figure.record)}
              <figure>
                <img
                  class:person={entry?.kind === "person"}
                  src={figure.image.thumbUrl}
                  alt={figure.image.alt}
                  loading="lazy"
                />
                <figcaption>
                  <Paragraph paragraph={figure.caption} />
                  <small>{entry === undefined ? "" : datedLine(entry)}</small>
                  <small><Credit image={figure.image} /></small>
                </figcaption>
              </figure>
            {/if}
          {/each}
        </div>
      </div>
    {/if}
  {/each}
</section>
