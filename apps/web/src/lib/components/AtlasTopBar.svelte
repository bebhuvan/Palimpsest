<script lang="ts">
import {
  type ArchivesIndex,
  type AtlasIndex,
  type Coords,
  type EntitySummary,
  formatYear,
  type HistoricalCity,
  LENS_META,
  MAP_LENSES,
  type MapLens,
  MUSEUM_PROVIDER_LABELS,
  type OriginTrail,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  entities: EntitySummary[];
  trails: OriginTrail[];
  archives?: ArchivesIndex | null | undefined;
  lens: MapLens;
  activeSlug: string | null;
  onSelectLens: (lens: MapLens) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onSelectTrail: (slug: string) => void;
  onSelectCity: (city: HistoricalCity) => void;
  onSelectEntity: (entity: EntitySummary) => void;
  onSelectArchiveSpot?: ((coords: Coords, year: Year, lens: MapLens, dossierSlug?: string) => void) | undefined;
  onSurpriseMe: () => void;
}

type SearchHit =
  | { kind: "dossier"; slug: string; title: string; meta: string; year: Year }
  | { kind: "beacon"; slug: string; title: string; meta: string; year: Year }
  | { kind: "trail"; slug: string; title: string; meta: string }
  | { kind: "entity"; entity: EntitySummary; slug: string; title: string; meta: string }
  | { kind: "city"; city: HistoricalCity; title: string; meta: string; coords: Coords }
  | {
      kind: "artifact" | "postmark";
      id: string;
      title: string;
      meta: string;
      coords: Coords;
      year: Year;
      lens: MapLens;
      dossierSlug: string | undefined;
    };

const {
  index,
  cities,
  entities,
  trails,
  archives = null,
  lens,
  activeSlug,
  onSelectLens,
  onSelectDossier,
  onSelectTrail,
  onSelectCity,
  onSelectEntity,
  onSelectArchiveSpot,
  onSurpriseMe,
}: Props = $props();

let query = $state("");
let searchOpen = $state(false);
let searchInput: HTMLInputElement | undefined = $state();

const results = $derived.by((): SearchHit[] => {
  const q = query.trim().toLowerCase();
  const baseDossiers: SearchHit[] = index.dossiers.map((d) => ({
    kind: "dossier",
    slug: d.slug,
    title: d.title,
    meta: `${REGION_LABELS[d.region]} · ${d.eraLabel}`,
    year: d.focalYear,
  }));
  const baseTrails: SearchHit[] = trails.map((t) => ({
    kind: "trail",
    slug: t.slug,
    title: `Trail: ${t.everydayItem} — ${t.title}`,
    meta: `${t.stops.length} stops · Interactive Everyday Origin Trail`,
  }));
  const baseBeacons: SearchHit[] = index.beacons.map((b) => ({
    kind: "beacon",
    slug: b.dossierSlug,
    title: `${b.placeLabel} — ${b.title}`,
    meta: `${formatYear(b.year)} · ${b.lenses.map((l) => LENS_META[l].shortLabel).join(", ")}`,
    year: b.year,
  }));
  const baseEntities: SearchHit[] = entities.map((e) => ({
    kind: "entity",
    entity: e,
    slug: e.slug,
    title: `${e.name} — ${e.subtitle}`,
    meta: `${e.kind} · ${e.dateLabel}${e.qid ? ` · ${e.qid}` : ""}`,
  }));

  if (q === "") return [...baseTrails, ...baseDossiers].slice(0, 8);

  const cityHits: SearchHit[] = [];
  for (const c of cities) {
    if (c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)) {
      const firstY = c.samples[0]?.[0];
      const peak = [...c.samples].sort((a, b) => b[1] - a[1])[0];
      cityHits.push({
        kind: "city",
        city: c,
        title: `City: ${c.name}, ${c.country}`,
        meta: peak
          ? `Peak ${peak[1].toLocaleString()} in ${formatYear(peak[0])}`
          : firstY
            ? formatYear(firstY)
            : "",
        coords: c.coords,
      });
      if (cityHits.length >= 6) break;
    }
  }

  const archiveHits: SearchHit[] = [];
  for (const a of archives?.museumArtifacts ?? []) {
    const provider = MUSEUM_PROVIDER_LABELS[a.provider];
    const haystack = `${a.title} ${a.creatorOrCulture} ${a.origin.name} ${a.repository} ${provider} ${a.dateLabel} ${a.kind}`.toLowerCase();
    if (haystack.includes(q)) {
      archiveHits.push({
        kind: "artifact",
        id: a.id,
        title: `Artifact: ${a.title}`,
        meta: `${provider} · ${a.dateLabel} · ${a.origin.name}`,
        coords: a.origin.coords,
        year: a.focalYear,
        lens: "craft",
        dossierSlug: a.dossierSlug,
      });
      if (archiveHits.length >= 6) break;
    }
  }
  for (const d of archives?.postmarkDispatches ?? []) {
    const parties = d.recipient ? `${d.sender} → ${d.recipient}` : d.sender;
    const haystack = `${parties} ${d.origin.name} ${d.destination?.name ?? ""} ${d.volumeTitle} ${d.dateline} ${d.incipit}`.toLowerCase();
    if (haystack.includes(q)) {
      archiveHits.push({
        kind: "postmark",
        id: d.id,
        title: `Postmark: ${parties}`,
        meta: `${d.dateline} · ${d.origin.name} · ${d.volumeTitle}`,
        coords: d.origin.coords,
        year: d.year,
        lens: "voices",
        dossierSlug: d.dossierSlug,
      });
      if (archiveHits.length >= 10) break;
    }
  }

  return [...baseTrails, ...baseDossiers, ...baseEntities]
    .filter((item) => item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q))
    .concat(archiveHits)
    .concat(
      baseBeacons.filter(
        (item) => item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q),
      ),
    )
    .concat(cityHits)
    .slice(0, 12);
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

function chooseHit(item: SearchHit) {
  searchOpen = false;
  switch (item.kind) {
    case "trail":
      onSelectTrail(item.slug);
      break;
    case "city":
      onSelectCity(item.city);
      break;
    case "entity":
      onSelectEntity(item.entity);
      break;
    case "artifact":
    case "postmark":
      if (onSelectArchiveSpot) onSelectArchiveSpot(item.coords, item.year, item.lens, item.dossierSlug);
      else if (item.dossierSlug) onSelectDossier(item.dossierSlug, item.year);
      break;
    case "dossier":
    case "beacon":
      onSelectDossier(item.slug, item.year);
      break;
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
    <a href="/explore" class="directory-link" title="Browse all regions, dossiers, and trails">
      Directory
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
        <span>Search cities, trails, stories</span>
        <kbd>/</kbd>
      </button>
      {#if searchOpen}
        <div class="search-popover">
          <input
            bind:this={searchInput}
            bind:value={query}
            type="search"
            placeholder="Muziris, Chili, Zero, Baghdad, 1543..."
            class="search-input"
          />
          <ul class="search-list">
            {#each results as item (`${item.kind}-${"id" in item ? item.id : item.title}-${item.meta}`)}
              <li>
                <button
                  type="button"
                  class="search-row"
                  class:current={"slug" in item && activeSlug === item.slug}
                  onclick={() => chooseHit(item)}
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

    <button type="button" class="surprise-btn" onclick={onSurpriseMe}>Surprise me ✦</button>
  </div>
</header>

<style>
  .topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 14px;
    padding: 8px 14px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    flex-wrap: wrap;
  }
  .brand-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ink);
    text-decoration: none;
  }
  .brand-mark {
    color: var(--accent-shocks);
    font-size: 18px;
  }
  .brand-title {
    font-size: 18.5px;
    font-weight: 700;
  }
  .directory-link {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-secondary);
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
  }
  .directory-link:hover {
    border-color: var(--border-strong);
    text-decoration: none;
  }
  .corpus-pill {
    font-size: 11px;
    color: var(--ink-muted);
    background: var(--bg-subtle);
    padding: 3px 8px;
    border-radius: 999px;
  }
  .lens-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .lens-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-surface);
    font-size: 12px;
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
    width: 350px;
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
    border-color: var(--accent-peoples);
  }
  .search-list {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    max-height: 300px;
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
    padding: 5px 11px;
    border-radius: 7px;
    border: 1px solid var(--accent-shocks);
    background: var(--accent-shocks);
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
  }
  .surprise-btn:hover {
    filter: brightness(1.06);
  }
</style>
