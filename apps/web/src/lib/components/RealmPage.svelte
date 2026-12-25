<script lang="ts">
import { type EntitySummary, formatYear, formatYearSpan, nearestWorldYear, ownName, type PolityBrief, REGION_LABELS, type RealmNotes, segmentTextWithDoors, type ShortHistorySummary, titleParts, worldYearSlug } from "@palimpsest/schema";
import { countWord, formatCompactPop, plainYear, LAST_CHAPTERS } from "#lib/dossier-view.ts";
import { keptSources } from "#lib/notebook.ts";
import { peekOnClick } from "#lib/peek.ts";
import { polityHref } from "#lib/polity-href.ts";
import BigYear from "./BigYear.svelte";
import Chapter from "./Chapter.svelte";
import Cites from "./Cites.svelte";
import CitySpark from "./CitySpark.svelte";
import DoorList from "./DoorList.svelte";
import DoorText from "./DoorText.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import NameList from "./NameList.svelte";
import NameRun from "./NameRun.svelte";
import Opening from "./Opening.svelte";
import PageTitle from "./PageTitle.svelte";
import Part from "./Part.svelte";
import Portrait from "./Portrait.svelte";
import Prose from "./Prose.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import RabbitHoles from "./RabbitHoles.svelte";
import RealmShapes from "./RealmShapes.svelte";
import ShortHistories from "./ShortHistories.svelte";
import SourceList from "./SourceList.svelte";
import StoryMap from "./StoryMap.svelte";
import Telling from "./Telling.svelte";

interface Props {
  brief: PolityBrief;
  notes: RealmNotes;
  shortHistories: readonly ShortHistorySummary[];
  onPeekEntity: (slug: string) => void;
}

const { brief, notes, shortHistories, onPeekEntity }: Props = $props();

const DOMAIN = { science: "Science", religion: "Religion", philosophy: "Philosophy", literature: "Literature", art: "Art", "daily-life": "Daily life", trade: "Trade" } as const;
const LENS = { society: "Society", exchange: "Trade and money", material: "Things and buildings", mind: "Thought" } as const;
const SHOCK = { war: "War", "civil-war": "Civil war", rebellion: "Rebellion", siege: "Siege", treaty: "Treaty", shock: "Shock" } as const;
const BOND = { trade: "Trade", war: "War", diplomacy: "Diplomacy", vassalage: "Overlord and vassal", faith: "Faith", science: "Learning" } as const;
/** Said elsewhere on the page, or of use only to a database. */
const LEFT_OUT = new Set(["Lifespan", "Seshat ID"]);

const sheet = $derived(notes.sheet);
let aa = $state(1);

const almanac = $derived(brief.almanac);
const own = $derived(ownName(brief));
const linked = (text: string, seen = new Set<string>()) => segmentTextWithDoors(text, notes.doors, seen, brief.wikiLinks ?? []);
const overview = $derived.by(() => {
  const seen = new Set<string>();
  return [...brief.overview, ...(almanac?.historyExpansion ?? [])].map((p) => linked(p, seen));
});
const place = $derived(
  sheet.bordered
    ? `The map shows it ${sheet.shapes.length > 0 ? "near its widest, " : ""}in ${plainYear(sheet.year)}.`
    : "No border is recorded for it, so the map marks only where it stood.",
);

const rulers = $derived(almanac?.rulerProfiles ?? []);
const faces = $derived(rulers.flatMap((r) => {
  const picture = r.entitySlug && notes.doors.find((d) => d.slug === r.entitySlug)?.thumbUrl;
  return r.entitySlug && picture ? [{ slug: r.entitySlug, name: r.name, about: r.reignLabel, picture }] : [];
}).slice(0, 6));
const alsoRuled = $derived(brief.rulers.filter((r) => !rulers.some((p) => p.name === r.name)));
const wars = $derived(almanac?.warsAndShocks ?? []);
const cuts = $derived(almanac?.culturalCuts ?? []);
const lenses = $derived(brief.deepLenses ?? []);
const credit = $derived(almanac?.achievements ?? []);
const shame = $derived(almanac?.disachievements ?? []);
const strange = $derived(almanac?.strangeTruths ?? []);
/** The supposed homeland of a whole family is a theory about a far older time, not a language spoken here. */
const languages = $derived(brief.languages.filter((l) => !l.isFamilyHomeland));
const bonds = $derived(brief.graphLinks ?? []);
const around = $derived([
  { name: "Written over", refs: brief.predecessors },
  { name: "Written over by", refs: brief.successors },
].filter((g) => g.refs.length > 0));

/** Who drafted which part, so that no reader takes a model's words for a source's. */
const drafts = $derived(
  [
    ["the almanac", brief.almanacMeta] as const,
    ["the closer readings", brief.deepLensesMeta] as const,
    ["the ties to other realms", brief.graphLinksMeta] as const,
  ].flatMap(([label, meta]) => (meta ? [{ label, model: meta.model, promptVersion: meta.promptVersion }] : [])),
);
const drafted = $derived(Boolean(brief.synthesisMeta) || drafts.length > 0);
const lead = $derived(brief.synthesisMeta ?? drafts[0]);
const others = $derived(brief.synthesisMeta ? drafts : drafts.slice(1));

const globeHref = $derived(`/atlas?polity=${brief.slug}&year=${sheet.year}`);
const worldYear = $derived(nearestWorldYear(sheet.year));
const stories = $derived(brief.relatedDossiers.map((d) => ({ href: `/dossier/${d.slug}`, kicker: `${REGION_LABELS[d.region]}, ${formatYear(d.focalYear)}`, title: titleParts(d.title).place, note: d.subtitle })));
const onward = $derived([
  { href: globeHref, kicker: "On the globe", title: `The map of ${formatYear(sheet.year)}`, note: null },
  { href: `/world/${worldYearSlug(worldYear)}`, kicker: "Everywhere at once", title: `The world in ${formatYear(worldYear)}`, note: null },
  { href: "/polity", kicker: "Every realm", title: "Kingdoms, empires and republics", note: null },
]);

const chapters = $derived(
  [
    { id: "story", name: "Its rise and fall", show: sheet.shapes.length > 0 || brief.turningPoints.length > 0 || wars.length > 0 || notes.wars.length > 0 },
    { id: "rulers", name: "Who held power", show: rulers.length > 0 || alsoRuled.length > 0 },
    { id: "life", name: "How people lived", show: cuts.length > 0 || lenses.length > 0 || brief.cities.length > 0 || languages.length > 0 },
    { id: "reckoning", name: "The reckoning", show: credit.length > 0 || shame.length > 0 || strange.length > 0 || Boolean(brief.closerLook) },
    { id: "neighbours", name: "Its neighbours", show: Boolean(brief.connectedWorld) || bonds.length > 0 || Boolean(brief.noDocumentedLinksReason) || around.length > 0 },
  ]
    .filter((c) => c.show)
    .concat(LAST_CHAPTERS),
);
const shown = $derived(new Set(chapters.map((c) => c.id)));

function cityHref(c: PolityBrief["cities"][number]): string {
  if (c.dossierSlug) return `/dossier/${c.dossierSlug}`;
  if (c.entitySlug) return `/entity/${c.entitySlug}`;
  return `/atlas?ground=${c.coords[1].toFixed(3)},${c.coords[0].toFixed(3)}&year=${sheet.year}`;
}
const archiveHref = (a: PolityBrief["archives"][number]) => (a.dossierSlug ? `/dossier/${a.dossierSlug}` : a.entitySlug ? `/entity/${a.entitySlug}` : null);
</script>

{#snippet cites(ids: readonly string[])}<Cites {ids} sources={brief.sources} />{/snippet}

{#snippet ledger(name: string, items: typeof credit)}
  {#if items.length > 0}
    <Part {name}>
      <Telling {items} ruled>
        {#snippet claim(x)}<h4>{x.title}</h4>{/snippet}
        {#snippet telling(x)}<p>{x.detail}{@render cites(x.citations)}</p><RabbitHoles holes={x.rabbitHoles} {onPeekEntity} />{/snippet}
      </Telling>
    </Part>
  {/if}
{/snippet}

<article style:--aa={aa}>
  <StoryMap sheets={sheet} phone={sheet.world ? "strip" : "square"} label={sheet.bordered ? `Map of ${brief.name} in ${formatYear(sheet.year)}` : `Map of where ${brief.name} stood`} />

  <PageTitle year={sheet.year} name={brief.name}>
    {#if own}<span lang="und" dir="auto">{own}.</span>{" "}{/if}<span>{formatYearSpan(brief.from, brief.to)}.</span>
    {place}
  </PageTitle>

  <Opening page={{ path: polityHref(brief.slug), kind: "Realm", title: brief.name, year: sheet.year, sources: keptSources(brief.sources) }} {globeHref} {chapters} bind:aa>
    {#snippet facts()}
      <dt>Where</dt>
      <dd>{REGION_LABELS[brief.region]}</dd>
      {#each brief.facts.filter((f) => !LEFT_OUT.has(f.label)) as f (f.label)}
        <dt>{f.label === "Peak territory" ? "Widest" : f.label}</dt>
        <dd>{f.value.charAt(0).toLocaleUpperCase() + f.value.slice(1)}</dd>
      {/each}
      {#if brief.dossierSlug}
        <dt>Its story</dt>
        <dd><a href={`/dossier/${brief.dossierSlug}`}>Read it</a></dd>
      {/if}
      <dt>Written</dt>
      <dd>{#if drafted}by a language model, <a href="#made">from {countWord(brief.sources.length)} cited sources</a>{:else}<a href="#sources">from {countWord(brief.sources.length)} cited sources</a>{/if}</dd>
    {/snippet}
    <h2>{brief.headline}</h2>
    <Prose>
      {#each overview as segments, i (i)}<p><DoorText {segments} onPeek={onPeekEntity} /></p>{/each}
    </Prose>
  </Opening>

  {#if shown.has("story")}
    <Chapter id="story" name="Its rise and fall">
      {#if sheet.shapes.length > 0}
        <Part name="How it grew, and shrank" note="Every outline is drawn to one scale. Older borders are approximate."><RealmShapes {sheet} name={brief.name} /></Part>
      {/if}
      {#if brief.turningPoints.length > 0}
        <Part name="Turning points">
          <Telling items={brief.turningPoints} ruled>
            {#snippet claim(t)}
              <p class="turn">{#if t.year !== undefined}<BigYear year={t.year} />{:else}{t.dateLabel}{/if}</p>
              <h4>{t.title}</h4>
            {/snippet}
            {#snippet telling(t)}<p>{t.detail}{@render cites(t.citations)}</p>{/snippet}
          </Telling>
        </Part>
      {/if}
      {#if wars.length > 0}
        <Part id="wars" name="Wars and shocks">
          <Telling items={wars} ruled>
            {#snippet claim(w)}<h4>{w.title}</h4><small>{SHOCK[w.kind]}, {w.dateLabel}{#if w.opponents}<br />{w.opponents}{/if}</small>{/snippet}
            {#snippet telling(w)}<p>{w.summary}</p><p>{w.outcome}{@render cites(w.citations)}</p><RabbitHoles holes={w.rabbitHoles} {onPeekEntity} />{/snippet}
          </Telling>
        </Part>
      {/if}
      {#if notes.wars.length > 0}
        <Part name={wars.length > 0 ? "Also in its years" : "Wars in its years"} note="Conflicts on our map that name it."><NameRun items={notes.wars.map((w) => ({ name: w.name, href: null, note: plainYear(w.year) }))} /></Part>
      {/if}
    </Chapter>
  {/if}

  {#if shown.has("rulers")}
    <Chapter id="rulers" name="Who held power">
      {#if faces.length > 1}
        <Part>
          <ul class="faces">
            {#each faces as f (f.slug)}<li><Portrait name={f.name} about={f.about} href={`/entity/${f.slug}`} picture={f.picture} onclick={peekOnClick(f.slug, onPeekEntity)} /></li>{/each}
          </ul>
        </Part>
      {/if}
      {#if rulers.length > 0}
        <Part>
          <Telling items={rulers} ruled={faces.length > 1}>
            {#snippet claim(r)}
              {@const slug = r.entitySlug}
              <h4>{#if slug}<a href={`/entity/${slug}`} onclick={peekOnClick(slug, onPeekEntity)}>{r.name}</a>{:else}{r.name}{/if}</h4>
              <small>{r.reignLabel}<br />{r.role}{#if r.dynastyBranch}, {r.dynastyBranch}{/if}</small>
            {/snippet}
            {#snippet telling(r)}<p>{r.portrait}{#if !r.humanDetail}{@render cites(r.citations)}{/if}</p>{#if r.humanDetail}<p>{r.humanDetail}{@render cites(r.citations)}</p>{/if}<RabbitHoles holes={r.rabbitHoles} {onPeekEntity} />{/snippet}
          </Telling>
        </Part>
      {/if}
      {#if alsoRuled.length > 0}
        <Part name={rulers.length > 0 ? "Others on record" : "On record"}>
          <NameRun items={alsoRuled.map((r) => ({ name: r.name, href: r.entitySlug ? `/entity/${r.entitySlug}` : r.qid ? `https://www.wikidata.org/wiki/${r.qid}` : null, note: r.dateLabel ?? r.role ?? "" }))} />
        </Part>
      {/if}
    </Chapter>
  {/if}

  {#if shown.has("life")}
    <Chapter id="life" name="How people lived">
      {#if cuts.length > 0}
        <Part>
          <Telling items={cuts}>
            {#snippet claim(c)}<h4>{c.title}</h4><small>{DOMAIN[c.domain]}</small>{/snippet}
            {#snippet telling(c)}<p>{c.essay}{@render cites(c.citations)}</p>{#if c.signatureDetail}<p>{c.signatureDetail}</p>{/if}<RabbitHoles holes={c.rabbitHoles} {onPeekEntity} />{/snippet}
          </Telling>
        </Part>
      {/if}
      {#if lenses.length > 0}
        <Part id="lenses" name="Look closer">
          <Telling items={lenses} ruled>
            {#snippet claim(l)}<h4>{l.title}</h4><small>{LENS[l.domain]}</small>{/snippet}
            {#snippet telling(l)}<p>{l.summary}{@render cites(l.citations)}</p>{#if l.detail}<p>{l.detail}</p>{/if}{/snippet}
          </Telling>
        </Part>
      {/if}
      {#if brief.cities.length > 0}
        <Part id="cities" name="Its cities, and how many lived there">
          <table>
            <thead><tr><th scope="col">City</th><th scope="col">In {plainYear(sheet.year)}</th><th scope="col">At its most</th><th scope="col"><span class="visually-hidden">Over time</span></th></tr></thead>
            <tbody>
              {#each brief.cities as c (`${c.name}-${c.country}`)}
                <tr>
                  <th scope="row"><a href={cityHref(c)}>{c.name}</a><small>{c.country}</small></th>
                  <td>{c.populationAtYear ? formatCompactPop(c.populationAtYear) : "Not known"}</td>
                  <td>{formatCompactPop(c.peakPopulation)}<small>{plainYear(c.peakYear)}</small></td>
                  <td>{#if c.samples.length > 2}<CitySpark city={c} />{/if}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </Part>
      {/if}
      {#if languages.length > 0}
        <Part id="languages" name="Languages near its heart" note="Placed where each language is centred today or was last recorded.">
          <NameRun items={languages.map((l) => ({ name: l.name, href: null, note: l.family }))} />
        </Part>
      {/if}
    </Chapter>
  {/if}

  {#if shown.has("reckoning")}
    <Chapter id="reckoning" name="The reckoning">
      {#if brief.closerLook}<Part><p class="closer">{brief.closerLook}</p></Part>{/if}
      {@render ledger("To its credit", credit)}
      {@render ledger("To its shame", shame)}
      {@render ledger("Hard to believe", strange)}
    </Chapter>
  {/if}

  {#if shown.has("neighbours")}
    <Chapter id="neighbours" name="Its neighbours">
      {#if brief.connectedWorld || brief.noDocumentedLinksReason}
        <Part><Prose>{#if brief.connectedWorld}<p>{brief.connectedWorld}</p>{/if}{#if brief.noDocumentedLinksReason}<p>{brief.noDocumentedLinksReason}</p>{/if}</Prose></Part>
      {/if}
      {#if bonds.length > 0}
        <Part name="Its ties">
          <Telling items={bonds} ruled>
            {#snippet claim(b)}<h4><a href={polityHref(b.targetSlug)}>{b.targetName}</a></h4><small>{BOND[b.relation]}, {b.yearLabel}</small>{/snippet}
            {#snippet telling(b)}<p>{b.summary}{@render cites(b.citations)}</p>{/snippet}
          </Telling>
        </Part>
      {/if}
      {#each around as g (g.name)}
        <Part name={g.name}><NameRun items={g.refs.map((r) => ({ name: r.name, href: r.slug ? polityHref(r.slug) : null, note: r.yearSpan ? formatYearSpan(r.yearSpan[0], r.yearSpan[1]) : "" }))} /></Part>
      {/each}
    </Chapter>
  {/if}

  <Chapter id="evidence" name="How sure we are">
    <Part id="made" name="How this was made">
      <ProvenanceSeal {drafted} sources={brief.sources.length} href="#sources" model={lead?.model} promptVersion={lead?.promptVersion} secondary={others[0]} extras={others.slice(1)} />
      <p class="fine">
        The map: relief and coasts from Natural Earth; {sheet.bordered ? "borders" : "names"} from Cliopatria (CC BY 4.0). A border on an old map is a best guess, and few people who lived near one would have known it was there.
      </p>
    </Part>
    <Part id="sources" name="Where this comes from"><SourceList sources={brief.sources} /></Part>
  </Chapter>

  <Chapter id="literature" name="Read further">
    {#if brief.archives.length > 0}
      <Part name="Kept in archives">
        <NameList items={brief.archives.map((a) => ({ name: a.title, href: archiveHref(a), note: a.subtitle }))} onPeek={onPeekEntity} />
      </Part>
    {/if}
    {#if brief.fromTheSource?.length}
      <FromTheSourceShelf notes={brief.fromTheSource} focalYear={sheet.year} sources={brief.sources} sourcesHref="#sources" />
    {/if}
    <LiteratureShelf politySlug={brief.slug} region={brief.region} from={brief.from} to={brief.to} quotes={brief.furtherReadingQuotes} limit={6} />
    <RabbitHoleStrip wikiLinks={brief.wikiLinks} backlinks={brief.backlinks} {onPeekEntity} />
  </Chapter>

  <Chapter id="next" name="Read next">
    {#if stories.length > 0}<Part name="Stories from here"><DoorList doors={stories} /></Part>{/if}
    <ShortHistories items={shortHistories} />
    <Part><DoorList doors={onward} /></Part>
  </Chapter>
</article>

<style>
  article :global(.claim a) {
    color: inherit;
    text-decoration: none;
  }
  article :global(.claim a:hover) {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  .faces {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 28px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .closer {
    max-width: 27em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-quote);
    font-weight: 350;
    line-height: 1.3;
    letter-spacing: -0.018em;
    text-wrap: pretty;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.4;
    text-align: left;
    font-variant-numeric: tabular-nums;
  }
  thead th {
    padding: 0 var(--gap) 12px 0;
    font-weight: 400;
    color: var(--muted);
  }
  tbody tr {
    border-top: 1px solid var(--line);
  }
  tbody th,
  td {
    padding: 16px var(--gap) 16px 0;
    font-weight: 400;
    vertical-align: baseline;
  }
  tbody th {
    font-family: var(--serif);
    font-size: var(--fs-lead);
    letter-spacing: -0.008em;
  }
  td:last-child {
    width: 96px;
    padding-right: 0;
    vertical-align: middle;
  }
  table small {
    margin-left: 10px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    letter-spacing: 0;
    color: var(--muted);
  }
  table a {
    color: inherit;
    text-decoration: none;
  }
  table a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  @media (max-width: 860px) {
    .faces {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 26px 12px;
    }
    table small {
      display: block;
      margin-left: 0;
    }
    td:last-child,
    thead th:last-child {
      display: none;
    }
  }
</style>
