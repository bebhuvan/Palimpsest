<script lang="ts">
import type { Snippet } from "svelte";

/** The name of a page that lists everything of one kind, and a line on what that is. */
const { title, children }: { title: string; children: Snippet } = $props();
</script>

<header>
  <h1>{title}</h1>
  <p>{@render children()}</p>
</header>

<style>
  header {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    align-items: end;
    margin: 0 var(--page-x) clamp(44px, 5vw, 84px);
    padding-top: clamp(60px, 8vw, 136px);
  }
  h1 {
    grid-column: 1 / 9;
    margin: 0 0 0 -0.04em;
    font-family: var(--serif);
    font-size: var(--fs-index);
    font-weight: 300;
    line-height: 0.93;
    letter-spacing: -0.045em;
    text-wrap: balance;
  }
  p {
    grid-column: 9 / 13;
    margin: 0;
    padding-bottom: 0.4em;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--muted);
    text-wrap: pretty;
  }
  p :global(a) {
    color: inherit;
    text-underline-offset: 4px;
  }
  @media (max-width: 860px) {
    header {
      display: block;
      padding-top: 36px;
    }
    p {
      margin-top: 18px;
    }
  }
</style>
