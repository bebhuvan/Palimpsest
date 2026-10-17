<script lang="ts">
  import "../app.css";
  import GlyphDefs from "$lib/GlyphDefs.svelte";

  let { children } = $props();
</script>

<GlyphDefs />
{@render children()}
