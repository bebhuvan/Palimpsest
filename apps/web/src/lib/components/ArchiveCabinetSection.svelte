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
  <div class="cabinet-kicker">
    Artifacts Returned Home — CC0 Museum & Numismatic Cabinet
  </div>
  <div class="cabinet-grid">
    {#each museumEntities as entity (entity.id)}
      {#if entity.museumMeta}
        {@const meta = entity.museumMeta}
        {@const isOpen = Boolean(expanded[entity.id])}
        {@const isNumismatic = meta.provider === "nomisma"}
        <article class="cabinet-card">
          <div class="cabinet-frame" class:numismatic={isNumismatic}>
            {#if entity.media}
              <img
                src={entity.media.url}
                alt={entity.media.alt}
                width={entity.media.width}
                height={entity.media.height}
                loading="lazy"
              />
            {:else}
              <div class="emblem-plaque" aria-hidden="true">
                <svg viewBox="0 0 80 80" width="54" height="54" class="emblem-seal">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" stroke-width="1.6" />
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
                    stroke-width="1.4"
                  />
                </svg>
                <span class="emblem-label">{MUSEUM_PROVIDER_LABELS[meta.provider]}</span>
                <span class="emblem-acc tabular">{meta.accessionOrId}</span>
              </div>
            {/if}
            <span class="provider-chip" class:coin={isNumismatic}>
              {MUSEUM_PROVIDER_LABELS[meta.provider]}
            </span>
          </div>

          <div class="cabinet-body">
            <div class="cabinet-eyebrow tabular">
              <span>{FACET_LABELS[entity.facet]} · {entity.dateLabel}</span>
              <span class="accession-tag">ID {meta.accessionOrId}</span>
            </div>

            <h3 class="serif cabinet-title">{entity.name}</h3>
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
                {isOpen ? "Show less" : "Read deeper"}
              </button>
              {#if entity.coords && !standalone && onFlyTo}
                {@const originCoords = entity.coords}
                <button
                  type="button"
                  class="ctrl-btn"
                  onclick={() => onFlyTo(originCoords, 5.2)}
                >
                  Locate Origin on Globe
                </button>
              {/if}
              {#if entity.entitySlug}
                {@const eSlug = entity.entitySlug}
                <a
                  href={`/entity/${eSlug}`}
                  class="ctrl-link"
                  onclick={(ev) => openPeek(ev, eSlug)}
                >
                  Peek Record ✦
                </a>
              {/if}
              {#if entity.linkedDossierSlug}
                {@const dSlug = entity.linkedDossierSlug}
                <a
                  href={`/dossier/${dSlug}`}
                  class="ctrl-link"
                  onclick={(ev) => openThread(ev, dSlug)}
                >
                  Follow thread →
                </a>
              {/if}
              <a
                href={meta.objectUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="museum-ext"
              >
                Museum Record ↗
              </a>
            </div>

            {#if entity.media}
              <div class="cabinet-credit">
                Archive image: {entity.media.credit} ({entity.media.license})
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
    gap: 10px;
  }
  .cabinet-kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--accent-beliefs);
  }
  .cabinet-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
    gap: 14px;
  }
  .cabinet-card {
    border: 1px solid #dfd3bd;
    border-radius: 11px;
    overflow: hidden;
    background: #fffdf9;
    display: flex;
    flex-direction: column;
    box-shadow: var(--shadow-sm);
  }
  .cabinet-frame {
    position: relative;
    aspect-ratio: 4 / 3;
    background: linear-gradient(145deg, #f3ede2 0%, #e8eef5 100%);
    border-bottom: 1px solid #e6dcc8;
    overflow: hidden;
  }
  .cabinet-frame.numismatic {
    background: linear-gradient(145deg, #f9f3e3 0%, #efe4cc 100%);
  }
  .cabinet-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .emblem-plaque {
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 12px;
    color: #7c5823;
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
    font-size: 10.5px;
    opacity: 0.8;
  }
  .provider-chip {
    position: absolute;
    top: 9px;
    left: 9px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(15, 23, 36, 0.84);
    color: #ffffff;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .provider-chip.coin {
    background: rgba(146, 64, 14, 0.9);
  }
  .cabinet-body {
    padding: 12px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 7px;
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
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    background: #f4efe4;
    padding: 1px 6px;
    border-radius: 4px;
    color: var(--ink-secondary);
  }
  .cabinet-title {
    margin: 0;
    font-size: 17.5px;
    line-height: 1.22;
  }
  .cabinet-sub {
    font-size: 12px;
    color: var(--ink-secondary);
    font-weight: 500;
  }
  .cabinet-provenance {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 11.5px;
    color: var(--ink-secondary);
    padding: 6px 8px;
    border-radius: 6px;
    background: #f8f4eb;
    border: 1px solid #ece3d2;
  }
  .cabinet-blurb {
    margin: 2px 0 0;
    font-size: 12.8px;
    line-height: 1.5;
    color: var(--ink-secondary);
  }
  .cabinet-controls {
    margin-top: auto;
    padding-top: 6px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 11px;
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
    border-top: 1px solid #efe7d8;
    padding-top: 5px;
  }
</style>
