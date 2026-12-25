<script lang="ts">
import { formatYear, nearestWorldYear, REGION_LABELS, STORY_DIMENSION_LABELS, type ShortHistory, type ShortHistorySummary, type StorySheets, segmentTextWithDoors, worldYearSlug } from "@palimpsest/schema";
import { countWord } from "#lib/dossier-view.ts";
import { keptSources } from "#lib/notebook.ts";
import { polityHref } from "#lib/polity-href.ts";
import BigYear from "./BigYear.svelte";
import Chapter from "./Chapter.svelte";
import DoorList from "./DoorList.svelte";
import DoorText from "./DoorText.svelte";
import Opening from "./Opening.svelte";
import PageTitle from "./PageTitle.svelte";
import Part from "./Part.svelte";
import Passage from "./Passage.svelte";
import Picture from "./Picture.svelte";
import Prose from "./Prose.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import SourceList from "./SourceList.svelte";
import StoryMap from "./StoryMap.svelte";
import Telling from "./Telling.svelte";

interface Props {
  story: ShortHistory;
  sheets: Pick<StorySheets, "wide" | "tall">;
  /** The names of the pages it links to. */
  titles: Readonly<Record<string, string>>;
  others: readonly ShortHistorySummary[];
}

const { story, sheets, titles, others }: Props = $props();
let aa = $state(1);

const external = $derived(story.rabbitHoles.external);
/** Links written into the text: the story's own, and the Wikipedia articles it cites. */
const wikis = $derived([
  ...external,
  ...story.sources.flatMap(({ source, url, title }) => {
    const label = title.replace(/^Wikipedia(?:\s*\([^)]+\))?\s*—\s*/i, "").replace(/\s*\(rev \d+\)$/, "").trim();
    return url && source === "wikipedia" && label.length >= 4 && !external.some((x) => x.url === url) ? [{ label, url }] : [];
  }),
]);
const read = $derived.by(() => {
  const seen = new Set<string>();
  const linked = (text: string) => segmentTextWithDoors(text, [], seen, wikis);
  return { lead: linked(story.lead), sections: story.sections.map((s) => ({ name: s.heading, paragraphs: s.paragraphs.map(linked) })) };
});
/** Articles not already among the sources above them. */
const further = $derived(external.filter((x) => !story.sources.some((s) => s.url === x.url)));
const related = $derived.by(() => {
  const score = (o: ShortHistorySummary) => (o.dimension === story.dimension ? 4 : 0) + (o.region === story.region ? 3 : 0) - Math.min(2, Math.abs(o.year - story.year) / 500);
  return [...others].sort((a, b) => score(b) - score(a)).slice(0, 6);
});

const firstStory = $derived(story.rabbitHoles.dossiers[0]);
const globeHref = $derived(`/atlas?year=${story.year}${firstStory ? `&dossier=${firstStory}` : ""}`);
const worldYear = $derived(nearestWorldYear(story.year));
const nameOf = (slug: string) => titles[slug] ?? slug.replaceAll("-", " ");
const door = (kicker: string, path: (slug: string) => string) => (slug: string) => ({ href: path(slug), kicker, title: nameOf(slug), note: null });
const onward = $derived([
  ...story.rabbitHoles.dossiers.map(door("Story", (s) => `/dossier/${s}`)),
  ...story.rabbitHoles.polities.map(door("Realm", polityHref)),
  ...story.rabbitHoles.entities.map(door("Record", (s) => `/entity/${s}`)),
  { href: `/world/${worldYearSlug(worldYear)}`, kicker: "Everywhere at once", title: `The world in ${formatYear(worldYear)}`, note: null },
]);
const chapters = [
  { id: "telling", name: "The telling" },
  { id: "evidence", name: "How sure we are" },
  { id: "next", name: "Read next" },
];
</script>

<article style:--aa={aa}>
  <StoryMap {sheets} phone="square" label={`Map of ${story.placeLabel}`} />
  <PageTitle year={story.year} name={story.title}>{story.dek}</PageTitle>

  <Opening page={{ path: `/story/${story.slug}`, kind: "Short history", title: story.title, year: story.year, sources: keptSources(story.sources) }} {globeHref} {chapters} bind:aa>
    {#snippet facts()}
      <dt>Where</dt>
      <dd>{story.placeLabel}</dd>
      <dt>Region</dt>
      <dd>{REGION_LABELS[story.region]}</dd>
      <dt>About</dt>
      <dd>{STORY_DIMENSION_LABELS[story.dimension]}: {story.kicker}</dd>
      <dt>Reading</dt>
      <dd>{countWord(story.readingMinutes)} {story.readingMinutes === 1 ? "minute" : "minutes"}</dd>
      <dt>Written</dt>
      <dd>{#if story.modelMeta}by a language model,{" "}{/if}<a href="#evidence">from {countWord(story.sources.length)} cited {story.sources.length === 1 ? "source" : "sources"}</a></dd>
    {/snippet}
    <Prose><p><DoorText segments={read.lead} /></p></Prose>
    {#if story.plate}<Part><div class="plate"><Picture media={story.plate} sizes="(max-width: 860px) 92vw, 60vw" /></div></Part>{/if}
  </Opening>

  <Chapter id="telling" name="The telling">
    {#each read.sections as s (s.name)}<Passage name={s.name} paragraphs={s.paragraphs} />{/each}
    <Part name="In order">
      <Telling items={story.timeline} ruled>
        {#snippet claim(m)}<p class="turn"><BigYear year={m.year} /></p>{/snippet}
        {#snippet telling(m)}<p>{m.label}</p>{/snippet}
      </Telling>
    </Part>
  </Chapter>

  <Chapter id="evidence" name="How sure we are">
    <Part name="How this was made"><ProvenanceSeal drafted={Boolean(story.modelMeta)} sources={story.sources.length} href="#sources" model={story.modelMeta?.model} promptVersion={story.modelMeta?.promptVersion} /></Part>
    <Part id="sources" name="Where this comes from"><SourceList sources={story.sources} /></Part>
    {#if further.length > 0}<Part><RabbitHoleStrip wikiLinks={further} /></Part>{/if}
  </Chapter>

  <Chapter id="next" name="Read next">
    <Part name="Follow the thread"><DoorList doors={onward} /></Part>
    <Part name="More short histories">
      <DoorList doors={related.map((o) => ({ href: `/story/${o.slug}`, kicker: `${formatYear(o.year)}, ${o.placeLabel}`, title: o.title, note: null }))} />
      <p class="fine"><a href="/stories">All short histories</a></p>
    </Part>
  </Chapter>
</article>

<style>
  .plate {
    max-width: 760px;
  }
  .fine a {
    display: inline-block;
    padding: 14px 0;
    color: var(--ink);
    text-decoration: underline 1px var(--underline);
    text-underline-offset: 4px;
  }
</style>
