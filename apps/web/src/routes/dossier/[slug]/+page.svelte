<script lang="ts">
import DossierStudio from "#lib/components/DossierStudio.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
</script>

<svelte:head>
  <title>{data.dossier.title} — Atlas of When</title>
</svelte:head>

<div class="broadsheet-shell">
  <header class="mini-nav">
    <a href={`/?dossier=${data.dossier.slug}&year=${data.dossier.focalYear}`} class="brand">
      ◈ <span class="serif">Atlas <em>of</em> When</span>
    </a>
    <span class="nav-note">Broadsheet Dossier · {data.index.stats.dossiersCount} Flagship Dossiers Online</span>
  </header>

  <DossierStudio dossier={data.dossier} mode="broadsheet" standalone={true} />
</div>

<style>
  .broadsheet-shell {
    min-height: 100dvh;
    background: var(--bg-canvas);
  }
  .mini-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 20px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
  }
  .brand {
    font-size: 18px;
    font-weight: 700;
    color: var(--ink);
  }
  .nav-note {
    font-size: 12px;
    color: var(--ink-muted);
  }
</style>
