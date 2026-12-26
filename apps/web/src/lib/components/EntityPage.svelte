<script lang="ts">
import { type EntityRecord, formatYear, NEAREST_STORY_ROLE, nearestWorldYear, ownName, type PointMap, type RealmNotes, REGION_LABELS, worldYearSlug } from "@palimpsest/schema";
import { countWord, sentenceCase } from "#lib/dossier-view.ts";
import { KIND_LABEL, readEntity, sourcesOf } from "#lib/entity-view.ts";
import { keptSources } from "#lib/notebook.ts";
import { peekOnClick } from "#lib/peek.ts";
import { polityHref } from "#lib/polity-href.ts";
import type { RecordYears } from "#lib/world-view.ts";
import Chapter from "./Chapter.svelte";
import DoorList from "./DoorList.svelte";
import DoorText from "./DoorText.svelte";
import EntityQuote from "./EntityQuote.svelte";
import Lives from "./Lives.svelte";
import NameList from "./NameList.svelte";
import Opening from "./Opening.svelte";
import PageTitle from "./PageTitle.svelte";
import Part from "./Part.svelte";
import Passage from "./Passage.svelte";
import Picture from "./Picture.svelte";
import PointPlate from "./PointPlate.svelte";
import Prose from "./Prose.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import RelationName from "./RelationName.svelte";
import SourceList from "./SourceList.svelte";
import StoryMap from "./StoryMap.svelte";
import Telling from "./Telling.svelte";
import Who from "./Who.svelte";

interface Props {
  entity: EntityRecord;
  years: RecordYears;
  /** The realm this record is about, or the land round where it stands when no picture of it exists. */
  realm: { slug: string; name: string; sheet: RealmNotes["sheet"] } | null;
  point: PointMap | null;
  onPeekEntity: (slug: string) => void;
}

const { entity, years, realm, point, onPeekEntity }: Props = $props();
let aa = $state(1);

const read = $derived(readEntity(entity));
const own = $derived(ownName(entity));
const sources = $derived(sourcesOf(entity));
const wikipedia = $derived(sources.find((s) => s.source === "wikipedia"));
const media = $derived(entity.media);
/** A realm's record opens on its map, so its picture takes its place among the others. */
const pictures = $derived([...(realm && media ? [media] : []), ...(entity.gallery ?? [])]);
const relations = $derived(entity.relations ?? []);
const moments = $derived(years.moments);
/** One life beside another is a coincidence; it takes a few to show an age. */
const together = $derived(years.contemporaries.length > 2);
/** Records offered at the foot of the page are not listed a second time above it. */
const elsewhere = $derived.by(() => {
  const offered = new Set(entity.relatedEntities.map((r) => r.slug));
  return entity.backlinks?.filter((b) => b.kind !== "entity" || !offered.has(b.slug));
});

/** Its one story is only the nearest in time, not one it appears in. */
const onlyNear = $derived(entity.dossierLinks.every((d) => d.roleInStory === NEAREST_STORY_ROLE));
const globeHref = $derived(
  onlyNear && entity.coords
    ? `/atlas?ground=${entity.coords[1].toFixed(3)},${entity.coords[0].toFixed(3)}&year=${entity.focalYear}`
    : `/atlas?dossier=${entity.dossierLinks[0]?.slug}&year=${entity.focalYear}`,
);
const worldYear = $derived(nearestWorldYear(years.year));
const chapters = $derived(
  [
    { id: "account", name: entity.kind === "person" ? "The life" : "The longer story", show: read.sections.length > 0 },
    { id: "years", name: "In its time", show: together || moments.length > 0 },
    { id: "pictures", name: "In pictures", show: pictures.length > 0 },
    { id: "names", name: "Names and connections", show: entity.multilingual.length > 0 || relations.length > 0 },
    { id: "evidence", name: "How sure we are", show: true },
    { id: "further", name: "Read further", show: Boolean(entity.readFurther?.length || entity.wikiLinks?.length || elsewhere?.length) },
    { id: "next", name: "Read next", show: true },
  ].filter((c) => c.show),
);
const nameOf = $derived(new Map(chapters.map((c) => [c.id, c.name])));
</script>

{#snippet picture()}
  {#if media}<Picture {media} first sizes="(max-width: 860px) 100vw, 40vw" />
  {:else if point}<PointPlate map={point} label={`Map of where ${entity.name} stands`} />{/if}
{/snippet}

<article style:--aa={aa}>
  {#if realm}
    <StoryMap sheets={realm.sheet} phone={realm.sheet.world ? "strip" : "square"} label={`Map of ${realm.name} in ${formatYear(realm.sheet.year)}`} />
    <PageTitle name={entity.name}>
      {#if own}<span lang="und" dir="auto">{own}.</span>{" "}{/if}<span>{entity.dateLabel}.</span>
      {entity.shortBlurb}
    </PageTitle>
  {:else}
    <Who name={entity.name} {own} line={entity.subtitle} dates={entity.dateLabel} blurb={entity.shortBlurb} picture={media || point ? picture : undefined} />
  {/if}

  <Opening page={{ path: `/entity/${entity.slug}`, kind: KIND_LABEL[entity.kind], title: entity.name, year: entity.focalYear, sources: keptSources(sources) }} {globeHref} {chapters} bind:aa>
    {#snippet facts()}
      <dt>Kind</dt>
      <dd>{KIND_LABEL[entity.kind]}</dd>
      <dt>Where</dt>
      <dd>{REGION_LABELS[entity.region]}</dd>
      {#each entity.facts as f (f.label)}
        <dt>{sentenceCase(f.label)}</dt>
        <dd>{#if f.label === "Wikisource"}<a href={`https://en.wikisource.org/wiki/${encodeURIComponent(f.value.replaceAll(" ", "_"))}`} target="_blank" rel="noopener noreferrer">Its page there</a>{:else}{f.value}{/if}</dd>
      {/each}
      {#if realm}
        <dt>Its realm</dt>
        <dd><a href={polityHref(realm.slug)}>{realm.name}</a></dd>
      {/if}
      {#if entity.qid}
        <dt>Catalogue</dt>
        <dd><a href={`https://www.wikidata.org/wiki/${entity.qid}`} target="_blank" rel="noopener noreferrer">Wikidata {entity.qid}</a></dd>
      {/if}
      <dt>Written</dt>
      <dd>{#if entity.modelMeta}by a language model,{" "}{/if}<a href="#evidence">from {countWord(sources.length)} cited {sources.length === 1 ? "source" : "sources"}</a></dd>
    {/snippet}
    {#if read.lead.length > 0}
      <Prose>
        {#each read.lead as segments, i (i)}<p><DoorText {segments} onPeek={onPeekEntity} /></p>{/each}
      </Prose>
    {/if}
    {#if entity.weirdFact}<Part name="Hard to believe"><p class="strange">{entity.weirdFact}</p></Part>{/if}
    {#if entity.primaryQuote}<Part><EntityQuote quote={entity.primaryQuote} /></Part>{/if}
  </Opening>

  {#if nameOf.has("account")}
    <Chapter id="account" name={nameOf.get("account") ?? ""}>
      {#each read.sections as s (s.id)}
        <Passage id={s.id} name={s.name} years={s.years} paragraphs={s.paragraphs} onPeek={onPeekEntity} />
      {/each}
    </Chapter>
  {/if}

  {#if nameOf.has("years")}
    <Chapter id="years" name="In its time">
      {#if together}
        <Part name={years.life ? "Alive at the same time" : `Alive in ${formatYear(years.year)}`} note="Drawn to scale. Sharing years does not mean they met, or knew of each other.">
          <Lives name={entity.name} {years} />
        </Part>
      {/if}
      {#if moments.length > 0}
        <Part name="In the same region, in this lifetime">
          <NameList items={moments.map((m) => ({ name: m.title, href: m.href, note: `${m.when}, aged ${years.life?.circa ? "about " : ""}${m.age}`, ...(m.note ? { text: m.note } : {}) }))} onPeek={onPeekEntity} />
        </Part>
      {/if}
    </Chapter>
  {/if}

  {#if pictures.length > 0}
    <Chapter id="pictures" name="In pictures">
      <ul class="pictures" class:few={pictures.length < 3}>
        {#each pictures as p (p.url)}<li><Picture media={p} sizes="(max-width: 860px) 92vw, 34vw" /></li>{/each}
      </ul>
    </Chapter>
  {/if}

  {#if nameOf.has("names")}
    <Chapter id="names" name="Names and connections">
      {#if entity.multilingual.length > 0}
        <Part name="As others write it" note="The same subject, as other Wikipedias tell it.">
          <Telling items={entity.multilingual} ruled>
            {#snippet claim(m)}<h4 lang={m.lang} dir="auto">{m.nativeTitle}</h4><small>{m.langLabel}</small>{/snippet}
            {#snippet telling(m)}
              <p lang={m.lang} dir="auto">{m.summary}</p>
              {#if m.englishContrast}<p>{m.englishContrast} <em>This comparison is by a language model.</em></p>{/if}
              {#if m.url}<p class="out"><a href={m.url} target="_blank" rel="noopener noreferrer">{m.langLabel} Wikipedia</a></p>{/if}
            {/snippet}
          </Telling>
        </Part>
      {/if}
      {#if relations.length > 0}
        <Part name="On record">
          <dl class="relations">
            {#each relations as group (group.label)}
              <dt>{sentenceCase(group.label)}</dt>
              <dd>{#each group.items as item, i (item.name)}<RelationName {item} onOpen={(ev, slug) => peekOnClick(slug, onPeekEntity)(ev)} />{i < group.items.length - 1 ? ", " : ""}{/each}</dd>
            {/each}
          </dl>
        </Part>
      {/if}
    </Chapter>
  {/if}

  <Chapter id="evidence" name="How sure we are">
    <Part id="made" name="How this was made">
      <ProvenanceSeal drafted={Boolean(entity.modelMeta)} sources={sources.length} href="#sources" model={entity.modelMeta?.model} promptVersion={entity.modelMeta?.promptVersion} />
      {#if wikipedia}
        <p class="fine">
          Text adapted and shortened from the English Wikipedia article
          {#if entity.wikipediaUrl}<a href={entity.wikipediaUrl} target="_blank" rel="noopener noreferrer">“{entity.name}”</a>{:else}“{entity.name}”{/if},
          {wikipedia.license}. This adaptation is shared under the same licence.
        </p>
      {/if}
    </Part>
    <Part id="sources" name="Where this comes from"><SourceList {sources} /></Part>
  </Chapter>

  {#if nameOf.has("further")}
    <Chapter id="further" name="Read further">
      {#if entity.readFurther?.length}
        <Part name="In reference works">
          <NameList items={entity.readFurther.map((r) => ({ name: r.work, href: r.url, note: "Its own entry, on another site" }))} onPeek={onPeekEntity} />
        </Part>
      {/if}
      <RabbitHoleStrip wikiLinks={entity.wikiLinks} backlinks={elsewhere} {onPeekEntity} />
    </Chapter>
  {/if}

  <Chapter id="next" name="Read next">
    <Part name={onlyNear ? "A story from the same part of the world" : "Stories it belongs to"}>
      <DoorList doors={entity.dossierLinks.map((d) => ({ href: `/dossier/${d.slug}`, kicker: d.eraLabel, title: d.title, note: onlyNear || d.roleInStory === entity.shortBlurb ? null : d.roleInStory }))} />
    </Part>
    {#if entity.relatedEntities.length > 0}
      <Part name="Connected to it">
        <NameList items={entity.relatedEntities.map((r) => ({ name: r.name, href: `/entity/${r.slug}`, note: `${KIND_LABEL[r.kind]}. ${r.subtitle}` }))} onPeek={onPeekEntity} />
      </Part>
    {/if}
    <Part>
      <DoorList doors={[
        { href: globeHref, kicker: "On the globe", title: `The map of ${formatYear(entity.focalYear)}`, note: null },
        { href: `/world/${worldYearSlug(worldYear)}`, kicker: "Everywhere at once", title: `The world in ${formatYear(worldYear)}`, note: null },
      ]} />
    </Part>
  </Chapter>
</article>

<style>
  .strange {
    max-width: 27em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-lead);
    line-height: 1.45;
    letter-spacing: -0.006em;
    color: var(--ink);
    text-wrap: pretty;
  }
  /* Pictures keep their own shapes, so they are laid in columns and not in rows. */
  .pictures {
    columns: 3;
    column-gap: var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .few {
    columns: 2;
  }
  .pictures li {
    break-inside: avoid;
    padding-bottom: 36px;
  }
  .relations {
    display: grid;
    grid-template-columns: calc((100% - 8 * var(--gap)) / 3 + 2 * var(--gap)) minmax(0, 1fr);
    column-gap: var(--gap);
    margin: 0;
  }
  .relations dt,
  .relations dd {
    margin: 0;
    padding: 14px 0;
    border-top: 1px solid var(--line);
  }
  .relations dt {
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.75;
    color: var(--muted);
  }
  .relations dd {
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.45;
  }
  .out {
    font-family: var(--sans);
    font-size: var(--fs-label);
  }
  .out a,
  .fine a {
    color: inherit;
    text-decoration: underline 1px var(--underline);
    text-underline-offset: 4px;
  }
  @media (max-width: 860px) {
    .pictures {
      columns: 1;
    }
    .relations {
      display: block;
    }
    .relations dt {
      padding-bottom: 0;
    }
    .relations dd {
      padding-top: 2px;
      border: 0;
    }
  }
</style>
