<script lang="ts">
  import { formatYear } from "$lib/timeline";
  import { type PolitySkeleton, polityKey, spanNote } from "$lib/place";

  let {
    polities,
    unreadable,
    year,
    source,
    onclose,
  }: {
    polities: PolitySkeleton[];
    unreadable: number;
    year: number;
    source: { title: string; version: string } | null;
    onclose: () => void;
  } = $props();
</script>

<!--
  The honest-gap sidebar (P1 ⑫): what the tiles' pinned properties say about the
  clicked polity, and — named as missing, never dressed up — everything the
  archive does not hold yet. The briefing that replaces this state arrives with
  the place compiler (⑬).
-->
<aside class="panel" aria-label="Clicked polity">
  <button type="button" class="close" aria-label="Close" onclick={onclose}>×</button>
  <p class="kicker">Clicked on the map · {formatYear(year)}</p>
  {#each polities as p (polityKey(p))}
    <section class="polity">
      <h2>{p.name}</h2>
      <p class="span">{spanNote(p, year)}</p>
      <p class="identity">
        {#if p.wikidata}
          <a
            class="outbound"
            href="https://www.wikidata.org/wiki/{p.wikidata}"
            target="_blank"
            rel="noreferrer">{p.wikidata} on Wikidata</a
          >
          — the identity hook, outbound.
        {:else}
          No Wikidata identity recorded for this row.
        {/if}
      </p>
    </section>
  {/each}
  {#if polities.length === 0}
    <section class="polity">
      <h2>Nothing readable here</h2>
      <p class="span">The click landed on rows this archive cannot interpret, so nothing is shown rather than something guessed.</p>
    </section>
  {/if}
  <section class="gaps">
    <h3>Not in the archive</h3>
    <p>
      No briefing has been compiled for this place yet: no lede, no people present,
      nothing made, lost, or changed here. The map holds the shape and its years —
      that is all, and this panel will not pretend otherwise.
    </p>
  </section>
  <footer>
    <p class="provenance">
      Shapes: {source ? `${source.title}, version ${source.version}, pinned in the tiles manifest` : "Cliopatria, pinned in the tiles manifest"}.
      {#if unreadable > 0}{unreadable} clicked row{unreadable === 1 ? "" : "s"} could not be read and {unreadable === 1 ? "is" : "are"} left out.{/if}
    </p>
  </footer>
</aside>

<style>
  .panel {
    position: absolute;
    top: 0.75rem;
    right: 0.75rem;
    bottom: 0.75rem;
    width: min(19rem, calc(100% - 1.5rem));
    overflow-y: auto;
    background: rgba(250, 248, 244, 0.96);
    border: 1px solid #b9b2a4;
    padding: 1rem 1.1rem 1.25rem;
    font-family: Georgia, "Times New Roman", serif;
    color: #1a1712;
    line-height: 1.5;
    z-index: 3;
  }
  .close {
    position: absolute;
    top: 0.4rem;
    right: 0.4rem;
    border: none;
    background: none;
    font-size: 1.3rem;
    line-height: 1;
    color: #5b5b56;
    cursor: pointer;
    padding: 0.2rem 0.45rem;
  }
  .close:hover {
    color: #1a1712;
  }
  .kicker {
    text-transform: uppercase;
    letter-spacing: 0.16em;
    font-size: 0.68rem;
    color: #8a7f6d;
    margin: 0 0 0.75rem;
    padding-right: 1.6rem;
  }
  .polity {
    border-bottom: 1px solid #e3ddd0;
    padding-bottom: 0.75rem;
    margin-bottom: 0.75rem;
  }
  h2 {
    font-size: 1.25rem;
    font-weight: normal;
    margin: 0 0 0.3rem;
  }
  .span {
    margin: 0 0 0.4rem;
    color: #8a4a3f;
    font-style: italic;
  }
  .identity {
    margin: 0;
    font-size: 0.85rem;
    color: #6d655a;
  }
  .outbound {
    color: #274c43;
    text-decoration: underline;
    text-decoration-color: #9db8b0;
    text-underline-offset: 3px;
  }
  .gaps h3 {
    font-weight: normal;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: #8a7f6d;
    margin: 0 0 0.4rem;
  }
  .gaps p {
    margin: 0;
    font-size: 0.9rem;
    color: #5b5b56;
  }
  .provenance {
    margin: 0.75rem 0 0;
    font-size: 0.75rem;
    color: #8a7f6d;
  }
</style>
