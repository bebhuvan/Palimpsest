<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";
import type { KeepablePage } from "#lib/notebook.ts";
import { nextTextSize, savedTextSize } from "#lib/text-size.ts";
import Acts from "./Acts.svelte";
import KeepButton from "./KeepButton.svelte";

/** Where a page begins to be read: what it is about and what can be done with it, beside the telling. */
interface Props {
  page: KeepablePage;
  globeHref: string;
  chapters: readonly { id: string; name: string }[];
  /** Pairs of dt and dd. */
  facts: Snippet;
  children: Snippet;
  /** The reader's own text size, for the whole page to follow. */
  aa: number;
}

let { page, globeHref, chapters, facts, children, aa = $bindable() }: Props = $props();

let copied = $state<"cite" | "share" | null>(null);
onMount(() => {
  aa = savedTextSize();
});

async function copyText(kind: "cite" | "share") {
  const url = `${window.location.origin}${page.path}`;
  if (kind === "share" && navigator.share) {
    await navigator.share({ title: page.title, url }).catch(() => undefined);
    return;
  }
  const text = kind === "cite" ? `"${page.title}." Palimpsest. ${url} (accessed ${new Date().toISOString().slice(0, 10)}).` : url;
  await navigator.clipboard.writeText(text);
  copied = kind;
  setTimeout(() => (copied = null), 1800);
}
</script>

<section>
  <aside>
    <dl>{@render facts()}</dl>
    <Acts>
      <a class="act" href={globeHref}>Open on the globe</a>
      <KeepButton {page} />
      <button type="button" class="act" onclick={() => copyText("cite")}>{copied === "cite" ? "Citation copied" : "Cite"}</button>
      <button type="button" class="act" onclick={() => copyText("share")}>{copied === "share" ? "Link copied" : "Share"}</button>
      <button type="button" class="act" title={`Text size (${Math.round(aa * 100)}%)`} onclick={() => (aa = nextTextSize(aa))}>Text size</button>
    </Acts>
    <nav aria-label="Chapters">
      {#each chapters as c (c.id)}<a href={`#${c.id}`}>{c.name}</a>{/each}
    </nav>
  </aside>
  <div class="telling">{@render children()}</div>
</section>

<style>
  section {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: clamp(48px, 5vw, 80px) var(--page-x) 0;
  }
  aside {
    grid-column: 1 / 4;
    padding-top: 9px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
  }
  dl {
    margin: 0 0 12px;
  }
  dl :global(dt) {
    color: var(--muted);
  }
  dl :global(dd) {
    margin: 0 0 12px;
  }
  dl :global(a) {
    color: inherit;
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  nav {
    display: grid;
    margin-top: 24px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
    max-width: 200px;
  }
  nav a {
    padding: 4px 0;
    color: var(--muted);
    text-decoration: none;
  }
  nav a:hover {
    color: var(--ink);
  }
  .telling {
    grid-column: 4 / 13;
    min-width: 0;
  }
  .telling > :global(h2) {
    max-width: 24em;
    margin: 0 0 30px;
    font-family: var(--serif);
    font-size: var(--fs-chapter);
    font-weight: 360;
    line-height: 1.16;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
  .telling > :global(.part) {
    margin-top: clamp(56px, 5vw, 80px);
  }
  @media (max-width: 860px) {
    section {
      display: flex;
      flex-direction: column-reverse;
      gap: 40px;
      margin-top: 32px;
    }
    dl {
      display: grid;
      grid-template-columns: 6.5em 1fr;
    }
    nav {
      grid-template-columns: 1fr 1fr;
      max-width: none;
      font-size: var(--fs-small);
    }
    nav a {
      padding: 9px 0;
      color: var(--ink);
    }
  }
</style>
