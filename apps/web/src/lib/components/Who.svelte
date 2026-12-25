<script lang="ts">
import type { Snippet } from "svelte";

/** A record's name and the short account of it, beside its picture. */
interface Props {
  name: string;
  /** What its own people call it. */
  own?: string | undefined;
  line: string;
  dates: string;
  blurb: string;
  picture?: Snippet | undefined;
}

const { name, own, line, dates, blurb, picture }: Props = $props();
</script>

<header class:long={name.length > 34}>
  <div>
    <h1>{name}</h1>
    {#if own}<p class="native" lang="und" dir="auto">{own}</p>{/if}
    <p class="line">{line}</p>
    <p class="dates">{dates}</p>
    <p class="blurb">{blurb}</p>
  </div>
  {#if picture}<div class="picture">{@render picture()}</div>{/if}
</header>

<style>
  header {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    align-items: end;
    min-height: min(82svh, 820px);
    margin: 0 var(--page-x);
    padding-top: clamp(36px, 4vw, 64px);
    --picture-high: min(76vh, 760px);
    --picture-at: 100% 100%;
  }
  header > div {
    grid-column: 1 / 8;
  }
  .picture {
    grid-column: 8 / 13;
  }
  .picture :global(figcaption) {
    text-align: right;
  }
  h1 {
    margin: 0 0 0 -0.03em;
    font-family: var(--serif);
    font-size: var(--fs-who);
    font-weight: 320;
    line-height: 0.92;
    letter-spacing: -0.045em;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  .long h1 {
    font-size: var(--fs-head);
    line-height: 0.98;
    letter-spacing: -0.036em;
  }
  p {
    margin: 0;
    font-family: var(--serif);
    text-wrap: pretty;
  }
  .native {
    margin-top: 22px;
    width: fit-content;
    font-size: var(--fs-chapter);
    line-height: 1.3;
    color: var(--muted);
  }
  .line {
    margin-top: 26px;
    font-size: var(--fs-sub);
    line-height: 1.3;
    letter-spacing: -0.01em;
  }
  .native + .line {
    margin-top: 10px;
  }
  .line::first-letter {
    text-transform: uppercase;
  }
  .dates {
    margin-top: 8px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }
  .blurb {
    max-width: 27em;
    margin-top: 34px;
    font-size: var(--fs-lead);
    line-height: 1.5;
    letter-spacing: -0.006em;
  }
  @media (max-width: 860px) {
    header {
      display: block;
      min-height: 0;
      padding-top: 28px;
      --picture-high: none;
    }
    .picture {
      margin: 36px calc(-1 * var(--page-x)) 0;
    }
    .picture :global(figcaption) {
      padding-inline: var(--page-x);
      text-align: left;
    }
  }
</style>
