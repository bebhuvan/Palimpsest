<script lang="ts">
import {
  type ConnectionArc,
  type Coords,
  DOSSIER_FACETS,
  type Dossier,
  type DossierFacet,
  FACET_LABELS,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";
import DynastyTreeSvg from "./DynastyTreeSvg.svelte";
import SameSkyLifeline from "./SameSkyLifeline.svelte";

interface Props {
  dossier: Dossier;
  mode: "split" | "broadsheet";
  standalone?: boolean;
  onToggleMode?: () => void;
  onClose?: () => void;
  onHoverArc?: (arcId: string | null) => void;
  onFlyTo?: (coords: Coords, zoom?: number) => void;
  onSelectDossier?: (slug: string, year?: Year) => void;
}

const {
  dossier,
  mode,
  standalone = false,
  onToggleMode,
  onClose,
  onHoverArc,
  onFlyTo,
  onSelectDossier,
}: Props = $props();

let activeTab = $state<"all" | DossierFacet>("all");
let expandedEntities = $state<Record<string, boolean>>({});

$effect(() => {
  dossier.slug;
  activeTab = "all";
});

const populatedFacets = $derived.by(() => {
  const facets: DossierFacet[] = [];
  for (const facet of DOSSIER_FACETS) {
    if (facet === "rulers" && dossier.dynastyTree.length > 0) facets.push(facet);
    else if (facet === "voices" && dossier.voices.length > 0) facets.push(facet);
    else if (dossier.entities.some((e) => e.facet === facet)) facets.push(facet);
  }
  return facets;
});

const visibleEntities = $derived.by(() => {
  if (activeTab === "all") return dossier.entities;
  return dossier.entities.filter((e) => e.facet === activeTab);
});

function toggleEntity(id: string) {
  expandedEntities = { ...expandedEntities, [id]: !expandedEntities[id] };
}

function flyForArc(arc: ConnectionArc) {
  const midLon = (arc.from.coords[0] + arc.to.coords[0]) / 2;
  const midLat = (arc.from.coords[1] + arc.to.coords[1]) / 2;
  onHoverArc?.(arc.id);
  onFlyTo?.([midLon, midLat], 2.4);
}
</script>

<article class="studio" class:broadsheet={mode === "broadsheet"}>
  <header class="masthead">
    <div class="meta-row">
      <span class="kicker">
        {dossier.kind === "year" ? "Global Year Dossier" : REGION_LABELS[dossier.region]} · {dossier.eraLabel}
      </span>
      <div class="header-actions">
        {#if standalone}
          <a href={`/?dossier=${dossier.slug}&year=${dossier.focalYear}`} class="btn-outline">
            Open on 3D Globe ↗
          </a>
        {:else}
          {#if onToggleMode}
            <button type="button" class="btn-outline" onclick={onToggleMode}>
              {mode === "split" ? "Expand Broadsheet" : "Back to Split Globe"}
            </button>
          {/if}
          <a href={`/dossier/${dossier.slug}`} class="btn-ghost" title="Standalone permalink">
            Permalink
          </a>
          {#if onClose}
            <button type="button" class="btn-ghost" onclick={onClose} aria-label="Close studio">
              ×
            </button>
          {/if}
        {/if}
      </div>
    </div>

    <h1 class="serif title">{dossier.title}</h1>
    <p class="subtitle">{dossier.subtitle}</p>

    <div class="facet-bar" role="tablist" aria-label="Dossier facets">
      <button
        type="button"
        class="facet-tab"
        class:active={activeTab === "all"}
        onclick={() => (activeTab = "all")}
      >
        Overview
      </button>
      {#each populatedFacets as facet (facet)}
        <button
          type="button"
          class="facet-tab"
          class:active={activeTab === facet}
          onclick={() => (activeTab = facet)}
        >
          {FACET_LABELS[facet]}
        </button>
      {/each}
    </div>
  </header>

  <div class="studio-body">
    {#if activeTab === "all"}
      <section class="briefing-card">
        <div class="section-label">The Historian's Briefing</div>
        <h2 class="serif">{dossier.historianIntro.headline}</h2>
        {#each dossier.historianIntro.paragraphs as para, i (i)}
          <p>{para}</p>
        {/each}
        <div class="watch-box">
          <div class="watch-title">What to Watch Out For</div>
          <ul>
            {#each dossier.historianIntro.watchFor as note, i (i)}
              <li>{note}</li>
            {/each}
          </ul>
        </div>
      </section>
    {/if}

    {#if activeTab === "all" && dossier.connections.length > 0}
      <section class="section">
        <div class="section-label">No Pure People · Connected Geographies</div>
        <div class="arc-grid">
          {#each dossier.connections as arc (arc.id)}
            <button
              type="button"
              class="arc-card"
              onmouseenter={() => onHoverArc?.(arc.id)}
              onmouseleave={() => onHoverArc?.(null)}
              onclick={() => flyForArc(arc)}
            >
              <div class="arc-top">
                <span class={`arc-kind kind-${arc.kind}`}>{arc.kind}</span>
                <span class="arc-route">{arc.from.name} → {arc.to.name}</span>
              </div>
              <div class="arc-title">{arc.label}</div>
              <p class="arc-summary">{arc.summary}</p>
            </button>
          {/each}
        </div>
      </section>
    {/if}

    {#if (activeTab === "all" || activeTab === "voices") && dossier.voices.length > 0}
      <section class="section">
        <div class="section-label">Voices & Archives · Primary Witnesses</div>
        <div class="voice-stack">
          {#each dossier.voices as voice (voice.id)}
            <div class="voice-card">
              <div class="voice-head">
                <span class="archive-pill">{voice.archive === "paper-lanterns" ? "Paper Lanterns" : voice.archive === "akshara" ? "Project Akshara" : "Wikisource"}</span>
                <span class="voice-date">{voice.dateline}</span>
              </div>
              <h3 class="serif voice-title">{voice.title}</h3>
              <div class="voice-parties">
                <strong>{voice.author}</strong>
                {#if voice.recipient}
                  <span> → {voice.recipient}</span>
                {/if}
              </div>
              <blockquote class="diplomatic-quote">“{voice.excerpt}”</blockquote>
              <p class="voice-context">{voice.editorialContext}</p>
              {#if voice.destination && !standalone}
                <button
                  type="button"
                  class="trace-btn"
                  onclick={() => {
                    const match = dossier.connections.find((c) => c.kind === "letter");
                    if (match) flyForArc(match);
                    else onFlyTo?.(voice.origin.coords, 3.2);
                  }}
                >
                  Trace Postmark Arc ({voice.origin.name} → {voice.destination.name}) ✦
                </button>
              {/if}
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if (activeTab === "all" || activeTab === "rulers") && dossier.dynastyTree.length > 0}
      <section class="section">
        <div class="section-label">Dynasty & Succession Spine</div>
        <DynastyTreeSvg nodes={dossier.dynastyTree} />
      </section>
    {/if}

    {#if visibleEntities.length > 0}
      <section class="section">
        <div class="section-label">People, Works, Battles & Artifacts</div>
        <div class="entity-grid">
          {#each visibleEntities as entity (entity.id)}
            {@const isExpanded = Boolean(expandedEntities[entity.id])}
            <div class="entity-card">
              <div class="entity-top">
                {#if entity.media}
                  <figure class="entity-figure">
                    <img
                      src={entity.media.url}
                      alt={entity.media.alt}
                      class:round={entity.kind === "person"}
                      loading="lazy"
                    />
                  </figure>
                {/if}
                <div>
                  <div class="entity-kicker">{FACET_LABELS[entity.facet]} · {entity.dateLabel}</div>
                  <h3 class="serif entity-name">{entity.name}</h3>
                  <div class="entity-sub">{entity.subtitle}</div>
                </div>
              </div>

              <p class="entity-blurb">
                {isExpanded ? entity.longBlurb : entity.shortBlurb}
              </p>

              <div class="entity-actions">
                <button type="button" class="link-btn" onclick={() => toggleEntity(entity.id)}>
                  {isExpanded ? "Show less" : "Read deeper"}
                </button>
                {#if entity.coords && !standalone}
                  {@const targetCoords = entity.coords}
                  <button type="button" class="link-btn" onclick={() => onFlyTo?.(targetCoords, 5.0)}>
                    Locate on globe
                  </button>
                {/if}
                {#if entity.linkedDossierSlug}
                  {@const targetSlug = entity.linkedDossierSlug}
                  {#if standalone}
                    <a href={`/dossier/${targetSlug}`} class="door-link">
                      Follow thread →
                    </a>
                  {:else}
                    <button
                      type="button"
                      class="door-link"
                      onclick={() => onSelectDossier?.(targetSlug)}
                    >
                      Follow thread →
                    </button>
                  {/if}
                {/if}
              </div>
              {#if entity.media}
                <div class="media-credit">Image: {entity.media.credit} ({entity.media.license})</div>
              {/if}
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if activeTab === "all" && dossier.contemporaries.length > 0}
      <section class="section">
        <SameSkyLifeline contemporaries={dossier.contemporaries} focalYear={dossier.focalYear} />
      </section>
    {/if}

    {#if dossier.relatedSlugs.length > 0}
      <section class="section">
        <div class="section-label">Continue the Thread</div>
        <div class="related-row">
          {#each dossier.relatedSlugs as slug (slug)}
            {#if standalone}
              <a href={`/dossier/${slug}`} class="related-pill">{slug} →</a>
            {:else}
              <button type="button" class="related-pill" onclick={() => onSelectDossier?.(slug)}>
                {slug} →
              </button>
            {/if}
          {/each}
        </div>
      </section>
    {/if}

    <footer class="provenance-footer">
      <div class="section-label">Evidence & Citations</div>
      <ul class="source-list">
        {#each dossier.sources as src (src.id)}
          <li>
            <strong>[{src.source}]</strong> {src.title} — <em>{src.license}</em>
            {#if src.url}
              <a href={src.url} target="_blank" rel="noreferrer">source ↗</a>
            {/if}
          </li>
        {/each}
      </ul>
    </footer>
  </div>
</article>

<style>
  .studio {
    height: 100%;
    overflow-y: auto;
    background: var(--bg-surface);
    border-left: 1px solid var(--border);
  }
  .studio.broadsheet {
    border-left: none;
    max-width: 1080px;
    margin: 0 auto;
    border-left: 1px solid var(--border);
    border-right: 1px solid var(--border);
  }
  .masthead {
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(8px);
    padding: 16px 20px 10px;
    border-bottom: 1px solid var(--border);
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .kicker {
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent-conflict);
  }
  .header-actions {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .btn-outline,
  .btn-ghost {
    padding: 4px 9px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
  }
  .btn-outline {
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    color: var(--ink);
  }
  .btn-ghost {
    border: 1px solid transparent;
    background: transparent;
    color: var(--ink-muted);
  }
  .btn-ghost:hover {
    background: var(--bg-subtle);
    color: var(--ink);
  }
  .title {
    margin: 6px 0 4px;
    font-size: clamp(24px, 2.5vw, 32px);
    line-height: 1.15;
  }
  .subtitle {
    margin: 0 0 10px;
    color: var(--ink-secondary);
    font-size: 14px;
  }
  .facet-bar {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 2px;
  }
  .facet-tab {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }
  .facet-tab.active {
    background: var(--ink);
    color: #ffffff;
    border-color: var(--ink);
  }
  .studio-body {
    padding: 18px 20px 32px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
    margin-bottom: 8px;
  }
  .briefing-card h2 {
    margin: 0 0 10px;
    font-size: 21px;
    line-height: 1.28;
  }
  .briefing-card p {
    margin: 0 0 10px;
    color: var(--ink-secondary);
  }
  .watch-box {
    margin-top: 12px;
    padding: 12px 14px;
    border-radius: 9px;
    background: var(--bg-ink-soft);
    border-left: 3px solid var(--accent-realms);
  }
  .watch-title {
    font-size: 12px;
    font-weight: 700;
    color: var(--accent-realms);
    margin-bottom: 6px;
  }
  .watch-box ul {
    margin: 0;
    padding-left: 18px;
    font-size: 13.5px;
    color: var(--ink);
  }
  .watch-box li + li {
    margin-top: 4px;
  }
  .arc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
  }
  .arc-card {
    text-align: left;
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 10px 12px;
    background: var(--bg-canvas);
    transition: border-color 0.14s ease, transform 0.14s ease;
  }
  .arc-card:hover {
    border-color: var(--accent-exchange);
    transform: translateY(-1px);
  }
  .arc-top {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
  }
  .arc-kind {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    padding: 1px 6px;
    border-radius: 4px;
    color: #ffffff;
    background: var(--accent-realms);
  }
  .kind-trade {
    background: var(--accent-exchange);
  }
  .kind-letter {
    background: var(--accent-voices);
  }
  .kind-conflict {
    background: var(--accent-conflict);
  }
  .kind-idea {
    background: var(--accent-makers);
  }
  .arc-route {
    font-size: 11px;
    color: var(--ink-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .arc-title {
    font-size: 13.5px;
    font-weight: 600;
  }
  .arc-summary {
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--ink-secondary);
  }
  .voice-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .voice-card {
    border: 1px solid #dfd8f8;
    border-left: 4px solid var(--accent-voices);
    border-radius: 10px;
    padding: 13px 15px;
    background: #faf8ff;
  }
  .voice-head {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 5px;
  }
  .archive-pill {
    font-size: 11px;
    font-weight: 700;
    color: var(--accent-voices);
    background: #ede9fe;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .voice-date {
    font-size: 11.5px;
    color: var(--ink-muted);
  }
  .voice-title {
    margin: 0 0 4px;
    font-size: 17px;
  }
  .voice-parties {
    font-size: 12.5px;
    color: var(--ink-secondary);
    margin-bottom: 8px;
  }
  .diplomatic-quote {
    margin: 0 0 8px;
    padding: 9px 12px;
    background: #ffffff;
    border-radius: 7px;
    border: 1px solid var(--border);
    font-family: var(--font-serif);
    font-size: 14.5px;
    line-height: 1.5;
    color: var(--ink);
  }
  .voice-context {
    margin: 0;
    font-size: 12.5px;
    color: var(--ink-secondary);
  }
  .trace-btn {
    margin-top: 9px;
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid var(--accent-voices);
    background: var(--accent-voices);
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
  }
  .entity-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }
  .entity-card {
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px 14px;
    background: var(--bg-surface);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .entity-top {
    display: flex;
    gap: 11px;
    align-items: center;
  }
  .entity-figure {
    margin: 0;
    flex-shrink: 0;
  }
  .entity-figure img {
    width: 60px;
    height: 60px;
    border-radius: 8px;
    object-fit: cover;
    border: 1px solid var(--border);
  }
  .entity-figure img.round {
    border-radius: 50%;
  }
  .entity-kicker {
    font-size: 11px;
    color: var(--ink-muted);
  }
  .entity-name {
    margin: 2px 0;
    font-size: 17px;
    line-height: 1.2;
  }
  .entity-sub {
    font-size: 12px;
    color: var(--ink-secondary);
  }
  .entity-blurb {
    margin: 0;
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .entity-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    align-items: center;
  }
  .link-btn,
  .door-link {
    border: none;
    background: transparent;
    padding: 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-realms);
  }
  .door-link {
    color: var(--accent-conflict);
  }
  .media-credit {
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  .related-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .related-pill {
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    font-size: 12.5px;
    font-weight: 500;
  }
  .provenance-footer {
    border-top: 1px solid var(--border);
    padding-top: 14px;
  }
  .source-list {
    margin: 0;
    padding-left: 16px;
    font-size: 12px;
    color: var(--ink-muted);
  }
  .source-list li + li {
    margin-top: 4px;
  }
</style>
