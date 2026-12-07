<script lang="ts">
/** The line under a record's cover: actions in words, then what the record is built from. */
interface Props {
  globeHref: string;
  /** One more door, such as the realm almanac or the story dossier. */
  extra?: { href: string; label: string } | null;
  counts: readonly (readonly [number, string])[];
  copied: "cite" | "share" | null;
  onCopy: (kind: "cite" | "share") => void;
  /** How many sections the record has, said at the right end of the line. */
  sections?: number;
  /** The text-size control, where the page has reading to scale. */
  textSize?: { value: number; onNext: () => void } | undefined;
}

const { globeHref, extra = null, counts, copied, onCopy, sections, textSize }: Props = $props();
</script>

<div class="colophon">
  <div class="actions">
    <a href={globeHref} class="act primary">Open on the globe</a>
    {#if extra}<a href={extra.href} class="act">{extra.label}</a>{/if}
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
  {:else if sections}
    <p class="counts">{sections} sections</p>
  {/if}
</div>

<style>
  .colophon {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 32px;
    margin: 0 max(32px, calc((100% - 1176px) / 2));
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
    color: var(--ink-2);
  }
  .aa {
    font-family: var(--serif);
    font-size: var(--fs-ui);
  }
  @media (max-width: 900px) {
    .colophon {
      margin: 0 20px;
    }
    .actions {
      gap: 0 16px;
    }
    .counts {
      display: none;
    }
  }
</style>
