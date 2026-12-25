<script lang="ts">
import { ARC_KIND_META, type ConnectionArc, type Dossier, type DossierFacet, formatYear, formatYearSpan, isComparisonArc, nearestWorldYear, REGION_LABELS, segmentTextWithDoors, type ShortHistorySummary, type StorySheets, titleParts, worldYearSlug } from "@palimpsest/schema";
import { onMount } from "svelte";
import { bridgeNote, citationNumbers, countWord, mapName } from "#lib/dossier-view.ts";
import { ARC_KIND_LABEL, bridgeView, DISCIPLINE_LABEL } from "#lib/glaze.ts";
import { keptSources } from "#lib/notebook.ts";
import { polityHref } from "#lib/polity-href.ts";
import type { StoryDoor } from "#lib/server/story.ts";
import { sideBySide } from "#lib/side-by-side.ts";
import { nextTextSize, savedTextSize } from "#lib/text-size.ts";
import { responsiveImage } from "#lib/wikimedia-thumb.ts";
import ArchivalTableView from "./ArchivalTableView.svelte";
import Chapter from "./Chapter.svelte";
import DoorText from "./DoorText.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import KeepButton from "./KeepButton.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import LookCloser from "./LookCloser.svelte";
import Part from "./Part.svelte";
import Portrait from "./Portrait.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import SideBySide from "./SideBySide.svelte";
import SourceList from "./SourceList.svelte";
import StoryMap from "./StoryMap.svelte";
import Telling from "./Telling.svelte";
import WatchList from "./WatchList.svelte";

interface Props {
  dossier: Dossier;
  sheets: StorySheets;
  /** The host realm's name as the border data spells it. */
  realm: string | null;
  beside: { before: StoryDoor | null; after: StoryDoor | null };
  shortHistories: readonly ShortHistorySummary[];
  onPeekEntity: (slug: string) => void;
}

const { dossier, sheets, realm, beside, shortHistories, onPeekEntity }: Props = $props();

type Entity = Dossier["entities"][number];
type Pictured = Entity & { media: NonNullable<Entity["media"]> };

const ARCHIVE_LABEL: Record<Dossier["voices"][number]["archive"], string> = {
  "paper-lanterns": "Paper Lanterns",
  akshara: "Project Akshara",
  wikisource: "Wikisource",
  "museum-cc0": "Open-access museum",
};
const KIND_LABEL = { person: "Person", event: "Event", work: "Work", artifact: "Object" } as const;
/** Longer passages are set smaller, so that they stay a reading and not a banner. */
const LONG_PASSAGE = 420;

let modern = $state<Record<string, boolean>>({});
let copied = $state<"cite" | "share" | null>(null);
let aa = $state(1);
onMount(() => {
  aa = savedTextSize();
});

const title = $derived(titleParts(dossier.title));
const when = $derived(dossier.focalYear);
const sup = (ids: readonly string[]) => citationNumbers(ids, dossier.sources);

const doors = $derived(dossier.peekDoors ?? []);
const wikis = $derived(dossier.wikiLinks ?? []);
const linked = (text: string, seen = new Set<string>()) => segmentTextWithDoors(text, doors, seen, wikis);
const intro = $derived.by(() => {
  const seen = new Set<string>();
  return dossier.historianIntro.paragraphs.map((p) => linked(p, seen));
});

/** The first picture large enough stands in the opening; the rest share rows, each row one height. */
const pictured = $derived(
  dossier.entities
    .filter((e): e is Pictured => e.media !== undefined)
    .toSorted((a, b) => Number((b.media.width ?? 0) >= 640) - Number((a.media.width ?? 0) >= 640)),
);
const rows = $derived.by(() => {
  const rest = pictured.slice(1);
  const each = rest.length === 4 ? 2 : 3;
  return Array.from({ length: Math.ceil(rest.length / each) }, (_, i) => rest.slice(i * each, (i + 1) * each));
});
const unpictured = $derived(dossier.entities.filter((e) => e.media === undefined));

const facets = $derived(
  (Object.entries(dossier.facetBriefings ?? {}) as [DossierFacet, NonNullable<NonNullable<Dossier["facetBriefings"]>[DossierFacet]>][]).filter(([, b]) => Boolean(b)),
);
/** Recorded contacts are drawn on the map; two places set side by side are only read. */
const threads = $derived(dossier.connections.toSorted((a, b) => Number(isComparisonArc(a)) - Number(isComparisonArc(b))));
const cast = $derived(doors.filter((d) => d.kind === "person" && d.thumbUrl).slice(0, 6));
const chart = $derived(sideBySide(dossier));
const chartNote = $derived(
  !chart?.held.length
    ? "Who was alive at the time."
    : (dossier.lineageKind ?? "dynasty") === "dynasty"
      ? "Who held power, in the darker bars, and who else was alive."
      : "The story's own line of people, in the darker bars, and who else was alive.",
);
const tableSource = $derived(dossier.sources.find((s) => s.id === dossier.archivalTable?.citationId));
const noteSources = $derived.by(() => {
  const ids = new Set(dossier.historiographicalCitations ?? []);
  return dossier.sources.filter((s) => ids.has(s.id) && Boolean(s.url));
});
const madeOn = $derived(
  dossier.synthesisMeta
    ? new Date(dossier.synthesisMeta.synthesizedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null,
);

const globeHref = $derived(`/atlas?dossier=${dossier.slug}&year=${when}`);
const worldYear = $derived(nearestWorldYear(when));
const next = $derived([
  ...(beside.before ? [{ href: `/dossier/${beside.before.slug}`, kicker: `Before, ${formatYear(beside.before.year)}`, title: beside.before.title, note: null }] : []),
  ...(beside.after ? [{ href: `/dossier/${beside.after.slug}`, kicker: `After, ${formatYear(beside.after.year)}`, title: beside.after.title, note: null }] : []),
  ...dossier.relatedCards.flatMap((card) => {
    const view = bridgeView(card);
    return view ? [{ href: `/dossier/${card.slug}`, kicker: `${view.tag}, ${formatYear(card.focalYear)}`, title: titleParts(card.title).place, note: bridgeNote(card, when) }] : [];
  }),
  { href: globeHref, kicker: "On the globe", title: `The map of ${formatYear(when)}`, note: null },
  { href: `/world/${worldYearSlug(worldYear)}`, kicker: "Everywhere at once", title: `The world in ${formatYear(worldYear)}`, note: null },
  ...(dossier.hostPolitySlug && realm ? [{ href: polityHref(dossier.hostPolitySlug), kicker: "Realm", title: realm, note: null }] : []),
].filter((n, i, all) => all.findIndex((o) => o.href === n.href) === i));

const hasPlace = $derived(sheets.ground.length > 0 || Boolean(dossier.multilingualPerspectives?.length));
const chapters = $derived(
  [
    { id: "unfolded", name: "How it happened", show: true },
    { id: "people", name: "The people", show: true },
    { id: "things", name: "In pictures", show: rows.length > 0 || unpictured.length > 0 },
    { id: "place", name: "The place", show: hasPlace },
    { id: "evidence", name: "How sure we are", show: true },
    { id: "literature", name: "Read further", show: true },
    { id: "next", name: "Read next", show: true },
  ].filter((c) => c.show),
);

const entityHref = (e: Entity) => (e.entitySlug ? `/entity/${e.entitySlug}` : e.linkedDossierSlug ? `/dossier/${e.linkedDossierSlug}` : null);
const kindOf = (arc: ConnectionArc) => (isComparisonArc(arc) ? "Comparison" : ARC_KIND_LABEL[arc.kind]);
const ratio = ({ width, height }: Pictured["media"]) => (width && height ? Math.min(2.6, Math.max(0.55, width / height)) : 1.4);

function peek(ev: MouseEvent, slug: string) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(slug);
}

async function copyText(kind: "cite" | "share") {
  const url = `${window.location.origin}/dossier/${dossier.slug}`;
  if (kind === "share" && navigator.share) {
    await navigator.share({ title: dossier.title, url }).catch(() => undefined);
    return;
  }
  const text = kind === "cite" ? `"${dossier.title}." Palimpsest. ${url} (accessed ${new Date().toISOString().slice(0, 10)}).` : url;
  await navigator.clipboard.writeText(text);
  copied = kind;
  setTimeout(() => (copied = null), 1800);
}
</script>

{#snippet cites(ids: readonly string[])}
  {@const nums = sup(ids)}
  {#if nums.length > 0}<sup class="cite">{#each nums as n, i (n)}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{i < nums.length - 1 ? ", " : ""}{/each}</sup>{/if}
{/snippet}

<!-- A year as large as a title. The era is said only where the figures alone could mislead. -->
{#snippet year(y: number)}{Math.abs(y)}{#if y < 1000}<small>{y < 0 ? "BCE" : "CE"}</small>{/if}{/snippet}

{#snippet picture(e: Pictured, sizes: string)}
  {@const href = entityHref(e)}
  <figure style:--r={ratio(e.media)}>
    <img src={responsiveImage(e.media.url).src} srcset={responsiveImage(e.media.url).srcset} {sizes} alt={e.media.alt} width={e.media.width} height={e.media.height} loading="lazy" decoding="async" />
    <figcaption>
      <b>{#if href}<a {href}>{e.name}</a>{:else}{e.name}{/if}</b>
      {e.shortBlurb}
      <small>{e.dateLabel}. {e.media.credit}, {e.media.license}</small>
    </figcaption>
  </figure>
{/snippet}

<article style:--aa={aa}>
  <StoryMap {sheets} label={`Map of ${title.place} in ${formatYear(when)}${sheets.realm ? `, with the lands of ${sheets.realm} tinted` : ""}`} />

  <header class="title">
    <p class="when">{@render year(when)}</p>
    <h1>{title.place}</h1>
    <p class="sub">{#if title.theme}<span>{title.theme.charAt(0).toLocaleUpperCase() + title.theme.slice(1)}.</span>{" "}{/if}{dossier.subtitle}</p>
  </header>

  <section id="briefing" class="opening">
    <aside>
      <dl>
        <dt>Where</dt>
        <dd>{REGION_LABELS[dossier.region]}</dd>
        {#if dossier.hostPolitySlug && realm}
          <dt>Realm</dt>
          <dd><a href={polityHref(dossier.hostPolitySlug)}>{realm}</a></dd>
        {/if}
        <dt>When</dt>
        <dd>{formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}</dd>
        <dt>Written</dt>
        <dd>{#if dossier.synthesisMeta}by a language model, <a href="#made">from {countWord(dossier.sources.length)} cited sources</a>{:else}<a href="#sources">from {countWord(dossier.sources.length)} cited sources</a>{/if}</dd>
      </dl>
      <div class="acts">
        <a class="act" href={globeHref}>Open on the globe</a>
        <KeepButton page={{ path: `/dossier/${dossier.slug}`, kind: "Dossier", title: dossier.title, year: when, sources: keptSources(dossier.sources) }} />
        <button type="button" class="act" onclick={() => copyText("cite")}>{copied === "cite" ? "Citation copied" : "Cite"}</button>
        <button type="button" class="act" onclick={() => copyText("share")}>{copied === "share" ? "Link copied" : "Share"}</button>
        <button type="button" class="act" title={`Text size (${Math.round(aa * 100)}%)`} onclick={() => (aa = nextTextSize(aa))}>Text size</button>
      </div>
      <nav aria-label="Chapters">
        {#each chapters as c (c.id)}<a href={`#${c.id}`}>{c.name}</a>{/each}
      </nav>
    </aside>
    <div class="telling">
      <h2>{dossier.historianIntro.headline}</h2>
      <div class="prose">
        {#each intro as segments, i (i)}
          <p><DoorText {segments} onPeek={onPeekEntity} />{#if i === intro.length - 1}{@render cites(dossier.historianIntro.citations)}{/if}</p>
          {#if i === Math.min(1, intro.length - 1) && pictured[0]}
            <div class="picture">{@render picture(pictured[0], "(max-width: 860px) 100vw, 70vw")}</div>
          {/if}
        {/each}
      </div>
      {#if dossier.historianIntro.watchFor.length > 0}
        <Part name="Watch for"><WatchList notes={dossier.historianIntro.watchFor} /></Part>
      {/if}
    </div>
  </section>

  <Chapter id="unfolded" name="How it happened">
    {#if dossier.causalChain?.length}
      <Part>
        <Telling items={dossier.causalChain}>
          {#snippet claim(step, i)}
            {@const turn = sheets.turns[i]}
            {#if turn}<p class="turn">{@render year(turn)}</p>{/if}
            <h4>{step.title}</h4>
          {/snippet}
          {#snippet telling(step)}<p>{step.detail}{@render cites(step.citations)}</p>{/snippet}
        </Telling>
      </Part>
    {/if}
    {#if facets.length > 0}
      <Part id="lenses" name="Look closer"><LookCloser {facets} {cites} /></Part>
    {/if}
    {#if dossier.deepInsights?.length}
      <Part id="currents" name="Deeper currents">
        <Telling items={dossier.deepInsights} ruled>
          {#snippet claim(ins)}<h4>{ins.headline}</h4><small>{DISCIPLINE_LABEL[ins.discipline]}</small>{/snippet}
          {#snippet telling(ins)}
            <p>{ins.mechanism}</p>
            <details>
              <summary>More on this</summary>
              <p><DoorText segments={linked(ins.insight)} onPeek={onPeekEntity} />{@render cites(ins.citations)}</p>
            </details>
          {/snippet}
        </Telling>
      </Part>
    {/if}
    {#if threads.length > 0}
      <Part id="connections" name="Threads to elsewhere">
        <Telling items={threads} ruled>
          {#snippet claim(arc)}
            <h4>{arc.label}</h4>
            <small>{kindOf(arc)}, {formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}<br />{mapName(arc.from.name)} {isComparisonArc(arc) ? "beside" : "to"} {mapName(arc.to.name)}</small>
          {/snippet}
          {#snippet telling(arc)}
            <p>{#if isComparisonArc(arc)}Set side by side; no contact between them is recorded.{" "}{/if}{arc.summary}{@render cites(arc.citations)}</p>
          {/snippet}
        </Telling>
      </Part>
    {/if}
  </Chapter>

  <Chapter id="people" name="The people">
    {#if cast.length > 1}
      <Part>
        <ul class="faces">
          {#each cast as p (p.slug)}
            <li>
              <Portrait name={mapName(p.name)} about={p.subtitle} href={`/entity/${p.slug}`} picture={p.thumbUrl ?? ""} onclick={(ev) => peek(ev, p.slug)} />
            </li>
          {/each}
        </ul>
      </Part>
    {/if}
    {#if chart}
      <Part id="line" name="Side by side" note={`${chartNote} The red line is ${formatYear(when)}.`}>
        <SideBySide {chart} year={when} onPeek={peek} />
      </Part>
    {/if}
    {#if dossier.contemporaries.length > 0}
      <Part id="sky" name={`Elsewhere in ${formatYear(when)}`}>
        <ul class="afar">
          {#each dossier.contemporaries as p (p.id)}
            {@const slug = p.entitySlug}
            <li>
              <b>{#if slug}<a href={`/entity/${slug}`} onclick={(ev) => peek(ev, slug)}>{p.name}</a>{:else}{p.name}{/if}</b>
              <small>{REGION_LABELS[p.region]}, {formatYearSpan(p.birthYear, p.deathYear)}</small>
              <p>{p.blurb}</p>
            </li>
          {/each}
        </ul>
      </Part>
    {/if}
    {#if dossier.voices.length > 0}
      <Part id="voices" name="In their words">
        {#each dossier.voices as v (v.id)}
          {@const source = dossier.sources.find((s) => s.id === v.citationId)}
          {@const words = modern[v.id] && v.modernizedExcerpt ? v.modernizedExcerpt : v.excerpt}
          <figure class="voice">
            <blockquote class:long={words.length > LONG_PASSAGE}>“{words}”</blockquote>
            <figcaption>
              <b>{v.author}{v.recipient ? ` to ${v.recipient}` : ""}</b>, {v.origin.name}. {v.dateline}.
              <p>{v.editorialContext}</p>
              <span class="acts">
                {#if v.modernizedExcerpt}
                  <button type="button" class="act" onclick={() => (modern[v.id] = !modern[v.id])}>{modern[v.id] ? "Original spelling" : "Modern spelling"}</button>
                {/if}
                {#if source?.url}<a class="act" href={source.url} target="_blank" rel="noopener noreferrer">Read it at {ARCHIVE_LABEL[v.archive]}</a>{:else}<span>{ARCHIVE_LABEL[v.archive]}</span>{/if}
              </span>
            </figcaption>
          </figure>
        {/each}
      </Part>
    {/if}
  </Chapter>

  {#if rows.length > 0 || unpictured.length > 0}
    <Chapter id="things" name="In pictures">
      {#if rows.length > 0}
        <Part>
          {#each rows as line, i (i)}
            <div class="line" class:lone={line.length === 1}>
              {#each line as e (e.id)}{@render picture(e, "(max-width: 860px) 100vw, 32vw")}{/each}
            </div>
          {/each}
        </Part>
      {/if}
      {#if unpictured.length > 0}
        <Part name="With no free picture">
          <ul class="afar">
            {#each unpictured as e (e.id)}
              {@const href = entityHref(e)}
              <li>
                <b>{#if href}<a {href}>{e.name}</a>{:else}{e.name}{/if}</b>
                <small>{KIND_LABEL[e.kind]}, {e.dateLabel}</small>
                <p>{e.shortBlurb}</p>
              </li>
            {/each}
          </ul>
        </Part>
      {/if}
    </Chapter>
  {/if}

  {#if hasPlace}
    <Chapter id="place" name="The place">
      {#if sheets.ground.length > 0}
        <Part id="ground" name="Who has ruled this ground" note="Oldest first. Dates are when each took hold here, and older borders are approximate.">
          <p class="run">
            {#each sheets.ground as g, i (i)}<span>{#if g.slug}<a href={polityHref(g.slug)}>{g.name}</a>{:else}{g.name}{/if}<sup>{formatYear(g.from).replace(/ CE$/, "")}</sup></span>{" "}{/each}
          </p>
        </Part>
      {/if}
      {#if dossier.multilingualPerspectives?.length}
        <Part id="perspectives" name="As others tell it">
          <Telling items={dossier.multilingualPerspectives} ruled>
            {#snippet claim(p)}
              <p class="native" lang={p.lang} dir="auto">{p.nativeTitle}</p>
              <small>{#if p.url}<a href={p.url} target="_blank" rel="noopener noreferrer">{p.langLabel} Wikipedia</a>{:else}{p.langLabel}{/if}</small>
            {/snippet}
            {#snippet telling(p)}{#if p.englishContrast}<p>{p.englishContrast}{@render cites([p.citationId])}</p>{/if}{/snippet}
          </Telling>
        </Part>
      {/if}
    </Chapter>
  {/if}

  <Chapter id="evidence" name="How sure we are">
    {#if dossier.mythVsEvidence?.length}
      <Part id="myths" name="Often said, but">
        <Telling items={dossier.mythVsEvidence} ruled>
          {#snippet claim(m)}<p class="said">{m.myth}</p>{/snippet}
          {#snippet telling(m)}<p><DoorText segments={linked(m.evidence)} onPeek={onPeekEntity} />{@render cites(m.citations)}</p>{/snippet}
        </Telling>
      </Part>
    {/if}
    {#if dossier.archivalSilences}
      <Part id="silences" name="Who the record leaves out">
        <div class="prose"><p><DoorText segments={linked(dossier.archivalSilences)} onPeek={onPeekEntity} /></p></div>
      </Part>
    {/if}
    {#if dossier.historiographicalNote}
      <Part id="note" name="Where historians differ">
        <div class="prose">
          <p><DoorText segments={linked(dossier.historiographicalNote)} onPeek={onPeekEntity} />{@render cites(dossier.historiographicalCitations ?? [])}</p>
          {#if noteSources.length > 0}
            <p class="sources-of">{#each noteSources as src (src.id)}<a class="text-link" href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>{" "}{/each}</p>
          {/if}
        </div>
      </Part>
    {/if}
    {#if dossier.archivalTable}
      <Part id="table" name={dossier.archivalTable.title}>
        <ArchivalTableView table={dossier.archivalTable} sourceTitle={tableSource?.title} {cites} />
      </Part>
    {/if}
    <Part id="made" name="How this was made">
      <ProvenanceSeal drafted={Boolean(dossier.synthesisMeta)} sources={dossier.sources.length} href="#sources" model={dossier.synthesisMeta?.model} promptVersion={dossier.synthesisMeta?.promptVersion} />
      {#if madeOn}<p class="fine">Drafted {madeOn}. Quotations are never invented.</p>{/if}
      <p class="fine">
        The map: relief and coasts from Natural Earth; {sheets.realm ? "the tinted realm" : "older borders"} from Cliopatria (CC BY 4.0). Lines join recorded places, and their exact course is approximate.
      </p>
    </Part>
    <Part id="sources" name="Where this comes from"><SourceList sources={dossier.sources} /></Part>
  </Chapter>

  <Chapter id="literature" name="Read further">
    {#if dossier.fromTheSource?.length}
      <FromTheSourceShelf notes={dossier.fromTheSource} focalYear={when} sources={dossier.sources} sourcesHref="#sources" />
    {/if}
    <LiteratureShelf dossierSlug={dossier.slug} region={dossier.region} from={dossier.yearSpan[0]} to={dossier.yearSpan[1]} quotes={dossier.furtherReadingQuotes} limit={6} />
    <RabbitHoleStrip wikiLinks={dossier.wikiLinks} backlinks={dossier.backlinks} {onPeekEntity} />
  </Chapter>

  <Chapter id="next" name="Read next">
    <Part>
      <ul class="onward">
        {#each next as n (n.href)}
          <li><a href={n.href}><span>{n.kicker}</span><b>{n.title}</b>{#if n.note}<span>{n.note}</span>{/if}</a></li>
        {/each}
      </ul>
    </Part>
    {#if shortHistories.length > 0}
      <Part name="Short histories">
        <ul class="onward">
          {#each shortHistories as s (s.slug)}
            <li><a href={`/story/${s.slug}`}><span>{formatYear(s.year)}, {s.readingMinutes} min</span><b>{s.title}</b><span>{s.dek}</span></a></li>
          {/each}
        </ul>
      </Part>
    {/if}
  </Chapter>
</article>

<style>
  .title,
  .opening {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    margin: 0 var(--page-x);
  }
  .title {
    padding-top: clamp(44px, 5.4vw, 88px);
  }
  .when,
  h1 {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-head);
    line-height: 0.98;
  }
  .when {
    grid-column: 1 / 4;
    font-weight: 260;
    letter-spacing: -0.045em;
    white-space: nowrap;
  }
  .when small,
  .turn small {
    margin-left: 0.4em;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    letter-spacing: 0;
  }
  h1 {
    grid-column: 4 / 13;
    font-weight: 340;
    letter-spacing: -0.036em;
    text-wrap: balance;
  }
  .sub {
    grid-column: 4 / 11;
    margin: 26px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-sub);
    line-height: 1.32;
    letter-spacing: -0.01em;
    color: var(--muted);
    text-wrap: pretty;
  }
  .sub span {
    color: var(--ink);
  }

  .opening {
    margin-top: clamp(48px, 5vw, 80px);
  }
  aside {
    grid-column: 1 / 4;
    padding-top: 9px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
  }
  dl {
    margin: 0 0 12px;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0 0 12px;
  }
  dd a {
    color: inherit;
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
  }
  .acts :global(.act) {
    min-height: var(--touch);
    font-size: var(--fs-ui);
    text-decoration-color: var(--underline);
  }
  .acts :global(.act:hover) {
    text-decoration-color: currentColor;
  }
  nav {
    display: grid;
    margin-top: 24px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
    max-width: 200px;
  }
  nav a {
    padding: 4px 0;
    color: var(--muted);
    text-decoration: none;
  }
  nav a:hover {
    color: var(--ink);
  }
  .telling {
    grid-column: 4 / 13;
    min-width: 0;
  }
  h2 {
    max-width: 24em;
    margin: 0 0 30px;
    font-family: var(--serif);
    font-size: var(--fs-chapter);
    font-weight: 360;
    line-height: 1.16;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
  .prose > p {
    max-width: 36em;
    margin: 0;
    font-family: var(--serif);
    font-size: calc(var(--fs-page) * var(--aa));
    line-height: 1.62;
    text-wrap: pretty;
  }
  .prose > p + p {
    margin-top: 1.15em;
  }
  .telling :global(.part) {
    margin-top: clamp(56px, 5vw, 80px);
  }
  article :global(.inline-door) {
    text-decoration-color: var(--door);
    text-decoration-thickness: 2px;
  }
  article :global(.inline-door:hover) {
    text-decoration-color: currentColor;
  }
  .cite {
    margin-left: 3px;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    line-height: 0;
    white-space: nowrap;
  }
  .cite a {
    color: var(--muted);
    text-decoration: none;
  }
  .cite a:hover {
    color: var(--ink);
    text-decoration: underline;
  }

  figure {
    margin: 0;
  }
  figure img {
    display: block;
    width: 100%;
    height: auto;
  }
  figcaption {
    max-width: 34em;
    margin-top: 14px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
  }
  figcaption b {
    display: block;
    font-weight: 600;
  }
  figcaption a {
    color: inherit;
    text-decoration: none;
  }
  figcaption a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  figcaption small {
    display: block;
    margin-top: 6px;
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .picture {
    margin: clamp(44px, 4.4vw, 68px) 0;
  }
  .picture img {
    max-height: 84vh;
    object-fit: contain;
    object-position: 0 0;
  }
  /* Pictures in a row share one height, whatever their shape, so tops and captions both align. */
  .line {
    display: flex;
    align-items: flex-start;
    gap: var(--gap);
  }
  .line + .line {
    margin-top: 48px;
  }
  .line figure {
    flex: var(--r) 1 0;
    min-width: 0;
  }
  .lone figure {
    flex: none;
    width: min(100%, calc(var(--r) * 62vh));
  }

  summary {
    width: max-content;
    padding: 12px 0;
    list-style: none;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    cursor: pointer;
    text-decoration: underline 1px var(--underline);
    text-underline-offset: 6px;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:hover {
    text-decoration-color: currentColor;
  }

  .turn {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-size: var(--fs-turn);
    font-weight: 300;
    line-height: 0.9;
    letter-spacing: -0.035em;
  }
  .said,
  .native {
    margin: 0;
    font-family: var(--serif);
  }
  .said {
    font-size: var(--fs-claim);
    line-height: 1.24;
    letter-spacing: -0.014em;
    text-decoration: line-through 1.5px var(--rubric);
    text-wrap: balance;
  }
  .native {
    font-size: var(--fs-run);
    font-weight: 340;
    line-height: 1.25;
    text-align: left;
    overflow-wrap: anywhere;
  }
  small a {
    color: inherit;
    text-decoration: underline 1px;
    text-underline-offset: 3px;
  }

  .faces,
  .afar,
  .onward {
    display: grid;
    gap: 28px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .faces {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
  .afar a,
  .onward a {
    color: inherit;
    text-decoration: none;
  }
  .afar b,
  .onward b {
    display: block;
    font-family: var(--serif);
    font-weight: 420;
    line-height: 1.22;
    letter-spacing: -0.008em;
  }
  .afar small,
  .onward span {
    display: block;
    margin-top: 4px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  .afar,
  .onward {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 36px var(--gap);
  }
  .afar b {
    font-size: var(--fs-lead);
  }
  .afar p {
    margin: 8px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .onward b {
    margin-top: 6px;
    font-size: var(--fs-next);
    font-weight: 400;
    line-height: 1.16;
    letter-spacing: -0.018em;
    text-wrap: balance;
  }
  .onward b + span {
    margin-top: 8px;
  }
  .afar a:hover,
  .onward a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }

  .voice + .voice {
    margin-top: 56px;
  }
  blockquote {
    max-width: 27em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-quote);
    font-weight: 350;
    line-height: 1.26;
    letter-spacing: -0.018em;
    text-indent: -0.42em;
    text-wrap: pretty;
  }
  blockquote.long {
    max-width: 36em;
    font-size: var(--fs-lead);
    line-height: 1.45;
    letter-spacing: -0.006em;
  }
  .voice figcaption {
    max-width: 42em;
    color: var(--muted);
  }
  .voice figcaption b {
    display: inline;
    font-weight: 500;
    color: var(--ink);
  }
  .voice figcaption p {
    margin: 8px 0 0;
  }

  .run {
    max-width: 26em;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-run);
    font-weight: 330;
    line-height: 1.32;
    letter-spacing: -0.024em;
  }
  .run span {
    margin-right: 0.3em;
  }
  .run a {
    color: inherit;
    text-decoration: none;
  }
  .run a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 6px;
  }
  .run sup {
    position: relative;
    top: -1.1em;
    margin-left: 0.5em;
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0;
    vertical-align: baseline;
    white-space: nowrap;
    color: var(--muted);
  }
  .sources-of {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
  }
  .prose > .sources-of {
    max-width: none;
  }
  .sources-of a {
    white-space: normal;
  }
  .fine {
    max-width: 42em;
    margin: 12px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.5;
    color: var(--muted);
  }

  @media (max-width: 860px) {
    .title {
      display: block;
      padding-top: 28px;
    }
    .when {
      margin-bottom: 8px;
    }
    .sub {
      margin-top: 18px;
    }
    .opening {
      display: flex;
      flex-direction: column-reverse;
      gap: 40px;
      margin-top: 32px;
    }
    dl {
      display: grid;
      grid-template-columns: 5.5em 1fr;
    }
    nav {
      grid-template-columns: 1fr 1fr;
      max-width: none;
      font-size: var(--fs-small);
    }
    nav a {
      padding: 9px 0;
      color: var(--ink);
    }
    .picture {
      margin-inline: calc(var(--page-x) * -1);
    }
    .picture img {
      max-height: none;
    }
    .picture figcaption {
      padding-inline: var(--page-x);
    }
    .line {
      display: block;
    }
    .line figure + figure {
      margin-top: 36px;
    }
    .lone figure {
      width: auto;
    }
    .faces {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 26px 12px;
    }
    .afar,
    .onward {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }
  }
</style>
