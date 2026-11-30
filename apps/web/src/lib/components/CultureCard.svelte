<script lang="ts">
import {
  CULTURE_MEDIUM_LABELS,
  CULTURE_REPOSITORY_LABELS,
  type CultureWork,
  REGION_LABELS,
} from "@palimpsest/schema";
import { REGION_TONE } from "#lib/glaze.ts";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  work: CultureWork;
}

const { work }: Props = $props();

const EXCERPT_PREVIEW_LEN = 220;

let expanded = $state(false);
let dialogEl = $state<HTMLDialogElement | null>(null);

const globeHref = $derived(
  work.coords
    ? `/?ground=${work.coords[1]},${work.coords[0]}&year=${work.year}`
    : `/?year=${work.year}`,
);

const isLongExcerpt = $derived((work.excerpt?.length ?? 0) > EXCERPT_PREVIEW_LEN);
const displayedExcerpt = $derived.by(() => {
  if (!work.excerpt) return "";
  if (expanded || work.excerpt.length <= EXCERPT_PREVIEW_LEN) return work.excerpt;
  const slice = work.excerpt.slice(0, EXCERPT_PREVIEW_LEN);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > 140 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
});

const thumbSrc = $derived(work.imageThumbUrl ?? work.imageUrl);
const fullImageSrc = $derived(work.imageUrl ?? work.imageThumbUrl);
const regionTone = $derived(REGION_TONE[work.region]);

/** A door's destination in words, from its slug ("ottoman-empire" → "ottoman empire"). */
function slugWords(slug: string): string {
  return slug.replaceAll("-", " ");
}

function openLightbox() {
  dialogEl?.showModal();
}

function closeLightbox() {
  dialogEl?.close();
}
</script>

<article class="card" style:--deep={regionTone.deep}>
  <header class="card-head">
    <div class="kicker-row">
      <span class="date-label">{work.dateLabel}</span>
      <span class="dot" aria-hidden="true">·</span>
      <span class="medium-label">{CULTURE_MEDIUM_LABELS[work.medium]}</span>
      <span class="dot" aria-hidden="true">·</span>
      <span class="form-label">{work.form}</span>
    </div>
    <div class="place-row">
      <span class="region-tag">{REGION_LABELS[work.region]}</span>
      {#if work.placeLabel}
        <span class="place-label">{work.placeLabel}</span>
      {/if}
      <span class="lang-tag">{work.lang.toUpperCase()}</span>
    </div>
  </header>

  <h3 class="title">{work.title}</h3>
  <p class="creator">{work.creator}</p>

  {#if thumbSrc}
    <div class="media-frame">
      <button
        type="button"
        class="art-trigger"
        onclick={openLightbox}
        aria-label={`Inspect ${work.title} in full resolution`}
      >
        <img
          src={thumbSrc}
          alt={work.imageAlt ?? `${work.title} by ${work.creator}`}
          loading="lazy"
          decoding="async"
        />
        <span class="zoom-hint">Inspect plate</span>
      </button>
    </div>
  {/if}

  {#if work.stanzas && work.stanzas.length > 0}
    <blockquote class="stanzas">
      {#each work.stanzas as stanza, idx (idx)}
        <p class="stanza">{stanza}</p>
      {/each}
    </blockquote>
  {/if}

  {#if work.description}
    <p class="description">{work.description}</p>
  {/if}

  {#if work.excerpt}
    <div class="excerpt-block">
      <p class="excerpt">{displayedExcerpt}</p>
      {#if isLongExcerpt}
        <button
          type="button"
          class="text-link excerpt-toggle"
          aria-expanded={expanded}
          onclick={() => (expanded = !expanded)}
        >
          {expanded ? "Hide full excerpt" : "Show full excerpt"}
        </button>
      {/if}
    </div>
  {/if}

  {#if work.audioUrl}
    <div class="player-wrap">
      <audio controls preload="none" src={work.audioUrl}>
        <a href={work.audioUrl} target="_blank" rel="noopener noreferrer">Listen to audio</a>
      </audio>
    </div>
  {/if}

  {#if work.videoUrl}
    <div class="player-wrap">
      <!-- svelte-ignore a11y_media_has_caption -->
      <video controls preload="none" poster={work.posterUrl} src={work.videoUrl}>
        <a href={work.videoUrl} target="_blank" rel="noopener noreferrer">Watch film</a>
      </video>
    </div>
  {/if}

  {#if work.fromTheSourceNote}
    <aside class="source-callout" aria-label="From the Source">
      <p class="gz-label callout-label">From the Source</p>
      <p class="callout-body">{work.fromTheSourceNote}</p>
    </aside>
  {/if}

  <footer class="card-foot">
    <div class="provenance-row">
      <span class="pd-badge" title={work.license}>
        {work.pdBasis.toUpperCase()} · {work.datePrecision}
      </span>
      <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer" class="text-link">
        {CULTURE_REPOSITORY_LABELS[work.repository]} ↗
      </a>
    </div>

    <div class="doors-row">
      <a href={globeHref} class="door-link">On globe →</a>
      <!-- Several doors of one kind were all labelled alike ("Dossier Dossier Dossier"); they are
           numbered, and each names where it goes for screen readers and on hover. -->
      {#each work.dossierSlugs ?? [] as dSlug, i (dSlug)}
        <a href={`/dossier/${dSlug}`} class="door-link" title={slugWords(dSlug)} aria-label={`Dossier: ${slugWords(dSlug)}`}
          >Dossier{i > 0 ? ` ${i + 1}` : ""}</a
        >
      {/each}
      {#each work.politySlugs ?? [] as pSlug, i (pSlug)}
        <a
          href={polityHref(pSlug)}
          class="door-link"
          title={slugWords(pSlug)}
          aria-label={`Realm: ${slugWords(pSlug)}`}>Realm{i > 0 ? ` ${i + 1}` : ""}</a
        >
      {/each}
      {#each work.entitySlugs ?? [] as eSlug, i (eSlug)}
        <a href={`/entity/${eSlug}`} class="door-link" title={slugWords(eSlug)} aria-label={`Record: ${slugWords(eSlug)}`}
          >Record{i > 0 ? ` ${i + 1}` : ""}</a
        >
      {/each}
    </div>
  </footer>
</article>

{#if fullImageSrc}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <dialog
    bind:this={dialogEl}
    class="lightbox"
    aria-label={`${work.title} — full resolution plate`}
    onclick={(ev) => {
      if (ev.target === dialogEl) closeLightbox();
    }}
  >
    <div class="lightbox-surface">
      <div class="lightbox-head">
        <div class="lightbox-meta">
          <p class="gz-kicker">{work.dateLabel} · {REGION_LABELS[work.region]}</p>
          <h4>{work.title}</h4>
          <p class="lightbox-by">
            {work.creator}{#if work.placeLabel} — {work.placeLabel}{/if}
          </p>
        </div>
        <button type="button" class="lightbox-close" onclick={closeLightbox} aria-label="Close image preview">
          Close ×
        </button>
      </div>
      <div class="lightbox-frame">
        <img src={fullImageSrc} alt={work.imageAlt ?? `${work.title} by ${work.creator}`} />
      </div>
      <div class="lightbox-foot">
        <span class="gz-meta">{work.license} ({work.pdBasis.toUpperCase()})</span>
        <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer" class="text-link">
          {CULTURE_REPOSITORY_LABELS[work.repository]} ↗
        </a>
      </div>
    </div>
  </dialog>
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 18px 0 20px;
    border-top: 1px solid var(--line-strong);
    transition: border-color 180ms ease;
  }
  .card:hover {
    border-top-color: var(--ink);
  }
  .card-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .kicker-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 6px;
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .date-label {
    color: var(--ink);
  }
  .medium-label {
    color: var(--rubric);
  }
  .place-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    font-size: 13px;
  }
  .region-tag {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: var(--deep);
  }
  .place-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    color: var(--ink-2);
  }
  .lang-tag {
    margin-left: auto;
    font-family: var(--mono);
    font-size: 11px;
    color: var(--muted);
  }
  .title {
    margin: 2px 0 0;
    font-family: var(--serif);
    font-size: 22px;
    font-weight: 420;
    line-height: 1.2;
    letter-spacing: -0.015em;
    color: var(--ink);
  }
  .creator {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    line-height: 1.35;
    color: var(--ink-2);
  }
  .media-frame {
    margin-top: 4px;
  }
  .art-trigger {
    position: relative;
    display: block;
    width: 100%;
    padding: 0;
    border: 1px solid var(--line);
    background: var(--field);
    overflow: hidden;
    text-align: left;
  }
  .art-trigger img {
    display: block;
    width: 100%;
    max-height: 280px;
    object-fit: cover;
    transition: transform 240ms ease;
  }
  .art-trigger:hover img {
    transform: scale(1.015);
  }
  .zoom-hint {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 3px 8px;
    background: color-mix(in srgb, var(--paper) 88%, transparent);
    border: 1px solid var(--line-strong);
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink);
  }
  .stanzas {
    margin: 4px 0 0;
    padding: 8px 0 8px 14px;
    border-left: 2px solid var(--rubric);
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    line-height: 1.62;
    color: var(--reading);
  }
  .stanza {
    margin: 0;
    white-space: pre-line;
  }
  .stanza + .stanza {
    margin-top: 12px;
  }
  .description {
    margin: 2px 0 0;
    font-family: var(--serif);
    font-size: 15.5px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .excerpt-block {
    margin-top: 2px;
  }
  .excerpt {
    margin: 0;
    font-family: var(--serif);
    font-size: 15.5px;
    line-height: 1.58;
    color: var(--reading);
  }
  .excerpt-toggle {
    margin-top: 6px;
    font-size: 12.5px;
  }
  .player-wrap {
    margin-top: 4px;
  }
  .player-wrap audio,
  .player-wrap video {
    display: block;
    width: 100%;
    max-height: 260px;
    background: var(--field);
    border: 1px solid var(--line);
  }
  .source-callout {
    margin-top: 4px;
    padding: 10px 12px;
    border-left: 2px solid var(--deep);
    background: var(--paper-2);
  }
  .callout-label {
    margin: 0 0 4px;
    color: var(--deep);
  }
  .callout-body {
    margin: 0;
    font-family: var(--serif);
    font-size: 14.5px;
    line-height: 1.52;
    color: var(--ink-2);
  }
  .card-foot {
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .provenance-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px 12px;
  }
  .pd-badge {
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    color: var(--muted);
  }
  .doors-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
  }
  .door-link {
    font-family: var(--sans);
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink-2);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  /* Touch screens: each door a finger-sized target. */
  @media (pointer: coarse) {
    .doors-row {
      row-gap: 0;
    }
    .door-link {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
    }
  }
  /* Phones: pictures keep one 4:3 frame, so the list does not jump as lazy images arrive and
     cards keep an even rhythm; "Inspect plate" still shows the whole picture. */
  @media (max-width: 640px) {
    .art-trigger img {
      aspect-ratio: 4 / 3;
      height: auto;
    }
  }
  .door-link:hover {
    color: var(--rubric);
    text-decoration-color: currentColor;
  }
  .lightbox {
    max-width: min(92vw, 960px);
    max-height: 92vh;
    padding: 0;
    border: 1px solid var(--ink);
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--shadow-pop);
  }
  .lightbox::backdrop {
    background: rgba(11, 14, 19, 0.78);
  }
  .lightbox-surface {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 20px 24px;
  }
  .lightbox-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }
  .lightbox-meta h4 {
    margin: 4px 0;
    font-family: var(--serif);
    font-size: 24px;
    font-weight: 420;
    line-height: 1.2;
  }
  .lightbox-by {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15.5px;
    color: var(--ink-2);
  }
  .lightbox-close {
    flex: none;
    min-height: 36px;
    padding: 0 10px;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-control);
    background: transparent;
    font-family: var(--sans);
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink);
  }
  .lightbox-close:hover {
    border-color: var(--rubric);
    color: var(--rubric);
  }
  .lightbox-frame {
    display: flex;
    justify-content: center;
    background: var(--field);
    border: 1px solid var(--line);
    padding: 8px;
  }
  .lightbox-frame img {
    display: block;
    max-width: 100%;
    max-height: 66vh;
    object-fit: contain;
  }
  .lightbox-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px 16px;
    padding-top: 6px;
    border-top: 1px solid var(--line);
  }
</style>
