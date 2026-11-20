<script lang="ts">
import {
  type Coords,
  type EntityRecord,
  EntityRecordSchema,
  type EntitySummary,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";

interface Props {
  slug: string;
  initialSummary?: EntitySummary | undefined;
  standalone?: boolean;
  onClose: () => void;
  onSelectEntity: (slug: string) => void;
  onSelectDossier?: ((slug: string, year?: Year) => void) | undefined;
  onFlyTo?: ((coords: Coords, zoom?: number) => void) | undefined;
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
let loadSeq = 0;

$effect(() => {
  const targetSlug = slug;
  const seq = ++loadSeq;
  const cached = entityCache.get(targetSlug);
  if (cached) {
    record = cached;
    loading = false;
    return;
  }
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
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="peek-layer">
  <button type="button" class="peek-scrim" aria-label="Close entity card" onclick={onClose}></button>

  <div class="peek-card" role="dialog" aria-modal="true" aria-label={activeTitle}>
    <header class="peek-head">
      <div class="badges">
        <span class="kind-pill">{activeKind}</span>
        {#if activeQid}
          <span class="qid-pill">{activeQid}</span>
        {/if}
        {#if activeRegion}
          <span class="region-pill">{REGION_LABELS[activeRegion]}</span>
        {/if}
      </div>
      <button type="button" class="close-btn" onclick={onClose} aria-label="Close card">×</button>
    </header>

    <div class="peek-body">
      <div class="hero-row">
        {#if record?.media}
          <img
            src={record.media.url}
            alt={record.media.alt}
            width={record.media.width}
            height={record.media.height}
            class:round={activeKind === "person"}
            class="hero-thumb"
          />
        {:else if initialSummary?.thumbUrl}
          <img
            src={initialSummary.thumbUrl}
            alt={activeTitle}
            width="84"
            height="84"
            class:round={activeKind === "person"}
            class="hero-thumb"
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

      {#if record && record.multilingual.length > 0}
        <section class="sub-block">
          <div class="sub-label">Global Wikipedia Editions</div>
          <div class="multi-row">
            {#each record.multilingual as edition (edition.lang)}
              <div class="multi-chip" title={edition.summary}>
                <span class="multi-lang">{edition.langLabel}</span>
                <strong>{edition.nativeTitle}</strong>
                <p>{edition.summary}</p>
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
          Locate on 3D Globe
        </button>
      {/if}
      <a
        href={`/dossier/${primaryDossier.slug}`}
        class="foot-btn primary"
        onclick={(ev) => handleDossierNav(ev, primaryDossier.slug, activeFocalYear)}
      >
        Open Dossier →
      </a>
      <a href={`/entity/${slug}`} class="foot-link">Full Record ↗</a>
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
    background: rgba(15, 23, 36, 0.42);
    backdrop-filter: blur(2px);
    cursor: default;
  }
  .peek-card {
    position: relative;
    z-index: 1;
    width: min(560px, 100%);
    max-height: min(86dvh, 720px);
    display: grid;
    grid-template-rows: auto 1fr auto;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    box-shadow: 0 24px 60px rgba(15, 23, 36, 0.28);
    overflow: hidden;
  }
  .peek-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 11px 16px;
    border-bottom: 1px solid var(--border);
    background: var(--bg-canvas);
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
    padding: 2px 7px;
    border-radius: 999px;
  }
  .kind-pill {
    background: #fdf2f0;
    color: var(--accent-shocks);
  }
  .qid-pill {
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .region-pill {
    background: #eef4fa;
    color: var(--accent-peoples);
  }
  .close-btn {
    border: none;
    background: transparent;
    font-size: 20px;
    line-height: 1;
    color: var(--ink-muted);
    padding: 2px 6px;
  }
  .peek-body {
    padding: 16px 18px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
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
    border: 1px solid var(--border);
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
    font-size: 22px;
    line-height: 1.18;
  }
  .hero-sub {
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .hero-date {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--accent-shocks);
    margin-top: 2px;
  }
  .fact-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .fact-chip {
    font-size: 11.5px;
    padding: 3px 8px;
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
    font-size: 14px;
    line-height: 1.62;
    color: var(--ink);
  }
  .loading-note {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .sub-block {
    border-top: 1px solid var(--border);
    padding-top: 10px;
  }
  .sub-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--ink-muted);
    margin-bottom: 7px;
  }
  .multi-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 8px;
  }
  .multi-chip {
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg-canvas);
    font-size: 12px;
  }
  .multi-lang {
    display: block;
    font-size: 10.5px;
    font-weight: 700;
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
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    color: var(--ink);
    font-size: 12px;
    text-decoration: none;
  }
  .rel-chip:hover {
    border-color: var(--accent-shocks);
    background: #ffffff;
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
    padding: 11px 16px;
    border-top: 1px solid var(--border);
    background: var(--bg-canvas);
  }
  .foot-btn {
    padding: 6px 11px;
    border-radius: 7px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--ink);
    font-size: 12.5px;
    font-weight: 600;
    text-decoration: none;
  }
  .foot-btn.primary {
    background: var(--accent-shocks);
    border-color: var(--accent-shocks);
    color: #ffffff;
  }
  .foot-link {
    margin-left: auto;
    font-size: 12.5px;
    font-weight: 600;
  }
</style>
