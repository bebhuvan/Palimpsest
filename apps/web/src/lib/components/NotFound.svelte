<script lang="ts">
import Icon from "./Icon.svelte";
import Ornament from "./Ornament.svelte";
import SiteHeader from "./SiteHeader.svelte";

interface Props {
  /** A real failure (not a missing page) is said plainly, not dressed as a gap in the record. */
  status?: number;
}

const { status = 404 }: Props = $props();
const missing = $derived(status === 404);
</script>

<svelte:head>
  <title>{missing ? "Not found" : "Something went wrong"} — Atlas of When</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<SiteHeader />
<main class="not-found">
  <div class="gz-empty">
    {#if missing}
      <p class="gz-kicker">Not in the atlas</p>
      <h1 class="gz-display">Nothing recorded here yet</h1>
      <p>This page does not exist in the atlas. That is a gap in the atlas, not in history.</p>
    {:else}
      <p class="gz-kicker">Error {status}</p>
      <h1 class="gz-display">This page could not be drawn</h1>
      <p>Something failed while loading it. Try again, or start from the globe.</p>
    {/if}
    <div class="links">
      <a href="/" class="gz-action primary"><span class="gz-medal"><Icon name="globe" /></span>Go to the globe</a>
      <a href="/explore" class="gz-action"><span class="gz-medal"><Icon name="search" /></span>Explore everything</a>
    </div>
    <div class="nf-ornament"><Ornament /></div>
  </div>
</main>

<style>
  .not-found {
    max-width: 560px;
    margin: 0 auto;
    padding: 96px 20px;
  }
  h1 {
    margin: 10px 0 0;
    font-size: 40px;
    line-height: 1.1;
  }
  .gz-empty p:not(.gz-kicker) {
    font-family: var(--serif);
    font-style: italic;
    font-size: 18px;
  }
  .nf-ornament {
    margin-top: 40px;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 26px;
    margin-top: 8px;
  }
</style>
