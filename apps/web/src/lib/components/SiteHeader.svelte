<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";
import Wordmark from "./Wordmark.svelte";

interface Props {
  /** The home page passes its live search in place of the search line that links to Explore. */
  search?: Snippet;
  /** The home page's Wander (open a story by chance); elsewhere Wander goes home and does it there. */
  onSurprise?: () => void;
  current?: "atlas" | "explore" | "culture" | "realms" | "trails" | "dossiers" | "about";
}

const { search, onSurprise, current }: Props = $props();

const THEME_KEY = "palimpsest-theme";
let dark = $state(false);
let indexEl: HTMLDialogElement | undefined = $state();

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

// The header's five words (Daylight): the atlas itself, then the four ways into the record.
const NAV = [
  { id: "atlas", label: "Atlas", href: "/", line: "The world in any year, on the globe" },
  { id: "dossiers", label: "Dossiers", href: "/explore#dossiers", line: "One place at one moment, read closely" },
  { id: "realms", label: "Realms", href: "/polity", line: "Every state and empire on the map, with its almanac" },
  { id: "trails", label: "Trails", href: "/explore#trails", line: "Everyday things and the roads they travelled" },
  { id: "culture", label: "Culture", href: "/culture", line: "What was made, sung and printed in any year" },
] as const;

const MORE = [
  { id: "explore", label: "Search everything", href: "/explore" },
  { id: "about", label: "About", href: "/about" },
  { id: "credits", label: "Credits", href: "/credits" },
  { id: "ai", label: "How AI is used", href: "/ai" },
] as const;

function surprise() {
  indexEl?.close();
  onSurprise?.();
}
</script>
<header class="site-header">
  <a href="/" class="home" aria-label="Palimpsest, the atlas">
    <span class="wide"><Wordmark /></span>
    <span class="narrow"><Wordmark size="phone" /></span>
  </a>

  <nav aria-label="Primary" class="nav">
    {#each NAV as item (item.id)}
      <a href={item.href} aria-current={current === item.id ? "page" : undefined}>{item.label}</a>
    {/each}
  </nav>

  <div class="actions">
    {#if search}
      {@render search()}
    {:else}
      <a class="search-line" href="/explore" aria-label="Search people, places, years">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"
          ><circle cx="7" cy="7" r="5.25" /><path d="M11 11l3.5 3.5" /></svg
        >
        <span class="hint">People, places, years</span>
      </a>
    {/if}
    {#if onSurprise}
      <button type="button" class="wander" onclick={onSurprise}>{@render wanderGlyph()}Wander</button>
    {:else}
      <a class="wander" href="/?surprise">{@render wanderGlyph()}Wander</a>
    {/if}
    <button type="button" class="menu" aria-label="Index" aria-haspopup="dialog" onclick={() => indexEl?.showModal()}>
      <svg width="18" height="12" viewBox="0 0 18 12" stroke="currentColor" stroke-width="1.6" aria-hidden="true"
        ><path d="M0 1H18M0 6H18M0 11H12" /></svg
      >
    </button>
  </div>
</header>

{#snippet wanderGlyph()}
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"
    ><path d="M2 12c3-1 4-8 7-8s2 6 5 5" /><circle cx="14" cy="9" r="1.2" fill="currentColor" /></svg
  >
{/snippet}

<!-- A modal dialog: the platform keeps focus inside, closes on Escape and returns focus to "Index". -->
<dialog bind:this={indexEl} class="index" aria-label="Index">
  <div class="index-top">
    <a href="/" class="home" onclick={() => indexEl?.close()}><Wordmark size="phone" /></a>
    <button type="button" class="word" onclick={() => indexEl?.close()}>Close</button>
  </div>
  <div class="index-body">
    {#if onSurprise}
      <button type="button" class="word primary surprise" onclick={surprise}>Wander: open a story by chance</button>
    {/if}
    <ol class="index-list">
      {#each NAV as item (item.id)}
        <li>
          <a href={item.href} aria-current={current === item.id ? "page" : undefined} onclick={() => indexEl?.close()}>
            <span class="entry">{item.label}</span>
            <span class="line">{item.line}</span>
          </a>
        </li>
      {/each}
    </ol>
    <div class="index-foot">
      <nav aria-label="About the atlas" class="more">
        {#each MORE as item (item.id)}
          <a href={item.href} aria-current={current === item.id ? "page" : undefined} onclick={() => indexEl?.close()}
            >{item.label}</a
          >
        {/each}
      </nav>
      <div class="pages" role="group" aria-label="Pages">
        <span class="label">Pages</span>
        <button type="button" class="word" aria-pressed={!dark} onclick={() => setTheme("light")}>Day</button>
        <button type="button" class="word" aria-pressed={dark} onclick={() => setTheme("dark")}>Night</button>
      </div>
    </div>
  </div>
</dialog>

<style>
  /* Daylight header: 72px, wordmark left, five words centred, search line and Wander right. */
  .site-header {
    position: relative;
    flex: none;
    height: var(--header-h);
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    padding: 0 var(--s-8);
    border-bottom: 1px solid var(--line);
    background: var(--paper);
    z-index: 20;
  }
  .home {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    min-height: var(--touch);
    color: var(--ink);
  }
  .home:hover {
    color: var(--ink);
  }
  .narrow {
    display: none;
  }
  .nav {
    display: flex;
    gap: 34px;
    font-size: var(--fs-ui);
    font-weight: 450;
  }
  .nav a {
    position: relative;
    padding: 6px 0;
    color: var(--muted);
  }
  .nav a:hover {
    color: var(--ink);
  }
  .nav a[aria-current="page"] {
    color: var(--ink);
  }
  /* The current place: a 4px vermilion point under the word, the same point as the mark's. */
  .nav a[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 50%;
    bottom: -6px;
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: 50%;
    background: var(--rubric);
  }
  .actions {
    justify-self: end;
    display: flex;
    align-items: center;
    gap: var(--s-6);
    min-width: 0;
    white-space: nowrap;
  }
  /* The search line: an italic serif prompt on a hairline, the "/" key shown as a small keycap. */
  .actions :global(.search-line) {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 230px;
    height: 36px;
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--line-strong);
    background: none;
    color: var(--faint);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-ui);
    text-align: left;
    transition: border-color var(--t-quick) ease;
  }
  .actions :global(.search-line:hover) {
    color: var(--muted);
    border-bottom-color: var(--ink);
  }
  .actions :global(.search-line svg) {
    color: var(--muted);
    flex: none;
  }
  .actions :global(.search-line .hint) {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .actions :global(.search-line kbd) {
    font: var(--type-label);
    font-style: normal;
    color: var(--ghost);
    border: 1px solid var(--line-2);
    border-radius: 3px;
    padding: 1px 5px;
  }
  .wander {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: var(--touch);
    padding: 0;
    border: 0;
    background: none;
    color: var(--rubric);
    font-size: var(--fs-ui);
    font-weight: 500;
  }
  .wander:hover {
    color: var(--rubric-ink);
  }
  .menu {
    display: grid;
    place-items: center;
    width: var(--touch);
    height: var(--touch);
    margin-right: -12px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
  }
  .menu:hover {
    color: var(--ink);
  }

  .index {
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
  .index::backdrop {
    background: var(--paper);
  }
  .index-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: var(--header-h);
    padding: 0 var(--s-8);
    padding-top: env(safe-area-inset-top);
    border-bottom: 1px solid var(--line);
  }
  .index-body {
    max-width: 1100px;
    margin: 0 auto;
    padding: var(--s-8) var(--s-8) max(40px, env(safe-area-inset-bottom));
  }
  .surprise {
    margin-bottom: var(--s-6);
  }
  .index-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 56px;
    border-top: 1px solid var(--ink);
  }
  .index-list li {
    border-bottom: 1px solid var(--line);
  }
  .index-list a {
    display: block;
    padding: 17px 0 18px;
    color: var(--ink);
  }
  .entry {
    display: block;
    font: var(--type-item);
    letter-spacing: -0.008em;
  }
  .index-list a:hover .entry,
  .index-list a[aria-current="page"] .entry {
    color: var(--rubric);
  }
  .line {
    display: block;
    margin-top: 6px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .index-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px 32px;
    margin-top: var(--s-6);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 0 28px;
  }
  .more a {
    display: inline-flex;
    align-items: center;
    min-height: var(--touch);
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  .more a:hover {
    color: var(--ink);
  }
  .pages {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .pages .label {
    color: var(--faint);
  }
  .pages .word {
    color: var(--muted);
  }
  .pages .word[aria-pressed="true"] {
    color: var(--ink);
    text-decoration-color: var(--rubric);
  }

  @media (max-width: 1180px) {
    .actions :global(.search-line) {
      width: 180px;
    }
    .nav {
      gap: 24px;
    }
  }
  @media (max-width: 1023px) {
    .site-header {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .nav {
      display: none;
    }
  }
  /* Phone (Daylight Phone board): 56px, the wordmark at 22px, then two 44px icon doors. */
  @media (max-width: 760px) {
    /* Above the home page's story sheet (30) and year dock (31), so the full-screen search that
       opens from the header is never drawn underneath them. */
    .site-header {
      z-index: 32;
      height: 56px;
      padding: 0 var(--s-5);
      padding-top: env(safe-area-inset-top);
      box-sizing: content-box;
    }
    .wide {
      display: none;
    }
    .narrow {
      display: inline-flex;
    }
    .actions {
      gap: var(--s-1);
      margin-right: -12px;
    }
    .actions :global(.search-line) {
      width: var(--touch);
      height: var(--touch);
      justify-content: center;
      border: 0;
      color: var(--ink);
    }
    .actions :global(.search-line svg) {
      width: 18px;
      height: 18px;
      color: var(--ink);
    }
    .actions :global(.search-line .hint),
    .actions :global(.search-line kbd) {
      display: none;
    }
    .wander {
      display: none;
    }
    .menu {
      margin-right: 0;
      color: var(--ink);
    }
    .index-top {
      min-height: 56px;
      padding-left: var(--s-5);
      padding-right: var(--s-5);
    }
    .index-body {
      padding: var(--s-5) var(--s-5) max(32px, env(safe-area-inset-bottom));
    }
    .index-list {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
