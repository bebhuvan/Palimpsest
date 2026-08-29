<script lang="ts">
  import YearDossier from "$lib/YearDossier.svelte";
  import type { YearDossier as YearDossierData } from "@palimpsest/contracts";
  import dossierJson from "../../../../../../fixtures/dream/year-1543.json";

  // Byte-level cast: the fixture is the frozen artifact; its Zod validator arrives at ⑤.
  const dossier = dossierJson as unknown as YearDossierData;
</script>

<svelte:head>
  <title>1543 — Palimpsest</title>
  <meta name="description" content="What was happening in 1543: Copernicus, Vesalius, and the Franco-Ottoman alliance at work." />
</svelte:head>

<YearDossier {dossier} />
