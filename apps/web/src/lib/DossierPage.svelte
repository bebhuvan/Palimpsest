<script lang="ts">
  import type { Dossier } from "@palimpsest/contracts";
  import { setContext } from "svelte";
  import { calendarItems, yearOnly } from "$lib/calendar";
  import Chapter from "$lib/Chapter.svelte";
  import Credit from "$lib/Credit.svelte";
  import Disclosure from "$lib/Disclosure.svelte";
  import { REGION_LABELS, registerGroups } from "$lib/display";
  import Glyph from "$lib/Glyph.svelte";
  import Masthead from "$lib/Masthead.svelte";
  import MonthCalendar from "$lib/MonthCalendar.svelte";
  import { chapterSequence, paragraphKey, sidenotes } from "$lib/page-notes";
  import Paragraph from "$lib/Paragraph.svelte";
  import ProseRow from "$lib/ProseRow.svelte";
  import { RECORDS_ON_PAGE, recordHref } from "$lib/prose";
  import { datedLine, MARK_LABELS, markOf } from "$lib/records";
  import RegionLedger from "$lib/RegionLedger.svelte";
  import ReignChart from "$lib/ReignChart.svelte";
  import Topbar from "$lib/Topbar.svelte";
  import WhereMap from "$lib/WhereMap.svelte";

  let { dossier }: { dossier: Dossier } = $props();
  // Doors lead to register notes on this page until record pages exist; see recordHref.
  const onPage = new Set(dossier.register.map((entry) => entry.record));
  setContext(RECORDS_ON_PAGE, onPage);

  const register = $derived(new Map(dossier.register.map((entry) => [entry.record, entry])));
  const notes = $derived(sidenotes(dossier));
  const yearLabel = (year: number) => (year < 0 ? `${-year} BCE` : String(year));
  const when = $derived(dossier.unit.kind === "year" ? `in ${yearLabel(dossier.unit.year)}` : "in these years");
  const title = $derived(
    dossier.unit.kind === "year" ? `${yearLabel(dossier.unit.year)}: the year in the world` : dossier.title,
  );
</script>

<svelte:head>
  <title>{title} · Atlas of When</title>
  <meta name="description" content={title} />
</svelte:head>

<div class="page">
  <Topbar />
  <Masthead {dossier} />
  {#if dossier.disclosure.audit === null}
    <p class="meta">
      A preview. Every name and number here was checked against the sources, but the sentences have
      not yet been read one by one by a second model. Read with care.
    </p>
  {/if}
  <WhereMap {dossier} />
  {#if dossier.unit.kind === "year"}
    {@const items = calendarItems(dossier.register, dossier.unit.year)}
    {#if items.length > 0}
      <MonthCalendar {items} yearOnly={yearOnly(dossier.register, dossier.unit.year)} year={dossier.unit.year} />
    {/if}
  {/if}
  <RegionLedger register={dossier.register} />

  <section class="section inview" id="in-view">
    <div class="grid section-head">
      <div class="rail">In view</div>
      <h2 class="main">
        {dossier.unit.kind === "year" ? `The world in ${yearLabel(dossier.unit.year)}` : dossier.title}
      </h2>
      <div class="side"></div>
    </div>
    {#each dossier.inView as paragraph, index}
      <ProseRow {paragraph} notes={notes.get(paragraphKey("inview", index))} />
    {/each}
  </section>

  {#each dossier.chapters as chapter, index}
    <Chapter
      {chapter}
      {index}
      {register}
      {notes}
      sequence={chapterSequence(chapter, dossier.register, dossier.unit)}
    />
  {/each}

  <ReignChart rulers={dossier.rulers} unit={dossier.unit} />

  {#snippet lives(id: string, rail: string, heading: string, figures: Dossier["died"])}
    <section class="section" {id}>
      <div class="grid section-head">
        <div class="rail">{rail}</div>
        <h2 class="main">{heading}</h2>
        <div class="side"></div>
      </div>
      <div class="grid">
        <div class="people full">
          {#each figures as figure}
            {@const entry = register.get(figure.record)}
            {@const href = recordHref(figure.record, onPage)}
            <figure class="person">
              {#if figure.image}<img src={figure.image.thumbUrl} alt={figure.image.alt} loading="lazy" />{/if}
              <h3>
                {#if href}<a class="door" {href}>{entry?.heading ?? figure.record}</a>{:else}{entry?.heading ??
                    figure.record}{/if}
              </h3>
              <div class="when">{entry === undefined ? "" : datedLine(entry)}</div>
              <Paragraph paragraph={figure.caption} />
            </figure>
          {/each}
        </div>
      </div>
    </section>
  {/snippet}
  {#if dossier.born.length > 0}
    {@render lives("born", "Born", `Lives that began ${when}`, dossier.born)}
  {/if}
  {#if dossier.died.length > 0}
    {@render lives("died", "Died", `Lives that ended ${when}`, dossier.died)}
  {/if}

  {#if dossier.curiosities.length > 0}
    <section class="section" id="curiosities">
      <div class="grid section-head">
        <div class="rail">Curiosities</div>
        <h2 class="main">Odd corners of the record</h2>
        <div class="side"></div>
      </div>
      <div class="grid">
        <div class="curios wide">
          {#each dossier.curiosities as paragraph}
            {@const first = paragraph.doors[0]?.record}
            <figure class="curio">
              <div class="label">{(first === undefined ? undefined : register.get(first)?.heading) ?? "Curiosity"}</div>
              <Paragraph {paragraph} />
            </figure>
          {/each}
        </div>
      </div>
    </section>
  {/if}

  {#if dossier.register.length > 0}
    <section class="section" id="register">
      <div class="grid section-head">
        <div class="rail">The register</div>
        <h2 class="main">{dossier.register.length} people, places, events and works</h2>
        <div class="side"></div>
      </div>
      {#each registerGroups(dossier.register) as group}
        <div class="grid"><div class="full reg-group"><h3>{group.label}<small>{group.entries.length}</small></h3></div></div>
        {#each group.entries as entry}
          <div class="grid">
            <article class="full register-entry" id={entry.record}>
              <span class="label"
                ><Glyph mark={markOf(entry.kind)} /> {MARK_LABELS[markOf(entry.kind)]}{#if entry.region}
                  · {REGION_LABELS[entry.region]}{/if}{#if entry.date} · {datedLine(entry)}{/if}</span
              >
              <h4>{entry.heading}</h4>
              {#each entry.notes as paragraph}<Paragraph {paragraph} />{/each}
              {#if entry.image}
                <figure class="register-image">
                  <img src={entry.image.thumbUrl} alt={entry.image.alt} loading="lazy" />
                  <figcaption><Credit image={entry.image} /></figcaption>
                </figure>
              {/if}
            </article>
          </div>
        {/each}
      {/each}
    </section>
  {/if}
</div>

<Disclosure disclosure={dossier.disclosure} sources={dossier.sources} />
