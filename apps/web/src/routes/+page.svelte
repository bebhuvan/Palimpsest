<script lang="ts">
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Palimpsest — a beta</title>
  <meta name="description" content="Year dossiers: what was happening everywhere, written from public sources and checked sentence by sentence." />
</svelte:head>

<main class="page front">
  <h1>Palimpsest</h1>
  <p class="title">
    What was happening everywhere in a year: written from public sources, every name and number
    checked against them, every sentence graded by a second model.
  </p>
  <h2>Years</h2>
  <ul class="years">
    {#each data.years as year}<li><a href={`/year/${year}`}>{year}</a></li>{/each}
  </ul>
  <p class="muted">
    This is a beta. Dossiers are added and improved as the sources and checks improve; each page
    says how it was made at its foot.
  </p>
</main>
