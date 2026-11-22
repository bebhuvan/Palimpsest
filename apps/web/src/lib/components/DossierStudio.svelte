<script lang="ts">
import {
  ARC_KIND_META,
  arcMidpointAndZoom,
  type ConnectionArc,
  type Coords,
  DOSSIER_FACETS,
  type Dossier,
  type DossierFacet,
  FACET_LABELS,
  REGION_LABELS,
  segmentTextWithDoors,
  type SourceCitation,
  type Year,
} from "@atlas/schema";
import ArchiveCabinetSection from "./ArchiveCabinetSection.svelte";
import DynastyTreeSvg from "./DynastyTreeSvg.svelte";
import SameSkyLifeline from "./SameSkyLifeline.svelte";
import SourcesFooter from "./SourcesFooter.svelte";

const VOICE_PROVENANCE: Record<
  Dossier["voices"][number]["archive"],
  { pill: string; tone: "verbatim" | "archive" }
> = {
  wikisource: { pill: "Primary Verbatim · Wikisource", tone: "verbatim" },
  "paper-lanterns": { pill: "Primary Verbatim · Paper Lanterns", tone: "verbatim" },
  akshara: { pill: "Digitized Archive · Project Akshara", tone: "archive" },
  "museum-cc0": { pill: "Open Access · CC0 Museum Archive", tone: "archive" },
};

const FACET_ACCENTS: Record<DossierFacet, { color: string; wash: string }> = {
  rulers: { color: "var(--cobalt)", wash: "var(--select)" },
  "daily-life": { color: "var(--lens-routes)", wash: "var(--select)" },
  exchange: { color: "var(--lens-routes)", wash: "var(--select)" },
  beliefs: { color: "var(--lens-beliefs)", wash: "var(--select)" },
  conflict: { color: "var(--lens-shocks)", wash: "var(--select)" },
  earth: { color: "var(--lens-shocks)", wash: "var(--select)" },
  craft: { color: "var(--lens-craft)", wash: "var(--select)" },
  voices: { color: "var(--lens-voices)", wash: "var(--select)" },
};

interface Props {
  dossier: Dossier;
  mode: "split" | "broadsheet";
  standalone?: boolean;
  onToggleMode?: () => void;
  onClose?: () => void;
  onHoverArc?: (arcId: string | null) => void;
  onFlyTo?: (coords: Coords, zoom?: number) => void;
  onSelectDossier?: (slug: string, year?: Year) => void;
  onPeekEntity?: ((slug: string) => void) | undefined;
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
  onPeekEntity,
}: Props = $props();

let activeTab = $state<"all" | DossierFacet>("all");
let expandedEntities = $state<Record<string, boolean>>({});
let modernSpelling = $state<Record<string, boolean>>({});

$effect(() => {
  dossier.slug;
  activeTab = "all";
});

const sourcesById = $derived(new Map(dossier.sources.map((s) => [s.id, s])));

const populatedFacets = $derived.by(() => {
  const facets: DossierFacet[] = [];
  for (const facet of DOSSIER_FACETS) {
    const hasBriefing = Boolean(dossier.facetBriefings?.[facet]);
    if (facet === "rulers" && (dossier.dynastyTree.length >= 2 || hasBriefing)) {
      facets.push(facet);
    } else if (facet === "voices" && (dossier.voices.length > 0 || hasBriefing)) {
      facets.push(facet);
    } else if (hasBriefing || dossier.entities.some((e) => e.facet === facet)) {
      facets.push(facet);
    }
  }
  return facets;
});

const activeFacetBriefing = $derived.by(() => {
  if (activeTab === "all") return null;
  const b = dossier.facetBriefings?.[activeTab];
  if (!b) return null;
  return {
    facet: activeTab,
    label: FACET_LABELS[activeTab],
    accent: FACET_ACCENTS[activeTab],
    briefing: b,
  };
});

const visibleEntities = $derived.by(() => {
  if (activeTab === "all") return dossier.entities;
  return dossier.entities.filter((e) => e.facet === activeTab);
});

const museumCards = $derived(visibleEntities.filter((e) => e.museumMeta !== undefined));
const standardCards = $derived(visibleEntities.filter((e) => e.museumMeta === undefined));

function resolveVoiceSource(citationId: string): SourceCitation | undefined {
  return sourcesById.get(citationId);
}

function toggleEntity(id: string) {
  expandedEntities = { ...expandedEntities, [id]: !expandedEntities[id] };
}

function toggleModern(id: string) {
  modernSpelling = { ...modernSpelling, [id]: !modernSpelling[id] };
}

function flyForArc(arc: ConnectionArc) {
  const { coords, zoom } = arcMidpointAndZoom(arc.from.coords, arc.to.coords);
  onHoverArc?.(arc.id);
  onFlyTo?.(coords, zoom);
}

const introSegmented = $derived.by(() => {
  const alreadyLinked = new Set<string>();
  const doors = dossier.peekDoors ?? [];
  return dossier.historianIntro.paragraphs.map((para) =>
    segmentTextWithDoors(para, doors, alreadyLinked),
  );
});

function handleEntityPeek(ev: MouseEvent, entitySlug: string) {
  if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(entitySlug);
}

function handleInternalNav(ev: MouseEvent, slug: string, year?: Year) {
  if (standalone || !onSelectDossier || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
    return;
  }
  ev.preventDefault();
  onSelectDossier(slug, year);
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
          <a href={`/dossier/${dossier.slug}`} class="btn-ghost" title="Standalone permalink">Permalink</a>
          {#if onClose}
            <button type="button" class="btn-ghost close-x" onclick={onClose} aria-label="Close studio">
              ×
            </button>
          {/if}
        {/if}
      </div>
    </div>

    <h1 class="serif title">{dossier.title}</h1>
    <p class="subtitle">{dossier.subtitle}</p>

    <div class="facet-bar" role="tablist" aria-label="Dossier thematic lenses">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "all"}
        class="facet-tab"
        class:active={activeTab === "all"}
        onclick={() => (activeTab = "all")}
      >
        Overview
      </button>
      {#each populatedFacets as facet (facet)}
        {@const hasBrief = Boolean(dossier.facetBriefings?.[facet])}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === facet}
          class="facet-tab"
          class:active={activeTab === facet}
          onclick={() => (activeTab = facet)}
        >
          {#if hasBrief}
            <span
              class="facet-dot"
              style:background={FACET_ACCENTS[facet].color}
              aria-hidden="true"
            ></span>
          {/if}
          {FACET_LABELS[facet]}
        </button>
      {/each}
    </div>
  </header>

  <div class="studio-body">
    {#if activeTab === "all"}
      <section class="briefing-card">
        <div class="briefing-head">
          <div class="section-label">The Historian's Briefing</div>
          {#if dossier.synthesisMeta}
            <a
              href="#dossier-sources"
              class="synth-badge"
              title={`Prompt ${dossier.synthesisMeta.promptVersion} · SHA ${dossier.synthesisMeta.evidenceSha256.slice(0, 12)}`}
            >
              Curated Synthesis · {dossier.synthesisMeta.sourceCount} cited sources
            </a>
          {/if}
        </div>
        <h2 class="serif briefing-headline">{dossier.historianIntro.headline}</h2>
        <div class="prose-measure">
          {#each introSegmented as segments, i (i)}
            <p class="briefing-para">
              {#each segments as seg, j (j)}
                {#if seg.kind === "door"}
                  {@const doorSlug = seg.slug}
                  {@const doorMeta = dossier.peekDoors?.find((d) => d.slug === doorSlug)}
                  <a
                    href={`/entity/${doorSlug}`}
                    class="inline-door"
                    title={doorMeta ? `${doorMeta.name} — ${doorMeta.subtitle}` : seg.text}
                    onclick={(ev) => handleEntityPeek(ev, doorSlug)}
                  >
                    {seg.text}
                  </a>
                {:else}
                  {seg.text}
                {/if}
              {/each}
            </p>
          {/each}
        </div>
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

    {#if activeFacetBriefing}
      <section
        class="facet-briefing"
        style:--facet-color={activeFacetBriefing.accent.color}
        style:--facet-wash={activeFacetBriefing.accent.wash}
      >
        <div class="facet-briefing-head">
          <span class="facet-briefing-kicker">Thematic Lens · {activeFacetBriefing.label}</span>
          <a href="#dossier-sources" class="facet-cite-pill tabular">
            {activeFacetBriefing.briefing.citations.length} cited
          </a>
        </div>
        <h2 class="serif facet-briefing-title">{activeFacetBriefing.briefing.headline}</h2>
        <p class="facet-briefing-summary prose-measure">{activeFacetBriefing.briefing.summary}</p>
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
                <span class="arc-kind" style:background={ARC_KIND_META[arc.kind].color}>
                  {ARC_KIND_META[arc.kind].label}
                </span>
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
        <div class="section-label">Eyewitnesses & Archives · Primary Voices</div>
        <div class="voice-stack">
          {#each dossier.voices as voice (voice.id)}
            {@const showModern = Boolean(modernSpelling[voice.id]) && Boolean(voice.modernizedExcerpt)}
            {@const prov = VOICE_PROVENANCE[voice.archive]}
            {@const voiceSrc = resolveVoiceSource(voice.citationId)}
            <article class="voice-plaque">
              <div class="voice-head">
                <span class="provenance-pill" class:verbatim={prov.tone === "verbatim"}>
                  {prov.pill}
                </span>
                <span class="voice-date tabular">{voice.dateline}</span>
              </div>

              <h3 class="serif voice-title">{voice.title}</h3>

              <div class="voice-parties">
                <strong>{voice.author}</strong>
                {#if voice.recipient}
                  <span class="party-arrow">→</span>
                  <span>{voice.recipient}</span>
                {/if}
                <span class="party-origin">· {voice.origin.name}</span>
              </div>

              <blockquote class="diplomatic-quote">
                “{showModern ? voice.modernizedExcerpt : voice.excerpt}”
              </blockquote>

              <p class="voice-context prose-measure">{voice.editorialContext}</p>

              <div class="voice-actions">
                {#if voice.modernizedExcerpt}
                  <button type="button" class="spell-btn" onclick={() => toggleModern(voice.id)}>
                    {showModern ? "Original Print (long-ſ)" : "Modern Spelling"}
                  </button>
                {/if}
                {#if voice.destination && !standalone}
                  <button
                    type="button"
                    class="trace-btn"
                    onclick={() => {
                      const match =
                        dossier.connections.find((c) => c.id === voice.arcId) ??
                        dossier.connections.find((c) => c.kind === "letter");
                      if (match) flyForArc(match);
                      else onFlyTo?.(voice.origin.coords, 3.2);
                    }}
                  >
                    Trace Postmark Arc ({voice.origin.name} → {voice.destination.name}) ✦
                  </button>
                {/if}
                {#if voiceSrc?.url}
                  <a
                    href={voiceSrc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="voice-src-link"
                  >
                    Original Source ↗
                  </a>
                {/if}
              </div>
            </article>
          {/each}
        </div>
      </section>
    {/if}

    {#if activeTab === "all" && dossier.archivalTable}
      {@const table = dossier.archivalTable}
      <section class="section">
        <div class="section-label">Archival Ledger</div>
        <div class="table-box">
          <div class="table-head-row">
            <div>
              <h3 class="serif table-title">{table.title}</h3>
              {#if table.subtitle}
                <p class="table-sub">{table.subtitle}</p>
              {/if}
            </div>
            {#if table.arithmeticVerified === true || table.printedFolio || table.sourceBookId || table.totalBookTables !== undefined}
              <div class="table-badges tabular">
                {#if table.arithmeticVerified === true}
                  <span class="verified-pill">✓ Arithmetic Verified</span>
                {/if}
                {#if table.printedFolio}
                  <span class="table-meta-pill">{table.printedFolio}</span>
                {/if}
                {#if table.sourceBookId}
                  <span class="table-meta-pill">Book {table.sourceBookId}</span>
                {/if}
                {#if table.totalBookTables !== undefined}
                  <span class="table-meta-pill">{table.totalBookTables} tables in volume</span>
                {/if}
              </div>
            {/if}
          </div>
          <div class="table-scroll">
            <table class="ledger-table">
              <thead>
                <tr>
                  {#each table.columns as col, i (i)}
                    <th>{col}</th>
                  {/each}
                </tr>
              </thead>
              <tbody>
                {#each table.rows as row, rIdx (rIdx)}
                  <tr>
                    {#each row as cell, cIdx (cIdx)}
                      <td>{cell}</td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    {/if}

    {#if (activeTab === "all" || activeTab === "rulers") && dossier.dynastyTree.length >= 2}
      <section class="section">
        <DynastyTreeSvg
          nodes={dossier.dynastyTree}
          lineageKind={dossier.lineageKind}
          {onPeekEntity}
        />
      </section>
    {/if}

    {#if museumCards.length > 0}
      <ArchiveCabinetSection
        museumEntities={museumCards}
        {standalone}
        {onFlyTo}
        {onPeekEntity}
        {onSelectDossier}
      />
    {/if}

    {#if standardCards.length > 0}
      <section class="section">
        <div class="section-label">
          {activeTab === "all"
            ? "People, Daily Life, Works & Artifacts"
            : `${FACET_LABELS[activeTab]} · Key Records`}
        </div>
        <div class="entity-grid">
          {#each standardCards as entity (entity.id)}
            {@const isExpanded = Boolean(expandedEntities[entity.id])}
            <div class="entity-card">
              <div class="entity-top">
                {#if entity.media}
                  <figure class="entity-figure">
                    <img
                      src={entity.media.url}
                      alt={entity.media.alt}
                      width={entity.media.width}
                      height={entity.media.height}
                      class:round={entity.kind === "person"}
                      loading="lazy"
                    />
                  </figure>
                {/if}
                <div>
                  <div class="entity-kicker tabular">
                    {FACET_LABELS[entity.facet]} · {entity.dateLabel}
                  </div>
                  <h3 class="serif entity-name">
                    {#if entity.entitySlug}
                      {@const titleSlug = entity.entitySlug}
                      <a
                        href={`/entity/${titleSlug}`}
                        class="entity-name-link"
                        onclick={(ev) => handleEntityPeek(ev, titleSlug)}
                      >
                        {entity.name}
                      </a>
                    {:else}
                      {entity.name}
                    {/if}
                  </h3>
                  <div class="entity-sub">{entity.subtitle}</div>
                </div>
              </div>

              <p class="entity-blurb">{isExpanded ? entity.longBlurb : entity.shortBlurb}</p>

              <div class="entity-actions">
                <button type="button" class="link-btn" onclick={() => toggleEntity(entity.id)}>
                  {isExpanded ? "Show less" : "Read deeper"}
                </button>
                {#if entity.coords && !standalone}
                  {@const targetCoords = entity.coords}
                  <button
                    type="button"
                    class="link-btn"
                    onclick={() => onFlyTo?.(targetCoords, 5.0)}
                  >
                    Locate on globe
                  </button>
                {/if}
                {#if entity.entitySlug}
                  {@const entitySlug = entity.entitySlug}
                  <a
                    href={`/entity/${entitySlug}`}
                    class="link-btn"
                    onclick={(ev) => handleEntityPeek(ev, entitySlug)}
                  >
                    Peek Record ✦
                  </a>
                {/if}
                {#if entity.linkedDossierSlug}
                  {@const targetSlug = entity.linkedDossierSlug}
                  <a
                    href={`/dossier/${targetSlug}`}
                    class="door-link"
                    onclick={(ev) => handleInternalNav(ev, targetSlug)}
                  >
                    Follow thread →
                  </a>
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
        <SameSkyLifeline
          contemporaries={dossier.contemporaries}
          focalYear={dossier.focalYear}
          {onPeekEntity}
        />
      </section>
    {/if}

    {#if activeTab === "all" && (dossier.multilingualPerspectives?.length ?? 0) > 0}
      <section class="section">
        <div class="section-label">Global Perspectives · Cross-Cultural Memory</div>
        {#if dossier.historiographicalNote}
          <div class="hist-note prose-measure">
            <span class="hist-note-tag">Historiographical Contrast</span>
            <p>{dossier.historiographicalNote}</p>
          </div>
        {/if}
        <div class="persp-grid">
          {#each dossier.multilingualPerspectives ?? [] as ed (ed.lang)}
            <article class="persp-card">
              <div class="persp-head">
                <span class="persp-lang">{ed.langLabel} ({ed.lang})</span>
                <strong class="serif persp-native">{ed.nativeTitle}</strong>
              </div>
              {#if ed.englishContrast}
                <p class="persp-contrast">{ed.englishContrast}</p>
                <details class="persp-native-details">
                  <summary>Original {ed.langLabel} excerpt</summary>
                  <p class="persp-summary">{ed.summary}</p>
                </details>
              {:else}
                <p class="persp-summary">{ed.summary}</p>
              {/if}
              {#if ed.url}
                <a
                  href={ed.url}
                  rel="noopener noreferrer"
                  target="_blank"
                  class="persp-ext-link"
                >
                  Read on Wikipedia ({ed.lang}) ↗
                </a>
              {/if}
            </article>
          {/each}
        </div>
      </section>
    {/if}

    {#if dossier.relatedCards.length > 0}
      <section class="section">
        <div class="section-label">Continue the Thread</div>
        <div class="bridge-grid">
          {#each dossier.relatedCards as card (card.slug)}
            <a
              href={`/dossier/${card.slug}`}
              class="bridge-card"
              onclick={(ev) => handleInternalNav(ev, card.slug, card.focalYear)}
            >
              <div class="bridge-meta">{REGION_LABELS[card.region]} · {card.eraLabel}</div>
              <div class="serif bridge-title">{card.title}</div>
              <p class="bridge-why">{card.whyRelated}</p>
            </a>
          {/each}
        </div>
      </section>
    {/if}

    <div id="dossier-sources">
      <SourcesFooter sources={dossier.sources} />
    </div>
  </div>
</article>

<style>
  .studio {
    height: 100%;
    overflow-y: auto;
    background: var(--paper);
    border-left: 1px solid var(--line);
  }
  .studio.broadsheet {
    max-width: 1060px;
    margin: 0 auto;
    border-left: 1px solid var(--line);
    border-right: 1px solid var(--line);
    box-shadow: var(--shadow-float);
  }
  .masthead {
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    padding: 18px 24px 12px;
    border-bottom: 1px solid var(--line);
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--lens-shocks);
  }
  .header-actions {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .btn-outline,
  .btn-ghost {
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
  }
  .btn-outline {
    border: 1px solid var(--line-strong);
    background: var(--paper);
    color: var(--ink);
  }
  .btn-outline:hover {
    border-color: var(--ink);
    text-decoration: none;
  }
  .btn-ghost {
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
  }
  .btn-ghost:hover {
    background: var(--paper-2);
    color: var(--ink);
    text-decoration: none;
  }
  .close-x {
    font-size: 17px;
    line-height: 1;
    padding: 2px 8px;
  }
  .title {
    margin: 7px 0 4px;
    font-size: clamp(25px, 2.7vw, 35px);
    line-height: 1.13;
    font-weight: 600;
  }
  .subtitle {
    margin: 0 0 12px;
    color: var(--ink-2);
    font-size: 14.5px;
    max-width: 68ch;
  }
  .facet-bar {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 2px;
  }
  .facet-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 11px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--paper);
    font-size: 12px;
    font-weight: 500;
    color: var(--ink-2);
    white-space: nowrap;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .facet-tab:hover {
    border-color: var(--line-strong);
    color: var(--ink);
  }
  .facet-tab.active {
    background: var(--ink);
    color: #faf8f4;
    border-color: var(--ink);
  }
  .facet-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .facet-tab.active .facet-dot {
    background: #faf8f4 !important;
  }
  .studio-body {
    padding: 22px 24px 40px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  .section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--muted);
    margin-bottom: 10px;
  }
  .briefing-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px 10px;
    margin-bottom: 8px;
  }
  .briefing-head .section-label {
    margin-bottom: 0;
  }
  .synth-badge {
    display: inline-flex;
    align-items: center;
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
    color: var(--muted);
    background: var(--paper-2);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 2px 10px;
    max-width: 100%;
    text-decoration: none;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .synth-badge:hover,
  .synth-badge:focus-visible {
    color: var(--lens-routes);
    border-color: var(--lens-routes);
    background: var(--paper);
    text-decoration: none;
  }
  #dossier-sources {
    scroll-margin-top: 140px;
  }
  .briefing-headline {
    margin: 0 0 12px;
    font-size: 22px;
    line-height: 1.26;
    font-weight: 600;
  }
  .briefing-para {
    margin: 0 0 12px;
    font-size: 15.2px;
    line-height: 1.66;
    color: var(--ink-2);
  }
  .watch-box {
    margin-top: 16px;
    padding: 14px 16px;
    border-radius: 10px;
    background: var(--paper-2);
    border: 1px solid var(--line);
    border-left: 3px solid var(--cobalt);
  }
  .watch-title {
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--cobalt);
    margin-bottom: 7px;
  }
  .watch-box ul {
    margin: 0;
    padding-left: 18px;
    font-size: 13.5px;
    line-height: 1.56;
    color: var(--ink);
  }
  .watch-box li + li {
    margin-top: 5px;
  }
  /* Thematic Facet Briefing */
  .facet-briefing {
    padding: 16px 20px;
    border-radius: 11px;
    background: var(--facet-wash);
    border: 1px solid var(--line);
    border-left: 4px solid var(--facet-color);
  }
  .facet-briefing-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 6px;
  }
  .facet-briefing-kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--facet-color);
  }
  .facet-cite-pill {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    color: var(--muted);
    background: var(--paper);
    border: 1px solid var(--line);
    padding: 1px 8px;
    border-radius: 999px;
  }
  .facet-briefing-title {
    margin: 0 0 8px;
    font-size: 20px;
    line-height: 1.25;
  }
  .facet-briefing-summary {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.62;
    color: var(--ink-2);
  }
  .arc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(225px, 1fr));
    gap: 11px;
  }
  .arc-card {
    text-align: left;
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px 14px;
    background: var(--paper);
    transition: border-color 0.14s ease, transform 0.14s ease, background 0.14s ease;
  }
  .arc-card:hover {
    border-color: var(--lens-routes);
    background: var(--paper);
    transform: translateY(-1px);
  }
  .arc-top {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 5px;
  }
  .arc-kind {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    padding: 1px 6px;
    border-radius: 4px;
    color: #ffffff;
  }
  .arc-route {
    font-size: 11px;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .arc-title {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink);
  }
  .arc-summary {
    margin: 4px 0 0;
    font-size: 12.2px;
    line-height: 1.48;
    color: var(--ink-2);
  }
  /* Museum Primary Voice Plaque */
  .voice-stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .voice-plaque {
    border: 1px solid var(--line);
    border-left: 3.5px solid var(--lens-voices);
    border-radius: 11px;
    padding: 16px 18px;
    background: var(--select);
    box-shadow: var(--shadow-float);
  }
  .voice-head {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 7px;
  }
  .provenance-pill {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.03em;
    color: var(--cobalt);
    background: var(--select);
    border: 1px solid rgba(30, 75, 122, 0.2);
    padding: 2px 9px;
    border-radius: 999px;
  }
  .provenance-pill.verbatim {
    color: var(--lens-voices);
    background: #ece5fb;
    border-color: rgba(109, 40, 217, 0.22);
  }
  .voice-date {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--muted);
  }
  .voice-title {
    margin: 0 0 4px;
    font-size: 18px;
    line-height: 1.24;
  }
  .voice-parties {
    font-size: 12.5px;
    color: var(--ink-2);
    margin-bottom: 10px;
  }
  .party-arrow {
    color: var(--lens-voices);
    margin: 0 4px;
  }
  .party-origin {
    color: var(--muted);
    margin-left: 4px;
  }
  .diplomatic-quote {
    margin: 0 0 10px;
    padding: 12px 16px;
    background: var(--paper);
    border-radius: 8px;
    border: 1px solid var(--line);
    border-left: 3px solid var(--line-strong);
    font-family: var(--serif);
    font-size: 15.5px;
    font-style: italic;
    line-height: 1.58;
    color: var(--ink);
  }
  .voice-context {
    margin: 0;
    font-size: 12.8px;
    line-height: 1.54;
    color: var(--ink-2);
  }
  .voice-actions {
    margin-top: 11px;
    display: flex;
    gap: 8px 10px;
    flex-wrap: wrap;
    align-items: center;
  }
  .trace-btn {
    padding: 5px 11px;
    border-radius: 6px;
    border: 1px solid var(--lens-voices);
    background: var(--lens-voices);
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
  }
  .spell-btn {
    padding: 5px 11px;
    border-radius: 6px;
    border: 1px solid var(--line-strong);
    background: var(--paper);
    color: var(--lens-voices);
    font-size: 12px;
    font-weight: 600;
  }
  .voice-src-link {
    margin-left: auto;
    font-size: 12px;
    font-weight: 600;
    color: var(--cobalt);
  }
  .table-box {
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 14px 16px;
    background: var(--paper);
  }
  .table-head-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .table-title {
    margin: 0 0 2px;
    font-size: 17px;
  }
  .table-sub {
    margin: 0;
    font-size: 12px;
    color: var(--muted);
  }
  .table-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .verified-pill {
    font-size: 11px;
    font-weight: 700;
    color: var(--lens-routes);
    background: var(--select);
    border: 1px solid rgba(15, 110, 88, 0.25);
    padding: 2px 8px;
    border-radius: 999px;
  }
  .table-meta-pill {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-2);
    background: var(--paper);
    border: 1px solid var(--line);
    padding: 2px 8px;
    border-radius: 999px;
  }
  .table-scroll {
    overflow-x: auto;
  }
  .ledger-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
    background: var(--paper);
  }
  .ledger-table th,
  .ledger-table td {
    border: 1px solid var(--line);
    padding: 7px 10px;
    text-align: left;
    vertical-align: top;
  }
  .ledger-table th {
    background: var(--paper-2);
    font-weight: 600;
  }
  .entity-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
    gap: 14px;
  }
  .entity-card {
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 14px 16px;
    background: var(--paper);
    display: flex;
    flex-direction: column;
    gap: 9px;
    box-shadow: var(--shadow-float);
    transition: border-color 0.14s ease;
  }
  .entity-card:hover {
    border-color: var(--line-strong);
  }
  .entity-top {
    display: flex;
    gap: 12px;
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
    border: 1px solid var(--line);
    background: var(--paper-2);
  }
  .entity-figure img.round {
    border-radius: 50%;
  }
  .entity-kicker {
    font-size: 11px;
    color: var(--muted);
  }
  .entity-name {
    margin: 2px 0;
    font-size: 17.5px;
    line-height: 1.22;
  }
  .entity-name-link {
    color: var(--ink);
  }
  .entity-name-link:hover {
    color: var(--cobalt);
  }
  .entity-sub {
    font-size: 12.2px;
    color: var(--ink-2);
  }
  .entity-blurb {
    margin: 0;
    font-size: 13.2px;
    line-height: 1.54;
    color: var(--ink-2);
  }
  .entity-actions {
    margin-top: auto;
    padding-top: 4px;
    display: flex;
    gap: 10px 12px;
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
    color: var(--cobalt);
  }
  .door-link {
    color: var(--lens-shocks);
  }
  .media-credit {
    font-size: 10.5px;
    color: var(--muted);
    border-top: 1px solid var(--paper-2);
    padding-top: 5px;
  }
  /* Cross-Cultural Perspectives */
  .hist-note {
    margin-bottom: 12px;
    padding: 13px 16px;
    border-radius: 10px;
    background: var(--paper-2);
    border: 1px solid var(--line);
    border-left: 3px solid var(--lens-beliefs);
  }
  .hist-note-tag {
    display: inline-block;
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--lens-beliefs);
    margin-bottom: 4px;
  }
  .hist-note p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.58;
    color: var(--ink);
  }
  .persp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 12px;
  }
  .persp-card {
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--paper);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .persp-head {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .persp-lang {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--cobalt);
  }
  .persp-native {
    font-size: 16px;
    line-height: 1.25;
    color: var(--ink);
  }
  .persp-contrast {
    margin: 0;
    font-size: 13px;
    line-height: 1.55;
    color: var(--ink);
    padding: 8px 10px;
    border-radius: 7px;
    background: var(--paper);
    border: 1px solid var(--line);
  }
  .persp-native-details {
    font-size: 12px;
    color: var(--muted);
  }
  .persp-native-details summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--ink-2);
    padding: 2px 0;
  }
  .persp-native-details .persp-summary {
    margin-top: 5px;
  }
  .persp-summary {
    margin: 0;
    font-size: 12.2px;
    line-height: 1.52;
    color: var(--ink-2);
  }
  .persp-ext-link {
    margin-top: auto;
    padding-top: 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--cobalt);
  }
  .bridge-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 11px;
  }
  .bridge-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 13px 15px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--paper);
    color: var(--ink);
    text-decoration: none;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .bridge-card:hover {
    border-color: var(--cobalt);
    background: var(--paper);
    text-decoration: none;
  }
  .bridge-meta {
    font-size: 11px;
    font-weight: 600;
    color: var(--muted);
  }
  .bridge-title {
    font-size: 16.5px;
    font-weight: 600;
    line-height: 1.25;
  }
  .bridge-why {
    margin: 3px 0 0;
    font-size: 12.5px;
    line-height: 1.48;
    color: var(--ink-2);
  }
</style>
