<script lang="ts">
import PalimpsestMark from "./PalimpsestMark.svelte";

/**
 * The wordmark: the mark, then "Palimpsest" in Newsreader 450 at optical size 36, tracked −2.2%,
 * its i dotted by the mark's vermilion point (a dotless ı with a vermilion dot laid over it).
 * `size` is the word's font size in px; the mark is drawn a little smaller than the cap height
 * allows so the two sit on one optical line.
 */
interface Props {
  size?: "header" | "phone" | "foot";
  /** Show only the mark (very narrow screens). */
  compact?: boolean;
}

const { size = "header", compact = false }: Props = $props();
const markPx = $derived(size === "header" ? 24 : 22);
</script>

<span class="wordmark {size}">
  <PalimpsestMark size={markPx} />
  {#if !compact}
    <span class="word" aria-hidden="true">Pal<span class="i">ı<span class="dot"></span></span>mpsest</span>
  {/if}
  <span class="visually-hidden">Palimpsest</span>
</span>

<style>
  .wordmark {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: var(--ink);
  }
  .word {
    font-family: var(--serif);
    font-weight: 450;
    font-variation-settings: "opsz" 36;
    letter-spacing: -0.022em;
    line-height: 1;
    white-space: nowrap;
  }
  /* The wordmark's two sizes are part of the mark, not of the type scale (Mark board: 25 and 22). */
  .header .word {
    font-size: var(--fs-wordmark);
  }
  .phone .word,
  .foot .word {
    font-size: var(--fs-wordmarksm);
  }
  .i {
    position: relative;
  }
  .dot {
    position: absolute;
    left: 50%;
    top: 0.115em;
    width: 0.13em;
    height: 0.13em;
    margin-left: -0.055em;
    border-radius: 50%;
    background: var(--rubric);
  }
</style>
