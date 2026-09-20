<script lang="ts">
  import { onMount } from "svelte";
  import type { PlaceMomentSidebar } from "@palimpsest/contracts";
  import MomentSidebar from "$lib/MomentSidebar.svelte";
  import { BriefingNotPublished, loadPlaceSidebar } from "$lib/release";

  let { data } = $props();

  // Fail-closed like every reader page: the briefing renders only from
  // checksum-verified published bytes; anything else is an honest state.
  let sidebar = $state<PlaceMomentSidebar | null>(null);
  let notPublished = $state(false);
  let error = $state<string | null>(null);

  onMount(async () => {
    try {
      sidebar = await loadPlaceSidebar(data.slug, Number(data.year));
    } catch (err) {
      if (err instanceof BriefingNotPublished) notPublished = true;
      else error = err instanceof Error ? err.message : String(err);
    }
  });
</script>

<svelte:head>
  <title>{notPublished ? "Not published" : `${data.slug}, ${data.year}`} — Palimpsest</title>
  <meta
    name="description"
    content="A place at its moment, compiled from pinned evidence — the change strip, who was here, and the honest gaps."
  />
</svelte:head>

{#if sidebar}
  {#if sidebar.dossier}
    <p class="dossier-link">
      <a href={`/dossier/${data.slug}/${data.year}`}>Read the narrative dossier (pilot) →</a>
    </p>
  {/if}
  <MomentSidebar {sidebar} />
{:else if notPublished}
  <p class="honest">
    No briefing is published for this place at this year. The gap is the product being honest,
    not the page being broken.
  </p>
{:else}
  <p class="honest">{error ?? "Loading the briefing…"}</p>
{/if}

<style>
  .honest {
    max-width: 44rem;
    margin: 4rem auto;
    padding: 0 1.5rem;
  }
  .dossier-link {
    max-width: 44rem;
    margin: 2.5rem auto -2rem;
    padding: 0 1.5rem;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 0.9rem;
  }
  .dossier-link a {
    color: #274c43;
    text-decoration: underline;
    text-decoration-color: #9db8b0;
    text-underline-offset: 3px;
  }
  .dossier-link a:hover {
    text-decoration-color: #274c43;
  }
</style>
