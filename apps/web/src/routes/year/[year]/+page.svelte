<script lang="ts">
  import Chapter from "$lib/Chapter.svelte";
  import Rulers from "$lib/Rulers.svelte";
  import Disclosure from "$lib/Disclosure.svelte";
  import { formatHistoricalDate as formatDate } from "@palimpsest/contracts";
  import { REGION_LABELS, registerGroups, unitHref, unitLabel } from "$lib/display";
  import { recordHref } from "$lib/prose";
  import Figure from "$lib/Figure.svelte";
  import Paragraph from "$lib/Paragraph.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
  const blocks = $derived(
    new Map(
      data.dossier.register.flatMap((entry) =>
        entry.block === undefined ? [] : [[entry.record, { heading: entry.heading, block: entry.block }] as const],
      ),
    ),
  );
</script>

<svelte:head>
  <title>{data.dossier.title} — Palimpsest</title>
  <meta name="description" content={data.dossier.title} />
</svelte:head>

<article class="page">
  <header>
    {#if data.dossier.unit.kind === "year"}
      <p class="kicker">The year</p>
      <h1>{data.dossier.unit.year}</h1>
    {/if}
    <p class="title">{data.dossier.title}</p>
  </header>

  <section aria-label="In view">
    <h2>In view</h2>
    {#each data.dossier.inView as paragraph}<Paragraph {paragraph} />{/each}
  </section>

  {#if data.dossier.flowedIn.length > 0}
    <section aria-label="What flowed in">
      <h2>What flowed in</h2>
      <ul class="flowed-in">
        {#each data.dossier.flowedIn as entry}
          <li><time>{formatDate(entry.date)}</time> — <Paragraph paragraph={entry.text} /></li>
        {/each}
      </ul>
    </section>
  {/if}

  {#each data.dossier.chapters as chapter}<Chapter {chapter} {blocks} />{/each}

  <Rulers rulers={data.dossier.rulers} />

  {#if data.dossier.primaryVoice}
    <section aria-label="A primary voice">
      <h2>A primary voice</h2>
      <blockquote>{data.dossier.primaryVoice.quote}</blockquote>
      <p class="muted">
        <a href={recordHref(data.dossier.primaryVoice.work)}>{data.dossier.primaryVoice.work}</a>,
        {formatDate(data.dossier.primaryVoice.date)}{#if data.dossier.primaryVoice.translatedFrom},
          translated from {data.dossier.primaryVoice.translatedFrom}{/if}
      </p>
    </section>
  {/if}

  {#if data.dossier.born.length > 0}
    <section aria-label="Born">
      <h2>Born</h2>
      <ul class="figures">
        {#each data.dossier.born as figure}<li><Figure {figure} /></li>{/each}
      </ul>
    </section>
  {/if}

  {#if data.dossier.died.length > 0}
    <section aria-label="Died">
      <h2>Died</h2>
      <ul class="figures">
        {#each data.dossier.died as figure}<li><Figure {figure} /></li>{/each}
      </ul>
    </section>
  {/if}

  {#if data.dossier.echoes.length > 0}
    <section aria-label="Echoes">
      <h2>Echoes</h2>
      <ul>
        {#each data.dossier.echoes as echo}
          <li>
            <a href={unitHref(echo.target)}>{unitLabel(echo.target)}</a> —
            <Paragraph paragraph={echo.note} />
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if data.dossier.curiosities.length > 0}
    <section aria-label="Curiosities">
      <h2>Curiosities</h2>
      {#each data.dossier.curiosities as paragraph}<Paragraph {paragraph} />{/each}
    </section>
  {/if}

  {#if data.dossier.register.length > 0}
    <section class="register" aria-label="Register">
      <h2>Register</h2>
      {#each registerGroups(data.dossier.register) as group}
        <section class="register-group" aria-label={group.label}>
          <h3>{group.label}</h3>
          {#each group.entries as entry}
            <article class="register-entry" id={entry.record}>
              <h4>{entry.heading}</h4>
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

  <Disclosure disclosure={data.dossier.disclosure} sources={data.dossier.sources} />

</article>
