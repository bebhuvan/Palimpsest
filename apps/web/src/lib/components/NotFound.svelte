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
      <a href="/" class="gz-action primary"><span class="gz-medal"><Icon name="globe" /></span><span>Go to the globe</span></a>
      <a href="/explore" class="gz-action"><span class="gz-medal"><Icon name="search" /></span><span>Explore everything</span></a>
    </div>
    <div class="nf-ornament"><Ornament /></div>
  </div>
</main>

<style>
  .not-found {
    max-width: 760px;
    margin: 0 auto;
    padding: 112px 24px 96px;
  }
  .gz-kicker {
    color: var(--rubric);
  }
  h1 {
    margin: 18px 0 0;
    font-size: clamp(40px, 6vw, 72px);
    font-weight: 380;
    line-height: 1;
    letter-spacing: -0.034em;
  }
  .gz-empty p:not(.gz-kicker) {
    max-width: 30em;
    margin: 22px 0 28px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 25px;
    font-weight: 380;
    line-height: 1.4;
    color: var(--ink-2);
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
