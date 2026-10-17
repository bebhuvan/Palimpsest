<script lang="ts">
  import type { Mark } from "./records";

  // A kind's shape, drawn from the symbols GlyphDefs puts once on every page.
  let { mark }: { mark: Mark } = $props();
</script>

<svg class={`g g-${mark}`} aria-hidden="true"><use href={`#g-${mark}`} /></svg>
