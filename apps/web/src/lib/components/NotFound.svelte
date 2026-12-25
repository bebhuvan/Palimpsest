<script lang="ts">
import Acts from "./Acts.svelte";
import ListHead from "./ListHead.svelte";
import SiteFooter from "./SiteFooter.svelte";
import SiteHeader from "./SiteHeader.svelte";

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
      title: "Not on your device yet",
      note: "Pages you have opened before are kept for reading without a connection. This one has not been opened here, so it will appear once you are back online.",
    };
  }
  if (status === 404) {
    return {
      tab: "Not found",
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

<SiteHeader />
<main>
  <ListHead title={said.title}>{said.note}</ListHead>
  <div class="on">
    <Acts>
      {#if offline}<button type="button" class="act" onclick={() => location.reload()}>Try again</button>{/if}
      <a class="act" href="/atlas">Go to the globe</a>
      <a class="act" href="/explore">Search for it</a>
      <a class="act" href="/dossier">Read a story</a>
    </Acts>
  </div>
</main>
<SiteFooter />

<style>
  .on {
    min-height: 30vh;
    margin: 0 var(--page-x);
  }
</style>
