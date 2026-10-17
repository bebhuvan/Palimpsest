<script lang="ts">
  import RegisterPage from "$lib/RegisterPage.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<RegisterPage dossier={data.dossier} />
