<script lang="ts">
  import type { Disclosure, SourcePin } from "@palimpsest/contracts";
  import { disclosureText } from "./disclosure";

  let { disclosure, sources }: { disclosure: Disclosure; sources: SourcePin[] } = $props();

  const text = $derived(disclosureText(disclosure, sources));
</script>

<section class="disclosure" aria-label="Disclosure">
  <h2>Disclosure</h2>
  {#each text.summary as line}<p>{line}</p>{/each}
  {#if text.licences.length > 0}
    <ul>
      {#each text.licences as licence}<li>{licence}</li>{/each}
    </ul>
  {/if}
</section>
