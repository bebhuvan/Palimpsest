<script lang="ts">
import {
  type Coords,
  type Dossier,
  FACET_LABELS,
  MUSEUM_PROVIDER_LABELS,
  type Year,
} from "@atlas/schema";

interface Props {
  museumEntities: Dossier["entities"];
  standalone?: boolean | undefined;
  onFlyTo?: ((coords: Coords, zoom?: number) => void) | undefined;
  onPeekEntity?: ((slug: string) => void) | undefined;
  onSelectDossier?: ((slug: string, year?: Year) => void) | undefined;
}

const {
  museumEntities,
  standalone = false,
  onFlyTo,
  onPeekEntity,
  onSelectDossier,
}: Props = $props();

let expanded = $state<Record<string, boolean>>({});
let failedImages = $state<Record<string, boolean>>({});

function markImageFailed(id: string) {
  if (!failedImages[id]) {
    failedImages = { ...failedImages, [id]: true };
  }
}

function guardImage(img: HTMLImageElement, id: string) {
  if (img.complete && img.naturalWidth === 0) {
    markImageFailed(id);
  }
}

function toggleReadMore(id: string) {
  expanded = { ...expanded, [id]: !expanded[id] };
}

function openPeek(ev: MouseEvent, slug: string) {
  if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(slug);
}

function openThread(ev: MouseEvent, slug: string) {
  if (standalone || !onSelectDossier || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
    return;
  }
  ev.preventDefault();
  onSelectDossier(slug);
}
</script>

<section class="cabinet-section" aria-label="CC0 Museum and Numismatic Cabinet">
  <div class="cabinet-head">
    <div class="cabinet-kicker">Museum & Numismatic Cabinet · Open Access Works</div>
    <span class="cabinet-count tabular">{museumEntities.length} objects</span>
  </div>

  <div class="cabinet-grid">
    {#each museumEntities as entity (entity.id)}
      {#if entity.museumMeta}
        {@const meta = entity.museumMeta}
        {@const isOpen = Boolean(expanded[entity.id])}
        {@const isNumismatic = meta.provider === "nomisma"}
        <article class="cabinet-card">
          <div class="cabinet-mat" class:numismatic={isNumismatic}>
            <div class="cabinet-frame">
              {#if entity.media && !failedImages[entity.id]}
                <img
                  src={entity.media.url}
                  alt={entity.media.alt}
                  width={entity.media.width}
                  height={entity.media.height}
                  loading="lazy"
                  use:guardImage={entity.id}
                  onerror={() => markImageFailed(entity.id)}
                />
              {:else}
                <div class="emblem-plaque" aria-hidden="true">
                  <svg viewBox="0 0 80 80" width="52" height="52" class="emblem-seal">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="27"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1"
                      stroke-dasharray="3 2.5"
                    />
                    <path
                      d="M40 19 L45 35 L61 40 L45 45 L40 61 L35 45 L19 40 L35 35 Z"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.3"
                    />
                  </svg>
                  <span class="emblem-label">{MUSEUM_PROVIDER_LABELS[meta.provider]}</span>
                  <span class="emblem-acc tabular">{meta.accessionOrId}</span>
                </div>
              {/if}
            </div>
            <span class="provider-chip" class:coin={isNumismatic}>
              {MUSEUM_PROVIDER_LABELS[meta.provider]}
            </span>
          </div>

          <div class="cabinet-body">
            <div class="cabinet-eyebrow tabular">
              <span>{FACET_LABELS[entity.facet]} · {entity.dateLabel}</span>
              <span class="accession-tag">{meta.accessionOrId}</span>
            </div>

            <h3 class="serif cabinet-title">
              {#if entity.entitySlug}
                {@const titleSlug = entity.entitySlug}
                <a
                  href={`/entity/${titleSlug}`}
                  class="title-link"
                  onclick={(ev) => openPeek(ev, titleSlug)}
                >
                  {entity.name}
                </a>
              {:else}
                {entity.name}
              {/if}
            </h3>
            <div class="cabinet-sub">{entity.subtitle}</div>

            <div class="cabinet-provenance">
              {#if meta.medium}
                <span><strong>Medium:</strong> {meta.medium}</span>
              {/if}
              <span><strong>Repository:</strong> {meta.repository}</span>
            </div>

            <p class="cabinet-blurb">{isOpen ? entity.longBlurb : entity.shortBlurb}</p>

            <div class="cabinet-controls">
              <button type="button" class="ctrl-btn" onclick={() => toggleReadMore(entity.id)}>
                {isOpen ? "Show less" : "Curator note"}
              </button>
              {#if entity.coords && !standalone && onFlyTo}
                {@const originCoords = entity.coords}
                <button
                  type="button"
                  class="ctrl-btn"
                  onclick={() => onFlyTo(originCoords, 5.2)}
                >
                  Locate origin
                </button>
              {/if}
              {#if entity.entitySlug}
                {@const eSlug = entity.entitySlug}
                <a
                  href={`/entity/${eSlug}`}
                  class="ctrl-link"
                  onclick={(ev) => openPeek(ev, eSlug)}
                >
                  Peek ✦
                </a>
              {/if}
              {#if entity.linkedDossierSlug}
                {@const dSlug = entity.linkedDossierSlug}
                <a
                  href={`/dossier/${dSlug}`}
                  class="ctrl-link"
                  onclick={(ev) => openThread(ev, dSlug)}
                >
                  Thread →
                </a>
              {/if}
              <a
                href={meta.objectUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="museum-ext"
              >
                Catalog ↗
              </a>
            </div>

            {#if entity.media && !failedImages[entity.id]}
              <div class="cabinet-credit">
                {entity.media.credit} · {entity.media.license}
              </div>
            {/if}
          </div>
        </article>
      {/if}
    {/each}
  </div>
</section>

<style>
  .cabinet-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .cabinet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .cabinet-kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--accent-beliefs);
  }
  .cabinet-count {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-muted);
  }
  .cabinet-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
    gap: 16px;
  }
  .cabinet-card {
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
    background: var(--bg-surface);
    display: flex;
    flex-direction: column;
    box-shadow: var(--shadow-sm);
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
  }
  .cabinet-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-md);
  }
  .cabinet-mat {
    position: relative;
    padding: 12px;
    background: var(--bg-subtle);
    border-bottom: 1px solid var(--border);
  }
  .cabinet-mat.numismatic {
    background: var(--wash-beliefs);
  }
  .cabinet-frame {
    aspect-ratio: 4 / 3;
    border-radius: 6px;
    overflow: hidden;
    background: var(--bg-canvas);
    border: 1px solid rgba(21, 25, 34, 0.08);
  }
  .cabinet-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.28s ease;
  }
  .cabinet-card:hover .cabinet-frame img {
    transform: scale(1.025);
  }
  .emblem-plaque {
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 12px;
    color: var(--accent-beliefs);
    text-align: center;
  }
  .emblem-seal {
    opacity: 0.72;
  }
  .emblem-label {
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.03em;
  }
  .emblem-acc {
    font-family: var(--font-mono);
    font-size: 10.5px;
    opacity: 0.8;
  }
  .provider-chip {
    position: absolute;
    top: 18px;
    left: 18px;
    padding: 2px 9px;
    border-radius: 999px;
    background: rgba(21, 25, 34, 0.86);
    color: #faf8f4;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.02em;
    backdrop-filter: blur(4px);
  }
  .provider-chip.coin {
    background: rgba(161, 92, 7, 0.92);
  }
  .cabinet-body {
    padding: 14px 16px 15px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
  }
  .cabinet-eyebrow {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .accession-tag {
    font-family: var(--font-mono);
    font-size: 10px;
    background: var(--bg-subtle);
    padding: 1px 6px;
    border-radius: 4px;
    color: var(--ink-secondary);
  }
  .cabinet-title {
    margin: 0;
    font-size: 18px;
    line-height: 1.24;
  }
  .title-link {
    color: var(--ink);
  }
  .title-link:hover {
    color: var(--accent-peoples);
  }
  .cabinet-sub {
    font-size: 12.5px;
    color: var(--ink-secondary);
    font-weight: 500;
  }
  .cabinet-provenance {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 11.5px;
    color: var(--ink-secondary);
    padding: 7px 10px;
    border-radius: 7px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
  }
  .cabinet-blurb {
    margin: 2px 0 0;
    font-size: 13px;
    line-height: 1.54;
    color: var(--ink-secondary);
  }
  .cabinet-controls {
    margin-top: auto;
    padding-top: 8px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
  }
  .ctrl-btn,
  .ctrl-link,
  .museum-ext {
    border: none;
    background: transparent;
    padding: 0;
    font-size: 12px;
    font-weight: 600;
  }
  .ctrl-btn,
  .ctrl-link {
    color: var(--accent-peoples);
  }
  .museum-ext {
    margin-left: auto;
    color: var(--accent-beliefs);
  }
  .cabinet-credit {
    font-size: 10.5px;
    color: var(--ink-muted);
    border-top: 1px solid var(--bg-subtle);
    padding-top: 6px;
  }
</style>
