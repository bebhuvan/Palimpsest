<script lang="ts">
  import { onMount } from "svelte";
  import type { SearchEntry, SearchIndex, SearchSection } from "@palimpsest/contracts";
  import { loadSearchIndex } from "$lib/release";
  import { matchEntries, SEARCH_LIMIT, SECTION_LABELS } from "$lib/search";

  let { onclose }: { onclose: () => void } = $props();

  // The index loads once per page load through the fail-closed release chain
  // (checksums verified, I6); a failure is shown honestly and reopening retries.
  let index = $state<SearchIndex | null>(null);
  let error = $state<string | null>(null);
  let query = $state("");
  let active = $state(0);
  let input = $state<HTMLInputElement | null>(null);

  const results = $derived(index ? matchEntries(index, query) : []);
  // Global rank first (search is the universal lens — a query that names a
  // year surfaces the year door above records that merely mention it), with a
  // section label wherever the section changes.
  const rows = $derived.by(() => {
    const rows: { label?: string; entry: SearchEntry }[] = [];
    let prev: SearchSection | null = null;
    for (const { entry } of results) {
      if (entry.section !== prev) {
        rows.push({ label: SECTION_LABELS[entry.section], entry });
        prev = entry.section;
      } else {
        rows.push({ entry });
      }
    }
    return rows;
  });
  const flat = $derived(results);

  $effect(() => {
    void query;
    active = 0;
  });

  onMount(() => {
    input?.focus();
    loadSearchIndex().then(
      (loaded) => (index = loaded),
      (err) => {
        const message = err instanceof Error ? err.message : String(err);
        // Absence and drift are different honest states: an older release has
        // no index at all; a checksum failure refuses to render (I6).
        error = /is not in release|missing from build/.test(message)
          ? "This release predates the search index — search arrives with the next published build."
          : `The search index failed its integrity check, so nothing is shown — that is the contract, not a bug. ${message}`;
      },
    );
  });

  function move(delta: number): void {
    if (flat.length === 0) return;
    active = (active + delta + flat.length) % flat.length;
    document.getElementById("search-active")?.scrollIntoView({ block: "nearest" });
  }

  function go(): void {
    const hit = flat[active];
    if (hit) window.location.href = hit.entry.href;
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") onclose();
    else if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go();
    }
  }

  // Escape works wherever focus sits, not only in the input.
  function onwindowkeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") onclose();
  }
</script>

<svelte:window onkeydown={onwindowkeydown} />

<!--
  The search overlay (P1 ⑮): the universal lens over the published doors.
  Everything it shows comes from the release's checksum-verified index —
  no live queries, no guesses (I6). Results are plain doors; navigation is
  an ordinary page load.
-->
<div
  class="backdrop"
  role="presentation"
  onclick={(event) => {
    if (event.target === event.currentTarget) onclose();
  }}
>
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Search the archive">
    <header>
      <input
        bind:this={input}
        bind:value={query}
        onkeydown={onkeydown}
        type="search"
        placeholder="Search records, years, places…"
        aria-label="Search records, years, places"
        autocomplete="off"
      />
      <button type="button" class="close" aria-label="Close search" onclick={onclose}>×</button>
    </header>

    {#if error}
      <p class="state">{error}</p>
    {:else if !index}
      <p class="state">Loading the index…</p>
    {:else if flat.length === 0}
      <p class="state">
        Nothing in the archive matches “{query}”. The archive holds what it
        holds — {index.entries.length} doors, no more.
      </p>
    {:else}
      <ul class="results">
        {#each rows as row (row.entry.href)}
          {@const isActive = flat[active]?.entry.href === row.entry.href}
          {#if row.label}
            <li class="group-label" aria-hidden="true">{row.label}</li>
          {/if}
          <li class="result" class:active={isActive} id={isActive ? "search-active" : undefined}>
            <a href={row.entry.href}>
              <span class="title">{row.entry.title}</span>
              <span class="detail">{row.entry.detail}</span>
            </a>
          </li>
        {/each}
      </ul>
      {#if results.length >= SEARCH_LIMIT}
        <p class="state more">Showing the first {results.length} — refine the query if what you seek is missing.</p>
      {/if}
    {/if}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(26, 23, 18, 0.4);
    z-index: 10;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 8vh 1rem 1rem;
  }
  .overlay {
    width: min(34rem, 100%);
    max-height: 75vh;
    display: flex;
    flex-direction: column;
    background: #faf8f4;
    border: 1px solid #b9b2a4;
    font-family: Georgia, "Times New Roman", serif;
    color: #1a1712;
  }
  header {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.6rem 0.75rem;
    border-bottom: 1px solid #e3ddd0;
  }
  input {
    flex: 1;
    border: none;
    background: none;
    font: inherit;
    font-size: 1.05rem;
    color: inherit;
    outline: none;
  }
  .close {
    border: none;
    background: none;
    font-size: 1.3rem;
    line-height: 1;
    color: #5b5b56;
    cursor: pointer;
    padding: 0.2rem 0.45rem;
  }
  .close:hover {
    color: #1a1712;
  }
  .state {
    margin: 0;
    padding: 1rem 1.1rem;
    color: #5b5b56;
    font-size: 0.95rem;
  }
  .more {
    border-top: 1px solid #e3ddd0;
    font-size: 0.8rem;
  }
  .results {
    list-style: none;
    margin: 0;
    padding: 0.25rem 0 0.5rem;
    overflow-y: auto;
  }
  .group-label {
    text-transform: uppercase;
    letter-spacing: 0.14em;
    font-size: 0.66rem;
    color: #8a7f6d;
    padding: 0.7rem 1.1rem 0.25rem;
  }
  .result a {
    display: block;
    padding: 0.35rem 1.1rem;
    text-decoration: none;
    color: inherit;
  }
  .result.active {
    background: #efe9dd;
  }
  .title {
    display: block;
    font-size: 1rem;
  }
  .detail {
    display: block;
    font-size: 0.82rem;
    color: #6d655a;
    overflow: hidden;
    display: -webkit-box;
    line-clamp: 1;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
  }
</style>
