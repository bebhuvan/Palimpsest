<script lang="ts">
import {
  type AtlasIndex,
  formatYear,
  LENS_META,
  MAP_LENSES,
  type MapLens,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";

interface Props {
  index: AtlasIndex;
  lens: MapLens;
  activeSlug: string | null;
  onSelectLens: (lens: MapLens) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onSurpriseMe: () => void;
}

const { index, lens, activeSlug, onSelectLens, onSelectDossier, onSurpriseMe }: Props = $props();

let query = $state("");
let searchOpen = $state(false);
let searchInput: HTMLInputElement | undefined = $state();

const results = $derived.by(() => {
  const q = query.trim().toLowerCase();
  const baseDossiers = index.dossiers.map((d) => ({
    kind: "dossier" as const,
    slug: d.slug,
    title: d.title,
    meta: `${REGION_LABELS[d.region]} · ${d.eraLabel}`,
    year: d.focalYear,
  }));
  const baseBeacons = index.beacons.map((b) => ({
    kind: "beacon" as const,
    slug: b.dossierSlug,
    title: `${b.placeLabel} — ${b.title}`,
    meta: `${formatYear(b.year)} · ${LENS_META[b.lens].shortLabel}`,
    year: b.year,
  }));
  const all = [...baseDossiers, ...baseBeacons];
  if (q === "") return all.slice(0, 8);
  return all
    .filter((item) => item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q))
    .slice(0, 10);
});

function handleKeydown(ev: KeyboardEvent) {
  if (ev.key === "/" && document.activeElement?.tagName !== "INPUT") {
    ev.preventDefault();
    searchOpen = true;
    queueMicrotask(() => searchInput?.focus());
  } else if (ev.key === "Escape") {
    searchOpen = false;
  }
}
</script>

<svelte:window onkeydown={handleKeydown} />

<header class="topbar">
  <div class="brand">
    <a href="/" class="brand-link">
      <span class="brand-mark">◈</span>
      <span class="serif brand-title">Atlas <em>of</em> When</span>
    </a>
    <span class="corpus-pill tabular" title="Seeded datasets compiled offline">
      {index.stats.politiesCount.toLocaleString()} polities · {index.stats.citiesCount.toLocaleString()} cities · {index.stats.languagesCount.toLocaleString()} tongues
    </span>
  </div>

  <nav class="lens-bar" aria-label="Spatial Lenses">
    {#each MAP_LENSES as id (id)}
      {@const meta = LENS_META[id]}
      <button
        type="button"
        class="lens-btn"
        class:active={lens === id}
        style:--lens-color={meta.color}
        title={meta.question}
        onclick={() => onSelectLens(id)}
      >
        <span class="lens-dot"></span>
        <span>{meta.label}</span>
      </button>
    {/each}
  </nav>

  <div class="actions">
    <div class="search-wrap">
      <button type="button" class="search-trigger" onclick={() => (searchOpen = !searchOpen)}>
        <span>Search places, letters, eras</span>
        <kbd>/</kbd>
      </button>
      {#if searchOpen}
        <div class="search-popover">
          <input
            bind:this={searchInput}
            bind:value={query}
            type="search"
            placeholder="Search Bantam, 1543, Mansa Musa, Vijayanagara..."
            class="search-input"
          />
          <ul class="search-list">
            {#each results as item (`${item.kind}-${item.slug}-${item.title}`)}
              <li>
                <button
                  type="button"
                  class="search-row"
                  class:current={activeSlug === item.slug}
                  onclick={() => {
                    searchOpen = false;
                    onSelectDossier(item.slug, item.year);
                  }}
                >
                  <span class="row-title">{item.title}</span>
                  <span class="row-meta">{item.meta}</span>
                </button>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>

    <button type="button" class="surprise-btn" onclick={onSurpriseMe}>
      Surprise me ✦
    </button>
  </div>
</header>

<style>
  .topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 16px;
    padding: 9px 16px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .brand-link {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--ink);
    text-decoration: none;
  }
  .brand-mark {
    color: var(--accent-conflict);
    font-size: 18px;
  }
  .brand-title {
    font-size: 19px;
    font-weight: 700;
  }
  .corpus-pill {
    font-size: 11.5px;
    color: var(--ink-muted);
    background: var(--bg-subtle);
    padding: 3px 8px;
    border-radius: 999px;
  }
  .lens-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .lens-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-surface);
    font-size: 12.5px;
    font-weight: 500;
    color: var(--ink-secondary);
    transition: all 0.14s ease;
  }
  .lens-btn:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .lens-btn.active {
    background: var(--ink);
    color: #ffffff;
    border-color: var(--ink);
  }
  .lens-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--lens-color);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    position: relative;
  }
  .search-wrap {
    position: relative;
  }
  .search-trigger {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg-canvas);
    color: var(--ink-muted);
    font-size: 12.5px;
  }
  .search-trigger kbd {
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    padding: 0 5px;
    font-size: 11px;
    background: var(--bg-surface);
  }
  .search-popover {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    width: 340px;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    box-shadow: var(--shadow-lg);
    padding: 8px;
    z-index: 40;
  }
  .search-input {
    width: 100%;
    padding: 7px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    font-size: 13px;
    outline: none;
  }
  .search-input:focus {
    border-color: var(--accent-realms);
  }
  .search-list {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    max-height: 290px;
    overflow-y: auto;
  }
  .search-row {
    width: 100%;
    text-align: left;
    border: none;
    background: transparent;
    padding: 7px 8px;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .search-row:hover,
  .search-row.current {
    background: var(--bg-subtle);
  }
  .row-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
  }
  .row-meta {
    font-size: 11.5px;
    color: var(--ink-muted);
  }
  .surprise-btn {
    padding: 6px 12px;
    border-radius: 7px;
    border: 1px solid var(--accent-conflict);
    background: var(--accent-conflict);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 600;
  }
  .surprise-btn:hover {
    filter: brightness(1.06);
  }
</style>
