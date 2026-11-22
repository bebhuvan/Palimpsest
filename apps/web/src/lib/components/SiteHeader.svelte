<script lang="ts">
import type { Snippet } from "svelte";
import Icon from "./Icon.svelte";

interface Props {
  /** Right-hand side: the home page passes its live search; other pages get a search link. */
  actions?: Snippet;
  current?: "explore" | "trails" | "dossiers" | "about";
  query?: string;
}

const { actions, current, query = "" }: Props = $props();
let menuOpen = $state(false);

const NAV = [
  { id: "explore", label: "Explore", href: "/explore" },
  { id: "trails", label: "Trails", href: "/explore#trails" },
  { id: "dossiers", label: "Dossiers", href: "/explore#dossiers" },
  { id: "about", label: "About", href: "/about" },
] as const;
</script>

<header class="site-header">
  <a href="/" class="brand" aria-label="Atlas of When, home">
    <span class="mark"><Icon name="globe" size={20} /></span>
    <span class="brand-name">Atlas <em>of</em> When</span>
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
        <span class="gz-medal"><Icon name="search" size={16} /></span>
        <label class="visually-hidden" for="site-search">Search the atlas</label>
        <input id="site-search" name="q" type="search" value={query} placeholder="Search people, places, letters, years" />
      </form>
      <a class="search-link gz-medal" href="/explore" aria-label="Search"><Icon name="search" size={16} /></a>
    {/if}
    <button
      type="button"
      class="menu-btn"
      aria-label={menuOpen ? "Close menu" : "Open menu"}
      aria-expanded={menuOpen}
      onclick={() => (menuOpen = !menuOpen)}
    >
      <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
        {#if menuOpen}
          <path d="M3 1l12 12M15 1L3 13" stroke="#0F1A3A" stroke-width="1.6" stroke-linecap="round"></path>
        {:else}
          <path d="M1 1h16M1 7h16M1 13h16" stroke="#0F1A3A" stroke-width="1.6" stroke-linecap="round"></path>
        {/if}
      </svg>
    </button>
  </div>
</header>

<style>
  .site-header {
    position: relative;
    flex: none;
    min-height: 66px;
    display: flex;
    align-items: center;
    gap: 40px;
    padding: 10px 28px;
    border-bottom: 1px solid var(--line);
    background: var(--paper);
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--ink);
  }
  .brand:hover {
    color: var(--ink);
  }
  .mark {
    width: 38px;
    height: 38px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 1px solid var(--ink);
    box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--line-strong);
    color: var(--ink);
  }
  .brand-name {
    font-family: var(--serif);
    font-size: 22px;
    font-weight: 500;
    letter-spacing: -0.012em;
    white-space: nowrap;
  }
  .brand-name em {
    font-weight: 400;
    color: var(--ink-2);
  }
  .primary {
    display: flex;
    gap: 28px;
    font-family: var(--serif);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .primary a {
    padding: 6px 0;
    border-bottom: 1px solid transparent;
    color: var(--ink-2);
  }
  .primary a:hover {
    color: var(--ink);
  }
  .primary a[aria-current="page"] {
    color: var(--ink);
    border-bottom-color: var(--ink);
  }
  .actions {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 18px;
    min-width: 0;
  }
  .search-field {
    flex: 0 1 380px;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .search-field .gz-medal {
    --medal-size: 32px;
  }
  .search-field input {
    flex: 1;
    min-width: 0;
    height: 36px;
    border: 0;
    border-bottom: 1px solid transparent;
    outline: 0;
    background: transparent;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
  }
  .search-field input:focus {
    border-bottom-color: var(--ink);
    font-style: normal;
  }
  .search-field input::placeholder {
    color: var(--muted);
  }
  .search-link {
    display: none;
  }
  .menu-btn {
    display: none;
    width: 44px;
    height: 44px;
    border: 0;
    background: transparent;
    align-items: center;
    justify-content: center;
  }
  @media (max-width: 860px) {
    .site-header {
      min-height: 58px;
      gap: 8px;
      padding: 6px 10px 6px 14px;
    }
    .mark {
      width: 32px;
      height: 32px;
    }
    .brand-name {
      font-size: 19px;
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
      padding: 6px 16px 12px;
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
      font-size: 16px;
      border-bottom: 1px solid var(--line);
    }
    .primary a[aria-current="page"] {
      border-bottom-color: var(--line);
    }
    .search-field {
      display: none;
    }
    .search-link {
      display: inline-grid;
    }
  }
</style>
