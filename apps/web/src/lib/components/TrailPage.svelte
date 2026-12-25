<script lang="ts">
import { formatYear, formatYearSpan, nearestWorldYear, type OriginTrail, TRAIL_THEME_LABELS, type OriginTrailSummary, type TrailSheets, worldYearSlug, yearsBetween } from "@palimpsest/schema";
import { countWord } from "#lib/dossier-view.ts";
import { LENS_NAME } from "#lib/glaze.ts";
import { keptSources } from "#lib/notebook.ts";
import { peekOnClick } from "#lib/peek.ts";
import Acts from "./Acts.svelte";
import BigYear from "./BigYear.svelte";
import Chapter from "./Chapter.svelte";
import Cites from "./Cites.svelte";
import DoorList from "./DoorList.svelte";
import Opening from "./Opening.svelte";
import PageTitle from "./PageTitle.svelte";
import Part from "./Part.svelte";
import PointPlate from "./PointPlate.svelte";
import Prose from "./Prose.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import SourceList from "./SourceList.svelte";
import StoryMap from "./StoryMap.svelte";

interface Props {
  trail: OriginTrail;
  sheets: TrailSheets;
  next: readonly { trail: OriginTrailSummary; why: string }[];
  onPeekEntity: (slug: string) => void;
}

const { trail, sheets, next, onPeekEntity }: Props = $props();
let aa = $state(1);

const globeHref = $derived(`/atlas?trail=${trail.slug}&step=1`);
const chapters = [
  { id: "stops", name: "The way" },
  { id: "evidence", name: "How sure we are" },
  { id: "next", name: "Read next" },
];
const between = (i: number) => {
  const [here, then] = [trail.stops[i], trail.stops[i + 1]];
  const gap = here && then ? yearsBetween(here.year, then.year) : 0;
  return gap === 0 ? "The same year" : `${countWord(gap)} ${gap === 1 ? "year" : "years"} on`;
};
</script>

<article style:--aa={aa}>
  <StoryMap {sheets} phone={sheets.world ? "strip" : "tall"} label={`Map of the way ${trail.everydayItem} travelled, in ${trail.stops.length} stops`} />
  <PageTitle name={trail.title}>{trail.hook}</PageTitle>

  <Opening page={{ path: `/trail/${trail.slug}`, kind: "Trail", title: trail.title, year: trail.yearSpan[0], sources: keptSources(trail.sources) }} {globeHref} {chapters} bind:aa>
    {#snippet facts()}
      <dt>Follows</dt>
      <dd>{trail.everydayItem}</dd>
      <dt>Years</dt>
      <dd>{formatYearSpan(trail.yearSpan[0], trail.yearSpan[1])}</dd>
      {#if trail.theme}
        <dt>Subject</dt>
        <dd>{TRAIL_THEME_LABELS[trail.theme]}</dd>
      {/if}
      <dt>Seen through</dt>
      <dd>{trail.lenses.map((l) => LENS_NAME[l]).join(", ")}</dd>
      <dt>Written</dt>
      <dd><a href="#sources">from {countWord(trail.sources.length)} cited {trail.sources.length === 1 ? "source" : "sources"}</a></dd>
    {/snippet}
    <h2>{trail.summary}</h2>
    <ol class="itinerary">
      {#each trail.stops as s, i (s.step)}
        <li><a href={`#stop-${i + 1}`}><span>{formatYear(s.year)}</span><b>{s.placeName}</b><span>{s.eraLabel}</span></a></li>
      {/each}
    </ol>
  </Opening>

  <ol id="stops" class="stops">
    {#each trail.stops as s, i (s.step)}
      {@const src = sheets.stops[i]}
      {@const slug = s.entitySlug}
      {@const year = nearestWorldYear(s.year)}
      <li id={`stop-${i + 1}`}>
        <div class="where">{#if src}<PointPlate map={{ src, w: 1100, h: 1100 }} label={`Map of the land round ${s.placeName}`} />{/if}</div>
        <div class="what">
          <p class="when"><BigYear year={s.year} /></p>
          <p class="place">{s.placeName}. {s.eraLabel}</p>
          <h2>{s.headline}</h2>
          <Prose><p>{s.detail}<Cites ids={s.citations} sources={trail.sources} /></p></Prose>
          <Acts>
            {#if s.dossierSlug}<a class="act" href={`/dossier/${s.dossierSlug}`}>Read its story</a>{/if}
            {#if slug}<a class="act" href={`/entity/${slug}`} onclick={peekOnClick(slug, onPeekEntity)}>See the record</a>{/if}
            <a class="act" href={`/world/${worldYearSlug(year)}`}>The world in {formatYear(year)}</a>
          </Acts>
          {#if s.arcToNext && i < trail.stops.length - 1}
            <p class="onward"><b>{between(i)}. {s.arcToNext.label}.</b> {s.arcToNext.summary}<Cites ids={s.arcToNext.citations} sources={trail.sources} /></p>
          {/if}
        </div>
      </li>
    {/each}
  </ol>

  <Chapter id="evidence" name="How sure we are">
    <Part><p class="fine">The line on the map joins recorded places. Between them it follows the likeliest way by sea or land, which nobody wrote down. Relief and coasts are from Natural Earth.</p></Part>
    <Part id="sources" name="Where this comes from"><SourceList sources={trail.sources} /></Part>
    {#if trail.wikiLinks?.length}<Part><RabbitHoleStrip wikiLinks={trail.wikiLinks} /></Part>{/if}
  </Chapter>

  <Chapter id="next" name="Read next">
    <Part name="Other trails">
      <DoorList doors={next.map(({ trail: t, why }) => ({ href: `/trail/${t.slug}`, kicker: `${t.everydayItem}, ${formatYearSpan(t.yearSpan[0], t.yearSpan[1])}`, title: t.title, note: why || null }))} />
    </Part>
  </Chapter>
</article>

<style>
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .itinerary a {
    display: grid;
    grid-template-columns: 7em minmax(0, 1fr) auto;
    column-gap: var(--gap);
    align-items: baseline;
    padding: 13px 0;
    border-top: 1px solid var(--line);
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.4;
    color: var(--muted);
    text-decoration: none;
  }
  .itinerary b {
    font-family: var(--serif);
    font-size: var(--fs-lead);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.012em;
    color: var(--ink);
  }
  .itinerary a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  .stops {
    display: grid;
    gap: clamp(72px, 9vw, 150px);
    margin: clamp(88px, 9vw, 144px) var(--page-x) 0;
  }
  .stops > li {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    align-items: center;
  }
  .where {
    grid-column: 1 / 7;
  }
  .what {
    grid-column: 7 / 13;
    padding-left: clamp(0px, 3vw, 56px);
  }
  .when {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-year);
    font-weight: 260;
    line-height: 0.9;
    letter-spacing: -0.045em;
  }
  .place {
    margin: 22px 0 14px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.4;
  }
  h2 {
    margin: 0 0 16px;
    font-family: var(--serif);
    font-size: var(--fs-claim);
    font-weight: 400;
    line-height: 1.25;
    letter-spacing: -0.014em;
    text-wrap: balance;
  }
  .what :global(.act) {
    margin-top: 6px;
  }
  .onward {
    max-width: 38em;
    margin: 26px 0 0;
    padding-top: 18px;
    border-top: 1px solid var(--line);
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.55;
    color: var(--muted);
  }
  .onward b {
    font-weight: 500;
    color: var(--ink);
  }
  .onward b::first-letter {
    text-transform: uppercase;
  }
  @media (max-width: 860px) {
    .itinerary a {
      grid-template-columns: 5.5em minmax(0, 1fr);
    }
    .itinerary span:last-child {
      grid-column: 2;
    }
    .stops {
      margin-inline: 0;
    }
    .stops > li {
      display: block;
    }
    .what {
      padding: 28px var(--page-x) 0;
    }
  }
</style>
