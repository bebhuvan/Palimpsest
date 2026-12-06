<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";

interface Props {
  /** The home page passes its live search in place of the "Search" link. */
  actions?: Snippet;
  /** The home page's "Surprise me", offered again at the top of the index. */
  onSurprise?: () => void;
  current?: "explore" | "culture" | "realms" | "trails" | "dossiers" | "about";
}

const { actions, onSurprise, current }: Props = $props();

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

const NAV = [
  { id: "explore", label: "Explore", href: "/explore", line: "Search people, places, letters and years" },
  { id: "culture", label: "Culture", href: "/culture", line: "What was made, sung and printed in any year" },
  { id: "realms", label: "Realms", href: "/polity", line: "Every state and empire on the map, with its almanac" },
  { id: "trails", label: "Trails", href: "/explore#trails", line: "Everyday things and the roads they travelled" },
  { id: "dossiers", label: "Dossiers", href: "/explore#dossiers", line: "One place at one moment, read closely" },
] as const;

const MORE = [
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
  <a href="/" class="wordmark">Palimpsest</a>

  <nav aria-label="Primary" class="nav">
    {#each NAV as item (item.id)}
      <a href={item.href} aria-current={current === item.id ? "page" : undefined}>{item.label}</a>
    {/each}
  </nav>

  <div class="actions">
    {#if actions}
      {@render actions()}
    {:else if current !== "explore"}
      <!-- Explore carries its own search box; a second door to it there would only compete. -->
      <a class="word" href="/explore">Search</a>
    {/if}
    <button type="button" class="word" aria-haspopup="dialog" onclick={() => indexEl?.showModal()}>Index</button>
  </div>
</header>

<!-- A modal dialog: the platform keeps focus inside, closes on Escape and returns focus to "Index". -->
<dialog bind:this={indexEl} class="index night" aria-label="Index">
  <div class="index-top">
    <a href="/" class="wordmark" onclick={() => indexEl?.close()}>Palimpsest</a>
    <button type="button" class="word" onclick={() => indexEl?.close()}>Close</button>
  </div>
  <div class="index-body">
    {#if onSurprise}
      <button type="button" class="word primary surprise" onclick={surprise}>Surprise me: open a story at random</button>
    {/if}
    <ol class="index-list">
      <li>
        <a href="/" onclick={() => indexEl?.close()}>
          <span class="entry">The globe</span>
          <span class="line">The world in any year, scrubbed through time</span>
        </a>
      </li>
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
  .site-header {
    position: relative;
    flex: none;
    min-height: 64px;
    display: flex;
    align-items: center;
    gap: 44px;
    padding: 6px 28px;
    border-bottom: 1px solid var(--line);
    background: var(--paper);
    z-index: 20;
  }
  .wordmark {
    font: var(--type-heading);
    line-height: 1;
    white-space: nowrap;
    color: var(--ink);
  }
  .wordmark:hover {
    color: var(--ink);
  }
  .nav {
    font: var(--type-label);
    display: flex;
    gap: 28px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .nav a {
    position: relative;
    padding: 6px 0;
    color: var(--ink-2);
  }
  .nav a:hover,
  .nav a[aria-current="page"] {
    color: var(--ink);
  }
  .nav a[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: var(--rubric);
  }
  .actions {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 28px;
    min-width: 0;
    white-space: nowrap;
  }
  .actions > :global(*) {
    flex-shrink: 0;
  }

  .index {
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .index::backdrop {
    background: var(--night);
  }
  .index-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 64px;
    padding: 6px 28px;
    padding-top: max(6px, env(safe-area-inset-top));
    border-bottom: 1px solid var(--line);
  }
  .index-body {
    max-width: 1100px;
    margin: 0 auto;
    padding: 40px 28px max(40px, env(safe-area-inset-bottom));
  }
  .surprise {
    margin-bottom: 24px;
  }
  .index-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 56px;
    counter-reset: entry;
  }
  .index-list li {
    border-top: 1px solid var(--line);
    counter-increment: entry;
  }
  .index-list a {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr);
    column-gap: 12px;
    padding: 18px 0 20px;
    color: var(--ink);
  }
  .index-list a::before {
    content: counter(entry, decimal-leading-zero);
    grid-row: 1 / span 2;
    padding-top: 6px;
    font: var(--type-label);
    color: var(--rubric);
  }
  .entry {
    font: var(--type-title);
  }
  .index-list a:hover .entry,
  .index-list a[aria-current="page"] .entry {
    text-decoration: underline 1px var(--rubric);
    text-underline-offset: 6px;
  }
  .line {
    margin-top: 4px;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .index-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px 32px;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--line);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 0 28px;
  }
  .more a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .pages {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .pages .label {
    color: var(--muted);
  }
  .pages .word {
    color: var(--ink-2);
  }
  .pages .word[aria-pressed="true"] {
    color: var(--ink);
    text-decoration-color: var(--rubric);
  }

  @media (max-width: 1100px) {
    .nav {
      display: none;
    }
  }
  @media (max-width: 860px) {
    /* Above the home page's story sheet (30) and year dock (31), so the full-screen search that
       opens from the header is never drawn underneath them. */
    .site-header {
      z-index: 32;
      min-height: 60px;
      gap: 16px;
      padding: 4px 20px;
    }
    .actions {
      gap: 22px;
    }
    .index-top {
      min-height: 60px;
      padding-left: 20px;
      padding-right: 20px;
    }
    .index-body {
      padding: 20px 20px max(32px, env(safe-area-inset-bottom));
    }
    .index-list {
      grid-template-columns: minmax(0, 1fr);
    }
    .index-list a {
      padding: 14px 0 16px;
    }
    .surprise {
      margin-bottom: 12px;
    }
  }
</style>
