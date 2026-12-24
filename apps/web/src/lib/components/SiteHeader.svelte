<script lang="ts">
import type { Snippet } from "svelte";
import { onMount } from "svelte";
import Icon, { type IconName } from "./Icon.svelte";
import OfflineMap from "./OfflineMap.svelte";
import PalimpsestMark from "./PalimpsestMark.svelte";
import Wordmark from "./Wordmark.svelte";

interface Props {
  /** The home page passes its live search in place of the search line that links to Explore. */
  search?: Snippet;
  /** The home page's Wander (open a story by chance); elsewhere Wander goes home and does it there. */
  onSurprise?: () => void;
  /** Lie clear over what is beneath: a bright sea or a dark one. */
  over?: "bright" | "dark" | undefined;
  current?: "atlas" | "explore" | "culture" | "realms" | "trails" | "dossiers" | "world" | "people" | "notebook" | "about";
}

const { search, onSurprise, over, current }: Props = $props();

const THEME_KEY = "palimpsest-theme";
let dark = $state(false);
let indexEl: HTMLDialogElement | undefined = $state();
let indexOpened = $state(false);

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
// Each carries its engraved icon for the Index sheet.
const NAV: readonly { id: string; label: string; href: string; line: string; icon: IconName }[] = [
  { id: "atlas", label: "Atlas", href: "/atlas", line: "The world in any year, on the globe", icon: "globe" },
  { id: "dossiers", label: "Dossiers", href: "/explore#dossiers", line: "One place at one moment, read closely", icon: "quill" },
  { id: "realms", label: "Realms", href: "/polity", line: "Every state and empire on the map, with its almanac", icon: "peoples" },
  { id: "trails", label: "Trails", href: "/explore#trails", line: "Everyday things and the roads they travelled", icon: "routes" },
  { id: "culture", label: "Culture", href: "/culture", line: "What was made, sung and printed in any year", icon: "beliefs" },
];

const MORE = [
  { id: "world", label: "Years side by side", href: "/world" },
  { id: "people", label: "People by lifetime", href: "/entity" },
  { id: "notebook", label: "Your notebook", href: "/notebook" },
  { id: "stories", label: "Short histories", href: "/stories" },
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
<header class="site-header" class:own-day={over} class:over class:bright={over === "bright"} class:dark={over === "dark"}>
  <a href="/" class="home">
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
      <a class="wander" href="/atlas?surprise">{@render wanderGlyph()}Wander</a>
    {/if}
    <button type="button" class="menu" aria-label="Index" aria-haspopup="dialog" onclick={() => {
        indexOpened = true;
        indexEl?.showModal();
      }}>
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

<!-- A modal dialog: the platform keeps focus inside, closes on Escape and returns focus to "Index".
     Laid out like an atlas's index page: the search line, the five ways in with their engraved
     icons, Wander in vermilion, then the colophon pages and the Day / Night choice. -->
<dialog bind:this={indexEl} class="index" aria-label="Index">
  <div class="index-top">
    <a href="/" class="home" onclick={() => indexEl?.close()}><Wordmark size="phone" /></a>
    <button type="button" class="shut" onclick={() => indexEl?.close()}
      ><Icon name="close" size={18} /><span class="visually-hidden">Close the index</span></button
    >
  </div>
  <div class="index-body">
    <a class="find" href="/explore" onclick={() => indexEl?.close()}>
      <Icon name="search" size={20} />
      <span>People, places, years</span>
    </a>

    <h2 class="label sec">The atlas</h2>
    <ol class="index-list">
      {#each NAV as item (item.id)}
        <li>
          <a href={item.href} aria-current={current === item.id ? "page" : undefined} onclick={() => indexEl?.close()}>
            <span class="glyph"><Icon name={item.icon} size={22} /></span>
            <span class="words">
              <span class="entry">{item.label}</span>
              <span class="line">{item.line}</span>
            </span>
            <span class="go"><Icon name="arrow" size={16} /></span>
          </a>
        </li>
      {/each}
    </ol>

    {#if onSurprise}
      <button type="button" class="chance" onclick={surprise}>{@render chanceRow()}</button>
    {:else}
      <a class="chance" href="/atlas?surprise" onclick={() => indexEl?.close()}>{@render chanceRow()}</a>
    {/if}

    <div class="index-foot">
      <div>
        <h2 class="label sec">About the atlas</h2>
        <nav aria-label="About the atlas" class="more">
          {#each MORE as item (item.id)}
            <a href={item.href} aria-current={current === item.id ? "page" : undefined} onclick={() => indexEl?.close()}
              >{item.label}</a
            >
          {/each}
        </nav>
      </div>
      <div>
        <h2 class="label sec" id="pages-label">Pages</h2>
        <div class="pages" role="group" aria-labelledby="pages-label">
          <button type="button" class="word" aria-pressed={!dark} onclick={() => setTheme("light")}>Day</button>
          <button type="button" class="word" aria-pressed={dark} onclick={() => setTheme("dark")}>Night</button>
        </div>
        <OfflineMap active={indexOpened}>
          {#snippet heading()}<h2 class="label sec">Offline</h2>{/snippet}
        </OfflineMap>
      </div>
    </div>

    <p class="colophon">
      <PalimpsestMark size={20} />
      <span>An atlas of when. Every story names its sources.</span>
    </p>
  </div>
</dialog>

{#snippet chanceRow()}
  <span class="glyph"><Icon name="wander" size={22} /></span>
  <span class="words">
    <span class="entry">Wander</span>
    <span class="line">Open a story by chance</span>
  </span>
  <span class="go"><Icon name="arrow" size={16} /></span>
{/snippet}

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
  /* Over a cover or the home globe: no band and no rule, one ink for every word. */
  .site-header.over {
    position: absolute;
    inset: 0 0 auto;
    border: 0;
    background: none;
    color: var(--ink);
    transition: color var(--t-panel) ease;
  }
  .site-header.over.bright {
    color-scheme: light;
  }
  .site-header.over.dark {
    color-scheme: dark;
  }
  .over :is(.nav a, .wander, .menu),
  .over .actions :global(.search-line),
  .over .actions :global(.search-line svg) {
    color: var(--ink);
  }
  .over .actions :global(.search-line) {
    border-bottom-color: currentColor;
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
    color: var(--muted);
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
    color: var(--rubric-ink);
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
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: var(--header-h);
    padding: 0 var(--s-8);
    padding-top: env(safe-area-inset-top);
    border-bottom: 1px solid var(--line);
    background: var(--paper);
  }
  /* Close: the same hairline circle as the panel's tools. */
  .shut {
    display: grid;
    place-items: center;
    width: var(--touch);
    height: var(--touch);
    margin-right: -6px;
    padding: 0;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: none;
    color: var(--ink);
  }
  .shut:hover {
    border-color: var(--ink);
  }
  .index-body {
    max-width: 1100px;
    margin: 0 auto;
    padding: var(--s-6) var(--s-8) max(40px, env(safe-area-inset-bottom));
  }
  /* The search line, as in the header: an italic serif prompt on a hairline. */
  .find {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    border-bottom: 1px solid var(--line-strong);
    color: var(--faint);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-item);
  }
  .find:hover {
    color: var(--muted);
    border-bottom-color: var(--ink);
  }
  .find :global(svg) {
    color: var(--ink);
  }
  .sec {
    margin: var(--s-8) 0 0;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--ink);
    color: var(--faint);
  }
  .index-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 56px;
  }
  .index-list li {
    border-bottom: 1px solid var(--line);
  }
  /* A row: the engraved icon in a hairline circle, the name and its line, a faint arrow. */
  .index-list a,
  .chance {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 16px;
    align-items: center;
    gap: 16px;
    width: 100%;
    padding: 16px 0;
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
  }
  .glyph {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 1px solid var(--line);
    border-radius: 50%;
    color: var(--ink-2);
  }
  .entry {
    display: block;
    font: var(--type-item);
    font-size: var(--fs-heading);
    letter-spacing: -0.008em;
  }
  .line {
    display: block;
    margin-top: 3px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .go {
    color: var(--ghost);
    transition: transform var(--t-quick) ease, color var(--t-quick) ease;
  }
  .index-list a:hover .go,
  .chance:hover .go {
    color: var(--ink);
    transform: translateX(3px);
  }
  .index-list a:hover .entry,
  .index-list a[aria-current="page"] .entry {
    color: var(--rubric-ink);
  }
  .index-list a[aria-current="page"] .glyph {
    border-color: var(--ink);
  }
  /* Wander: the one vermilion row, set apart by a rule beneath. */
  .chance {
    border-bottom: 1px solid var(--line);
  }
  .chance .glyph {
    border-color: var(--rubric);
    color: var(--rubric-ink);
  }
  .chance .entry {
    color: var(--rubric-ink);
  }
  .index-foot {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: 0 56px;
  }
  .more {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 24px;
  }
  .more a {
    display: flex;
    align-items: center;
    min-height: var(--touch);
    border-bottom: 1px solid var(--line);
    font-size: var(--fs-ui);
    color: var(--ink-2);
  }
  .more a:hover,
  .more a[aria-current="page"] {
    color: var(--rubric-ink);
  }
  .pages {
    display: flex;
    align-items: center;
    gap: 24px;
    min-height: var(--touch);
  }
  .pages .word {
    color: var(--muted);
    font-size: var(--fs-ui);
  }
  .pages .word[aria-pressed="true"] {
    color: var(--ink);
    text-decoration-color: var(--rubric);
  }
  .colophon {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: var(--s-8) 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-data);
    color: var(--muted);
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
  /* Phone (Daylight Phone board): 56px, the wordmark at 22px, then two 44px icon doors. A phone
     on its side takes the same header: at 390px tall every row of height goes to the map. */
  @media (max-width: 760px), (max-width: 860px) and (max-height: 500px) and (orientation: landscape) {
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
      padding: var(--s-3) var(--s-5) max(32px, env(safe-area-inset-bottom));
    }
    .shut {
      margin-right: -4px;
    }
    .index-list,
    .index-foot {
      grid-template-columns: minmax(0, 1fr);
    }
    .sec {
      margin-top: var(--s-6);
    }
    .index-list a,
    .chance {
      padding: 12px 0;
    }
  }
</style>
