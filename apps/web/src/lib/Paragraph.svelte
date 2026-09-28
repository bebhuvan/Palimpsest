<script lang="ts">
  import type { Paragraph as ParagraphText } from "@palimpsest/contracts";
  import { paragraphSegments, recordHref } from "./prose";

  let { paragraph }: { paragraph: ParagraphText } = $props();

  // Model text is interpolated, never parsed as markup: doors are the only links (I7).
  const segments = $derived(paragraphSegments(paragraph));
</script>

<p>{#each segments as segment}{#if segment.kind === "door"}<a href={recordHref(segment.record)}>{segment.value}</a>{:else}{segment.value}{/if}{/each}</p>
