<script lang="ts">
import SeaHead from "./SeaHead.svelte";
import SiteFooter from "./SiteFooter.svelte";

interface Props {
  /** A real failure (not a missing page) is said plainly, not dressed as a gap in the record. */
  status?: number;
  /** The installed app shows this, from its service worker, for a page not yet kept offline. */
  offline?: boolean;
}

const { status = 404, offline = false }: Props = $props();

const said = $derived.by(() => {
  if (offline) {
    return {
      tab: "Offline",
      line: "Offline",
      title: "Not on your device yet",
      note: "Pages you have opened before are kept for reading without a connection. This one has not been opened here, so it will appear once you are back online.",
    };
  }
  if (status === 404) {
    return {
      tab: "Not found",
      line: "Not in the atlas",
      title: "Nothing recorded here yet",
      note: "This page does not exist in the atlas. That is a gap in the atlas, not in history.",
    };
  }
  return {
    tab: "Something went wrong",
    line: `Error ${status}`,
    title: "This page could not be drawn",
    note: "Something failed while loading it. Try again, or start from the globe.",
  };
});
</script>

<svelte:head>
  <title>{said.tab} — Palimpsest</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main>
  <SeaHead temper="voyage" title={said.title} line={said.line}>
    <p>{said.note}</p>
    <p class="links">
      {#if offline}<button type="button" onclick={() => location.reload()}>Try again</button>{/if}
      <a href="/atlas">Go to the globe</a>
      <a href="/explore">Explore everything</a>
    </p>
  </SeaHead>
</main>
<SiteFooter />

<style>
  main :global(.sea-head) {
    min-height: 82vh;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 28px;
  }
  .links a,
  .links button {
    padding: 10px 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.24em;
    cursor: pointer;
  }
</style>
