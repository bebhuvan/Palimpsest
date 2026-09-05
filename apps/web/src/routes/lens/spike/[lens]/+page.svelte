<script lang="ts">
  import SpikeMap from "$lib/spike/SpikeMap.svelte";
  import type { SpikeTreatment } from "$lib/spike/types";

  let { data } = $props();

  const treatment = data.treatment as SpikeTreatment;
  const note = data.note;
</script>

<script module lang="ts">
  // The spike is a design artifact: prerendered and served statically.
  export const prerender = true;
</script>

<svelte:head>
  <title>{treatment?.name ?? "Lens spike"} — 1543 — Palimpsest</title>
  <meta name="description" content={treatment?.idea ?? "Lens design spike"} />
</svelte:head>

<main>
  <p class="kicker"><a href="/lens/spike">← the six treatments</a></p>
  {#if treatment}
    <h1>{treatment.name}</h1>
    <p class="idea">{treatment.idea}</p>
    <SpikeMap treatment={treatment} />
    <section aria-label="The year's recorded lines for this lens">
      <h2>What 1543 records</h2>
      <ul class="lines">
        {#each treatment.lines as line}
          <li>
            <a class="door" href="/record/{line.door}">{line.title}</a>
            <span class="quiet">{line.text}</span>
          </li>
        {/each}
      </ul>
    </section>
    <p class="note">{note}</p>
  {/if}
</main>

<style>
  main {
    max-width: 60rem;
    margin: 0 auto;
    padding: 2rem 1.5rem;
  }
  .kicker a {
    color: #6b675e;
  }
  .idea {
    font-size: 1.05rem;
  }
  .lines {
    padding-left: 1rem;
    display: grid;
    gap: 0.5rem;
  }
  .quiet {
    color: #6b675e;
  }
  .note {
    background: rgba(255, 255, 253, 0.9);
    padding: 0.75rem 1rem;
    border-radius: 6px;
  }
  h1 {
    margin-bottom: 0.25rem;
  }
</style>
