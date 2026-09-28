<script lang="ts">
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Palimpsest — a beta</title>
  <meta name="description" content="Dossiers of years and places: what was happening, written from public sources and checked sentence by sentence." />
</svelte:head>

<main class="page front">
  <h1>Palimpsest</h1>
  <p class="title">
    What was happening everywhere in a year, or in one place across fifty years: written from
    public sources, every name and number checked against them, every sentence graded by a
    second model.
  </p>
  {#if data.years.length > 0}
    <h2>Years</h2>
    <ul class="years">
      {#each data.years as year}<li><a href={`/year/${year}`}>{year}</a></li>{/each}
    </ul>
  {/if}
  {#if data.places.length > 0}
    <h2>Places across fifty years</h2>
    <ul class="places">
      {#each data.places as place}<li><a href={place.href}>{place.title}</a></li>{/each}
    </ul>
  {/if}
  <p class="muted">
    This is a beta. Dossiers are added and improved as the sources and checks improve; each page
    says how it was made at its foot.
  </p>
</main>
