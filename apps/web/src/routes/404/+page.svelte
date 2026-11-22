<script lang="ts">
import SiteHeader from "#lib/components/SiteHeader.svelte";
</script>

<svelte:head>
  <title>Not found — Atlas of When</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<SiteHeader />
<main class="not-found">
  <div class="gz-empty">
    <h1>Nothing recorded here yet</h1>
    <p>This page does not exist in the atlas. That is a gap in the atlas, not in history.</p>
    <a href="/">Go to the globe →</a>
    <span class="sep" aria-hidden="true">·</span>
    <a href="/explore">Explore everything</a>
  </div>
</main>

<style>
  .not-found {
    max-width: 560px;
    margin: 0 auto;
    padding: 96px 20px;
  }
  h1 {
    margin: 0;
    font-size: 24px;
  }
  .sep {
    margin: 0 8px;
    color: var(--muted);
  }
</style>
