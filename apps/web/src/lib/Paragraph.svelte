<script lang="ts">
  import type { Paragraph as ParagraphText } from "@palimpsest/contracts";
  import { getContext } from "svelte";
  import { paragraphSegments, RECORDS_ON_PAGE, recordHref } from "./prose";

  let { paragraph }: { paragraph: ParagraphText } = $props();

  // Model text is interpolated, never parsed as markup: doors are the only links (I7).
  const segments = $derived(paragraphSegments(paragraph));
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
</script>

<p>{#each segments as segment}{#if segment.kind === "door" && recordHref(segment.record, onPage)}<a class="door" href={recordHref(segment.record, onPage)}>{segment.value}</a>{:else}{segment.value}{/if}{/each}</p>
