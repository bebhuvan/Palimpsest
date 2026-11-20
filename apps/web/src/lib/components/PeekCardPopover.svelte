<script lang="ts">
import {
  type Coords,
  type EntityRecord,
  EntityRecordSchema,
  type EntitySummary,
  FACET_LABELS,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";
import { untrack } from "svelte";

interface Props {
  slug: string;
  initialSummary?: EntitySummary | undefined;
  standalone?: boolean;
  onClose: () => void;
  onSelectEntity: (slug: string) => void;
  onSelectDossier?: ((slug: string, year?: Year) => void) | undefined;
  onFlyTo?: ((coords: Coords, zoom?: number) => void) | undefined;
}

interface TrailEntry {
  slug: string;
  label: string;
}

const {
  slug,
  initialSummary,
  standalone = false,
  onClose,
  onSelectEntity,
  onSelectDossier,
  onFlyTo,
}: Props = $props();

const entityCache = new Map<string, EntityRecord>();
let record = $state<EntityRecord | null>(null);
let loading = $state(false);
let history = $state<TrailEntry[]>([]);
let failedThumbs = $state<Record<string, boolean>>({});
let loadSeq = 0;

function recordBreadcrumb(targetSlug: string, label: string) {
  const existingIdx = history.findIndex((h) => h.slug === targetSlug);
  if (existingIdx >= 0) {
    history = history.slice(0, existingIdx + 1).map((item, idx) =>
      idx === existingIdx && label !== targetSlug ? { ...item, label } : item,
    );
    return;
  }
  history = [...history, { slug: targetSlug, label }];
}

function updateBreadcrumbLabel(targetSlug: string, name: string) {
  history = history.map((item) => (item.slug === targetSlug ? { ...item, label: name } : item));
}

$effect(() => {
  const targetSlug = slug;
  const seq = ++loadSeq;
  const cached = entityCache.get(targetSlug);
  if (cached) {
    record = cached;
    loading = false;
    untrack(() => recordBreadcrumb(targetSlug, cached.name));
    return;
  }
  untrack(() => recordBreadcrumb(targetSlug, initialSummary?.name ?? targetSlug));
  record = null;
  loading = true;
  void fetch(`/api/v1/entities/${targetSlug}.json`)
    .then(async (res) => {
      if (!res.ok) return null;
      return EntityRecordSchema.parse(await res.json());
    })
    .then((parsed) => {
      if (seq !== loadSeq) return;
      if (parsed) {
        entityCache.set(targetSlug, parsed);
        record = parsed;
        updateBreadcrumbLabel(targetSlug, parsed.name);
      }
      loading = false;
    })
    .catch(() => {
      if (seq === loadSeq) loading = false;
    });
});

function handleKeydown(ev: KeyboardEvent) {
  if (ev.key === "Escape") onClose();
}

function goBack() {
  if (history.length < 2) return;
  const prev = history[history.length - 2];
  if (!prev) return;
  history = history.slice(0, -1);
  onSelectEntity(prev.slug);
}

function jumpHistory(idx: number) {
  const target = history[idx];
  if (!target || idx === history.length - 1) return;
  history = history.slice(0, idx + 1);
  onSelectEntity(target.slug);
}

function handleChainLink(ev: MouseEvent, nextSlug: string) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onSelectEntity(nextSlug);
}

function handleDossierNav(ev: MouseEvent, dossierSlug: string, focalYear: Year) {
  if (standalone || !onSelectDossier || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
    return;
  }
  ev.preventDefault();
  onClose();
  onSelectDossier(dossierSlug, focalYear);
}

const activeTitle = $derived(record?.name ?? initialSummary?.name ?? slug);
const activeNative = $derived(record?.nativeLabel ?? initialSummary?.nativeLabel);
const activeQid = $derived(record?.qid ?? initialSummary?.qid);
const activeKind = $derived(record?.kind ?? initialSummary?.kind ?? "person");
const activeRegion = $derived(record?.region ?? initialSummary?.region);
const activeDate = $derived(record?.dateLabel ?? initialSummary?.dateLabel ?? "");
const activeSub = $derived(record?.subtitle ?? initialSummary?.subtitle ?? "");
const activeCoords = $derived(record?.coords ?? initialSummary?.coords);
const activeFocalYear = $derived(record?.focalYear ?? initialSummary?.focalYear ?? 1543);
const primaryDossier = $derived(
  record?.dossierLinks[0] ?? {
    slug: initialSummary?.primaryDossierSlug ?? "year-1543",
    title: "Explore linked dossier",
    eraLabel: activeDate,
    roleInStory: "",
  },
);

const topRelations = $derived.by(() => {
  const groups = record?.relations ?? [];
  const flat: {
    key: string;
    groupLabel: string;
    name: string;
    slug?: string;
    wikipediaUrl?: string;
  }[] = [];
  for (const group of groups.slice(0, 3)) {
    for (const item of group.items.slice(0, 3)) {
      flat.push({
        key: `${group.label}:${item.name}`,
        groupLabel: group.label,
        name: item.name,
        ...(item.slug ? { slug: item.slug } : {}),
        ...(item.wikipediaUrl ? { wikipediaUrl: item.wikipediaUrl } : {}),
      });
      if (flat.length >= 6) return flat;
    }
  }
  return flat;
});

const leadSection = $derived(record?.sections?.[0] ?? null);
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="peek-layer">
  <button
    type="button"
    class="peek-scrim"
    aria-label="Close entity card"
    onclick={onClose}
  ></button>

  <div class="peek-card" role="dialog" aria-modal="true" aria-label={activeTitle}>
    <header class="peek-head">
      <div class="head-top">
        <div class="badges">
          <span class="kind-pill">{activeKind}</span>
          {#if activeQid}
            <span class="qid-pill tabular">{activeQid}</span>
          {/if}
          {#if activeRegion}
            <span class="region-pill">{REGION_LABELS[activeRegion]}</span>
          {/if}
        </div>
        <button type="button" class="close-btn" onclick={onClose} aria-label="Close card">×</button>
      </div>

      {#if history.length > 1}
        <nav class="trail-bar" aria-label="Chain-peek history">
          <button type="button" class="back-btn" onclick={goBack}>← Back</button>
          <div class="crumbs">
            {#each history as entry, idx (entry.slug)}
              {#if idx > 0}
                <span class="crumb-sep" aria-hidden="true">›</span>
              {/if}
              {#if idx === history.length - 1}
                <span class="crumb-current">{entry.label}</span>
              {:else}
                <button type="button" class="crumb-btn" onclick={() => jumpHistory(idx)}>
                  {entry.label}
                </button>
              {/if}
            {/each}
          </div>
        </nav>
      {/if}
    </header>

    <div class="peek-body">
      <div class="hero-row">
        {#if record?.media && !failedThumbs[record.media.url]}
          {@const mediaUrl = record.media.url}
          <img
            src={mediaUrl}
            alt={record.media.alt}
            width={record.media.width}
            height={record.media.height}
            class:round={activeKind === "person"}
            class="hero-thumb"
            onerror={() => {
              failedThumbs = { ...failedThumbs, [mediaUrl]: true };
            }}
          />
        {:else if initialSummary?.thumbUrl && !failedThumbs[initialSummary.thumbUrl]}
          {@const thumbUrl = initialSummary.thumbUrl}
          <img
            src={thumbUrl}
            alt={activeTitle}
            width="84"
            height="84"
            class:round={activeKind === "person"}
            class="hero-thumb"
            onerror={() => {
              failedThumbs = { ...failedThumbs, [thumbUrl]: true };
            }}
          />
        {/if}

        <div class="hero-titles">
          {#if activeNative}
            <div class="native-label">{activeNative}</div>
          {/if}
          <h2 class="serif hero-name">{activeTitle}</h2>
          {#if activeSub}
            <div class="hero-sub">{activeSub}</div>
          {/if}
          {#if activeDate}
            <div class="hero-date tabular">{activeDate}</div>
          {/if}
        </div>
      </div>

      {#if record && record.facts.length > 0}
        <div class="fact-pills">
          {#each record.facts as f (f.label)}
            <div class="fact-chip">
              <span class="fact-k">{f.label}:</span>
              <span class="fact-v">{f.value}</span>
            </div>
          {/each}
        </div>
      {/if}

      <p class="lead-text">
        {record?.paragraphs[0] ?? initialSummary?.shortBlurb ?? "Loading archival entity summary…"}
      </p>

      {#if loading && !record}
        <div class="loading-note">Syncing revision-pinned Wikipedia & Wikidata notes…</div>
      {/if}

      {#if topRelations.length > 0}
        <section class="sub-block">
          <div class="sub-label">Knowledge Graph Relations</div>
          <div class="rel-graph-row">
            {#each topRelations as item (item.key)}
              {#if item.slug}
                {@const targetSlug = item.slug}
                <a
                  href={`/entity/${targetSlug}`}
                  class="graph-chip internal"
                  onclick={(ev) => handleChainLink(ev, targetSlug)}
                >
                  <span class="graph-k">{item.groupLabel}</span>
                  <strong>{item.name} ✦</strong>
                </a>
              {:else if item.wikipediaUrl}
                <a
                  href={item.wikipediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="graph-chip external"
                >
                  <span class="graph-k">{item.groupLabel}</span>
                  <strong>{item.name} ↗</strong>
                </a>
              {:else}
                <span class="graph-chip">
                  <span class="graph-k">{item.groupLabel}</span>
                  <strong>{item.name}</strong>
                </span>
              {/if}
            {/each}
          </div>
        </section>
      {/if}

      {#if leadSection}
        <section class="sub-block section-preview">
          <div class="preview-head">
            <span class="sub-label">{leadSection.heading}</span>
            {#if leadSection.facet}
              <span class="preview-facet">{FACET_LABELS[leadSection.facet]}</span>
            {/if}
          </div>
          <p class="preview-text">{leadSection.paragraphs[0]}</p>
          <a href={`/entity/${slug}`} class="preview-more">Read full thematic dossier →</a>
        </section>
      {/if}

      {#if record && record.multilingual.length > 0}
        <section class="sub-block">
          <div class="sub-label">Global Wikipedia Editions</div>
          <div class="multi-row">
            {#each record.multilingual as edition (edition.lang)}
              <div class="multi-chip" title={edition.summary}>
                <span class="multi-lang">{edition.langLabel}</span>
                <strong>{edition.nativeTitle}</strong>
                <p>{edition.englishContrast ?? edition.summary}</p>
              </div>
            {/each}
          </div>
        </section>
      {/if}

      {#if record && record.relatedEntities.length > 0}
        <section class="sub-block">
          <div class="sub-label">Connected Threads · Chain-Peek</div>
          <div class="related-row">
            {#each record.relatedEntities as rel (rel.slug)}
              <a
                href={`/entity/${rel.slug}`}
                class="rel-chip"
                onclick={(ev) => handleChainLink(ev, rel.slug)}
              >
                <span class="rel-kind">{rel.kind}</span>
                <strong>{rel.name}</strong>
              </a>
            {/each}
          </div>
        </section>
      {/if}
    </div>

    <footer class="peek-foot">
      {#if !standalone && activeCoords && onFlyTo}
        {@const coords = activeCoords}
        <button
          type="button"
          class="foot-btn"
          onclick={() => {
            onFlyTo(coords, 4.6);
            onClose();
          }}
        >
          Locate on Globe
        </button>
      {/if}
      <a
        href={`/dossier/${primaryDossier.slug}`}
        class="foot-btn primary"
        onclick={(ev) => handleDossierNav(ev, primaryDossier.slug, activeFocalYear)}
      >
        Open Dossier →
      </a>
      <div class="foot-right">
        {#if record?.wikipediaUrl}
          <a
            href={record.wikipediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="foot-ext"
          >
            Wikipedia ↗
          </a>
        {/if}
        <a href={`/entity/${slug}`} class="foot-link">Full Record ↗</a>
      </div>
    </footer>
  </div>
</div>

<style>
  .peek-layer {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .peek-scrim {
    position: absolute;
    inset: 0;
    border: none;
    background: rgba(21, 25, 34, 0.44);
    backdrop-filter: blur(3px);
    cursor: default;
  }
  .peek-card {
    position: relative;
    z-index: 1;
    width: min(590px, 100%);
    max-height: min(88dvh, 760px);
    display: grid;
    grid-template-rows: auto 1fr auto;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    box-shadow: var(--shadow-lg);
    overflow: hidden;
  }
  .peek-head {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 18px;
    border-bottom: 1px solid var(--border);
    background: var(--bg-canvas);
  }
  .head-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
  .badges {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .kind-pill,
  .qid-pill,
  .region-pill {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .kind-pill {
    background: var(--wash-shocks);
    color: var(--accent-shocks);
  }
  .qid-pill {
    font-family: var(--font-mono);
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .region-pill {
    background: var(--wash-peoples);
    color: var(--accent-peoples);
  }
  .close-btn {
    border: none;
    background: transparent;
    font-size: 20px;
    line-height: 1;
    color: var(--ink-muted);
    padding: 2px 6px;
    border-radius: 6px;
  }
  .close-btn:hover {
    background: var(--bg-subtle);
    color: var(--ink);
  }
  .trail-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-top: 7px;
    border-top: 1px solid var(--border);
    overflow-x: auto;
  }
  .back-btn {
    flex-shrink: 0;
    padding: 2px 9px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--ink);
    font-size: 11.5px;
    font-weight: 600;
  }
  .back-btn:hover {
    border-color: var(--accent-peoples);
    color: var(--accent-peoples);
  }
  .crumbs {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    white-space: nowrap;
  }
  .crumb-sep {
    color: var(--ink-muted);
  }
  .crumb-btn {
    border: none;
    background: transparent;
    padding: 0;
    color: var(--accent-peoples);
    font-weight: 500;
  }
  .crumb-btn:hover {
    text-decoration: underline;
  }
  .crumb-current {
    color: var(--ink);
    font-weight: 600;
  }
  .peek-body {
    padding: 18px 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .hero-row {
    display: flex;
    gap: 14px;
    align-items: center;
  }
  .hero-thumb {
    width: 84px;
    height: 84px;
    border-radius: 10px;
    object-fit: cover;
    border: 1px solid var(--border-strong);
    background: var(--bg-subtle);
    flex-shrink: 0;
  }
  .hero-thumb.round {
    border-radius: 50%;
  }
  .native-label {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .hero-name {
    margin: 2px 0;
    font-size: 24px;
    line-height: 1.15;
  }
  .hero-sub {
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .hero-date {
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 600;
    color: var(--accent-shocks);
    margin-top: 3px;
  }
  .fact-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .fact-chip {
    font-size: 11.5px;
    padding: 3px 9px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 6px;
  }
  .fact-k {
    color: var(--ink-muted);
    font-weight: 600;
  }
  .lead-text {
    margin: 0;
    font-size: 14.2px;
    line-height: 1.64;
    color: var(--ink);
  }
  .loading-note {
    font-size: 12px;
    color: var(--ink-muted);
    font-style: italic;
  }
  .sub-block {
    border-top: 1px solid var(--border);
    padding-top: 12px;
  }
  .sub-label {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
    margin-bottom: 8px;
  }
  .rel-graph-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .graph-chip {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    padding: 4px 10px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg-canvas);
    color: var(--ink);
    font-size: 12px;
    text-decoration: none;
  }
  .graph-chip.internal:hover {
    border-color: var(--accent-peoples);
    background: var(--wash-peoples);
    text-decoration: none;
  }
  .graph-chip.external:hover {
    border-color: var(--border-strong);
    background: var(--bg-surface);
    text-decoration: none;
  }
  .graph-k {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--ink-muted);
  }
  .section-preview {
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 11px 13px;
  }
  .preview-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 5px;
  }
  .preview-head .sub-label {
    margin-bottom: 0;
    color: var(--ink);
  }
  .preview-facet {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--accent-routes);
    background: var(--wash-routes);
    padding: 1px 8px;
    border-radius: 999px;
  }
  .preview-text {
    margin: 0 0 6px;
    font-size: 12.8px;
    line-height: 1.54;
    color: var(--ink-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .preview-more {
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
  .multi-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 8px;
  }
  .multi-chip {
    padding: 9px 11px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg-canvas);
    font-size: 12px;
  }
  .multi-lang {
    display: block;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--accent-peoples);
  }
  .multi-chip p {
    margin: 4px 0 0;
    color: var(--ink-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .related-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .rel-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    color: var(--ink);
    font-size: 12px;
    text-decoration: none;
  }
  .rel-chip:hover {
    border-color: var(--accent-shocks);
    background: var(--bg-surface);
    text-decoration: none;
  }
  .rel-kind {
    font-size: 10px;
    text-transform: uppercase;
    color: var(--ink-muted);
    font-weight: 700;
  }
  .peek-foot {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding: 12px 18px;
    border-top: 1px solid var(--border);
    background: var(--bg-canvas);
  }
  .foot-btn {
    padding: 6px 12px;
    border-radius: 7px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--ink);
    font-size: 12.5px;
    font-weight: 600;
    text-decoration: none;
  }
  .foot-btn:hover {
    border-color: var(--ink);
    text-decoration: none;
  }
  .foot-btn.primary {
    background: var(--accent-shocks);
    border-color: var(--accent-shocks);
    color: #ffffff;
  }
  .foot-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .foot-ext {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-muted);
  }
  .foot-ext:hover {
    color: var(--accent-peoples);
  }
  .foot-link {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
</style>
