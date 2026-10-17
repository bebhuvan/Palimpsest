<script lang="ts">
  import Chapter from "$lib/Chapter.svelte";
  import ReignChart from "$lib/ReignChart.svelte";
  import Disclosure from "$lib/Disclosure.svelte";
  import { formatHistoricalDate as formatDate } from "@palimpsest/contracts";
  import { REGION_LABELS, registerGroups, unitHref, unitLabel } from "$lib/display";
  import { RECORDS_ON_PAGE } from "$lib/prose";
  import RecordLink from "$lib/RecordLink.svelte";
  import { setContext } from "svelte";
  import Credit from "$lib/Credit.svelte";
  import Figure from "$lib/Figure.svelte";
  import Paragraph from "$lib/Paragraph.svelte";
  import Glyph from "$lib/Glyph.svelte";
  import { MARK_LABELS, markOf } from "$lib/records";
  import type { Dossier } from "@palimpsest/contracts";

  let { dossier }: { dossier: Dossier } = $props();
  // Doors lead to register notes on this page until record pages exist; see recordHref.
  setContext(RECORDS_ON_PAGE, new Set(dossier.register.map((entry) => entry.record)));
  const blocks = $derived(
    new Map(
      dossier.register.flatMap((entry) =>
        entry.block === undefined ? [] : [[entry.record, { heading: entry.heading, block: entry.block }] as const],
      ),
    ),
  );
</script>

<svelte:head>
  <title>{dossier.title} — Palimpsest</title>
  <meta name="description" content={dossier.title} />
</svelte:head>

<article class="page">
  <header>
    {#if dossier.unit.kind === "year"}
      <p class="kicker">The year</p>
      <h1>{dossier.unit.year}</h1>
      {#if dossier.title !== String(dossier.unit.year)}<p class="title">{dossier.title}</p>{/if}
    {:else}
      <p class="kicker">A place across fifty years</p>
      <h1>{dossier.title}</h1>
    {/if}
    {#if dossier.disclosure.audit === null}
      <p class="preview-note">
        A preview. Every name and number here was checked against the sources, but the sentences
        have not yet been read one by one by a second model. Read with care.
      </p>
    {/if}
  </header>

  <section aria-label="In view">
    <h2>In view</h2>
    {#each dossier.inView as paragraph}<Paragraph {paragraph} />{/each}
  </section>

  {#if dossier.flowedIn.length > 0}
    <section aria-label="What flowed in">
      <h2>What flowed in</h2>
      <ul class="flowed-in">
        {#each dossier.flowedIn as entry}
          <li><time>{formatDate(entry.date)}</time> — <Paragraph paragraph={entry.text} /></li>
        {/each}
      </ul>
    </section>
  {/if}

  {#each dossier.chapters as chapter}<Chapter {chapter} {blocks} />{/each}

  <ReignChart rulers={dossier.rulers} unit={dossier.unit} />

  {#if dossier.primaryVoice}
    <section aria-label="A primary voice">
      <h2>A primary voice</h2>
      <blockquote>{dossier.primaryVoice.quote}</blockquote>
      <p class="muted">
        <RecordLink record={dossier.primaryVoice.work} text={dossier.primaryVoice.work} />,
        {formatDate(dossier.primaryVoice.date)}{#if dossier.primaryVoice.translatedFrom},
          translated from {dossier.primaryVoice.translatedFrom}{/if}
      </p>
    </section>
  {/if}

  {#if dossier.born.length > 0}
    <section aria-label="Born">
      <h2>Born</h2>
      <ul class="figures">
        {#each dossier.born as figure}<li><Figure {figure} /></li>{/each}
      </ul>
    </section>
  {/if}

  {#if dossier.died.length > 0}
    <section aria-label="Died">
      <h2>Died</h2>
      <ul class="figures">
        {#each dossier.died as figure}<li><Figure {figure} /></li>{/each}
      </ul>
    </section>
  {/if}

  {#if dossier.echoes.length > 0}
    <section aria-label="Echoes">
      <h2>Echoes</h2>
      <ul>
        {#each dossier.echoes as echo}
          <li>
            <a href={unitHref(echo.target)}>{unitLabel(echo.target)}</a> —
            <Paragraph paragraph={echo.note} />
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if dossier.curiosities.length > 0}
    <section aria-label="Curiosities">
      <h2>Curiosities</h2>
      {#each dossier.curiosities as paragraph}<Paragraph {paragraph} />{/each}
    </section>
  {/if}

  {#if dossier.register.length > 0}
    <section class="register" aria-label="Register">
      <h2>Register</h2>
      {#each registerGroups(dossier.register) as group}
        <section class="register-group" aria-label={group.label}>
          <h3>{group.label}</h3>
          {#each group.entries as entry}
            <article class="register-entry" id={entry.record}>
              {#if entry.image}
                <figure class="register-image">
                  <img
                    src={entry.image.thumbUrl}
                    alt={entry.image.alt}
                    width={entry.image.width}
                    height={entry.image.height}
                    loading="lazy"
                  />
                  <figcaption><Credit image={entry.image} /></figcaption>
                </figure>
              {/if}
              <h4><Glyph mark={markOf(entry.kind)} /> {entry.heading}</h4>
              <p class="label">{MARK_LABELS[markOf(entry.kind)]}</p>
              <p class="muted">
                {#if entry.date}{formatDate(entry.date)}{/if}{#if entry.date && entry.region} · {/if}{#if entry.region}{REGION_LABELS[entry.region]}{/if}
              </p>
              {#each entry.notes as paragraph}<Paragraph {paragraph} />{/each}
            </article>
          {/each}
        </section>
      {/each}
    </section>
  {/if}

  <Disclosure disclosure={dossier.disclosure} sources={dossier.sources} />

</article>
