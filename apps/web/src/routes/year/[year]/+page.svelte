<script lang="ts">
  import DossierPage from "$lib/DossierPage.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<DossierPage dossier={data.dossier} />
