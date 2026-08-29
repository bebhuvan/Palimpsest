<script lang="ts">
  import { onMount } from "svelte";
  import YearDossier from "$lib/YearDossier.svelte";
  import type { YearDossier as YearDossierData } from "@palimpsest/contracts";
  import { loadYearDossier } from "$lib/release";

  // The page serves the published release (builds/<id>/year/1543.json) through
  // the fail-closed chain: latest.json → manifest → bytes, every hop
  // checksum-verified. On any drift or absence this page shows an honest error
  // — it never falls back to stale or unverified content (I6).
  let dossier = $state<YearDossierData | null>(null);
  let error = $state<string | null>(null);

  onMount(async () => {
    try {
      dossier = await loadYearDossier(1543);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
  });
</script>

<svelte:head>
  <title>1543 — Palimpsest</title>
  <meta name="description" content="What was happening in 1543: Copernicus, Vesalius, and the Franco-Ottoman alliance at work." />
</svelte:head>

{#if error}
  <article class="dossier">
    <header>
      <p class="kicker">The year</p>
      <h1>1543</h1>
    </header>
    <p class="fail-closed">
      This page failed its integrity check and refused to render — that is the
      contract, not a bug. The published bytes did not match their checksums, or
      no release is published yet.
    </p>
    <p class="fail-detail">{error}</p>
  </article>
{:else if dossier}
  <YearDossier {dossier} />
{:else}
  <article class="dossier">
    <header>
      <p class="kicker">The year</p>
      <h1>1543</h1>
    </header>
    <p class="loading">
      This page renders only from checksum-verified published bytes, and
      verifying them requires JavaScript. Without it, nothing is shown — by
      design, not by omission.
    </p>
  </article>
{/if}

<style>
  .fail-closed {
    max-width: 60ch;
    font-size: 1.05rem;
  }
  .fail-detail {
    max-width: 60ch;
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
    color: #6b6255;
  }
  .loading {
    max-width: 60ch;
    color: #6b6255;
  }
</style>
