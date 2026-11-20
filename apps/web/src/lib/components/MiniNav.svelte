<script lang="ts">
interface Props {
  globeHref: string;
  showDirectory?: boolean;
  rightText?: string;
  ctaHref?: string;
  ctaLabel?: string;
}

const { globeHref, showDirectory = true, rightText, ctaHref, ctaLabel }: Props = $props();
</script>

<header class="mini-nav">
  <nav class="crumbs" aria-label="Breadcrumb">
    <a href={globeHref} class="brand">◈ <span class="serif">Atlas <em>of</em> When</span></a>
    {#if showDirectory}
      <span>/</span>
      <a href="/explore">Directory</a>
    {/if}
  </nav>
  <div class="right-slot">
    {#if rightText}
      <span class="nav-note">{rightText}</span>
    {/if}
    {#if ctaHref && ctaLabel}
      <a href={ctaHref} class="cta-globe">{ctaLabel}</a>
    {/if}
  </div>
</header>

<style>
  .mini-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    padding: 10px 20px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
  }
  .crumbs {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--ink-muted);
  }
  .brand {
    font-size: 18px;
    font-weight: 700;
    color: var(--ink);
  }
  .right-slot {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .nav-note {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .cta-globe {
    padding: 5px 11px;
    border-radius: 7px;
    background: var(--ink);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 600;
  }
</style>
