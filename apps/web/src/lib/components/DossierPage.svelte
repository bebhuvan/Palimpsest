<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import { responsiveImage } from "#lib/wikimedia-thumb.ts";
import {
  ARC_KIND_META,
  type Dossier,
  type DossierFacet,
  FACET_LABELS,
  formatYear,
  formatYearSpan,
  REGION_LABELS,
  segmentTextWithDoors,
} from "@palimpsest/schema";
import {
  ageIn,
  bridgeNote,
  citationNumbers,
  observeSectionToc,
  reignSpans,
  roman,
  sentenceCase,
  splitCausalBeats,
  titleParts,
} from "#lib/dossier-view.ts";
import { ARC_KIND_LABEL, bridgeView, DISCIPLINE_LABEL, REGION_TONE } from "#lib/glaze.ts";
import ArchivalTableView from "./ArchivalTableView.svelte";
import DoorText from "./DoorText.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import Icon from "./Icon.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import MiniGlobe from "./MiniGlobe.svelte";
import Ornament from "./Ornament.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import SourceList from "./SourceList.svelte";
import WatchList from "./WatchList.svelte";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  dossier: Dossier;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { dossier, onPeekEntity }: Props = $props();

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
let brokenImages = $state<Record<string, boolean>>({});
let contentsOpen = $state(false);
let modern = $state(false);
let copied = $state<"cite" | "share" | null>(null);

$effect(() => {
  dossier.slug;
  voiceIdx = 0;
  modern = false;
});

const tone = $derived(REGION_TONE[dossier.region]);
const placedThings = $derived(dossier.entities.flatMap((e) => (e.coords ? [{ name: e.name, coords: e.coords }] : [])));
const title = $derived(titleParts(dossier.title));
const drafted = $derived(Boolean(dossier.synthesisMeta));
/** Numbered plates: up to three real pictures, each shown once even when two records share it. */
const plates = $derived.by(() => {
  const seen = new Set<string>();
  return dossier.entities
    .filter((e) => {
      const url = e.media?.url;
      if (!url || brokenImages[e.id] || seen.has(url)) return false;
      seen.add(url);
      return true;
    })
    .slice(0, 3);
});
const globeHref = $derived(`/?dossier=${dossier.slug}&year=${dossier.focalYear}`);
const sup = (ids: readonly string[]) => citationNumbers(ids, dossier.sources);
/** A source as it reads in the margin: its title, without the repository prefix. */
const marginTitle = (n: number) => dossier.sources[n - 1]?.title ?? "";

const introSegments = $derived.by(() => {
  const linked = new Set<string>();
  return dossier.historianIntro.paragraphs.map((p) =>
    segmentTextWithDoors(p, dossier.peekDoors ?? [], linked),
  );
});

const facets = $derived(
  (Object.entries(dossier.facetBriefings ?? {}) as [DossierFacet, { headline: string; summary: string; citations: string[] }][])
    .filter(([, b]) => Boolean(b)),
);

const line = $derived.by(() => {
  const nodes = dossier.dynastyTree;
  if (nodes.length < 2) return null;
  const start = Math.min(...nodes.map((n) => n.startYear));
  const end = Math.max(...nodes.map((n) => n.endYear));
  const width = Math.max(1, end - start);
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round(start + (width * i) / 4));
  return {
    start,
    end,
    ticks,
    focal: dossier.focalYear >= start && dossier.focalYear <= end ? ((dossier.focalYear - start) / width) * 100 : null,
    rows: nodes.map((n) => ({
      node: n,
      spans: reignSpans(n).map(([a, b]) => ({
        left: ((a - start) / width) * 100,
        w: Math.max(0.8, ((b - a) / width) * 100),
      })),
    })),
  };
});

const voice = $derived(dossier.voices[voiceIdx] ?? dossier.voices[0]);
const voiceSource = $derived(voice ? dossier.sources.find((s) => s.id === voice.citationId) : undefined);
const related = $derived(
  dossier.relatedCards.flatMap((card) => {
    const view = bridgeView(card);
    return view ? [{ card, view, note: bridgeNote(card, dossier.focalYear) }] : [];
  }),
);

const toc = $derived(
  [
    { id: "briefing", label: "Historian's briefing", show: true },
    { id: "unfolded", label: "How it unfolded", show: Boolean(dossier.causalChain?.length) },
    { id: "lenses", label: `Through ${NUMBER_WORD[facets.length] ?? facets.length} lenses`, show: facets.length > 0 },
    { id: "currents", label: "Deeper currents", show: Boolean(dossier.deepInsights?.length) },
    { id: "myths", label: "Often said", show: Boolean(dossier.mythVsEvidence?.length) },
    { id: "connections", label: "Connected geographies", show: dossier.connections.length > 0 },
    { id: "line", label: line ? LINE_TITLE[dossier.lineageKind ?? "dynasty"] : "", show: line !== null },
    { id: "voices", label: "From the archive", show: dossier.voices.length > 0 },
    { id: "silences", label: "Who is left out", show: Boolean(dossier.archivalSilences) },
    { id: "table", label: "The archival table", show: Boolean(dossier.archivalTable) },
    { id: "sky", label: "Same sky", show: dossier.contemporaries.length > 0 },
    { id: "things", label: "People, events, objects", show: dossier.entities.length > 0 },
    { id: "perspectives", label: "In other languages", show: (dossier.multilingualPerspectives?.length ?? 0) > 0 },
    { id: "literature", label: "Primary works", show: true },
    { id: "sources", label: "Sources", show: true },
  ].filter((t) => t.show),
);

const numeral = (id: string) => roman(toc.findIndex((t) => t.id === id) + 1);

/** The section being read, so the contents list can mark it. */
let readingId = $state<string | null>(null);
let tracedArc = $state<string | null>(null);

/** Contemporaries drawn as lives on one shared axis, with the story's year running through them. */
const lives = $derived.by(() => {
  const people = dossier.contemporaries;
  if (people.length === 0) return null;
  const start = Math.min(...people.map((p) => p.birthYear), dossier.focalYear);
  const end = Math.max(...people.map((p) => p.deathYear), dossier.focalYear);
  const width = Math.max(1, end - start);
  return {
    ticks: Array.from({ length: 5 }, (_, i) => Math.round(start + (width * i) / 4)),
    focal: ((dossier.focalYear - start) / width) * 100,
    rows: people.map((p) => ({
      p,
      age: ageIn(dossier.focalYear, p.birthYear),
      left: ((p.birthYear - start) / width) * 100,
      w: Math.max(0.8, ((p.deathYear - p.birthYear) / width) * 100),
    })),
  };
});

$effect(() => {
  return observeSectionToc(
    toc.map((t) => t.id),
    (id) => (readingId = id),
  );
});

const counts = $derived(
  [
    [dossier.sources.length, dossier.sources.length === 1 ? "cited source" : "cited sources"],
    [dossier.voices.length, dossier.voices.length === 1 ? "primary voice" : "primary voices"],
    [dossier.connections.length, dossier.connections.length === 1 ? "connection" : "connections"],
  ].filter(([n]) => (n as number) > 0) as [number, string][],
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
  const text =
    kind === "cite" ? `"${dossier.title}." Palimpsest. ${url} (accessed ${new Date().toISOString().slice(0, 10)}).` : url;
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

{#snippet cites(ids: readonly string[], margin = false)}
  {@const nums = sup(ids)}
  {#if nums.length > 0}
    <sup class="cite">
      {#each nums as n, i (n)}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{i < nums.length - 1 ? "," : ""}{/each}
    </sup>
    {#if margin}
      <!-- On a wide screen the sources sit in the margin beside the passage they support. -->
      <span class="margin-note" aria-hidden="true">
        {#each nums as n (n)}<span class="mn"><span class="mn-n">{n}</span>{marginTitle(n)}</span>{/each}
      </span>
    {/if}
  {/if}
{/snippet}

<div class="dossier" style:--wash={tone.wash} style:--deep={tone.deep}>
<div class="hero-band">
<section class="hero">
  <div class="hero-text">
    <p class="kicker">
      <span class="region">{REGION_LABELS[dossier.region]}</span>
      <span class="era">{formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}</span>
    </p>
    <h1 class:long={title.place.length > 40}>{title.place}{#if title.theme}<span class="h1-theme">{title.theme}</span>{/if}</h1>
    <p class="hero-sub">{dossier.subtitle}</p>
    <div class="colophon">
    <p class="hero-counts">
      Built from {#each counts as [n, label], i (label)}<span class="n">{n}</span> {label}{i < counts.length - 2 ? ", " : i === counts.length - 2 ? " and " : "."}{/each}
    </p>
    <div class="hero-actions">
      <a href={globeHref} class="gz-action primary">
        <span class="gz-medal"><Icon name="globe" /></span>Open on the globe
      </a>
      {#if dossier.hostPolitySlug}
        <a href={polityHref(dossier.hostPolitySlug)} class="gz-action">
          <span class="gz-medal"><Icon name="peoples" /></span>Realm almanac
        </a>
      {/if}
      <button type="button" class="gz-action" onclick={() => copyText("cite")}>
        <span class="gz-medal"><Icon name="cite" /></span><span class="label">{copied === "cite" ? "Citation copied" : "Cite"}</span>
      </button>
      <button type="button" class="gz-action" onclick={() => copyText("share")}>
        <span class="gz-medal"><Icon name="share" /></span><span class="label">{copied === "share" ? "Link copied" : "Share"}</span>
      </button>
    </div>
    </div>
  </div>
  {#if dossier.connections.length > 0}
    <figure class="hero-globe">
      <MiniGlobe
        center={dossier.coords}
        fit
        arcs={dossier.connections}
        label={`Globe centred on ${dossier.title} with its ${dossier.connections.length} connections drawn as arcs`}
      />
      <figcaption>
        {dossier.connections.length} connections, {formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}
      </figcaption>
    </figure>
  {/if}
</section>

</div>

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

<div class="layout">
  <nav class="toc" aria-label="On this page">
    <div class="gz-label">On this page</div>
    <ol>
      {#each toc as t (t.id)}
        <li>
          <a href={`#${t.id}`} aria-current={readingId === t.id ? "location" : undefined}>
            <span class="toc-n">{numeral(t.id)}</span>{t.label}
          </a>
        </li>
      {/each}
    </ol>
  </nav>

  <article class="body">
    <section id="briefing">
      {#if plates.length > 0}
        <aside class="plates" aria-label="Plates">
          {#each plates as e, i (e.id)}
            {@const href = e.entitySlug ? `/entity/${e.entitySlug}` : null}
            <figure use:onBroken={() => (brokenImages = { ...brokenImages, [e.id]: true })}>
              {#if href}
                <a {href}><img decoding="async" {...responsiveImage(e.media?.url ?? "")} sizes="(max-width: 700px) 92vw, 320px" alt={e.media?.alt} loading="lazy" /></a>
              {:else}
                <img decoding="async" {...responsiveImage(e.media?.url ?? "")} sizes="(max-width: 700px) 92vw, 320px" alt={e.media?.alt} loading="lazy" />
              {/if}
              <figcaption>
                <span class="plate-n">Plate {roman(i + 1)}</span>
                <span class="plate-name">{e.name}</span>
                <span class="plate-credit">{e.dateLabel} · {e.media?.credit}, {e.media?.license}</span>
              </figcaption>
            </figure>
          {/each}
        </aside>
      {/if}
      <p class="sec-label"><span class="sec-n">{numeral("briefing")}</span>Historian's briefing</p>
      <div class="provenance">
        <ProvenanceSeal
          {drafted}
          sources={dossier.sources.length}
          href="#sources"
          model={dossier.synthesisMeta?.model}
          promptVersion={dossier.synthesisMeta?.promptVersion}
        />
        {#if drafted}<p class="quill-key">Every section marked <Icon name="quill" size={14} /> was drafted the same way.</p>{/if}
      </div>
      <h2 class="lede">{dossier.historianIntro.headline}</h2>
      <div class="reading">
        {#each introSegments as segs, i (i)}
          <p>
            <DoorText segments={segs} onPeek={onPeekEntity} />
            {#if i === introSegments.length - 1}{@render cites(dossier.historianIntro.citations, true)}{/if}
          </p>
        {/each}
      </div>
      <div class="watch">
        <h3 class="watch-title">What to watch for</h3>
        <WatchList notes={dossier.historianIntro.watchFor} />
      </div>
    </section>

    {#if dossier.causalChain?.length}
      <section id="unfolded" class="block">
        <h2><span class="sec-n">{numeral("unfolded")}</span>How it unfolded{@render quill()}</h2>
        <p class="gz-intro">
          {sentenceCase(NUMBER_WORD[dossier.causalChain.length] ?? String(dossier.causalChain.length))} steps, each read through a discipline.
        </p>
        <ol class="chain">
          {#each dossier.causalChain as step, i (step.step)}
            {@const beats = splitCausalBeats(step.detail)}
            <li>
              <div class="rail">
                <span class="step-num">{i + 1}</span>
                {#if i < dossier.causalChain.length - 1}<span class="rail-line"></span>{/if}
              </div>
              <div class="step-body">
                <div class="gz-label">{DISCIPLINE_LABEL[step.discipline]}</div>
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
      </section>
    {/if}

    {#if facets.length > 0}
      <section id="lenses" class="block">
        <h2><span class="sec-n">{numeral("lenses")}</span>Through {NUMBER_WORD[facets.length] ?? facets.length} lenses{@render quill()}</h2>
        <div class="facet-grid">
          {#each facets as [facet, brief] (facet)}
            <div>
              <div class="gz-label">{sentenceCase(FACET_LABELS[facet])}</div>
              <h3>{brief.headline}</h3>
              <p>{brief.summary}{@render cites(brief.citations)}</p>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if dossier.deepInsights?.length}
      <section id="currents" class="block">
        <h2><span class="sec-n">{numeral("currents")}</span>Deeper currents{@render quill()}</h2>
        <p class="gz-intro">What a specialist in each field would point to.</p>
        {#each dossier.deepInsights as ins, i (i)}
          <article class="insight">
            <div class="gz-label">{DISCIPLINE_LABEL[ins.discipline]}</div>
            <h3>{ins.headline}</h3>
            <p class="mechanism">{ins.mechanism}</p>
            <p class="insight-body">{ins.insight}{@render cites(ins.citations, true)}</p>
          </article>
        {/each}
      </section>
    {/if}

    {#if dossier.mythVsEvidence?.length}
      <section id="myths" class="block">
        <h2><span class="sec-n">{numeral("myths")}</span>What is often said, and what the record shows{@render quill()}</h2>
        {#each dossier.mythVsEvidence as m, i (i)}
          <div class="myth">
            <div>
              <div class="gz-label">Often said</div>
              <p class="myth-claim">{m.myth}</p>
            </div>
            <div>
              <div class="gz-label shows">The sources show</div>
              <p class="myth-evidence">{m.evidence}{@render cites(m.citations)}</p>
            </div>
          </div>
        {/each}
      </section>
    {/if}

    {#if dossier.connections.length > 0}
      <section id="connections" class="block">
        <h2><span class="sec-n">{numeral("connections")}</span>Connected geographies{@render quill()}</h2>
        <p class="gz-intro">
          No pure people. {sentenceCase(NUMBER_WORD[dossier.connections.length] ?? String(dossier.connections.length))}
          {dossier.connections.length === 1 ? "thread ties" : "threads tie"} this place to the rest of the world.
        </p>
        <div class="conn-layout">
        <ul class="conn-list">
          {#each dossier.connections as arc (arc.id)}
            <li
              onmouseenter={() => (tracedArc = arc.id)}
              onmouseleave={() => (tracedArc = null)}
              onfocusin={() => (tracedArc = arc.id)}
              onfocusout={() => (tracedArc = null)}
              class:traced={tracedArc === arc.id}
            >
              <div class="conn-when">
                <span class="conn-date">{formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}</span>
                <span class="conn-kind">{ARC_KIND_LABEL[arc.kind]}</span>
              </div>
              <div class="conn-what">
                <span class="conn-label">{arc.label}</span>
                <span class="conn-route">
                  <span>{arc.from.name}</span>
                  <span class="conn-sea" class:dashed={ARC_KIND_META[arc.kind].dashed} aria-hidden="true"></span>
                  <span>{arc.to.name}</span>
                </span>
                <span class="conn-summary">{arc.summary}{@render cites(arc.citations)}</span>
              </div>
            </li>
          {/each}
        </ul>
        <figure class="conn-map">
          <MiniGlobe
            center={dossier.coords}
            fit
            arcs={dossier.connections}
            highlight={tracedArc}
            label={`The ${dossier.connections.length} connections of ${dossier.title}, drawn on a globe`}
          />
          <figcaption>{formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}</figcaption>
        </figure>
        </div>
        <a href={globeHref} class="text-link more">See them on the globe →</a>
      </section>
    {/if}

    {#if line}
      <section id="line" class="block">
        <h2><span class="sec-n">{numeral("line")}</span>{LINE_TITLE[dossier.lineageKind ?? "dynasty"]}, {formatYearSpan(line.start, line.end)}</h2>
        <p class="gz-intro">Reigns drawn to scale.</p>
        <div class="reigns">
          {#each line.rows as row (row.node.id)}
            <div class="reign">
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
              <span class="reign-label tabular">{row.node.reignLabel}</span>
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
              {#if line.focal !== null}
                <span class="focal-year" style:left={`${line.focal}%`}>{formatYear(dossier.focalYear)}</span>
              {/if}
            </div>
            <span></span>
          </div>
        </div>
      </section>
    {/if}

    {#if voice}
      <section id="voices" class="block">
        <h2><span class="sec-n">{numeral("voices")}</span>From the archive</h2>
        <figure class="letter">
          <div class="letter-head">
            <span>{ARCHIVE_LABEL[voice.archive]}{voiceSource ? ` · ${voiceSource.title.replace(/^[^—]*—\s*/, "")}` : ""}</span>
          </div>
          {#if voice.destination?.coords && voice.origin.coords}
            <!-- Where the letter was written and where it was sent, drawn beside it. -->
            <div class="letter-route">
              <MiniGlobe
                center={voice.origin.coords}
                route={[
                  { name: voice.origin.name, coords: voice.origin.coords },
                  { name: voice.destination.name, coords: voice.destination.coords },
                ]}
                fit
                label={`From ${voice.origin.name} to ${voice.destination.name}`}
              />
            </div>
          {/if}
          <div class="dateline">{voice.dateline}</div>
          <blockquote>“{modern && voice.modernizedExcerpt ? voice.modernizedExcerpt : voice.excerpt}”</blockquote>
          <p class="letter-context">{voice.editorialContext}</p>
          <figcaption>
            <span class="parties">
              {voice.author}{voice.recipient ? ` → ${voice.recipient}` : ""}{voice.destination ? "" : ` · ${voice.origin.name}`}
            </span>
            <span class="letter-links">
              {#if voice.modernizedExcerpt}
                <button type="button" class="text-link" onclick={() => (modern = !modern)}>
                  {modern ? "Original spelling" : "Modern spelling"}
                </button>
              {/if}
              {#if voiceSource?.url}
                <a href={voiceSource.url} target="_blank" rel="noopener noreferrer" class="text-link">Read the source</a>
              {/if}
              {#if voice.destination}
                <a href={globeHref} class="text-link">Trace on the globe</a>
              {/if}
            </span>
          </figcaption>
        </figure>
        {#if dossier.voices.length > 1}
          <div class="other-voices">
            {#each dossier.voices as v, i (v.id)}
              {#if i !== voiceIdx}
                <button type="button" class="voice-card" onclick={() => (voiceIdx = i)}>
                  <span class="gz-meta">{v.dateline}</span>
                  <span class="voice-title">{v.title}</span>
                </button>
              {/if}
            {/each}
          </div>
        {/if}
      </section>
    {/if}

    {#if dossier.archivalSilences}
      <section id="silences" class="block">
        <h2><span class="sec-n">{numeral("silences")}</span>Who the record leaves out{@render quill()}</h2>
        <p class="silence">{dossier.archivalSilences}</p>
      </section>
    {/if}

    {#if dossier.archivalTable}
      {@const table = dossier.archivalTable}
      {@const tableSource = dossier.sources.find((s) => s.id === table.citationId)}
      <section id="table" class="block">
        <h2><span class="sec-n">{numeral("table")}</span>{table.title}</h2>
        <ArchivalTableView {table} sourceTitle={tableSource?.title} {cites} />
      </section>
    {/if}

    {#if dossier.contemporaries.length > 0}
      <section id="sky" class="block">
        <h2><span class="sec-n">{numeral("sky")}</span>Same sky, {formatYear(dossier.focalYear)}</h2>
        <p class="gz-intro">Who else was alive that year, and how old they were.</p>
        {#if lives}
          <div class="reigns lives">
            {#each lives.rows as row (row.p.id)}
              <div class="reign">
                {#snippet who()}
                  <span class="name"><span class="age">{row.age >= 0 ? row.age : "–"}</span>{row.p.name}</span>
                  <span class="role">{row.p.role} · {row.p.place}</span>
                {/snippet}
                {#if row.p.entitySlug}
                  {@const slug = row.p.entitySlug}
                  <a href={`/entity/${slug}`} class="reign-name" onclick={(ev) => peek(ev, slug)}>{@render who()}</a>
                {:else}
                  <span class="reign-name">{@render who()}</span>
                {/if}
                <div class="reign-track">
                  <span class="bar" style:left={`${row.left}%`} style:width={`${row.w}%`}></span>
                  <span class="focal" style:left={`${lives.focal}%`}></span>
                </div>
                <span class="reign-label">{formatYearSpan(row.p.birthYear, row.p.deathYear)}</span>
              </div>
            {/each}
            <div class="reign axis-row" aria-hidden="true">
              <span></span>
              <div class="reign-axis">
                {#each lives.ticks as t, i (t)}
                  {@const at = (i / (lives.ticks.length - 1)) * 100}
                  {#if Math.abs(at - lives.focal) > 11}
                    <span style:left={`${at}%`}>{t < 0 ? `${-t} BCE` : t}</span>
                  {/if}
                {/each}
                <span class="focal-year" style:left={`${lives.focal}%`}>{formatYear(dossier.focalYear)}</span>
              </div>
              <span></span>
            </div>
          </div>
        {/if}
      </section>
    {/if}

    {#if dossier.entities.length > 0}
      <section id="things" class="block">
        <h2><span class="sec-n">{numeral("things")}</span>People, events, objects</h2>
        {#if placedThings.length > 1}
          <figure class="things-globe">
            <MiniGlobe center={dossier.coords} pins={placedThings} fit label={`Where the people, events and objects of ${title.place} are`} />
          </figure>
        {/if}
        <div class="things">
          {#each dossier.entities as e (e.id)}
            {@const href = e.entitySlug ? `/entity/${e.entitySlug}` : e.linkedDossierSlug ? `/dossier/${e.linkedDossierSlug}` : null}
            {#snippet thing()}
              {#if e.media}
                <img decoding="async" {...responsiveImage(e.media.url)} sizes="(max-width: 700px) 92vw, 320px" alt={e.media.alt} loading="lazy" class="thing-img" />
              {:else}
                <span class="thing-img gz-frame" aria-hidden="true"></span>
              {/if}
              <span class="thing-kind">{KIND_LABEL[e.kind]} · {e.dateLabel}</span>
              <span class="thing-name">{e.name}</span>
              {#if e.media}<span class="thing-credit">{e.media.credit} · {e.media.license}</span>{/if}
            {/snippet}
            {#if href}
              <a {href} class="thing">{@render thing()}</a>
            {:else}
              <div class="thing">{@render thing()}</div>
            {/if}
          {/each}
        </div>
      </section>
    {/if}

    {#if dossier.multilingualPerspectives && dossier.multilingualPerspectives.length > 0}
      <section id="perspectives" class="block">
        <h2><span class="sec-n">{numeral("perspectives")}</span>In other languages{@render quill()}</h2>
        <p class="gz-intro">How this moment is named and remembered across languages.</p>
        <div class="persp-grid">
          {#each dossier.multilingualPerspectives as p (`persp-${p.lang}`)}
            <article class="persp-card" dir="auto">
              <div class="persp-meta">
                <span class="gz-label">{p.langLabel}</span>
                {#if p.url}
                  <a href={p.url} target="_blank" rel="noopener noreferrer" class="gz-quiet-link gz-meta">
                    {p.langLabel} Wikipedia
                  </a>
                {/if}
              </div>
              <h3 class="persp-title" lang={p.lang}>{p.nativeTitle}</h3>
              {#if p.englishContrast}
                <p class="persp-contrast">{p.englishContrast}</p>
              {/if}
              <p class="persp-summary" lang={p.lang}>
                {p.summary}{@render cites([p.citationId])}
              </p>
            </article>
          {/each}
        </div>
      </section>
    {/if}

    {#if dossier.historiographicalNote}
      <section class="block note">
        <h2>A note on the sources{@render quill()}</h2>
        <p>{dossier.historiographicalNote}</p>
      </section>
    {/if}

    <section id="literature" class="block">
      <h2><span class="sec-n">{numeral("literature")}</span>Primary works &amp; reading</h2>
      {#if dossier.fromTheSource && dossier.fromTheSource.length > 0}
        <FromTheSourceShelf
          notes={dossier.fromTheSource}
          focalYear={dossier.focalYear}
          sources={dossier.sources}
          sourcesHref="#sources"
        />
      {/if}
      <LiteratureShelf
        dossierSlug={dossier.slug}
        region={dossier.region}
        from={dossier.yearSpan[0]}
        to={dossier.yearSpan[1]}
        quotes={dossier.furtherReadingQuotes}
        limit={6}
      />
    </section>

    <RabbitHoleStrip wikiLinks={dossier.wikiLinks} backlinks={dossier.backlinks} {onPeekEntity} />
    <div class="sources-ornament"><Ornament /></div>
    <section id="sources" class="block">
      <h2><span class="sec-n">{numeral("sources")}</span>Sources</h2>
      <SourceList sources={dossier.sources} />
    </section>
  </article>
</div>

{#if related.length > 0}
  <section class="keep-going">
    <div class="keep-inner">
      <h2>Keep going</h2>
      <div class="keep-grid">
        {#each related as r (r.card.slug)}
          <a href={`/dossier/${r.card.slug}`} class="keep-card">
            <span class="gz-label keep-tag" style:color={REGION_TONE[r.card.region].deep}>{r.view.tag}</span>
            <span class="keep-title">{r.card.title}</span>
            <span class="gz-meta">{r.card.eraLabel}</span>
            {#if r.note}<span class="keep-note">{r.note}</span>{/if}
          </a>
        {/each}
      </div>
    </div>
  </section>
{/if}
</div>

<style>
  .hero-band {
    background: var(--paper);
  }
  .hero {
    max-width: 1240px;
    margin: 0 auto;
    padding: 64px 32px 0;
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 40px;
    align-items: end;
  }
  .hero-text {
    padding-bottom: 64px;
  }
  /* One line: where, in the region's tone, then when, in italic numerals. */
  .kicker {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 16px;
    margin: 0;
  }
  .region {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--deep);
  }
  .era {
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    font-variant-numeric: oldstyle-nums;
    color: var(--ink-2);
  }
  h1 {
    margin: 22px 0 22px;
    font-size: clamp(40px, 5.6vw, 88px);
    font-weight: 380;
    line-height: 0.98;
    letter-spacing: -0.034em;
  }
  .hero-sub {
    margin: 0 0 40px;
    max-width: 32em;
    font-family: var(--serif);
    font-style: italic;
    font-size: 25px;
    font-weight: 380;
    line-height: 1.35;
    color: var(--ink-2);
  }
  .colophon {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 32px;
    padding: 14px 0;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--line);
  }
  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 26px;
  }
  .hero-counts {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .hero-counts .n {
    font-style: normal;
    font-weight: 400;
    color: var(--ink);
    font-variant-numeric: oldstyle-nums;
  }
  .hero-globe {
    position: relative;
    margin: 0 0 24px;
    width: 100%;
    max-width: 580px;
    justify-self: end;
    z-index: 1;
  }
  .hero-globe figcaption {
    position: absolute;
    top: 12px;
    right: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .contents-m {
    display: none;
  }
  /* The title proper is the place; the rest of the title is its second line, set smaller. */
  /* A long title at the full display size ran to four or five lines (five at 80px for the 1857
     dossier); long ones step down so the reader takes the title in at a glance. */
  h1.long {
    font-size: clamp(32px, 4.2vw, 60px);
    line-height: 1.04;
  }
  .h1-theme {
    display: block;
    margin-top: 0.28em;
    font-size: 0.4em;
    font-weight: 380;
    line-height: 1.18;
    letter-spacing: -0.012em;
    color: var(--ink-2);
    text-wrap: balance;
  }
  .layout {
    max-width: 1240px;
    margin: 0 auto;
    padding: 24px 32px 80px;
    display: flex;
    align-items: flex-start;
    gap: 64px;
    border-top: 1px solid var(--line);
  }
  .toc {
    flex: 0 0 180px;
    position: sticky;
    top: 24px;
    padding-top: 24px;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    line-height: 1.4;
  }
  .toc ol {
    list-style: none;
    margin: 16px 0 0;
    padding: 0;
    border-left: 1px solid var(--line-strong);
  }
  .toc a {
    position: relative;
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: baseline;
    padding: 5px 0 5px 0;
    color: var(--ink-2);
    transition: color 180ms ease;
  }
  .toc a::before {
    content: "";
    position: absolute;
    left: -1px;
    top: 7px;
    bottom: 7px;
    width: 2px;
    background: var(--rubric);
    transform: scaleY(0);
    transition: transform 220ms ease;
  }
  .toc a:hover {
    color: var(--ink);
  }
  .toc a[aria-current="location"] {
    color: var(--ink);
    font-style: italic;
  }
  .toc a[aria-current="location"]::before {
    transform: scaleY(1);
  }
  .toc-n {
    justify-self: center;
    font-size: 13px;
    font-style: normal;
    letter-spacing: 0.04em;
    color: var(--rubric);
  }
  .body {
    flex: 999 1 560px;
    min-width: 0;
    max-width: 640px;
    padding-top: 24px;
  }
  section[id] {
    scroll-margin-top: 24px;
  }
  .block {
    margin-top: 72px;
  }
  .sources-ornament {
    margin-top: 88px;
  }
  .sources-ornament + .block {
    margin-top: 36px;
  }
  /* Section numerals hang in the gutter, as in a printed book, instead of a rule and label above. */
  .block h2,
  .sec-label {
    position: relative;
  }
  .sec-n {
    position: absolute;
    right: calc(100% + 18px);
    top: 0.62em;
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 400;
    font-style: normal;
    letter-spacing: 0.04em;
    line-height: 1;
    color: var(--rubric);
  }
  .sec-label .sec-n {
    top: 0.05em;
  }
  .sec-label {
    margin: 0 0 18px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .quill {
    display: inline-flex;
    margin-left: 12px;
    vertical-align: 0.1em;
    color: var(--muted);
  }
  .quill-key {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 8px 0 0 36px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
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
  .plates figure {
    margin: 0 0 28px;
  }
  .plates img {
    display: block;
    width: 100%;
    height: auto;
    background: var(--field);
  }
  .plates a:hover img {
    opacity: 0.92;
  }
  .plates figcaption {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-top: 10px;
  }
  .plate-n {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--rubric);
  }
  .plate-name {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    line-height: 1.35;
  }
  .plate-credit,
  .mn {
    font-size: 13px;
    font-weight: 500;
    line-height: 1.45;
    color: var(--muted);
  }
  .margin-note {
    display: none;
  }
  /* A wide screen opens a margin to the right of the text: plates and source notes live there. */
  @media (min-width: 1200px) {
    .layout {
      padding-right: calc(32px + 296px);
    }
    .plates,
    .margin-note {
      float: right;
      clear: right;
      width: 240px;
      margin-right: -296px;
    }
    .margin-note {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 6px;
      margin-bottom: 12px;
      font-family: var(--sans);
      font-style: normal;
      text-align: left;
    }
    .mn {
      display: block;
      padding-left: 22px;
      text-indent: -22px;
      font-family: var(--sans);
    }
    .mn-n {
      display: inline-block;
      width: 22px;
      text-indent: 0;
      font-weight: 600;
      color: var(--rubric);
    }
  }
  @media (max-width: 1199px) {
    .plates {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
      gap: 16px;
      margin-bottom: 36px;
    }
    .plates figure {
      margin: 0;
    }
  }
  /* A phone leads with the first plate; the others sit beside each other beneath it. */
  @media (max-width: 600px) {
    .plates {
      grid-template-columns: 1fr 1fr;
    }
    .plates figure:first-child {
      grid-column: 1 / -1;
    }
    .plates figure:not(:first-child) img {
      aspect-ratio: 1;
      object-fit: cover;
    }
  }
  .block h2 {
    margin: 0 0 10px;
    font-size: 36px;
    font-weight: 380;
    line-height: 1.12;
    letter-spacing: -0.024em;
  }
  .provenance {
    margin: 0 0 28px;
  }
  .lede {
    margin: 0 0 32px;
    font-size: 36px;
    font-weight: 380;
    line-height: 1.2;
    letter-spacing: -0.016em;
  }
  .reading p:first-child::first-letter {
    float: left;
    margin: 0.07em 0.1em 0 0;
    font-size: 5em;
    line-height: 0.78;
    font-weight: 400;
    color: var(--rubric);
  }
  .reading p {
    margin: 0 0 1.1em;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.68;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
    hanging-punctuation: first;
    text-wrap: pretty;
  }
  .cite {
    margin-left: 2px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    line-height: 0;
  }
  .cite a {
    color: var(--rubric);
  }
  .watch-title {
    margin: 40px 0 16px;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--ink);
  }
  .chain {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .chain li {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr);
    gap: 0 10px;
  }
  .rail {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .step-num {
    font-family: var(--serif);
    font-size: 36px;
    font-weight: 330;
    line-height: 0.9;
    color: var(--rubric);
    font-variant-numeric: lining-nums;
  }
  .rail-line {
    flex: 1;
    width: 1px;
    margin-top: 10px;
    background: var(--line-strong);
  }
  .step-body {
    padding-bottom: 36px;
  }
  .step-body h3 {
    margin: 6px 0 16px;
    font-size: 24px;
    font-weight: 380;
    line-height: 1.3;
  }
  .beats {
    font-family: var(--serif);
    margin: 0;
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr);
    gap: 10px 16px;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.6;
  }
  .beats dt {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    color: var(--muted);
  }
  .beats dd {
    margin: 0;
    color: var(--reading);
  }
  .step-detail {
    font-family: var(--serif);
    margin: 0;
    font-size: 17px;
    font-weight: 400;
    line-height: 1.65;
    color: var(--reading);
  }
  .facet-grid {
    margin-top: 22px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 28px 32px;
  }
  .facet-grid h3 {
    margin: 10px 0 8px;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.35;
  }
  .facet-grid p {
    font-family: var(--serif);
    margin: 0;
    font-size: 17px;
    font-weight: 400;
    line-height: 1.65;
    color: var(--ink-2);
  }
  .insight {
    padding: 28px 0 30px;
    border-bottom: 1px solid var(--line);
  }
  .insight h3 {
    margin: 8px 0 10px;
    font-size: 24px;
    font-weight: 380;
    line-height: 1.3;
  }
  .mechanism {
    margin: 0 0 14px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--ink-2);
  }
  /* Body text of the deep dive: as large as the rest of the reading (it was 15px, and ran to ~90
     characters a line on a desktop). Wider screens set it larger rather than narrower, because
     its source notes hang in the margin beside it. */
  .insight-body {
    font-family: var(--serif);
    margin: 0;
    font-size: 17.5px;
    font-weight: 400;
    line-height: 1.7;
    color: var(--reading);
  }
  @media (min-width: 900px) {
    .insight-body {
      font-size: 19px;
    }
  }
  .myth {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 12px 40px;
    padding: 24px 0 26px;
    border-top: 1px solid var(--line);
  }
  .myth .gz-label {
    margin-bottom: 8px;
  }
  .myth .gz-label {
    color: var(--rubric);
  }
  .gz-label.shows {
    color: var(--ink);
  }
  .myth-claim {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .myth-evidence {
    font-family: var(--serif);
    margin: 0;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.7;
    color: var(--reading);
  }
  .conn-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .conn-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 0 36px;
    align-items: start;
  }
  .conn-map {
    position: sticky;
    top: 32px;
    margin: 0;
    padding-top: 18px;
  }
  .conn-map figcaption {
    margin-top: 8px;
    text-align: center;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
  }
  .conn-list li {
    display: grid;
    grid-template-columns: 1fr;
    gap: 4px;
    padding: 22px 0;
    border-top: 1px solid var(--line);
  }
  .conn-list li.traced .conn-label {
    color: var(--rubric);
  }

  .conn-list li:first-child {
    border-top-color: var(--ink);
  }
  .conn-when {
    display: flex;
    align-items: baseline;
    gap: 14px;
  }
  .conn-date {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.1;
    letter-spacing: -0.01em;
    color: var(--ink);
    font-variant-numeric: oldstyle-nums;
  }
  .conn-kind {
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .conn-what {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .conn-label {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.3;
    letter-spacing: -0.008em;
  }
  .conn-route {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px 10px;
    margin: 8px 0 10px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .conn-sea {
    position: relative;
    width: 56px;
    height: 10px;
  }
  .conn-sea::before {
    content: "";
    position: absolute;
    left: 5px;
    right: 7px;
    top: 50%;
    border-top: 1px solid var(--ink-2);
  }
  .conn-sea.dashed::before {
    border-top-style: dashed;
  }
  .conn-sea::after {
    content: "";
    position: absolute;
    right: 1px;
    top: 1px;
    width: 7px;
    height: 7px;
    background: var(--rubric);
    transform: rotate(45deg);
  }
  .conn-summary {
    font-family: var(--serif);
    max-width: 40em;
    font-size: 17px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .more {
    margin-top: 6px;
  }
  .reigns {
    display: grid;
    gap: 0;
    margin-top: 8px;
    border-top: 1px solid var(--ink);
  }
  .reign {
    display: grid;
    grid-template-columns: 210px minmax(0, 1fr) 150px;
    gap: 18px;
    align-items: center;
    min-height: 58px;
    border-bottom: 1px solid var(--line);
  }
  .reign-name {
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }
  .reign-name .name {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.25;
  }
  a.reign-name:hover .name {
    color: var(--rubric);
  }
  .lives .age {
    display: inline-block;
    min-width: 1.9em;
    margin-right: 8px;
    font-size: 24px;
    font-weight: 330;
    color: var(--rubric);
    font-variant-numeric: lining-nums tabular-nums;
  }
  .lives .reign {
    grid-template-columns: 240px minmax(0, 1fr) 140px;
  }
  .reign-name .role {
    font-family: var(--serif);
    font-style: italic;
    font-size: 14px;
    font-weight: 400;
    color: var(--muted);
  }
  .reign-track {
    position: relative;
    align-self: stretch;
  }
  .reign-track .bar {
    position: absolute;
    top: calc(50% - 2.5px);
    height: 5px;
    background: var(--ink);
  }
  .reign-track .bar.consort {
    background: var(--lens-voices);
  }
  .reign:hover .reign-track .bar {
    background: var(--rubric);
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
    font-size: 15px;
    font-weight: 400;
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
    font-size: 14px;
    font-weight: 400;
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
    top: 6px;
    padding: 0 4px;
    font-style: normal;
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    color: var(--rubric);
    background: var(--paper);
  }
  .letter blockquote::before {
    content: "“";
    position: absolute;
    left: -0.62em;
    top: -0.1em;
    font-size: 2.6em;
    font-style: normal;
    font-weight: 300;
    line-height: 1;
    color: var(--rubric);
  }
  .letter {
    margin: 0;
    padding: 28px 0 0;
    border-top: 2px solid var(--ink);
  }
  .letter-head {
    font-size: 13px;
    color: var(--muted);
  }
  .dateline {
    margin: 20px 0 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    color: var(--ink-2);
  }
  .letter blockquote {
    position: relative;
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 25px;
    font-weight: 380;
    line-height: 1.45;
    letter-spacing: -0.008em;
    text-wrap: pretty;
  }
  .letter-context {
    font-family: var(--serif);
    margin: 16px 0 0;
    font-size: 14px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .letter figcaption {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px 16px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .parties {
    max-width: 30em;
    font-size: 14px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .letter-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0 18px;
  }
  .other-voices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 14px;
    margin-top: 14px;
  }
  .voice-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    text-align: left;
    padding: 16px 0;
    border-top: 1px solid var(--line);
    background: none;
    border-left: 0;
    border-right: 0;
    border-bottom: 0;
  }
  .voice-card:hover {
    border-color: var(--line-strong);
  }
  .voice-title {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.4;
  }
  .silence {
    margin: 0;
    max-width: 34em;
    padding-left: 26px;
    border-left: 2px solid var(--rubric);
    font-family: var(--serif);
    font-style: italic;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.6;
  }
  .things {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
    gap: 22px 18px;
  }
  .thing {
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }
  .thing-img {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    background: var(--field);
  }
  .thing-kind {
    margin-top: 10px;
    font-size: 13px;
    color: var(--muted);
  }
  .thing-name {
    margin-top: 4px;
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 400;
    line-height: 1.35;
  }
  a.thing:hover .thing-name {
    color: var(--rubric);
  }
  .thing-credit {
    margin-top: 4px;
    font-size: 13px;
    color: var(--muted);
  }
  .persp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 26px;
  }
  .persp-card {
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .persp-meta {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .persp-title {
    margin: 8px 0 6px;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
  }
  .persp-contrast {
    margin: 0 0 8px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .persp-summary {
    margin: 0;
    font-family: var(--serif);
    font-size: 15px;
    line-height: 1.6;
    color: var(--reading);
  }
  .note {
    padding-top: 30px;
    border-top: 1px solid var(--line);
  }
  .note p {
    font-family: var(--serif);
    margin: 12px 0 0;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.75;
    color: var(--reading);
  }
  .keep-going {
    border-top: 1px solid var(--line);
  }
  .keep-inner {
    max-width: 1240px;
    margin: 0 auto;
    padding: 56px 32px 64px;
  }
  .keep-inner h2 {
    margin: 0 0 24px;
    font-size: 36px;
    font-weight: 380;
  }
  .keep-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
  .keep-card {
    display: flex;
    flex-direction: column;
    color: var(--ink);
    padding: 18px 0 0;
    border-top: 1px solid var(--line-strong);
  }
  .keep-card:hover {
    border-color: var(--line-strong);
    color: var(--ink);
  }
  .keep-title {
    margin: 10px 0 6px;
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
    line-height: 1.3;
    transition: color 180ms ease;
  }
  .keep-card:hover .keep-title {
    color: var(--rubric);
  }
  .keep-note {
    font-family: var(--serif);
    margin-top: 10px;
    font-size: 14px;
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink-2);
  }
  @media (max-width: 900px) {
    .hero-actions {
      gap: 4px 20px;
    }
    .hero-globe figcaption {
      position: static;
      margin-top: 4px;
      text-align: center;
    }
    .hero {
      grid-template-columns: minmax(0, 1fr);
      padding: 20px 20px 0;
      gap: 0;
    }
    .hero-text {
      padding-bottom: 8px;
    }
    h1 {
      font-size: 36px;
    font-weight: 380;
      line-height: 1.04;
      margin: 14px 0 14px;
    }
    .hero-sub {
      font-size: 20px;
    font-weight: 400;
      margin-bottom: 26px;
    }
    .conn-layout {
      grid-template-columns: 1fr;
    }
    .conn-map {
      position: static;
      order: -1;
      max-width: 300px;
      margin: 0 auto 8px;
    }
    /* The opening globe pushed the story a screen down; the same arcs are drawn again, larger,
       in the Connections section. */
    .hero-globe {
      display: none;
    }
    /* On a phone the contents fold to one line; opened, they are a plain numbered list. */
    .contents-m {
      display: block;
      margin: 0 20px;
      border-bottom: 1px solid var(--line);
    }
    .contents-m summary {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      padding: 14px 0;
      cursor: pointer;
      list-style: none;
      font-family: var(--serif);
      font-size: 17px;
      color: var(--ink);
    }
    .contents-m summary::-webkit-details-marker {
      display: none;
    }
    .contents-m summary::after {
      content: "+";
      margin-left: 12px;
      font-size: 20px;
      line-height: 1;
      color: var(--muted);
    }
    .contents-m[open] summary::after {
      content: "−";
    }
    .contents-count {
      margin-left: auto;
      font-style: italic;
      font-size: 15px;
      color: var(--muted);
    }
    .contents-m ol {
      list-style: none;
      margin: 0;
      padding: 0 0 12px;
      columns: 2;
      column-gap: 20px;
    }
    /* The plates follow the briefing's text on a phone, so reading starts at once. */
    #briefing {
      display: flex;
      flex-direction: column;
    }
    #briefing .plates {
      order: 1;
      margin: 36px 0 0;
    }
    #briefing .watch {
      order: 2;
    }
    .contents-m a {
      display: grid;
      grid-template-columns: 30px minmax(0, 1fr);
      padding: 6px 0;
      break-inside: avoid;
      font-family: var(--serif);
      font-size: 15px;
      line-height: 1.3;
      color: var(--ink-2);
    }
    .contents-m .toc-n {
      justify-self: start;
    }
    .sec-n {
      position: static;
      margin-right: 12px;
      vertical-align: 0.35em;
    }
    .quill-key {
      margin-left: 0;
    }
    .toc {
      display: none;
    }
    .layout {
      padding: 0 20px 56px;
      border-top: 0;
    }
    section[id] {
      scroll-margin-top: 64px;
    }
    .block {
      margin-top: 52px;
    }
    .block h2 {
      font-size: 28px;
    font-weight: 380;
    }
    .lede {
      font-size: 24px;
    font-weight: 380;
      line-height: 1.28;
    }
    .reading p {
      font-size: 17px;
    font-weight: 400;
    }
    .beats {
      grid-template-columns: 1fr;
      gap: 2px;
    }
    .beats dd {
      margin-bottom: 8px;
    }
    /* ".lives .reign" outranks a bare ".reign", so it is named here too, or the lifespans keep
       their three desktop columns and push the page wider than a phone. */
    .reign,
    .lives .reign {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "name label"
        "track track";
      gap: 6px 12px;
      padding: 8px 0;
    }
    .reign-name {
      grid-area: name;
    }
    .reign-label {
      grid-area: label;
    }
    .reign-track {
      grid-area: track;
    }
    .axis-row {
      grid-template-areas: "track track";
    }
    .axis-row > span {
      display: none;
    }
    .reign-axis {
      grid-area: track;
    }
    .letter blockquote {
      font-size: 20px;
    font-weight: 400;
    }
    .silence {
      font-size: 20px;
    font-weight: 400;
      padding-left: 18px;
    }
    .keep-inner {
      padding: 40px 20px 48px;
    }
  }
  .things-globe {
    max-width: 360px;
    margin: 0 0 32px;
  }
  .letter-route {
    float: right;
    width: 200px;
    margin: 0 0 16px 28px;
  }
  @media (max-width: 600px) {
    .letter-route {
      float: none;
      width: 220px;
      margin: 0 0 16px;
    }
  }
</style>
