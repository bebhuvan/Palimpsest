<script lang="ts">
  import type { Chapter } from "@palimpsest/contracts";
  import Paragraph from "./Paragraph.svelte";

  let { figure }: { figure: Chapter["figures"][number] } = $props();
</script>

<figure>
  {#if figure.image}
    <img
      src={figure.image.thumbUrl}
      alt={figure.image.alt}
      width={figure.image.width}
      height={figure.image.height}
      loading="lazy"
    />
    <figcaption>
      <Paragraph paragraph={figure.caption} />
      <span class="muted">{figure.image.author} — {figure.image.licenceName}</span>
    </figcaption>
  {:else}
    <figcaption><Paragraph paragraph={figure.caption} /></figcaption>
  {/if}
</figure>
