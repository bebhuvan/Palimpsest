<script lang="ts">
import type { Snippet } from "svelte";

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
  <a href="/" class="brand">
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="11.5" fill="none" stroke="#0F1A3A" stroke-width="1.2"></circle>
      <path d="M13 1.5c-3.6 3-5.4 6.9-5.4 11.5s1.8 8.5 5.4 11.5" fill="none" stroke="#0F1A3A" stroke-width="1"></path>
      <path d="M2.2 9.2h21.6M2.2 16.8h21.6" stroke="#0F1A3A" stroke-width="1"></path>
      <path d="M13 1.5c3.6 3 5.4 6.9 5.4 11.5" fill="none" stroke="#2443C9" stroke-width="1.6"></path>
    </svg>
    <span class="brand-name">Atlas of When</span>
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
        <svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.8" fill="none" stroke="#5E6982" stroke-width="1.5"></circle><path d="M12.4 12.4l3.6 3.6" stroke="#5E6982" stroke-width="1.5" stroke-linecap="round"></path></svg>
        <label class="visually-hidden" for="site-search">Search the atlas</label>
        <input id="site-search" name="q" type="search" value={query} placeholder="Search people, places, letters, years" />
      </form>
      <a class="search-link" href="/explore" aria-label="Search">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.8" fill="none" stroke="#0F1A3A" stroke-width="1.5"></circle><path d="M12.4 12.4l3.6 3.6" stroke="#0F1A3A" stroke-width="1.5" stroke-linecap="round"></path></svg>
      </a>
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
    min-height: 68px;
    display: flex;
    align-items: center;
    gap: 28px;
    padding: 10px 28px;
    border-bottom: 1px solid var(--line);
    background: var(--paper);
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 11px;
    color: var(--ink);
  }
  .brand:hover {
    color: var(--ink);
  }
  .brand-name {
    font-family: var(--serif);
    font-size: 21px;
    font-weight: 500;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  .primary {
    display: flex;
    gap: 22px;
    font-size: 14.5px;
    font-weight: 500;
  }
  .primary a {
    color: var(--ink-2);
  }
  .primary a:hover,
  .primary a[aria-current="page"] {
    color: var(--ink);
  }
  .actions {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    min-width: 0;
  }
  .search-field {
    flex: 1 1 320px;
    max-width: 520px;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 14px;
    border: 1px solid transparent;
    border-radius: var(--r-input);
    background: var(--field);
  }
  .search-field:focus-within {
    background: var(--paper);
    border-color: #c9d2ea;
    box-shadow: 0 0 0 4px rgba(36, 67, 201, 0.08);
  }
  .search-field input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 15px;
  }
  .search-field input::placeholder {
    color: var(--muted);
  }
  .search-link {
    display: none;
    width: 44px;
    height: 44px;
    align-items: center;
    justify-content: center;
  }
  .menu-btn {
    display: none;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: var(--r-input);
    background: transparent;
    align-items: center;
    justify-content: center;
  }
  @media (max-width: 860px) {
    .site-header {
      min-height: 56px;
      gap: 8px;
      padding: 6px 12px 6px 16px;
    }
    .brand svg {
      width: 22px;
      height: 22px;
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
    .primary a:last-child {
      border-bottom: 0;
    }
    .search-field {
      display: none;
    }
    .search-link {
      display: flex;
    }
  }
</style>
