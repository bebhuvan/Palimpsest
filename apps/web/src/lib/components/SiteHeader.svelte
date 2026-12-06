<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";
import PalimpsestMark from "./PalimpsestMark.svelte";
import Icon from "./Icon.svelte";

interface Props {
  /** Right-hand side: the home page passes its live search; other pages get a search link. */
  actions?: Snippet;
  current?: "explore" | "culture" | "realms" | "trails" | "dossiers" | "about";
  query?: string;
}

const { actions, current, query = "" }: Props = $props();
let menuOpen = $state(false);

const THEME_KEY = "palimpsest-theme";
let dark = $state(false);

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

function toggleTheme() {
  dark = !dark;
  const next = dark ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage blocked; the choice lasts for this page only.
  }
}

const NAV = [
  { id: "explore", label: "Explore", href: "/explore" },
  { id: "culture", label: "Culture", href: "/culture" },
  { id: "realms", label: "Realms", href: "/polity" },
  { id: "trails", label: "Trails", href: "/explore#trails" },
  { id: "dossiers", label: "Dossiers", href: "/explore#dossiers" },
  { id: "about", label: "About", href: "/about" },
] as const;
</script>

<header class="site-header">
  <a href="/" class="brand" aria-label="Palimpsest, home">
    <span class="mark"><PalimpsestMark /></span>
    <span class="brand-name">Palimpsest</span>
  </a>

  <nav aria-label="Primary" class="primary" class:open={menuOpen}>
    {#each NAV as item (item.id)}
      <a href={item.href} aria-current={current === item.id ? "page" : undefined}>{item.label}</a>
    {/each}
  </nav>

  <div class="actions">
    {#if actions}
      {@render actions()}
    {:else if current !== "explore"}
      <!-- Explore carries its own search box; a second one in the header would only compete. -->
      <form class="search-field" action="/explore" method="get" role="search">
        <span class="gz-medal"><Icon name="search" size={18} /></span>
        <label class="visually-hidden" for="site-search">Search the atlas</label>
        <input id="site-search" name="q" type="search" value={query} placeholder="Search people, places, letters, years" />
      </form>
      <a class="search-link gz-medal" href="/explore" aria-label="Search"><Icon name="search" size={18} /></a>
    {/if}
    <button
      type="button"
      class="theme-btn"
      aria-label={dark ? "Use light pages" : "Use dark pages"}
      title={dark ? "Light" : "Dark"}
      onclick={toggleTheme}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"></circle>
        <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"></path>
      </svg>
    </button>
    <button
      type="button"
      class="menu-btn"
      aria-label={menuOpen ? "Close menu" : "Open menu"}
      aria-expanded={menuOpen}
      onclick={() => (menuOpen = !menuOpen)}
    >
      <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
        {#if menuOpen}
          <path d="M3 1l12 12M15 1L3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
        {:else}
          <path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
        {/if}
      </svg>
    </button>
  </div>
</header>

<style>
  .site-header {
    position: relative;
    flex: none;
    min-height: 72px;
    display: flex;
    align-items: center;
    gap: 44px;
    padding: 10px 28px;
    border-bottom: 4px double var(--ink);
    background: var(--paper);
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--ink);
  }
  .brand:hover {
    color: var(--ink);
  }
  .mark {
    flex: none;
    display: block;
    width: 32px;
    height: 32px;
  }
  /* The name alone, set in the reading face at a size that holds its own beside the mark. */
  .brand-name {
    font-family: var(--serif);
    font-size: 26px;
    font-weight: 400;
    font-variation-settings: "opsz" 72;
    letter-spacing: -0.012em;
    line-height: 1;
    white-space: nowrap;
  }
  .primary {
    display: flex;
    gap: 30px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .primary a {
    position: relative;
    padding: 6px 0;
    color: var(--ink-2);
    transition: color 180ms ease;
  }
  .primary a::after {
    content: "";
    position: absolute;
    left: 50%;
    right: 50%;
    bottom: 0;
    height: 1.5px;
    background: var(--ink);
    transition:
      left 240ms ease,
      right 240ms ease;
  }
  .primary a:hover {
    color: var(--ink);
  }
  .primary a[aria-current="page"] {
    color: var(--ink);
  }
  .primary a[aria-current="page"]::after,
  .primary a:hover::after {
    left: 0;
    right: 0;
  }
  .actions {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 24px;
    min-width: 0;
    white-space: nowrap;
  }
  @media (max-width: 1100px) {
    .site-header {
      gap: 28px;
    }
    .primary {
      gap: 20px;
    }
    .actions {
      gap: 14px;
    }
  }
  .search-field {
    flex: 0 1 380px;
    display: flex;
    align-items: center;
    gap: 6px;
    border-bottom: 1px solid var(--line-strong);
    transition: border-color 180ms ease;
  }
  .search-field:focus-within {
    border-bottom-color: var(--ink);
  }
  .search-field .gz-medal {
    --medal-size: 30px;
  }
  .search-field input {
    flex: 1;
    min-width: 0;
    height: 38px;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
  }
  .search-field input:focus {
    font-style: normal;
  }
  .search-field input::placeholder {
    color: var(--muted);
  }
  .search-link {
    display: none;
  }
  .theme-btn {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink-2);
    transition:
      color 180ms ease,
      transform 300ms ease;
  }
  .theme-btn:hover {
    color: var(--ink);
    transform: rotate(180deg);
  }
  .menu-btn {
    display: none;
    width: 44px;
    height: 44px;
    border: 0;
    background: transparent;
    color: var(--ink);
    align-items: center;
    justify-content: center;
  }
  @media (max-width: 860px) {
    /* Above the home page's story sheet (30) and year dock (31), so the menu and the full-screen
       search that open from the header are never drawn underneath them. */
    .site-header {
      z-index: 32;
      min-height: 60px;
      gap: 8px;
      padding: 6px 10px 6px 16px;
    }
    .mark {
      width: 30px;
      height: 30px;
    }
    .brand-name {
      font-size: 22px;
    }
    .menu-btn {
      display: flex;
    }
    .primary {
      display: none;
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      flex-direction: column;
      gap: 0;
      padding: 4px 16px 12px;
      background: var(--paper);
      border-bottom: 1px solid var(--line);
      box-shadow: var(--shadow-float);
    }
    .primary.open {
      display: flex;
    }
    .primary a {
      display: flex;
      align-items: center;
      min-height: 48px;
      font-size: 13px;
      border-bottom: 1px solid var(--line);
    }
    .primary a::after {
      display: none;
    }
    .search-field {
      display: none;
    }
    .search-link {
      --medal-size: 44px;
      display: inline-grid;
    }
  }
  /* Phones: every header button keeps its full 44px and a clear gap from its neighbour, so the
     theme switch is never mis-tapped for Surprise me or the menu beside it. */
  @media (max-width: 860px) {
    .actions > :global(*) {
      flex-shrink: 0;
    }
  }
  /* Small phones: the home page puts four buttons beside the name; the name gives up a little size
     so the buttons keep their room (below this they were squeezed together). */
  @media (max-width: 420px) {
    .site-header {
      padding-left: 12px;
    }
    .brand {
      gap: 8px;
    }
    .brand-name {
      font-size: 19px;
    }
  }
  @media (max-width: 380px) {
    .actions {
      gap: 8px;
    }
  }
  /* The buttons keep their 44px, so on the narrowest screens the name gives way to the mark (the
     link keeps its "Palimpsest, home" label); the home page's fourth button needs that room sooner.
     Below this the name ran under the search button. */
  @media (max-width: 310px) {
    .brand-name {
      display: none;
    }
  }
  @media (max-width: 359px) {
    .site-header:has(:global(.search-wrap)) .brand-name {
      display: none;
    }
  }
  /* Below this width the full search field crowds the menu; the search page is one tap away. */
  @media (max-width: 1100px) {
    .search-field {
      display: none;
    }
    .search-link {
      display: inline-grid;
    }
  }
</style>
