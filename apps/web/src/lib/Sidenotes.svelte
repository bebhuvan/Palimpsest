<script lang="ts">
  import { getContext } from "svelte";
  import Glyph from "./Glyph.svelte";
  import { RECORDS_ON_PAGE, recordHref } from "./prose";
  import { REGION_LABELS } from "./display";
  import type { Chapter } from "@palimpsest/contracts";
  import Credit from "./Credit.svelte";
  import Paragraph from "./Paragraph.svelte";
  import { datedLine, markOf, type RegisterEntry } from "./records";

  // The margin beside one paragraph: a chapter's plate above its opening paragraph, then who and
  // what the paragraph first names (page-notes decides which).
  let { notes, plate }: { notes: RegisterEntry[]; plate?: Chapter["figures"][number] | undefined } =
    $props();
  const onPage: ReadonlySet<string> = getContext(RECORDS_ON_PAGE) ?? new Set();
  const line = (entry: RegisterEntry) =>
    datedLine(entry) || (entry.region === undefined ? "" : REGION_LABELS[entry.region]);
</script>

{#if notes.length > 0 || plate?.image}
  <aside class="notes side">
    {#if plate?.image}
      <figure class="plate">
        <img
          src={plate.image.thumbUrl}
          alt={plate.image.alt}
          width={plate.image.width}
          height={plate.image.height}
          loading="lazy"
        />
        <figcaption><Paragraph paragraph={plate.caption} /><small><Credit image={plate.image} /></small></figcaption>
      </figure>
    {/if}
    {#each notes as entry}
      {@const href = recordHref(entry.record, onPage)}
      <div class="note" class:noimg={entry.image === undefined}>
        {#if entry.image}
          <img
            class:plate={entry.kind !== "person"}
            src={entry.image.thumbUrl}
            alt=""
            loading="lazy"
            width="40"
            height="40"
          />
        {/if}
        <div>
          <b><Glyph mark={markOf(entry.kind)} />{#if href}<a class="door" {href}>{entry.heading}</a>{:else}{entry.heading}{/if}</b>
          <span>{line(entry)}</span>
        </div>
      </div>
    {/each}
  </aside>
{:else}
  <aside class="side"></aside>
{/if}
