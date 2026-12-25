<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";
import OfflineMap from "./OfflineMap.svelte";

interface Props {
  /** The atlas passes its live search in place of the word that links to Explore. */
  search?: Snippet;
  /** A page with stories of its own opens one of them; elsewhere the atlas does it. */
  onSurprise?: () => void;
  current?: "atlas" | "explore" | "culture" | "realms" | "trails" | "dossiers" | "world" | "people" | "notebook" | "about" | undefined;
}

const { search, onSurprise, current }: Props = $props();

const THEME_KEY = "palimpsest-theme";
let dark = $state(false);
let menuEl: HTMLDialogElement | undefined = $state();
let menuOpened = $state(false);

onMount(() => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    // Storage blocked (private window); the system setting still applies.
  }
  if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
  dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
});

function setTheme(next: "light" | "dark") {
  dark = next === "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage blocked; the choice lasts for this page only.
  }
}

const NAV = [
  { id: "atlas", label: "Atlas", href: "/atlas" },
  { id: "dossiers", label: "Stories", href: "/dossier" },
  { id: "realms", label: "Realms", href: "/polity" },
  { id: "trails", label: "Trails", href: "/trail" },
  { id: "people", label: "People", href: "/entity" },
  { id: "culture", label: "Library", href: "/culture" },
] as const;

const MORE = [
  { id: "explore", label: "Search", href: "/explore" },
  { id: "world", label: "The world in a year", href: "/world" },
  { id: "stories", label: "Short histories", href: "/stories" },
  { id: "notebook", label: "Notebook", href: "/notebook" },
  { id: "about", label: "About", href: "/about" },
  { id: "ai", label: "How AI is used", href: "/ai" },
  { id: "credits", label: "Sources and credits", href: "/credits" },
] as const;

const close = () => menuEl?.close();

function surprise() {
  close();
  onSurprise?.();
}
</script>
<!-- The top line: white on every page but the first, which is all one colour, so that no word of it ever lies on a map. -->
<header class="top">
  <a href="/" class="brand">Palimpsest</a>
  <nav aria-label="Primary">
    {#each NAV as item (item.id)}
      <a href={item.href} aria-current={current === item.id ? "page" : undefined}>{item.label}</a>
    {/each}
  </nav>
  <div class="tools">
    {#if search}
      {@render search()}
    {:else}
      <a class="search-line" href="/explore">Search</a>
    {/if}
    {#if onSurprise}
      <button type="button" class="chance" onclick={surprise}>Take me anywhere</button>
    {:else}
      <a class="chance" href="/atlas?surprise">Take me anywhere</a>
    {/if}
    <button type="button" aria-haspopup="dialog" onclick={() => {
        menuOpened = true;
        menuEl?.showModal();
      }}>Menu</button>
  </div>
</header>

<!-- A modal dialog: the platform keeps focus inside, closes on Escape and returns focus to "Menu". -->
<dialog bind:this={menuEl} class="sheet own-theme" aria-label="Menu">
  <div class="top">
    <a href="/" class="brand" onclick={close}>Palimpsest</a>
    <div class="tools"><button type="button" onclick={close}>Close</button></div>
  </div>
  <div class="inside">
    <nav aria-label="All pages" class="ways">
      {#each NAV as item (item.id)}
        <a href={item.href} aria-current={current === item.id ? "page" : undefined} onclick={close}>{item.label}</a>
      {/each}
    </nav>
    <div class="rest">
      <nav aria-label="More">
        {#each MORE as item (item.id)}
          <a href={item.href} aria-current={current === item.id ? "page" : undefined} onclick={close}>{item.label}</a>
        {/each}
        {#if onSurprise}
          <button type="button" onclick={surprise}>Take me anywhere</button>
        {:else}
          <a href="/atlas?surprise" onclick={close}>Take me anywhere</a>
        {/if}
      </nav>
      <div>
        <div class="light" role="group" aria-label="Light">
          <button type="button" aria-pressed={!dark} onclick={() => setTheme("light")}>Day</button>
          <button type="button" aria-pressed={dark} onclick={() => setTheme("dark")}>Night</button>
        </div>
        <OfflineMap active={menuOpened}>
          {#snippet heading()}<h2 class="offline">Offline</h2>{/snippet}
        </OfflineMap>
      </div>
    </div>
  </div>
</dialog>

<style>
  .top {
    position: relative;
    z-index: 20;
    flex: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: baseline;
    box-sizing: content-box;
    height: calc(var(--header-h) - 18px);
    padding: calc(18px + env(safe-area-inset-top)) var(--page-x) 0;
    background: var(--top-ground, var(--paper));
    color: var(--ink);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.4;
  }
  .brand {
    justify-self: start;
    padding-block: 6px;
    font-family: var(--serif);
    font-size: var(--fs-wordmark);
    font-weight: 400;
    line-height: 1;
    letter-spacing: -0.022em;
  }
  .brand:hover {
    text-decoration: none;
  }
  .top nav {
    display: flex;
    gap: clamp(16px, 2vw, 30px);
  }
  .tools {
    justify-self: end;
    display: flex;
    align-items: baseline;
    gap: 26px;
    white-space: nowrap;
  }
  /* A word that does something: a thin line comes under it, and stays under the page you are on. */
  .top nav a,
  .tools > :is(a, button),
  .tools :global(.search-line) {
    padding: 8px 0;
    border: 0;
    background: none;
    color: var(--ink);
    font-weight: 500;
    text-decoration: underline 1px transparent;
    text-underline-offset: 7px;
    transition: text-decoration-color var(--t-base) ease;
  }
  .top nav a:is(:hover, [aria-current="page"]),
  .tools > :is(a, button):hover,
  .tools :global(.search-line:hover) {
    text-decoration-color: currentColor;
  }
  .tools :global(.search-line :is(svg, kbd)) {
    display: none;
  }

  .sheet {
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: var(--paper);
    color: var(--ink);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .sheet[open] {
    display: flex;
    flex-direction: column;
  }
  .sheet::backdrop {
    background: var(--paper);
  }
  /* The first page is lit by its year; the menu over it keeps to the reader's own day or night. */
  .sheet {
    color-scheme: light dark;
    color: var(--ink);
  }
  :global(:root[data-theme="light"]) .sheet {
    color-scheme: light;
  }
  :global(:root[data-theme="dark"]) .sheet {
    color-scheme: dark;
  }
  .sheet .top {
    background: var(--paper);
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .inside {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 48px;
    padding: 32px var(--page-x) max(32px, env(safe-area-inset-bottom));
  }
  .ways a {
    display: block;
    width: max-content;
    font-family: var(--serif);
    font-size: var(--fs-menu);
    font-weight: 340;
    line-height: 1.18;
    letter-spacing: -0.03em;
  }
  .ways a:is(:hover, [aria-current="page"]) {
    text-decoration: underline 1px;
    text-underline-offset: 0.14em;
  }
  .rest {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: 20px 64px;
    font-size: var(--fs-ui);
    font-weight: 500;
  }
  .rest nav,
  .light {
    display: flex;
    flex-wrap: wrap;
    gap: 0 26px;
  }
  .rest :is(nav, .light) > * {
    display: inline-flex;
    align-items: center;
    min-height: var(--touch);
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font-weight: 500;
    text-decoration: underline 1px transparent;
    text-underline-offset: 6px;
  }
  .rest :is(nav, .light) > :is(:hover, [aria-pressed="true"], [aria-current="page"]) {
    text-decoration-color: currentColor;
  }
  .offline {
    margin: 0;
    font: var(--type-label);
    color: var(--muted);
  }

  @media (max-width: 1080px) {
    .top {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .top nav {
      display: none;
    }
  }
  @media (max-width: 860px) {
    .top {
      height: calc(var(--header-h) - 10px);
      padding-top: calc(10px + env(safe-area-inset-top));
    }
    .tools {
      gap: 22px;
    }
    .tools > .chance {
      display: none;
    }
  }
  /* Over the atlas's own sheet and dock, which stand at 30 and 31. */
  @media (max-width: 860px) {
    header.top {
      z-index: 32;
    }
  }
</style>
