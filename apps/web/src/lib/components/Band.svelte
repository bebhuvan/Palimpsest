<script lang="ts">
import type { Snippet } from "svelte";

/** One stretch of a long list: its name in the margin, what it holds beside it. */
const { name, children }: { name: string; children: Snippet } = $props();
</script>

<section>
  <h2>{name}</h2>
  <div>{@render children()}</div>
</section>

<style>
  section {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: 0 var(--page-x);
    padding-top: clamp(52px, 5.4vw, 96px);
  }
  h2 {
    grid-column: 1 / 4;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.014em;
  }
  div {
    grid-column: 4 / 13;
  }
  @media (max-width: 860px) {
    section {
      display: block;
    }
    h2 {
      margin-bottom: 18px;
      font-size: var(--fs-title);
      font-weight: 360;
      line-height: 1.08;
      letter-spacing: -0.022em;
    }
  }
</style>
