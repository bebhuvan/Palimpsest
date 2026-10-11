<script lang="ts">
  import type { CommonsImage } from "@palimpsest/contracts";

  // Hotlinked Commons images name their author and licence, as their licences require.
  let { image }: { image: CommonsImage } = $props();
  const page = $derived(
    `https://commons.wikimedia.org/wiki/${encodeURIComponent(image.file.replaceAll(" ", "_"))}`,
  );
</script>

<span class="credit">
  <a href={page}>{image.author}</a>,
  {#if image.licenceUrl}<a href={image.licenceUrl}>{image.licenceName}</a>{:else}{image.licenceName}{/if}
</span>
