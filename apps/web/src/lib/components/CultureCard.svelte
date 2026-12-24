<script lang="ts">
import {
  CULTURE_REPOSITORY_LABELS,
  type CultureWork,
  formatYear,
  type PdBasis,
  REGION_LABELS,
} from "@palimpsest/schema";
import { REGION_TONE } from "#lib/glaze.ts";
import { readableDescription, readableExcerpt, readableNote } from "#lib/culture-text.ts";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  work: CultureWork;
  /** `plate` for a gallery column (picture first); `row` for a catalogue list of texts. */
  variant?: "plate" | "row";
  /** Off where a heading already names the region the work belongs to. */
  showRegion?: boolean;
}

const { work, variant = "plate", showRegion = true }: Props = $props();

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
    ? `/atlas?ground=${work.coords[1]},${work.coords[0]}&year=${work.year}`
    : `/atlas?year=${work.year}`,
);

/* With a picture or a description already speaking for the work, a long excerpt (often raw OCR)
   waits behind "Read the excerpt"; alone, it shows its opening lines. */
const excerpt = $derived(readableExcerpt(work.excerpt));
const description = $derived(readableDescription(work.description));
const note = $derived(readableNote(work.fromTheSourceNote));
const excerptFolded = $derived(Boolean(excerpt && (description || work.imageThumbUrl || work.imageUrl)));
const isLongExcerpt = $derived((excerpt?.length ?? 0) > EXCERPT_PREVIEW_LEN);
const displayedExcerpt = $derived.by(() => {
  if (!excerpt) return "";
  if (expanded || excerptFolded || excerpt.length <= EXCERPT_PREVIEW_LEN) return excerpt;
  const slice = excerpt.slice(0, EXCERPT_PREVIEW_LEN);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > 120 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
});

/* The form ("oil on wood") is dropped when the description already opens with it. */
const showForm = $derived.by(() => {
  const form = work.form.trim().toLowerCase().replace(/[\s,;.]+$/, "");
  return !(description ?? "").toLowerCase().startsWith(form);
});
/* Museum date strings arrive raw ("ca.1535–45", "circa 1600"); set them one way: "c. 1535–45". */
/* A letter's dateline ("Laus Deo this 16th of December, 1607. Bantam.") is the letter's own
   words, not a date to set in the label line; past a short date the year stands in. */
const dateText = $derived(
  work.dateLabel.length > 28
    ? formatYear(work.year)
    : work.dateLabel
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

<article class="entry" class:row={variant === "row"} style:--deep={regionTone.deep}>
  {#if thumbSrc}
    <button
      type="button"
      class="plate"
      onclick={() => dialogEl?.showModal()}
      aria-label={`See ${work.title} larger`}
    >
      <img class="gz-pic"
        src={thumbSrc}
        alt={work.imageAlt ?? `${work.title} by ${work.creator}`}
        loading="lazy"
        decoding="async"
      />
    </button>
  {/if}

  <!-- One label line (where, when), the title, then who made it and what it is. -->
  <div class="c-head">
  <p class="label-line">{#if showRegion}<span class="region">{REGION_LABELS[work.region]}</span>{/if}<span class="when">{dateText}</span></p>
  <h3 class="title">
    <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer">{work.title}</a>
  </h3>
  <p class="creator">{work.creator}</p>
  {#if showForm || work.placeLabel}
    <p class="form">
      {#if showForm}{work.form}{/if}{#if showForm && work.placeLabel}{" · "}{/if}{#if work.placeLabel}{work.placeLabel}{/if}
    </p>
  {/if}
  </div>

  <div class="c-body">
  {#if work.stanzas && work.stanzas.length > 0}
    <blockquote class="stanzas">
      {#each work.stanzas as stanza, idx (idx)}
        <p class="stanza">{stanza}</p>
      {/each}
    </blockquote>
  {/if}

  {#if description}
    <p class="description">{description}</p>
  {/if}

  {#if excerpt}
    {#if excerptFolded}
      <details class="fold">
        <summary>Read the excerpt</summary>
        <p class="excerpt">{excerpt}</p>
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

  {#if note}
    <p class="source-note">{note}</p>
  {/if}

  </div>

  <!-- The foot: where the work is kept and on what terms, then the ways into the atlas. -->
  <div class="foot">
  <p class="credit">
    <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer">{repository}<span aria-hidden="true"> ↗</span></a>
    · <span title={`${work.license}; date ${work.datePrecision}`}>{licenceWords}</span>{#if language} · in {language}{/if}
  </p>
  <div class="doors">
    <a href={globeHref} class="globe-link">On the globe <span aria-hidden="true">→</span></a>
    {#if doors.length > 0}
      <details class="fold more">
        <summary>In the atlas</summary>
        <ul>
          {#each doors as door (door.href)}
            <li><span class="kind">{door.kind}</span> <a href={door.href} class="text-link">{door.name}</a></li>
          {/each}
        </ul>
      </details>
    {/if}
  </div>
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
        <img class="gz-pic" src={fullImageSrc} loading="lazy" alt={work.imageAlt ?? `${work.title} by ${work.creator}`} />
      </div>
      <p class="credit">
        <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer">{repository}<span aria-hidden="true"> ↗</span></a>
        · {work.license}
      </p>
    </div>
  </dialog>
{/if}

<style>
  /* A plate is the picture, then its caption; no rule above it, the gallery's gaps set it apart. */
  .entry {
    display: flex;
    flex-direction: column;
    gap: 0;
    min-width: 0;
  }
  .entry:not(.row) .form {
    display: none;
  }
  /* A caption keeps to three lines of description; the rest is a click away at the source. */
  .entry:not(.row) .description {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  /* A steady 5:4 frame on the paper's grey field, so every plate in a column shares one rhythm
     and the list does not jump as lazy pictures arrive. */
  .plate {
    display: block;
    width: 100%;
    margin: 0 0 var(--s-4);
    padding: 0;
    border: 0;
    background: var(--field);
    cursor: zoom-in;
  }
  .plate img {
    display: block;
    width: 100%;
    aspect-ratio: 5 / 4;
    object-fit: contain;
    padding: 10px;
    box-sizing: border-box;
    background: var(--field);
    transition: opacity var(--t-quick) ease;
  }
  .plate:hover img {
    opacity: 0.92;
  }
  .label-line {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 12px;
    margin: 0 0 8px;
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
  }
  .region {
    color: var(--deep);
  }
  .when {
    color: var(--faint);
    text-transform: none;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }
  .title {
    font: var(--type-heading);
    margin: 0;
    letter-spacing: -0.006em;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  .title a {
    color: var(--ink);
    text-decoration: none;
    transition: color 180ms ease;
  }
  .title a:hover {
    color: var(--rubric-ink);
  }
  .creator {
    margin: 6px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.35;
    color: var(--ink-2);
  }
  .form {
    margin: 3px 0 0;
    font-size: var(--fs-data);
    line-height: 1.45;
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
    margin: var(--s-3) 0 0;
    text-wrap: pretty;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
    overflow-wrap: anywhere;
  }
  /* The work's own words: italic, so a quotation never reads as our description. */
  .excerpt {
    font-style: italic;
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
    margin: var(--s-3) 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
    text-wrap: pretty;
  }
  /* The foot: the credit and the ways into the atlas, on one line where they fit. */
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 20px;
    margin-top: var(--s-3);
  }
  /* A catalogue row (texts, letters, music): the work's head on the left, what it says on the
     right, the credit under it; a picture, if any, shrinks to a small plate beside the head. */
  .entry.row {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    grid-template-areas:
      "head body"
      "head foot";
    grid-template-rows: auto 1fr;
    column-gap: var(--s-8);
    padding: var(--s-5) 0;
    border-top: 1px solid var(--line);
  }
  .entry.row .c-head {
    grid-area: head;
  }
  .entry.row .c-body {
    grid-area: body;
  }
  .entry.row .c-body > :first-child {
    margin-top: 0;
  }
  .entry.row .foot {
    grid-area: foot;
    margin-top: var(--s-3);
  }
  .entry.row .plate {
    display: none;
  }
  .entry.row .label-line {
    justify-content: flex-start;
  }
  @media (max-width: 760px) {
    .entry.row {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "head" "body" "foot";
    }
    .entry.row .c-body > :first-child {
      margin-top: var(--s-3);
    }
  }
  /* Fine print in the data size, the site's one face for credits. */
  .credit {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    line-height: 1.5;
    color: var(--faint);
  }
  .credit a {
    color: var(--ink-2);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  .credit a:hover {
    color: var(--rubric-ink);
    text-decoration-color: currentColor;
  }
  .doors {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 20px;
  }
  .globe-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 32px;
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--rubric-ink);
  }
  .globe-link:hover {
    color: var(--ink);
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
    font-weight: 500;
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
    color: var(--rubric-ink);
  }
  .more[open],
  .doors:has(.more[open]) {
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
    .globe-link,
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
