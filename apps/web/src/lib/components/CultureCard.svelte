<script lang="ts">
import {
  CULTURE_REPOSITORY_LABELS,
  type CultureWork,
  type PdBasis,
  REGION_LABELS,
} from "@palimpsest/schema";
import { REGION_TONE } from "#lib/glaze.ts";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  work: CultureWork;
}

const { work }: Props = $props();

const EXCERPT_PREVIEW_LEN = 200;
const LICENCE_WORDS: Record<PdBasis, string> = {
  "pd-worldwide": "Public domain",
  "pd-us": "Public domain in the US",
  "pd-india": "Public domain in India",
  cc0: "CC0",
  "cc-by": "CC BY",
  "cc-by-sa": "CC BY-SA",
};
const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

let expanded = $state(false);
let dialogEl = $state<HTMLDialogElement | null>(null);

const globeHref = $derived(
  work.coords
    ? `/?ground=${work.coords[1]},${work.coords[0]}&year=${work.year}`
    : `/?year=${work.year}`,
);

/* With a picture or a description already speaking for the work, a long excerpt (often raw OCR)
   waits behind "Read the excerpt"; alone, it shows its opening lines. */
const excerptFolded = $derived(Boolean(work.excerpt && (work.description || work.imageThumbUrl || work.imageUrl)));
const isLongExcerpt = $derived((work.excerpt?.length ?? 0) > EXCERPT_PREVIEW_LEN);
const displayedExcerpt = $derived.by(() => {
  if (!work.excerpt) return "";
  if (expanded || excerptFolded || work.excerpt.length <= EXCERPT_PREVIEW_LEN) return work.excerpt;
  const slice = work.excerpt.slice(0, EXCERPT_PREVIEW_LEN);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > 120 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
});

/* The form ("oil on wood") is dropped when the description already opens with it. */
const showForm = $derived.by(() => {
  const form = work.form.trim().toLowerCase().replace(/[\s,;.]+$/, "");
  return !(work.description ?? "").trim().toLowerCase().startsWith(form);
});
/* Museum date strings arrive raw ("ca.1535–45", "circa 1600"); set them one way: "c. 1535–45". */
const dateText = $derived(
  work.dateLabel
    .replace(/\b(?:ca|circa)\.?\s*(?=\d)/gi, "c. ")
    .replace(/\s*;\s*/g, "; ")
    .replace(/\s+/g, " ")
    .trim(),
);
const thumbSrc = $derived(work.imageThumbUrl ?? work.imageUrl);
const fullImageSrc = $derived(work.imageUrl ?? work.imageThumbUrl);
const regionTone = $derived(REGION_TONE[work.region]);
const repository = $derived(CULTURE_REPOSITORY_LABELS[work.repository]);
const licenceWords = $derived(LICENCE_WORDS[work.pdBasis]);
const language = $derived.by(() => {
  if (work.lang.toLowerCase() === "en") return null;
  try {
    const name = languageNames.of(work.lang);
    return name && name !== work.lang ? name : work.lang.toUpperCase();
  } catch {
    return work.lang.toUpperCase();
  }
});

/** A door's destination in words, from its slug ("ottoman-empire" → "Ottoman empire"). */
function slugWords(slug: string): string {
  const words = slug.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const doors = $derived([
  ...(work.dossierSlugs ?? []).map((s) => ({ kind: "Dossier", href: `/dossier/${s}`, name: slugWords(s) })),
  ...(work.politySlugs ?? []).map((s) => ({ kind: "Realm", href: polityHref(s), name: slugWords(s) })),
  ...(work.entitySlugs ?? []).map((s) => ({ kind: "Record", href: `/entity/${s}`, name: slugWords(s) })),
]);
</script>

<article class="entry" style:--deep={regionTone.deep}>
  {#if thumbSrc}
    <button
      type="button"
      class="plate"
      onclick={() => dialogEl?.showModal()}
      aria-label={`See ${work.title} larger`}
    >
      <img
        src={thumbSrc}
        alt={work.imageAlt ?? `${work.title} by ${work.creator}`}
        loading="lazy"
        decoding="async"
      />
    </button>
  {/if}

  <p class="gz-label region">{REGION_LABELS[work.region]}</p>
  <h3 class="title">
    <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer">{work.title}</a>
  </h3>
  <p class="creator">{work.creator}{#if showForm}<span class="form">{" · "}{work.form}</span>{/if}</p>
  <p class="when">{dateText}{#if work.placeLabel}<span class="place">{" · "}{work.placeLabel}</span>{/if}</p>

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
    {#if excerptFolded}
      <details class="fold">
        <summary>Read the excerpt</summary>
        <p class="excerpt">{work.excerpt}</p>
      </details>
    {:else}
      <p class="excerpt">{displayedExcerpt}</p>
      {#if isLongExcerpt}
        <button
          type="button"
          class="text-link toggle"
          aria-expanded={expanded}
          onclick={() => (expanded = !expanded)}
        >
          {expanded ? "Show less" : "Read the whole excerpt"}
        </button>
      {/if}
    {/if}
  {/if}

  {#if work.audioUrl}
    <audio class="player" controls preload="none" src={work.audioUrl}>
      <a href={work.audioUrl} target="_blank" rel="noopener noreferrer">Listen to audio</a>
    </audio>
  {/if}

  {#if work.videoUrl}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video class="player" controls preload="none" poster={work.posterUrl} src={work.videoUrl}>
      <a href={work.videoUrl} target="_blank" rel="noopener noreferrer">Watch film</a>
    </video>
  {/if}

  {#if work.fromTheSourceNote}
    <p class="source-note"><span class="gz-label">From the source</span> {work.fromTheSourceNote}</p>
  {/if}

  <!-- The credit: where the work is kept and on what terms, in one place. -->
  <p class="credit">
    <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer">{repository}<span aria-hidden="true"> ↗</span></a>
    · <span title={`${work.license}; date ${work.datePrecision}`}>{licenceWords}</span>{#if language} · in {language}{/if}
  </p>

  <div class="doors">
    <a href={globeHref} class="text-link">On the globe</a>
    {#if doors.length > 0}
      <details class="fold more">
        <summary>{doors.length} {doors.length === 1 ? "page" : "pages"} in the atlas</summary>
        <ul>
          {#each doors as door (door.href)}
            <li><span class="kind">{door.kind}</span> <a href={door.href} class="text-link">{door.name}</a></li>
          {/each}
        </ul>
      </details>
    {/if}
  </div>
</article>

{#if fullImageSrc}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <dialog
    bind:this={dialogEl}
    class="lightbox"
    aria-label={`${work.title}, larger`}
    onclick={(ev) => {
      if (ev.target === dialogEl) dialogEl?.close();
    }}
  >
    <div class="lightbox-surface">
      <div class="lightbox-head">
        <div>
          <p class="gz-kicker">{work.dateLabel} · {REGION_LABELS[work.region]}</p>
          <h4>{work.title}</h4>
          <p class="lightbox-by">
            {work.creator}{#if work.placeLabel} — {work.placeLabel}{/if}
          </p>
        </div>
        <button type="button" class="text-link lightbox-close" onclick={() => dialogEl?.close()}>Close</button>
      </div>
      <div class="lightbox-frame">
        <img src={fullImageSrc} loading="lazy" alt={work.imageAlt ?? `${work.title} by ${work.creator}`} />
      </div>
      <p class="credit">
        <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer">{repository}<span aria-hidden="true"> ↗</span></a>
        · {work.license}
      </p>
    </div>
  </dialog>
{/if}

<style>
  .entry {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    padding: 18px 0 22px;
    border-top: 1px solid var(--line);
    break-inside: avoid;
  }
  .plate {
    display: block;
    width: 100%;
    margin: 0 0 8px;
    padding: 0;
    border: 0;
    background: var(--field);
    cursor: zoom-in;
  }
  .plate img {
    display: block;
    width: 100%;
    height: auto;
    max-height: 340px;
    object-fit: contain;
    background: var(--field);
  }
  .region {
    margin: 0;
    font-size: var(--fs-data);
    color: var(--deep);
  }
  .when {
    margin: 2px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.4;
    font-variant-numeric: oldstyle-nums;
    color: var(--ink-2);
  }
  .place {
    color: var(--muted);
  }
  .title {
    font: var(--type-heading);
    margin: 0;
    line-height: 1.22;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  .title a {
    color: var(--ink);
    text-decoration: none;
    transition: color 180ms ease;
  }
  .title a:hover {
    color: var(--rubric);
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
  }
  .creator {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.35;
    color: var(--ink-2);
  }
  .form {
    font-style: normal;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .stanzas {
    margin: 6px 0 0;
    padding: 2px 0 2px 14px;
    border-left: 1px solid var(--rubric);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--reading);
  }
  .stanza {
    margin: 0;
    white-space: pre-line;
  }
  .stanza + .stanza {
    margin-top: 10px;
  }
  .description,
  .excerpt {
    margin: 4px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
    overflow-wrap: anywhere;
  }
  .toggle {
    align-self: flex-start;
    min-height: 32px;
  }
  .player {
    display: block;
    width: 100%;
    max-height: 260px;
    margin-top: 6px;
    background: var(--field);
  }
  .source-note {
    margin: 6px 0 0;
    padding-left: 14px;
    border-left: 1px solid var(--deep);
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.52;
    color: var(--ink-2);
  }
  .source-note .gz-label {
    display: block;
    margin-bottom: 2px;
    color: var(--deep);
  }
  /* Fine print in the data size, the site's one face for credits. */
  .credit {
    margin: 8px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    line-height: 1.5;
    color: var(--muted);
  }
  .credit a {
    color: var(--ink-2);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  .credit a:hover {
    color: var(--rubric);
    text-decoration-color: currentColor;
  }
  .doors {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 18px;
  }
  .doors > .text-link {
    display: inline-flex;
    align-items: center;
    min-height: 32px;
  }
  /* A fold is one quiet line that opens in place; no box, a plus that turns to a minus. */
  .fold summary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    list-style: none;
    cursor: pointer;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 600;
    color: var(--ink-2);
  }
  .fold summary::-webkit-details-marker {
    display: none;
  }
  .fold summary::after {
    content: "+";
    font-weight: 400;
    font-size: var(--fs-text);
    color: var(--muted);
  }
  .fold[open] summary::after {
    content: "−";
  }
  .fold summary:hover {
    color: var(--rubric);
  }
  .more[open] {
    flex-basis: 100%;
  }
  .more ul {
    list-style: none;
    margin: 2px 0 0;
    padding: 0;
  }
  .more li {
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding: 3px 0;
  }
  .kind {
    flex: none;
    width: 4.5em;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  @media (pointer: coarse) {
    .doors > .text-link,
    .fold summary,
    .more li .text-link,
    .toggle {
      min-height: 44px;
      display: inline-flex;
      align-items: center;
    }
    .more li {
      padding: 0;
    }
  }
  /* Phones: one steady frame so the list does not jump as lazy pictures arrive. */
  @media (max-width: 640px) {
    .plate img {
      aspect-ratio: 4 / 3;
      max-height: none;
    }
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
  .lightbox-head .gz-kicker {
    margin: 0;
  }
  .lightbox-head h4 {
    font: var(--type-heading);
    margin: 4px 0;
    line-height: 1.2;
  }
  .lightbox-by {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .lightbox-close {
    flex: none;
    min-height: 44px;
  }
  .lightbox-frame {
    display: flex;
    justify-content: center;
    background: var(--field);
    padding: 8px;
  }
  .lightbox-frame img {
    display: block;
    max-width: 100%;
    max-height: 66vh;
    object-fit: contain;
  }
  .lightbox .credit {
    margin: 0;
    padding-top: 8px;
    border-top: 1px solid var(--line);
  }
</style>
