<script lang="ts">
/** The line under a record's cover: actions in words, then what the record is built from. */
import type { KeepablePage } from "#lib/notebook.ts";
import KeepButton from "./KeepButton.svelte";

interface Props {
  /** The page as the reader's notebook keeps it. */
  page: KeepablePage;
  globeHref: string;
  /** One more door, such as the realm almanac or the story dossier. */
  extra?: { href: string; label: string } | null;
  counts: readonly (readonly [number, string])[];
  copied: "cite" | "share" | null;
  onCopy: (kind: "cite" | "share") => void;
  /** A record's own facts (its ruler, its routes, its sources), said at the right end of the line. */
  facts?: readonly { n: string; text: string }[];
  /** The text-size control, where the page has reading to scale. */
  textSize?: { value: number; onNext: () => void } | undefined;
}

const { page, globeHref, extra = null, counts, copied, onCopy, facts = [], textSize }: Props = $props();
</script>

<div class="colophon">
  <div class="actions">
    <a href={globeHref} class="act primary">Open on the globe</a>
    {#if extra}<a href={extra.href} class="act">{extra.label}</a>{/if}
    <KeepButton {page} />
    <button type="button" class="act" onclick={() => onCopy("cite")}>{copied === "cite" ? "Citation copied" : "Cite"}</button>
    <button type="button" class="act" onclick={() => onCopy("share")}>{copied === "share" ? "Link copied" : "Share"}</button>
    {#if textSize}
      <button
        type="button"
        class="act aa"
        title={`Text size (${Math.round(textSize.value * 100)}%)`}
        onclick={textSize.onNext}>Aa<span class="visually-hidden">, text size</span></button
      >
    {/if}
  </div>
  {#if counts.length > 0}
    <p class="counts">
      Built from {#each counts as [n, label], i (label)}<span class="n">{n}</span> {label}{i < counts.length - 2 ? ", " : i === counts.length - 2 ? " and " : "."}{/each}
    </p>
  {:else if facts.length > 0}
    <p class="counts facts">
      {#each facts as f (f.text)}<span><span class="n">{f.n}</span> {f.text}</span>{/each}
    </p>
  {/if}
</div>

<style>
  .colophon {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 32px;
    max-width: calc(var(--frame) - 2 * var(--page-x));
    width: calc(100% - 2 * var(--page-x));
    margin: 0 auto;
    border-bottom: 1px solid var(--line);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 24px;
  }
  .counts {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .n {
    color: var(--ink);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 24px;
  }
  .aa {
    font-family: var(--serif);
    font-size: var(--fs-ui);
  }
  @media (max-width: 900px) {
    .actions {
      gap: 0 16px;
    }
    .counts:not(.facts) {
      display: none;
    }
    .facts {
      padding-bottom: 14px;
      gap: 2px 18px;
    }
  }
</style>
