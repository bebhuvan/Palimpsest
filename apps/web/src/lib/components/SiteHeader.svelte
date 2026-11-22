<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";
import Icon from "./Icon.svelte";

interface Props {
  /** Right-hand side: the home page passes its live search; other pages get a search link. */
  actions?: Snippet;
  current?: "explore" | "trails" | "dossiers" | "about";
  query?: string;
}

const { actions, current, query = "" }: Props = $props();
let menuOpen = $state(false);

const THEME_KEY = "atlas-theme";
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
  { id: "trails", label: "Trails", href: "/explore#trails" },
  { id: "dossiers", label: "Dossiers", href: "/explore#dossiers" },
  { id: "about", label: "About", href: "/about" },
] as const;
</script>

<header class="site-header">
  <a href="/" class="brand" aria-label="Atlas of When, home">
    <!-- The astrolabe: the instrument that joined sky, place and hour, shared from Alexandria to
         Baghdad to Toledo. Limb, offset ecliptic, and the vermilion rule. -->
    <svg class="mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="4.1" r="1.75" class="ink thin" />
      <circle cx="16" cy="17.6" r="11.4" class="ink" />
      <circle cx="16" cy="17.6" r="9.4" class="ink hair" />
      <circle cx="16" cy="15.3" r="6.1" class="ink thin" />
      <path d="M16 6.2v1.6M16 27.4v1.6M4.6 17.6h1.6M25.8 17.6h1.6" class="ink thin" />
      <path d="M7.4 24.6 24.6 10.6" class="rule" />
      <circle cx="16" cy="17.6" r="1.6" class="hub" />
    </svg>
    <span class="brand-name">Atlas<em>of</em>When</span>
  </a>

  <nav aria-label="Primary" class="primary" class:open={menuOpen}>
    {#each NAV as item (item.id)}
      <a href={item.href} aria-current={current === item.id ? "page" : undefined}>{item.label}</a>
    {/each}
  </nav>

  <div class="actions">
    {#if actions}
      {@render actions()}
    {:else}
      <form class="search-field" action="/explore" method="get" role="search">
        <span class="gz-medal"><Icon name="search" size={18} /></span>
        <label class="visually-hidden" for="site-search">Search the atlas</label>
        <input id="site-search" name="q" type="search" value={query} placeholder="Search people, places, letters, years" />
      </form>
      <a class="search-link gz-medal" href="/explore" aria-label="Search"><Icon name="search" size={20} /></a>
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
    gap: 13px;
    color: var(--ink);
  }
  .brand:hover {
    color: var(--ink);
  }
  .mark {
    flex: none;
    width: 36px;
    height: 36px;
    overflow: visible;
  }
  .mark .ink {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
  }
  .mark .thin {
    stroke-width: 1.2;
  }
  .mark .hair {
    stroke-width: 0.8;
    opacity: 0.6;
  }
  .mark .rule {
    stroke: var(--rubric);
    stroke-width: 1.8;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .mark .hub {
    fill: var(--rubric);
  }
  .brand-name {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .brand-name em {
    font-size: 1.3em;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    margin: 0 0.3em 0 0.1em;
    color: var(--rubric);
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
    width: 36px;
    height: 36px;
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
    .site-header {
      min-height: 60px;
      gap: 8px;
      padding: 6px 10px 6px 16px;
    }
    .mark {
      width: 30px;
      height: 30px;
    }
    .brand-name {
      font-size: 14px;
      letter-spacing: 0.18em;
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
      display: inline-grid;
    }
  }
</style>
