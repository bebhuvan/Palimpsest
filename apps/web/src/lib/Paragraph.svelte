<script lang="ts">
  import type { Paragraph as ParagraphText } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { DOORS, type Doors, NO_DOORS, paragraphSegments, splitParagraph } from "./prose";

  let { paragraph }: { paragraph: ParagraphText } = $props();

  // Model text is interpolated, never parsed as markup: doors are the only links (I7). A long
  // paragraph is set as several <p> elements split at sentence boundaries; presentation only,
  // so the values and their order stay untouched.
  const parts = $derived(splitParagraph(paragraphSegments(paragraph)));
  const doors: Doors = getContext(DOORS) ?? NO_DOORS;
</script>

{#each parts as segments}<p>{#each segments as segment}{#if segment.kind === "door" && doors.href(segment.record)}<a class="door" href={doors.href(segment.record)}>{segment.value}</a>{:else}{segment.value}{/if}{/each}</p>{/each}
