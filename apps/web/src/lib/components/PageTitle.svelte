<script lang="ts">
import type { Year } from "@palimpsest/schema";
import type { Snippet } from "svelte";
import BigYear from "./BigYear.svelte";

interface Props {
  year?: Year | undefined;
  name: string;
  /** The line under the title. */
  children: Snippet;
}

const { year, name, children }: Props = $props();
</script>

<header>
  {#if year !== undefined}<p class="when"><BigYear {year} /></p>{/if}
  <h1>{name}</h1>
  <p class="sub">{@render children()}</p>
</header>

<style>
  header {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: 0 var(--page-x);
    padding-top: clamp(44px, 5.4vw, 88px);
  }
  .when,
  h1 {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-head);
    line-height: 0.98;
  }
  .when {
    grid-column: 1 / 4;
    font-weight: 260;
    letter-spacing: -0.045em;
    white-space: nowrap;
  }
  h1 {
    grid-column: 4 / 13;
    font-weight: 340;
    letter-spacing: -0.036em;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  .sub {
    grid-column: 4 / 11;
    margin: 26px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-sub);
    line-height: 1.32;
    letter-spacing: -0.01em;
    color: var(--muted);
    text-wrap: pretty;
  }
  .sub :global(span) {
    color: var(--ink);
  }
  @media (max-width: 860px) {
    header {
      display: block;
      padding-top: 28px;
    }
    .when {
      margin-bottom: 8px;
    }
    .sub {
      margin-top: 18px;
    }
  }
</style>
