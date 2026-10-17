<script lang="ts">
  import type { Chapter, Paragraph as ParagraphText } from "@palimpsest/contracts";
  import Paragraph from "./Paragraph.svelte";
  import type { RegisterEntry } from "./records";
  import Sidenotes from "./Sidenotes.svelte";

  // One reading row: the paragraph in the measure, its notes (or a pull quote) in the margin.
  let {
    paragraph,
    notes = [],
    quote,
    plate,
  }: {
    paragraph: ParagraphText;
    notes?: RegisterEntry[] | undefined;
    quote?: string | undefined;
    plate?: Chapter["figures"][number] | undefined;
  } = $props();
</script>

<div class="row grid">
  <div class="main"><Paragraph {paragraph} /></div>
  {#if quote}
    <aside class="side pull"><blockquote>{quote}</blockquote></aside>
  {:else}
    <Sidenotes {notes} {plate} />
  {/if}
</div>
