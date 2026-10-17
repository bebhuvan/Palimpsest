<script lang="ts">
  import type { Paragraph as ParagraphText } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { paragraphSegments, RECORDS_ON_PAGE, recordHref, splitParagraph } from "./prose";

  let { paragraph }: { paragraph: ParagraphText } = $props();

  // Model text is interpolated, never parsed as markup: doors are the only links (I7). A long
  // paragraph is set as several <p> elements split at sentence boundaries; presentation only,
  // so the values and their order stay untouched.
  const parts = $derived(splitParagraph(paragraphSegments(paragraph)));
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
</script>

{#each parts as segments}<p>{#each segments as segment}{#if segment.kind === "door" && recordHref(segment.record, onPage)}<a class="door" href={recordHref(segment.record, onPage)}>{segment.value}</a>{:else}{segment.value}{/if}{/each}</p>{/each}
