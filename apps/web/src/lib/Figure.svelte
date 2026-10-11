<script lang="ts">
  import type { Chapter } from "@palimpsest/contracts";
  import Credit from "./Credit.svelte";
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
  {/if}
  <figcaption>
    <Paragraph paragraph={figure.caption} />
    {#if figure.image}<Credit image={figure.image} />{/if}
  </figcaption>
</figure>
