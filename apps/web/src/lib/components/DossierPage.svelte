<script lang="ts">
import { responsiveImage } from "#lib/wikimedia-thumb.ts";
import {
  ARC_KIND_META,
  type Coords,
  type Dossier,
  type DossierFacet,
  FACET_LABELS,
  formatYear,
  formatYearSpan,
  REGION_LABELS,
  segmentTextWithDoors,
} from "@palimpsest/schema";
import {
  bridgeNote,
  citationNumbers,
  observeSectionToc,
  reignSpans,
  roman,
  sentenceCase,
  splitCausalBeats,
  titleParts,
} from "#lib/dossier-view.ts";
import { ARC_KIND_LABEL, bridgeView, DISCIPLINE_LABEL, LENS_COLOR, REGION_CENTRE, REGION_TONE } from "#lib/glaze.ts";
import ArchivalTableView from "./ArchivalTableView.svelte";
import DoorText from "./DoorText.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import CoverColophon from "./CoverColophon.svelte";
import Icon from "./Icon.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import MiniGlobe from "./MiniGlobe.svelte";
import PlateMap, { type PlateTiles } from "./PlateMap.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import WhereNext from "./WhereNext.svelte";
import SourceList from "./SourceList.svelte";
import WatchList from "./WatchList.svelte";
import { onMount } from "svelte";
import { polityHref } from "#lib/polity-href.ts";
import { nextTextSize, savedTextSize } from "#lib/text-size.ts";

interface Props {
  dossier: Dossier;
  plateTiles: PlateTiles;
  /** The host realm's name as the border tiles spell it, banded on the cover map. */
  realm: string | null;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { dossier, plateTiles, realm, onPeekEntity }: Props = $props();

const ARCHIVE_LABEL: Record<Dossier["voices"][number]["archive"], string> = {
  "paper-lanterns": "Paper Lanterns",
  akshara: "Project Akshara",
  wikisource: "Wikisource",
  "museum-cc0": "Open-access museum",
};
const KIND_LABEL = { person: "Person", event: "Event", work: "Work", artifact: "Object" } as const;
const NUMBER_WORD = ["", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const LINE_TITLE = {
  dynasty: "The ruling line",
  intellectual: "The line of teachers",
  institutional: "The line of office",
} as const;

let voiceIdx = $state(0);
let contentsOpen = $state(false);
let modern = $state(false);
let copied = $state<"cite" | "share" | null>(null);
let aa = $state(1);
/* The cover globe is drawn only where it shows: on a phone it is hidden, and projecting the world's
   coastlines for nothing cost a phone a second of work on every dossier. */
let wideCover = $state(false);
onMount(() => {
  aa = savedTextSize();
  wideCover = window.matchMedia("(min-width: 901px)").matches;
});

$effect(() => {
  dossier.slug;
  voiceIdx = 0;
  modern = false;
});

const tone = $derived(REGION_TONE[dossier.region]);
const title = $derived(titleParts(dossier.title));
const drafted = $derived(Boolean(dossier.synthesisMeta));
const globeHref = $derived(`/?dossier=${dossier.slug}&year=${dossier.focalYear}`);
const sup = (ids: readonly string[]) => citationNumbers(ids, dossier.sources);
const span = $derived(formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1]));

const dossierDoors = $derived(dossier.peekDoors ?? []);
const dossierWikis = $derived(dossier.wikiLinks ?? []);
const segBlock = (text: string) =>
  segmentTextWithDoors(text, dossierDoors, new Set<string>(), dossierWikis);
const histLinkedSources = $derived.by(() => {
  const ids = new Set(dossier.historiographicalCitations ?? []);
  const matched = dossier.sources.filter((s) => ids.has(s.id) && Boolean(s.url));
  return matched.length > 0 ? matched : dossier.sources.filter((s) => Boolean(s.url)).slice(0, 4);
});

const introSegments = $derived.by(() => {
  const linked = new Set<string>();
  return dossier.historianIntro.paragraphs.map((p) =>
    segmentTextWithDoors(p, dossierDoors, linked, dossierWikis),
  );
});

const facets = $derived(
  (Object.entries(dossier.facetBriefings ?? {}) as [DossierFacet, { headline: string; summary: string; citations: string[] }][]).filter(
    ([, b]) => Boolean(b),
  ),
);

/** A place name as a map letters it: "Fez / Tangier (Morocco)" becomes "Fez / Tangier". */
const mapName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim();
const near = (a: Coords, b: Coords) => Math.abs(a[0] - b[0]) < 0.6 && Math.abs(a[1] - b[1]) < 0.6;

/**
 * The places a plate letters: the record's own place (the one cinnabar mark), then each end of its
 * recorded connections. The data holds only those ends, so routes are drawn as straight legs
 * between them and captioned as approximate; no waypoint is invented.
 */
const stops = $derived.by(() => {
  const out: { name: string; coords: Coords; focal?: boolean }[] = [
    { name: mapName(title.place), coords: dossier.coords, focal: true },
  ];
  for (const arc of dossier.connections) {
    for (const end of [arc.from, arc.to]) {
      if (out.some((s) => near(s.coords, end.coords) || s.name === mapName(end.name))) continue;
      out.push({ name: mapName(end.name), coords: end.coords });
    }
  }
  return out;
});
const legs = $derived(
  dossier.connections.map((a) => ({ from: a.from.coords, to: a.to.coords, dashed: ARC_KIND_META[a.kind].dashed })),
);
const kindsDrawn = $derived([...new Set(dossier.connections.map((a) => a.kind))]);

/** One plain line of facts under the cover map: the ruler that year, the routes, the sources. */
const facts = $derived.by(() => {
  const out: { n: string; text: string }[] = [];
  const ruler = dossier.dynastyTree.find((n) => n.startYear <= dossier.focalYear && n.endYear >= dossier.focalYear);
  if (ruler) out.push({ n: formatYearSpan(ruler.startYear, ruler.endYear).replace(/ CE$/, ""), text: mapName(ruler.name) });
  if (dossier.connections.length > 0)
    out.push({ n: String(dossier.connections.length), text: dossier.connections.length === 1 ? "connection" : "connections" });
  out.push({ n: String(dossier.sources.length), text: dossier.sources.length === 1 ? "source" : "sources" });
  return out;
});

const line = $derived.by(() => {
  const nodes = dossier.dynastyTree;
  if (nodes.length < 2) return null;
  const start = Math.min(...nodes.map((n) => n.startYear));
  const end = Math.max(...nodes.map((n) => n.endYear));
  const width = Math.max(1, end - start);
  return {
    start,
    end,
    ticks: Array.from({ length: 5 }, (_, i) => Math.round(start + (width * i) / 4)),
    focal: dossier.focalYear >= start && dossier.focalYear <= end ? ((dossier.focalYear - start) / width) * 100 : null,
    rows: nodes.map((n) => ({
      node: n,
      spans: reignSpans(n).map(([a, b]) => ({ left: ((a - start) / width) * 100, w: Math.max(0.8, ((b - a) / width) * 100) })),
    })),
  };
});

const voice = $derived(dossier.voices[voiceIdx] ?? dossier.voices[0]);
const voiceSource = $derived(voice ? dossier.sources.find((s) => s.id === voice.citationId) : undefined);
const whereNext = $derived([
  { href: globeHref, kicker: "On the globe", title: `The world in ${formatYear(dossier.focalYear)}` },
  ...(dossier.hostPolitySlug && realm ? [{ href: polityHref(dossier.hostPolitySlug), kicker: "Realm", title: realm }] : []),
  ...dossier.relatedCards.flatMap((card) => {
    const view = bridgeView(card);
    const note = bridgeNote(card, dossier.focalYear);
    return view
      ? [{ href: `/dossier/${card.slug}`, kicker: view.tag, tone: REGION_TONE[card.region].deep, title: card.title, meta: card.eraLabel, ...(note ? { note } : {}) }]
      : [];
  }),
]);

const toc = $derived(
  [
    { id: "briefing", label: dossier.historianIntro.headline.length < 34 ? dossier.historianIntro.headline : "Historian's briefing", show: true },
    { id: "connections", label: "Connected geographies", show: dossier.connections.length > 0 },
    { id: "unfolded", label: "How it unfolded", show: Boolean(dossier.causalChain?.length) },
    { id: "lenses", label: `Through ${NUMBER_WORD[facets.length] ?? facets.length} lenses`, show: facets.length > 0 },
    { id: "currents", label: "Deeper currents", show: Boolean(dossier.deepInsights?.length) },
    { id: "myths", label: "Myth and evidence", show: Boolean(dossier.mythVsEvidence?.length) },
    { id: "silences", label: "What the sources leave out", show: Boolean(dossier.archivalSilences) },
    { id: "line", label: line ? LINE_TITLE[dossier.lineageKind ?? "dynasty"] : "", show: line !== null },
    { id: "voices", label: "From the archive", show: dossier.voices.length > 0 },
    { id: "table", label: "The archival table", show: Boolean(dossier.archivalTable) },
    { id: "things", label: "Things that survive", show: dossier.entities.length > 0 },
    { id: "sky", label: "Meanwhile, elsewhere", show: dossier.contemporaries.length > 0 },
    { id: "perspectives", label: "Seen from elsewhere", show: (dossier.multilingualPerspectives?.length ?? 0) > 0 },
    { id: "literature", label: "Primary works", show: true },
    { id: "sources", label: "Sources", show: true },
  ].filter((t) => t.show),
);
const numeral = (id: string) => roman(toc.findIndex((t) => t.id === id) + 1).toLowerCase();
const tocLabel = (id: string) => toc.find((t) => t.id === id)?.label ?? "";

let readingId = $state<string | null>(null);
$effect(() => observeSectionToc(toc.map((t) => t.id), (id) => (readingId = id)));

const madeOn = $derived(
  dossier.synthesisMeta
    ? new Date(dossier.synthesisMeta.synthesizedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null,
);

function peek(ev: MouseEvent, slug: string) {
  if (!onPeekEntity || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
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

<!-- One quill on each section a language model drafted, in place of a repeated note. -->
{#snippet quill()}
  {#if drafted}<span class="quill" title="Drafted by a language model from the cited sources"
      ><Icon name="quill" size={15} /><span class="sr">Drafted by a language model from the cited sources</span></span
    >{/if}
{/snippet}

{#snippet cites(ids: readonly string[])}
  {@const nums = sup(ids)}
  {#if nums.length > 0}
    <sup class="cite">
      {#each nums as n, i (n)}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{i < nums.length - 1 ? "," : ""}{/each}
    </sup>
  {/if}
{/snippet}

<!-- A section's running head: its lower-case numeral in the rubric, then its name in the label style. -->
{#snippet kicker(id: string)}
  <p class="kicker"><span class="kn">{numeral(id)}</span>{tocLabel(id)}{@render quill()}</p>
{/snippet}

<div class="dossier" style:--wash={tone.wash} style:--deep={tone.deep} style:--aa={aa}>
  <!-- The cover: where and when, the title, the dek, then the map across the full width. Its colours
       come from the region's cover tones set on the page root. -->
  <header class="dossier-cover">
    <div class="cover-board">
      <div class="cover-text">
        <p class="cover-label"><span>{REGION_LABELS[dossier.region]}</span><span class="dates">{span}</span></p>
        <p class="cover-year" aria-hidden="true">
          {Math.abs(dossier.focalYear)}<span class="cover-era">{dossier.focalYear < 0 ? "BCE" : "CE"}</span>
        </p>
        <h1 class:long={title.place.length > 40}>{title.place}{#if title.theme}<span class="h1-theme">{title.theme}</span>{/if}</h1>
        <p class="dek">{dossier.subtitle}</p>
        {#if dossier.connections.length > 0}
          <ul class="threads" aria-label="Threads">
            {#each dossier.connections.slice(0, 4) as arc (arc.id)}
              <li>
                <i style:background={LENS_COLOR[arc.lenses[0] ?? "routes"]}></i>
                <span class="t-name">{arc.label}</span>
                <span class="t-route">{mapName(arc.from.name)} → {mapName(arc.to.name)}</span>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
      <div class="cover-globe">
        {#if wideCover}
        <MiniGlobe
          center={dossier.coords}
          arcs={dossier.connections}
          label={`Globe showing ${title.place} and the places its threads reach`}
          fit
        />
        {/if}
      </div>
    </div>
    {#if stops.length > 1}
      <PlateMap
        mode="tone"
        year={dossier.focalYear}
        tiles={plateTiles}
        {realm}
        {stops}
        {legs}
        label={`Map of ${title.place} in ${formatYear(dossier.focalYear)}${realm ? ` with the ${realm} banded` : ""} and its recorded routes`}
      />
    {/if}
    <p class="facts">
      {#each facts as f (f.text)}<span><b>{f.n}</b> {f.text}</span>{/each}
    </p>
  </header>

  <CoverColophon
    {globeHref}
    extra={null}
    counts={[]}
    {copied}
    onCopy={copyText}
    sections={toc.length}
    textSize={{ value: aa, onNext: () => (aa = nextTextSize(aa)) }}
  />

  <!-- A phone folds the contents into one line, so the story starts on the first screen. -->
  <details class="contents-m" bind:open={contentsOpen}>
    <summary>Contents <span class="contents-count">{toc.length} sections</span></summary>
    <nav aria-label="On this page">
      <ol>
        {#each toc as t (t.id)}
          <li><a href={`#${t.id}`} onclick={() => (contentsOpen = false)}><span class="toc-n">{numeral(t.id)}</span>{t.label}</a></li>
        {/each}
      </ol>
    </nav>
  </details>

  <section id="briefing" class="sec opening">
    <div class="opening-text">
      <h2 class="lede">{dossier.historianIntro.headline}</h2>
      <div class="reading">
        {#each introSegments as segs, i (i)}
          <p>
            <DoorText segments={segs} onPeek={onPeekEntity} />
            {#if i === introSegments.length - 1}{@render cites(dossier.historianIntro.citations)}{/if}
          </p>
        {/each}
      </div>
    </div>
    <aside class="side">
      <nav class="toc" aria-label="In this dossier">
        <p class="side-head">In this dossier</p>
        <ol>
          {#each toc as t (t.id)}
            <li>
              <a href={`#${t.id}`} aria-current={readingId === t.id ? "location" : undefined}><span class="toc-n">{numeral(t.id)}</span>{t.label}</a>
            </li>
          {/each}
        </ol>
      </nav>
      {#if dossier.historianIntro.watchFor.length > 0}
        <div class="watch">
          <p class="side-head watch-head">Watch for</p>
          <WatchList notes={dossier.historianIntro.watchFor} />
        </div>
      {/if}
    </aside>
  </section>

  {#if dossier.connections.length > 0}
    <section id="connections" class="plate-band night">
      <div class="plate-head">
        <div>
          {@render kicker("connections")}
          <h2 class="plate-title">
            {sentenceCase(NUMBER_WORD[dossier.connections.length] ?? String(dossier.connections.length))}
            {dossier.connections.length === 1 ? "thread ties" : "threads tie"} {title.place} to the wider world
          </h2>
        </div>
        <ul class="legend" aria-label="Key">
          {#each kindsDrawn as k (k)}
            <li><span class="swatch" class:dashed={ARC_KIND_META[k].dashed}></span>{ARC_KIND_LABEL[k]}</li>
          {/each}
        </ul>
      </div>
      <PlateMap
        mode="night"
        year={dossier.focalYear}
        tiles={plateTiles}
        {realm}
        {stops}
        {legs}
        label={`The routes of ${title.place} on a map of ${formatYear(dossier.focalYear)}`}
      />
      <p class="plate-caption">
        <span>Borders as in {formatYear(dossier.focalYear)}, from Cliopatria. Routes join recorded places; their exact line is approximate.</span>
        <span>Relief: Natural Earth</span>
      </p>
    </section>
    <section class="sec">
      <ul class="conn-list col">
        {#each dossier.connections as arc (arc.id)}
          <li>
            <div class="conn-when">
              <span class="conn-date">{formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}</span>
              <span class="conn-kind">{ARC_KIND_LABEL[arc.kind]}</span>
            </div>
            <span class="conn-label">{arc.label}</span>
            <span class="conn-route">{mapName(arc.from.name)} to {mapName(arc.to.name)}</span>
            <span class="conn-summary">{arc.summary}{@render cites(arc.citations)}</span>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if dossier.causalChain?.length}
    <section id="unfolded" class="sec">
      <div class="col">
        {@render kicker("unfolded")}
        <ol class="chain">
          {#each dossier.causalChain as step, i (step.step)}
            {@const beats = splitCausalBeats(step.detail)}
            <li>
              <span class="step-num" aria-hidden="true">{i + 1}</span>
              <div>
                <p class="step-kind">{DISCIPLINE_LABEL[step.discipline]}</p>
                <h3>{step.title}</h3>
                {#if beats}
                  <dl class="beats">
                    {#each beats as b (b.label)}
                      <dt>{b.label}</dt>
                      <dd>{b.text}{#if b.label === "What lasted"}{@render cites(step.citations)}{/if}</dd>
                    {/each}
                  </dl>
                {:else}
                  <p class="step-detail">{step.detail}{@render cites(step.citations)}</p>
                {/if}
              </div>
            </li>
          {/each}
        </ol>
      </div>
    </section>
  {/if}

  {#if facets.length > 0}
    <section id="lenses" class="sec">
      {@render kicker("lenses")}
      <div class="facet-grid">
        {#each facets as [facet, brief] (facet)}
          <div>
            <p class="step-kind">{sentenceCase(FACET_LABELS[facet])}</p>
            <h3>{brief.headline}</h3>
            <p>{brief.summary}{@render cites(brief.citations)}</p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if dossier.deepInsights?.length}
    <section id="currents" class="sec">
      <div class="col">
        {@render kicker("currents")}
        {#each dossier.deepInsights as ins, i (i)}
          <article class="insight">
            <p class="step-kind">{DISCIPLINE_LABEL[ins.discipline]}</p>
            <h3>{ins.headline}</h3>
            <p class="mechanism">{ins.mechanism}</p>
            <p class="insight-body"><DoorText segments={segBlock(ins.insight)} onPeek={onPeekEntity} />{@render cites(ins.citations)}</p>
          </article>
        {/each}
      </div>
    </section>
  {/if}

  {#if dossier.mythVsEvidence?.length}
    <section id="myths" class="sec">
      {@render kicker("myths")}
      {#each dossier.mythVsEvidence as m, i (i)}
        <div class="myth">
          <div>
            <p class="step-kind">Often said</p>
            <p class="myth-claim">{m.myth}</p>
          </div>
          <div>
            <p class="step-kind shows">What the evidence shows</p>
            <p class="myth-evidence"><DoorText segments={segBlock(m.evidence)} onPeek={onPeekEntity} />{@render cites(m.citations)}</p>
          </div>
        </div>
      {/each}
    </section>
  {/if}

  {#if dossier.archivalSilences}
    <section id="silences" class="silence-band night">
      <div class="silence-inner">
        <div>
          {@render kicker("silences")}
          <h2 class="silence-title">Who the record leaves out</h2>
        </div>
        <p class="silence"><DoorText segments={segBlock(dossier.archivalSilences)} onPeek={onPeekEntity} /></p>
      </div>
    </section>
  {/if}

  {#if line}
    <section id="line" class="sec">
      {@render kicker("line")}
      <p class="line-span">{formatYearSpan(line.start, line.end)}, reigns drawn to scale</p>
      <div class="reigns">
        {#each line.rows as row (row.node.id)}
          <div class="reign" class:at-focal={row.node.startYear <= dossier.focalYear && row.node.endYear >= dossier.focalYear}>
            {#if row.node.entitySlug}
              {@const slug = row.node.entitySlug}
              <a href={`/entity/${slug}`} class="reign-name" onclick={(ev) => peek(ev, slug)}>
                <span class="name">{row.node.name}</span><span class="role">{row.node.role}</span>
              </a>
            {:else}
              <span class="reign-name"><span class="name">{row.node.name}</span><span class="role">{row.node.role}</span></span>
            {/if}
            <div class="reign-track">
              {#each row.spans as s, k (k)}
                <span class="bar" class:consort={row.node.edgeKind === "consort"} style:left={`${s.left}%`} style:width={`${s.w}%`}></span>
              {/each}
              {#if line.focal !== null}<span class="focal" style:left={`${line.focal}%`}></span>{/if}
            </div>
            <span class="reign-label">{row.node.reignLabel}</span>
          </div>
        {/each}
        <div class="reign axis-row" aria-hidden="true">
          <span></span>
          <div class="reign-axis">
            {#each line.ticks as t, i (t)}
              {@const at = (i / (line.ticks.length - 1)) * 100}
              {#if line.focal === null || Math.abs(at - line.focal) > 11}
                <span style:left={`${at}%`}>{t < 0 ? `${-t} BCE` : t}</span>
              {/if}
            {/each}
            {#if line.focal !== null}<span class="focal-year" style:left={`${line.focal}%`}>{formatYear(dossier.focalYear)}</span>{/if}
          </div>
          <span></span>
        </div>
      </div>
    </section>
  {/if}

  {#if voice}
    <section id="voices" class="sec">
      <div class="col">
        {@render kicker("voices")}
        <figure class="letter">
          <p class="letter-head">{ARCHIVE_LABEL[voice.archive]}{voiceSource ? ` · ${voiceSource.title.replace(/^[^—]*—\s*/, "")}` : ""}</p>
          <p class="dateline">{voice.dateline}</p>
          <blockquote>“{modern && voice.modernizedExcerpt ? voice.modernizedExcerpt : voice.excerpt}”</blockquote>
          <p class="letter-context">{voice.editorialContext}</p>
          <figcaption>
            <span class="parties">{voice.author}{voice.recipient ? ` to ${voice.recipient}` : ""} · {voice.origin.name}</span>
            <span class="letter-links">
              {#if voice.modernizedExcerpt}
                <button type="button" class="act" onclick={() => (modern = !modern)}>{modern ? "Original spelling" : "Modern spelling"}</button>
              {/if}
              {#if voiceSource?.url}<a href={voiceSource.url} target="_blank" rel="noopener noreferrer" class="act">Read the source</a>{/if}
            </span>
          </figcaption>
        </figure>
        {#if dossier.voices.length > 1}
          <div class="other-voices">
            {#each dossier.voices as v, i (v.id)}
              {#if i !== voiceIdx}
                <button type="button" class="voice-card" onclick={() => (voiceIdx = i)}>
                  <span class="dateline">{v.dateline}</span>
                  <span class="voice-title">{v.title}</span>
                </button>
              {/if}
            {/each}
          </div>
        {/if}
      </div>
    </section>
  {/if}

  {#if dossier.archivalTable}
    {@const table = dossier.archivalTable}
    {@const tableSource = dossier.sources.find((s) => s.id === table.citationId)}
    <section id="table" class="sec">
      {@render kicker("table")}
      <h2 class="sec-title">{table.title}</h2>
      <ArchivalTableView {table} sourceTitle={tableSource?.title} {cites} />
    </section>
  {/if}

  {#if dossier.entities.length > 0}
    <section id="things" class="sec">
      {@render kicker("things")}
      <div class="things">
        {#each dossier.entities as e (e.id)}
          {@const href = e.entitySlug ? `/entity/${e.entitySlug}` : e.linkedDossierSlug ? `/dossier/${e.linkedDossierSlug}` : null}
          <article class="thing" class:has-media={Boolean(e.media)}>
            {#if e.media}
              <img
                decoding="async"
                {...responsiveImage(e.media.url)}
                sizes="(max-width: 700px) 92vw, 560px"
                alt={e.media.alt}
                loading="lazy"
                width={e.media.width}
                height={e.media.height}
              />
            {/if}
            <h3>{#if href}<a {href}>{e.name}</a>{:else}{e.name}{/if}</h3>
            <p class="thing-blurb">{e.shortBlurb}</p>
            <dl class="register">
              <div><dt>{KIND_LABEL[e.kind]}</dt><dd>{e.dateLabel}</dd></div>
              {#if e.media}<div><dt>Picture</dt><dd>{e.media.credit} · {e.media.license}</dd></div>{/if}
            </dl>
          </article>
        {/each}
      </div>
    </section>
  {/if}

  {#if dossier.contemporaries.length > 0}
    <section id="sky" class="sec">
      {@render kicker("sky")}
      <ul class="sky">
        {#each dossier.contemporaries as p (p.id)}
          <li>
            <span class="medal"><MiniGlobe center={REGION_CENTRE[p.region]} locator label={REGION_LABELS[p.region]} /></span>
            <div>
              <p class="step-kind" style:color={REGION_TONE[p.region].deep}>{REGION_LABELS[p.region]}</p>
              <h3>
                {#if p.entitySlug}
                  {@const slug = p.entitySlug}
                  <a href={`/entity/${slug}`} onclick={(ev) => peek(ev, slug)}>{p.name}</a>
                {:else}{p.name}{/if}
              </h3>
              <p class="sky-years">{formatYearSpan(p.birthYear, p.deathYear)}</p>
              <p class="sky-blurb">{p.blurb}</p>
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if dossier.multilingualPerspectives && dossier.multilingualPerspectives.length > 0}
    <section id="perspectives" class="sec">
      {@render kicker("perspectives")}
      <div class="persp-grid">
        {#each dossier.multilingualPerspectives as p (`persp-${p.lang}`)}
          <article class="persp-card">
            <p class="step-kind">
              {#if p.url}<a href={p.url} target="_blank" rel="noopener noreferrer">{p.langLabel} Wikipedia</a>{:else}{p.langLabel}{/if}
            </p>
            <h3 class="persp-title" lang={p.lang} dir="auto">{p.nativeTitle}</h3>
            {#if p.englishContrast}<p class="persp-contrast">{p.englishContrast}{@render cites([p.citationId])}</p>{/if}
          </article>
        {/each}
      </div>
    </section>
  {/if}

  {#if dossier.historiographicalNote}
    <section class="sec">
      <div class="col note">
        <h2 class="sec-title">Competing perspectives &amp; the sources{@render quill()}</h2>
        <p>
          <DoorText segments={segBlock(dossier.historiographicalNote)} onPeek={onPeekEntity} />
          {#if dossier.historiographicalCitations?.length}{@render cites(dossier.historiographicalCitations)}{/if}
        </p>
        {#if histLinkedSources.length > 0}
          <p class="letter-links">
            {#each histLinkedSources as src (src.id)}
              <a href={src.url} target="_blank" rel="noopener noreferrer" class="act">{src.title} ↗</a>
            {/each}
          </p>
        {/if}
      </div>
    </section>
  {/if}

  <section id="literature" class="sec">
    {@render kicker("literature")}
    {#if dossier.fromTheSource && dossier.fromTheSource.length > 0}
      <FromTheSourceShelf notes={dossier.fromTheSource} focalYear={dossier.focalYear} sources={dossier.sources} sourcesHref="#sources" />
    {/if}
    <LiteratureShelf
      dossierSlug={dossier.slug}
      region={dossier.region}
      from={dossier.yearSpan[0]}
      to={dossier.yearSpan[1]}
      quotes={dossier.furtherReadingQuotes}
      limit={6}
    />
    <RabbitHoleStrip wikiLinks={dossier.wikiLinks} backlinks={dossier.backlinks} {onPeekEntity} />
  </section>

  <WhereNext items={whereNext} night={false} />

  <!-- The record's foot, on night: how it was made, then every source it cites. -->
  <section id="sources" class="record-foot night night-end">
    <div class="foot-inner">
      <div>
        <p class="side-head">How this was made</p>
        <ProvenanceSeal
          {drafted}
          sources={dossier.sources.length}
          href="#sources"
          model={dossier.synthesisMeta?.model}
          promptVersion={dossier.synthesisMeta?.promptVersion}
        />
        {#if madeOn}<p class="made-on">Drafted {madeOn}. Quotations are never invented.</p>{/if}
      </div>
      <div>
        <p class="side-head">Sources</p>
        <SourceList sources={dossier.sources} />
      </div>
    </div>
  </section>
</div>

<style>
  /* The cover. Its colours are custom properties set from the region on the page root. */
  .dossier-cover {
    background: var(--cover-bg);
    color: var(--cover-fg);
  }
  /* The Daylight cover (§13.7): the year large, the title, the dek and the threads on the left;
     the story's globe on the right; the flat map runs full width below. */
  .cover-board {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gutter);
    align-items: center;
    max-width: var(--frame);
    margin: 0 auto;
    padding: var(--s-10) var(--page-x) var(--s-9);
  }
  .cover-text {
    grid-column: 1 / 7;
  }
  .cover-globe {
    grid-column: 7 / 13;
    max-width: 640px;
    justify-self: end;
    width: 100%;
    aspect-ratio: 1;
  }
  h1 {
    font: var(--type-display);
    max-width: 15em;
    margin: var(--s-7) 0 var(--s-4);
    letter-spacing: -0.02em;
    color: var(--ink);
  }
  h1.long {
    font: var(--type-title);
    line-height: 1.08;
  }
  .h1-theme {
    font: var(--type-title);
    display: block;
    margin-top: 0.3em;
    color: var(--ink-2);
  }
  .dek {
    font: var(--type-dek);
    max-width: 34em;
    margin: 0;
    color: var(--ink-2);
  }
  .threads {
    margin: var(--s-7) 0 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--line);
  }
  .threads li {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--s-3);
    padding: 11px 0;
    border-bottom: 1px solid var(--line);
  }
  .threads i {
    align-self: center;
    width: 18px;
    height: 2px;
  }
  .t-name {
    font-size: var(--fs-ui);
    font-weight: 500;
  }
  .t-route {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--faint);
    text-align: right;
  }
  .dossier-cover :global(.plate) {
    height: clamp(260px, 38vw, 480px);
  }
  .facts {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 16px var(--page-x) 18px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 32px;
    font-family: var(--sans);
    font-size: var(--fs-small);
    color: var(--cover-muted);
  }
  .facts b {
    font-weight: 600;
    color: var(--cover-fg);
    font-variant-numeric: lining-nums;
  }

  /* Every section shares the cover's frame (1312px, the page margin), so all text starts on one edge. */
  .sec {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 72px var(--page-x) 0;
  }
  .col {
    max-width: 640px;
  }
  .kicker {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin: 0 0 24px;
    padding-top: 14px;
    border-top: 1px solid var(--ink);
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .kn {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-dek);
    letter-spacing: 0;
    text-transform: none;
    color: var(--rubric-ink);
  }
  .night .kn {
    font-family: var(--sans);
    font-style: normal;
    font-size: var(--fs-label);
  }
  .quill {
    display: inline-flex;
    margin-left: auto;
    color: var(--muted);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .sec-title {
    font: var(--type-title);
    margin: 0 0 16px;
  }
  .step-kind {
    margin: 0 0 6px;
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--deep, var(--ink-2));
  }
  .step-kind.shows {
    color: var(--ink);
  }
  .step-kind a {
    color: inherit;
  }
  .cite {
    margin-left: 2px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 600;
    line-height: 0;
  }
  .cite a {
    color: var(--rubric-ink);
  }

  /* The opening: the headline, then the briefing in one reading size; beside it on a wide
     screen, a side column with the contents and what to watch for that stays in view. */
  .opening {
    display: grid;
    grid-template-columns: minmax(0, 640px) minmax(0, 280px);
    justify-content: space-between;
    gap: 48px;
    padding-top: 56px;
  }
  .lede {
    font: var(--type-title);
    margin: 0 0 28px;
    line-height: 1.15;
  }
  .reading p {
    margin: 0 0 1.1em;
    font-family: var(--serif);
    font-size: calc(var(--fs-page) * var(--aa));
    line-height: 1.6;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
    hanging-punctuation: first;
    text-wrap: pretty;
  }
  .side {
    position: sticky;
    top: 24px;
    align-self: start;
  }
  .side-head {
    margin: 0 0 12px;
    padding-top: 12px;
    border-top: 1px solid var(--ink);
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .watch-head {
    margin-top: 32px;
    color: var(--deep, var(--ink-2));
  }
  .toc ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .toc a,
  .contents-m a {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    align-items: baseline;
    min-height: 32px;
    padding: 3px 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .toc a:hover,
  .toc a[aria-current="location"] {
    color: var(--ink);
  }
  .toc a[aria-current="location"] {
    font-style: italic;
  }
  .toc-n {
    font-family: var(--serif);
    font-style: italic;
    color: var(--rubric-ink);
  }
  .contents-m {
    display: none;
  }

  /* The route plate: full width on night, with its key and an honest caption. */
  .plate-band {
    margin-top: 80px;
  }
  .plate-head {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 40px var(--page-x) 24px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: 16px 48px;
  }
  .plate-head .kicker {
    border-top: 0;
    padding-top: 0;
    margin-bottom: 10px;
  }
  .plate-title {
    font: var(--type-title);
    max-width: 18em;
    margin: 0;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 24px;
    list-style: none;
    margin: 0;
    padding: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  .legend li {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .swatch {
    width: 24px;
    border-top: 2px solid var(--rubric);
  }
  .swatch.dashed {
    border-top-style: dashed;
  }
  .plate-band :global(.plate) {
    height: clamp(300px, 42vw, 560px);
  }
  .plate-caption {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 14px var(--page-x) 18px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 24px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .conn-list {
    list-style: none;
    margin: -24px 0 0;
    padding: 0;
  }
  .conn-list li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 22px 0;
    border-bottom: 1px solid var(--line);
  }
  .conn-when {
    display: flex;
    align-items: baseline;
    gap: 14px;
  }
  .conn-date {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .conn-kind {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .conn-label {
    font: var(--type-heading);
  }
  .conn-route {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .conn-summary {
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--reading);
  }

  /* How it unfolded: serif numerals hang in the margin beside each step. */
  .chain {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .chain li {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    padding: 22px 0 26px;
    border-bottom: 1px solid var(--line);
  }
  .step-num {
    font: var(--type-display);
    line-height: 0.9;
    color: var(--deep, var(--ink));
    font-variant-numeric: lining-nums;
  }
  .chain h3,
  .facet-grid h3,
  .insight h3 {
    font: var(--type-heading);
    margin: 0 0 12px;
  }
  .beats {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr);
    gap: 10px 16px;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
  }
  .beats dt {
    font-style: italic;
    color: var(--muted);
  }
  .beats dd {
    margin: 0;
    color: var(--reading);
  }
  .step-detail,
  .insight-body,
  .facet-grid p {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--reading);
  }
  .facet-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 32px 40px;
  }
  .insight {
    padding: 0 0 28px;
    margin-bottom: 28px;
    border-bottom: 1px solid var(--line);
  }
  .mechanism {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--ink-2);
  }

  /* Myth and evidence as a spread: what is said on the left in Bodoni italic, the record on the right. */
  .myth {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    border-bottom: 1px solid var(--line);
  }
  .myth > div {
    padding: 24px 40px 28px 0;
  }
  .myth > div + div {
    padding: 24px 0 28px 40px;
    border-left: 1px solid var(--line);
  }
  .myth-claim {
    font: var(--type-heading);
    font-style: italic;
    margin: 0;
    line-height: 1.3;
    color: var(--ink-2);
  }
  .myth-evidence {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--reading);
  }

  /* What the sources leave out, on night. */
  .silence-band {
    margin-top: 80px;
  }
  .silence-inner {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 56px var(--page-x) 64px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 32px 64px;
    align-items: start;
  }
  .silence-inner .kicker {
    border-top: 0;
    padding-top: 0;
  }
  .silence-title {
    font: var(--type-title);
    margin: 0;
  }
  .silence {
    font: var(--type-heading);
    font-style: italic;
    margin: 0;
    line-height: 1.45;
    color: var(--ink-2);
  }

  /* The ruling line: reigns to scale on one ruled axis; a phone reads it as a ruled list. */
  .line-span {
    margin: -12px 0 20px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .reigns {
    border-top: 1px solid var(--ink);
  }
  .reign {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr) 150px;
    gap: 18px;
    align-items: center;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
  }
  .reign-name {
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }
  .reign-name .name {
    font: var(--type-heading);
    line-height: 1.2;
  }
  .reign.at-focal .reign-name .name {
    color: var(--deep, var(--ink));
  }
  a.reign-name:hover .name {
    text-decoration: underline 1px var(--rubric);
    text-underline-offset: 4px;
  }
  .reign-name .role {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
  .reign-track {
    position: relative;
    align-self: stretch;
  }
  .reign-track .bar {
    position: absolute;
    top: calc(50% - 3px);
    height: 6px;
    background: var(--deep, var(--ink));
  }
  .reign-track .bar.consort {
    background: var(--lens-voices);
  }
  .reign-track .focal {
    position: absolute;
    top: 0;
    bottom: -1px;
    width: 1px;
    background: var(--rubric);
  }
  .reign-label {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
    text-align: right;
    font-variant-numeric: oldstyle-nums;
  }
  .axis-row {
    min-height: 34px;
    border-bottom: 0;
    align-items: start;
  }
  .reign-axis {
    position: relative;
    height: 30px;
    border-top: 1px solid var(--ink);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
  .reign-axis span {
    position: absolute;
    top: 6px;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .reign-axis span:first-child {
    transform: none;
  }
  .reign-axis span:nth-last-child(1):not(.focal-year),
  .reign-axis span:nth-last-child(2):has(+ .focal-year) {
    transform: translateX(-100%);
  }
  .reign-axis .focal-year {
    padding: 0 4px;
    font: var(--type-label);
    font-style: normal;
    color: var(--rubric-ink);
    background: var(--paper);
  }

  /* A letter from the archive. */
  .letter {
    margin: 0;
  }
  .letter-head {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .dateline {
    margin: 16px 0 10px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .letter blockquote {
    font: var(--type-dek);
    margin: 0;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .letter-context {
    margin: 16px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--ink-2);
  }
  .letter figcaption {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0 16px;
    margin-top: 16px;
    border-top: 1px solid var(--line);
  }
  .parties {
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  .letter-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
  }
  .other-voices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 0 24px;
    margin-top: 16px;
  }
  .voice-card {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 14px 0;
    border: 0;
    border-top: 1px solid var(--line);
    background: none;
    text-align: left;
    color: var(--ink);
  }
  .voice-card .dateline {
    margin: 0;
  }
  .voice-title {
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.4;
  }

  /* Things that survive, as museum entries: the picture at its own proportions, then a register. */
  .things {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    gap: 48px 40px;
    align-items: start;
  }
  .thing img {
    display: block;
    width: 100%;
    height: auto;
    max-height: 640px;
    object-fit: contain;
    object-position: left bottom;
    margin-bottom: 16px;
    background: var(--paper-2);
  }
  .thing h3 {
    font: var(--type-heading);
    margin: 0 0 6px;
  }
  .thing h3 a {
    color: var(--ink);
  }
  .thing h3 a:hover {
    text-decoration: underline 1px var(--rubric);
    text-underline-offset: 4px;
  }
  .thing-blurb {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--ink-2);
  }
  .register {
    margin: 0;
    border-top: 1px solid var(--ink);
  }
  .register div {
    display: grid;
    grid-template-columns: 110px minmax(0, 1fr);
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid var(--line);
  }
  .register dt {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .register dd {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
  }

  /* Meanwhile, elsewhere: each life with a small globe turned to its region. */
  .sky {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 32px 40px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .sky li {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }
  .medal {
    display: block;
    width: 56px;
  }
  .sky h3 {
    font: var(--type-heading);
    margin: 0;
  }
  .sky h3 a {
    color: var(--ink);
  }
  .sky-years {
    margin: 2px 0 6px;
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .sky-blurb {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--ink-2);
  }

  /* Seen from elsewhere: each language's own title, in its own script. CJK and Arabic fall back to
     the reader's system faces (no web font is shipped for them yet). */
  .persp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 8px 40px;
  }
  .persp-card {
    padding: 18px 0 24px;
    border-bottom: 1px solid var(--line);
  }
  .persp-title {
    font: var(--type-display);
    margin: 4px 0 10px;
    line-height: 1.1;
  }
  .persp-title:lang(zh),
  .persp-title:lang(ja),
  .persp-title:lang(ko) {
    font-family: "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", "SimSun", serif;
    font-weight: 400;
  }
  .persp-title:lang(ar),
  .persp-title:lang(fa),
  .persp-title:lang(ur) {
    font-family: "Noto Naskh Arabic", "Amiri", "Geeza Pro", "Times New Roman", serif;
    font-weight: 400;
  }
  .persp-contrast {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--ink-2);
  }
  .note p {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--reading);
  }

  /* The record's foot on night. */
  .record-foot {
    margin-top: 72px;
  }
  .foot-inner {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 48px var(--page-x) 56px;
    display: grid;
    grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
    gap: 32px 64px;
  }
  .record-foot .side-head {
    border-top-color: var(--line-strong);
  }
  .made-on {
    margin: 12px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }

  @media (max-width: 900px) {
    /* Phone (§13.7): one column, 20px margins, the year at 112, the title at 38; the globe gives
       way to the full-width flat map just below. */
    .cover-board {
      display: block;
      padding: var(--s-6) 20px var(--s-6);
    }
    .cover-globe {
      display: none;
    }
    .cover-year {
      margin-top: var(--s-5);
    }
    h1 {
      margin-top: var(--s-5);
      font-size: var(--fs-display);
    }
    .threads li {
      grid-template-columns: 22px minmax(0, 1fr);
    }
    .t-route {
      grid-column: 2;
      text-align: left;
    }
    .facts {
      padding: 14px 20px 16px;
      gap: 4px 20px;
    }
    .sec {
      padding: 56px 20px 0;
    }
    .opening {
      display: block;
      padding-top: 32px;
    }
    .side .toc {
      display: none;
    }
    .side {
      position: static;
    }
    .contents-m {
      display: block;
      margin: 0 20px;
      border-bottom: 1px solid var(--line);
    }
    .contents-m summary {
      display: flex;
      align-items: baseline;
      min-height: 48px;
      padding: 12px 0;
      cursor: pointer;
      list-style: none;
      font-family: var(--serif);
      font-size: var(--fs-text);
      color: var(--ink);
    }
    .contents-m summary::-webkit-details-marker {
      display: none;
    }
    .contents-m summary::after {
      content: "+";
      margin-left: 12px;
      color: var(--muted);
    }
    .contents-m[open] summary::after {
      content: "−";
    }
    .contents-count {
      margin-left: auto;
      font-style: italic;
      font-size: var(--fs-small);
      color: var(--muted);
    }
    .contents-m ol {
      list-style: none;
      margin: 0;
      padding: 0 0 12px;
    }
    .plate-head,
    .plate-caption {
      padding-left: 20px;
      padding-right: 20px;
    }
    .myth {
      grid-template-columns: minmax(0, 1fr);
    }
    .myth > div,
    .myth > div + div {
      padding: 18px 0;
      border-left: 0;
    }
    .myth > div + div {
      padding-top: 0;
    }
    .silence-inner {
      grid-template-columns: minmax(0, 1fr);
      padding: 40px 20px 48px;
    }
    .reign {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 4px 12px;
      padding: 12px 0;
    }
    .reign-track,
    .axis-row {
      display: none;
    }
    .chain li {
      grid-template-columns: 44px minmax(0, 1fr);
    }
    .beats {
      grid-template-columns: minmax(0, 1fr);
      gap: 2px;
    }
    .beats dd {
      margin-bottom: 10px;
    }
    .foot-inner {
      grid-template-columns: minmax(0, 1fr);
      padding: 40px 20px 48px;
    }
  }
</style>
