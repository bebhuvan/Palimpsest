<script lang="ts">
import {
  type Dossier,
  type DossierFacet,
  FACET_LABELS,
  formatYear,
  formatYearSpan,
  type MapLens,
  REGION_LABELS,
  segmentTextWithDoors,
} from "@atlas/schema";
import {
  ageIn,
  bridgeNote,
  citationNumbers,
  dossierKindLabel,
  reignSpans,
  sentenceCase,
  splitCausalBeats,
} from "#lib/dossier-view.ts";
import { ARC_KIND_LABEL, bridgeView, DISCIPLINE_LABEL, LENS_COLOR } from "#lib/glaze.ts";
import MiniGlobe from "./MiniGlobe.svelte";

interface Props {
  dossier: Dossier;
  onPeekEntity?: ((slug: string) => void) | undefined;
}

const { dossier, onPeekEntity }: Props = $props();

const FACET_LENS: Record<DossierFacet, MapLens> = {
  rulers: "peoples",
  "daily-life": "routes",
  exchange: "routes",
  beliefs: "beliefs",
  conflict: "shocks",
  earth: "shocks",
  craft: "craft",
  voices: "voices",
};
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
let modern = $state(false);
let copied = $state<"cite" | "share" | null>(null);

$effect(() => {
  dossier.slug;
  voiceIdx = 0;
  modern = false;
});

const globeHref = $derived(`/?dossier=${dossier.slug}&year=${dossier.focalYear}`);
const sup = (ids: readonly string[]) => citationNumbers(ids, dossier.sources);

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
    { id: "sources", label: "Sources", show: true },
  ].filter((t) => t.show),
);

const counts = $derived(
  [
    [dossier.sources.length, "cited sources"],
    [dossier.voices.length, "primary voices"],
    [dossier.connections.length, "connections"],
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
    kind === "cite" ? `"${dossier.title}." Atlas of When. ${url} (accessed ${new Date().toISOString().slice(0, 10)}).` : url;
  await navigator.clipboard.writeText(text);
  copied = kind;
  setTimeout(() => (copied = null), 1800);
}
</script>

{#snippet cites(ids: readonly string[])}
  {@const nums = sup(ids)}
  {#if nums.length > 0}
    <sup class="cite">
      {#each nums as n, i (n)}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{i < nums.length - 1 ? "," : ""}{/each}
    </sup>
  {/if}
{/snippet}

<section class="hero">
  <div>
    <div class="hero-meta">
      <span class="kind">{dossierKindLabel(dossier)}</span>
      <span>{dossier.eraLabel}</span>
      <span>{REGION_LABELS[dossier.region]}</span>
    </div>
    <h1>{dossier.title}</h1>
    <p class="hero-sub">{dossier.subtitle}</p>
    <div class="hero-actions">
      <a href={globeHref} class="gz-btn primary">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="#FFFFFF" stroke-width="1.3"></circle><path d="M1.5 8h13M8 1.5c-2 2-3 4.2-3 6.5s1 4.5 3 6.5" fill="none" stroke="#FFFFFF" stroke-width="1.1"></path></svg>
        Open on the globe
      </a>
      <button type="button" class="text-link" onclick={() => copyText("cite")}>{copied === "cite" ? "Citation copied" : "Cite"}</button>
      <button type="button" class="text-link" onclick={() => copyText("share")}>{copied === "share" ? "Link copied" : "Share"}</button>
    </div>
    <p class="hero-counts">
      {#each counts as [n, label], i (label)}
        <span><strong>{n}</strong> {label}</span>{i < counts.length - 1 ? " · " : ""}
      {/each}
    </p>
  </div>
  {#if dossier.connections.length > 0}
    <figure class="hero-globe">
      <MiniGlobe
        center={dossier.coords}
        arcs={dossier.connections}
        label={`Globe centred on ${dossier.title} with its ${dossier.connections.length} connections drawn as arcs`}
      />
      <figcaption>
        {dossier.connections.length} connections, {formatYearSpan(dossier.yearSpan[0], dossier.yearSpan[1])}
      </figcaption>
    </figure>
  {/if}
</section>

<nav class="chip-nav" aria-label="On this page">
  {#each toc as t (t.id)}
    <a href={`#${t.id}`}>{t.label}</a>
  {/each}
</nav>

<div class="layout">
  <nav class="toc" aria-label="On this page">
    <div class="gz-label">On this page</div>
    <ol>
      {#each toc as t (t.id)}
        <li><a href={`#${t.id}`}>{t.label}</a></li>
      {/each}
    </ol>
  </nav>

  <article class="body">
    <section id="briefing">
      <p class="provenance">
        Historian's briefing ·
        {#if dossier.synthesisMeta}
          drafted by a language model from the {dossier.sources.length} sources below; every citation points to one of them
        {:else}
          written from the {dossier.sources.length} sources below
        {/if}
      </p>
      <h2 class="lede">{dossier.historianIntro.headline}</h2>
      <div class="reading">
        {#each introSegments as segs, i (i)}
          <p>
            {#each segs as seg, j (j)}
              {#if seg.kind === "door"}
                {@const slug = seg.slug}
                <a href={`/entity/${slug}`} class="inline-door" onclick={(ev) => peek(ev, slug)}>{seg.text}</a>
              {:else}
                {seg.text}
              {/if}
            {/each}
            {#if i === introSegments.length - 1}{@render cites(dossier.historianIntro.citations)}{/if}
          </p>
        {/each}
      </div>
      <h3 class="watch-title">What to watch for</h3>
      <ol class="watch">
        {#each dossier.historianIntro.watchFor as note, i (i)}
          <li><span class="num">{i + 1}</span><span>{note}</span></li>
        {/each}
      </ol>
    </section>

    {#if dossier.causalChain?.length}
      <section id="unfolded" class="block">
        <h2>How it unfolded</h2>
        <p class="intro">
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
                <h3>{step.title}{@render cites(step.citations)}</h3>
                {#if beats}
                  <dl class="beats">
                    {#each beats as b (b.label)}
                      <dt>{b.label}</dt>
                      <dd>{b.text}</dd>
                    {/each}
                  </dl>
                {:else}
                  <p class="step-detail">{step.detail}</p>
                {/if}
              </div>
            </li>
          {/each}
        </ol>
      </section>
    {/if}

    {#if facets.length > 0}
      <section id="lenses" class="block">
        <h2>Through {NUMBER_WORD[facets.length] ?? facets.length} lenses</h2>
        <div class="facet-grid">
          {#each facets as [facet, brief] (facet)}
            <div>
              <div class="gz-label facet-label">
                <span class="swatch" style:background={LENS_COLOR[FACET_LENS[facet]]}></span>{sentenceCase(FACET_LABELS[facet])}
              </div>
              <h3>{brief.headline}</h3>
              <p>{brief.summary}{@render cites(brief.citations)}</p>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if dossier.deepInsights?.length}
      <section id="currents" class="block">
        <h2>Deeper currents</h2>
        <p class="intro">What a specialist in each field would point to.</p>
        {#each dossier.deepInsights as ins, i (i)}
          <article class="insight">
            <div class="gz-label">{DISCIPLINE_LABEL[ins.discipline]}</div>
            <h3>{ins.headline}</h3>
            <p class="mechanism">{ins.mechanism}</p>
            <p class="insight-body">{ins.insight}{@render cites(ins.citations)}</p>
          </article>
        {/each}
      </section>
    {/if}

    {#if dossier.mythVsEvidence?.length}
      <section id="myths" class="block">
        <h2>What is often said, and what the record shows</h2>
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
        <h2>Connected geographies</h2>
        <p class="intro">
          No pure people. {sentenceCase(NUMBER_WORD[dossier.connections.length] ?? String(dossier.connections.length))}
          {dossier.connections.length === 1 ? "thread ties" : "threads tie"} this place to the rest of the world.
        </p>
        <ul class="conn-list">
          {#each dossier.connections as arc (arc.id)}
            <li>
              <span class="conn-meta">
                <span class="dot" style:background={LENS_COLOR[arc.lenses[0] ?? "routes"]}></span>
                {ARC_KIND_LABEL[arc.kind]} · {arc.from.name} → {arc.to.name} ·
                <span class="tabular">{formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}</span>
              </span>
              <span class="conn-label">{arc.label}{@render cites(arc.citations)}</span>
              <span class="conn-summary">{arc.summary}</span>
            </li>
          {/each}
        </ul>
        <a href={globeHref} class="text-link more">See them on the globe →</a>
      </section>
    {/if}

    {#if line}
      <section id="line" class="block">
        <h2>{LINE_TITLE[dossier.lineageKind ?? "dynasty"]}, {formatYearSpan(line.start, line.end)}</h2>
        <p class="intro">Reigns drawn to scale.</p>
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
                  <span class:consort={row.node.edgeKind === "consort"} style:left={`${s.left}%`} style:width={`${s.w}%`}></span>
                {/each}
              </div>
              <span class="reign-label tabular">{row.node.reignLabel}</span>
            </div>
          {/each}
          <div class="reign axis-row" aria-hidden="true">
            <span></span>
            <div class="reign-axis tabular">
              {#each line.ticks as t (t)}<span>{t < 0 ? `${-t} BCE` : t}</span>{/each}
            </div>
            <span></span>
          </div>
        </div>
      </section>
    {/if}

    {#if voice}
      <section id="voices" class="block">
        <h2>From the archive</h2>
        <figure class="letter">
          <div class="letter-head">
            <span>{ARCHIVE_LABEL[voice.archive]}{voiceSource ? ` · ${voiceSource.title.replace(/^[^—]*—\s*/, "")}` : ""}</span>
          </div>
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
        <h2>Who the record leaves out</h2>
        <p class="silence">{dossier.archivalSilences}</p>
      </section>
    {/if}

    {#if dossier.archivalTable}
      {@const table = dossier.archivalTable}
      {@const tableSource = dossier.sources.find((s) => s.id === table.citationId)}
      <section id="table" class="block">
        <h2>{table.title}</h2>
        <p class="table-meta">
          {[table.subtitle, table.printedFolio, tableSource?.title].filter(Boolean).join(" · ")}{@render cites([table.citationId])}
        </p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>{#each table.columns as col, i (i)}<th scope="col">{col}</th>{/each}</tr>
            </thead>
            <tbody>
              {#each table.rows as row, r (r)}
                <tr>{#each row as cell, c (c)}<td>{cell}</td>{/each}</tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if table.arithmeticVerified === false}
          <p class="quiet">The totals in this table have not been checked against its own figures.</p>
        {/if}
      </section>
    {/if}

    {#if dossier.contemporaries.length > 0}
      <section id="sky" class="block">
        <h2>Same sky, {formatYear(dossier.focalYear)}</h2>
        <p class="intro">Who else was alive that year, and how old they were.</p>
        <div class="lives">
          {#each dossier.contemporaries as p (p.id)}
            {@const age = ageIn(dossier.focalYear, p.birthYear)}
            {#snippet life()}
              <span class="age tabular">{age >= 0 ? age : "–"}</span>
              <span>
                <span class="life-name">{p.name} <span class="life-place">· {p.place}</span></span>
                <span class="life-blurb">{p.role}</span>
              </span>
            {/snippet}
            {#if p.entitySlug}
              {@const slug = p.entitySlug}
              <a href={`/entity/${slug}`} class="life" onclick={(ev) => peek(ev, slug)}>{@render life()}</a>
            {:else}
              <div class="life">{@render life()}</div>
            {/if}
          {/each}
        </div>
      </section>
    {/if}

    {#if dossier.entities.length > 0}
      <section id="things" class="block">
        <h2>People, events, objects</h2>
        <div class="things">
          {#each dossier.entities as e (e.id)}
            {@const href = e.entitySlug ? `/entity/${e.entitySlug}` : e.linkedDossierSlug ? `/dossier/${e.linkedDossierSlug}` : null}
            {#snippet thing()}
              {#if e.media}
                <img src={e.media.url} alt={e.media.alt} loading="lazy" class="thing-img" />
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

    {#if dossier.historiographicalNote}
      <section class="block note">
        <h2>A note on the sources</h2>
        <p>{dossier.historiographicalNote}</p>
      </section>
    {/if}

    <section id="sources" class="block">
      <h2>Sources</h2>
      <ol class="sources">
        {#each dossier.sources as s (s.id)}
          <li>
            {#if s.url}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>{:else}{s.title}{/if}.
            <span class="licence">{s.license}.</span>
          </li>
        {/each}
      </ol>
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
            <span class="keep-tag" style:color={r.view.color}><span class="keep-dot" style:background={r.view.color}></span>{r.view.tag}</span>
            <span class="keep-title">{r.card.title}</span>
            <span class="gz-meta">{r.card.eraLabel}</span>
            {#if r.note}<span class="keep-note">{r.note}</span>{/if}
          </a>
        {/each}
      </div>
    </div>
  </section>
{/if}

<style>
  .hero {
    max-width: 1240px;
    margin: 0 auto;
    padding: 56px 32px 48px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr));
    gap: 48px;
    align-items: center;
  }
  .hero-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    font-size: 13.5px;
    color: var(--muted);
  }
  .hero-meta .kind {
    color: var(--cobalt);
    font-weight: 600;
  }
  h1 {
    font-size: clamp(32px, 4.4vw, 58px);
    line-height: 1.1;
    letter-spacing: -0.018em;
    margin: 18px 0 16px;
  }
  .hero-sub {
    margin: 0 0 26px;
    max-width: 34em;
    font-size: 20px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 20px;
  }
  .text-link {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--cobalt);
    font-size: 15px;
    font-weight: 500;
  }
  .hero-counts {
    margin: 22px 0 0;
    font-size: 14.5px;
    color: var(--muted);
  }
  .hero-counts strong {
    font-weight: 600;
    color: var(--ink);
  }
  .hero-globe {
    position: relative;
    margin: 0;
    max-width: 520px;
    justify-self: center;
    width: 100%;
  }
  .hero-globe figcaption {
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--muted);
    text-align: center;
  }
  .chip-nav {
    display: none;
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
    flex: 0 0 200px;
    position: sticky;
    top: 24px;
    padding-top: 24px;
    font-size: 14px;
    line-height: 1.5;
  }
  .toc ol {
    list-style: none;
    margin: 12px 0 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .toc a {
    color: var(--ink-2);
  }
  .toc a:hover {
    color: var(--ink);
  }
  .body {
    flex: 999 1 560px;
    min-width: 0;
    max-width: 720px;
    padding-top: 24px;
  }
  section[id] {
    scroll-margin-top: 24px;
  }
  .block {
    margin-top: 72px;
  }
  .block h2 {
    margin: 0 0 8px;
    font-size: 28px;
    line-height: 1.25;
  }
  .intro {
    margin: 0 0 24px;
    max-width: 36em;
    font-size: 16px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .provenance {
    margin: 0 0 16px;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--muted);
  }
  .lede {
    margin: 0 0 24px;
    font-size: 30px;
    line-height: 1.3;
    letter-spacing: -0.01em;
  }
  .reading p {
    margin: 0 0 22px;
    font-family: var(--serif);
    font-size: 18.5px;
    line-height: 1.8;
    color: #1e2945;
  }
  .cite {
    margin-left: 2px;
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    line-height: 0;
  }
  .cite a {
    color: var(--cobalt);
  }
  .watch-title {
    margin: 36px 0 16px;
    font-family: var(--sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
    letter-spacing: 0;
  }
  .watch {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 14px;
  }
  .watch li {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    font-size: 15.5px;
    line-height: 1.6;
  }
  .num {
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    line-height: 1.5;
    color: var(--muted);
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
    font-size: 30px;
    line-height: 1;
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
    font-size: 21px;
    line-height: 1.35;
  }
  .beats {
    margin: 0;
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr);
    gap: 10px 16px;
    font-size: 15.5px;
    line-height: 1.6;
  }
  .beats dt {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    color: var(--muted);
  }
  .beats dd {
    margin: 0;
    color: var(--reading);
  }
  .step-detail {
    margin: 0;
    font-size: 15.5px;
    line-height: 1.65;
    color: var(--reading);
  }
  .facet-grid {
    margin-top: 22px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 28px 32px;
  }
  .facet-label {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
  .facet-grid h3 {
    margin: 10px 0 8px;
    font-size: 20px;
    line-height: 1.35;
  }
  .facet-grid p {
    margin: 0;
    font-size: 15.5px;
    line-height: 1.65;
    color: var(--ink-2);
  }
  .insight {
    padding: 28px 0 30px;
    border-bottom: 1px solid var(--line);
  }
  .insight h3 {
    margin: 8px 0 10px;
    font-size: 23px;
    line-height: 1.3;
  }
  .mechanism {
    margin: 0 0 14px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16.5px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .insight-body {
    margin: 0;
    font-size: 16px;
    line-height: 1.75;
    color: #1e2945;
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
  .gz-label.shows {
    color: var(--cobalt);
  }
  .myth-claim {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 19px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .myth-evidence {
    margin: 0;
    font-size: 15.5px;
    line-height: 1.7;
    color: #1e2945;
  }
  .conn-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .conn-list li {
    display: flex;
    flex-direction: column;
    padding: 18px 0;
    border-top: 1px solid var(--line);
  }
  .conn-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    font-size: 13px;
    color: var(--muted);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
  .conn-label {
    margin-top: 6px;
    font-family: var(--serif);
    font-size: 19px;
    font-weight: 500;
    line-height: 1.4;
  }
  .conn-summary {
    margin-top: 4px;
    max-width: 40em;
    font-size: 15.5px;
    line-height: 1.65;
    color: var(--ink-2);
  }
  .more {
    margin-top: 6px;
  }
  .reigns {
    display: grid;
    gap: 4px;
  }
  .reign {
    display: grid;
    grid-template-columns: 160px minmax(0, 1fr) 180px;
    gap: 18px;
    align-items: center;
    min-height: 54px;
  }
  .reign-name {
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }
  .reign-name .name {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
  }
  a.reign-name:hover .name {
    color: var(--cobalt);
  }
  .reign-name .role {
    font-size: 12.5px;
    color: var(--muted);
  }
  .reign-track {
    position: relative;
    height: 10px;
    border-radius: 5px;
    background: #f1f2f5;
  }
  .reign-track span {
    position: absolute;
    top: 0;
    height: 10px;
    border-radius: 5px;
    background: #c5d1ee;
  }
  .reign-track span.consort {
    background: #edd0d8;
  }
  .reign-label {
    font-size: 13.5px;
    color: var(--muted);
    text-align: right;
  }
  .axis-row {
    min-height: 0;
  }
  .reign-axis {
    display: flex;
    justify-content: space-between;
    font-size: 12.5px;
    color: var(--muted);
  }
  .letter {
    margin: 0;
    padding: 26px 28px 22px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
  }
  .letter-head {
    font-size: 13px;
    color: var(--muted);
  }
  .dateline {
    margin: 20px 0 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    color: var(--ink-2);
  }
  .letter blockquote {
    margin: 0;
    font-family: var(--serif);
    font-size: 20px;
    line-height: 1.7;
  }
  .letter-context {
    margin: 16px 0 0;
    font-size: 14.5px;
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
    font-size: 14.5px;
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
    padding: 18px 20px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    background: var(--paper);
    text-align: left;
  }
  .voice-card:hover {
    border-color: var(--line-strong);
    background: var(--paper-2);
  }
  .voice-title {
    font-family: var(--serif);
    font-size: 17px;
    font-weight: 500;
    line-height: 1.4;
  }
  .silence {
    margin: 0;
    max-width: 34em;
    padding-left: 26px;
    border-left: 2px solid #d9deea;
    font-family: var(--serif);
    font-size: 21px;
    line-height: 1.65;
  }
  .table-meta {
    margin: 0 0 18px;
    font-size: 14.5px;
    color: var(--muted);
  }
  .table-scroll {
    overflow-x: auto;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14.5px;
    line-height: 1.5;
  }
  th {
    padding: 12px 16px;
    text-align: left;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink-2);
    background: var(--paper-2);
  }
  td {
    padding: 12px 16px;
    border-top: 1px solid var(--line);
    vertical-align: top;
  }
  td:first-child {
    font-weight: 600;
  }
  .quiet {
    margin: 10px 0 0;
    font-size: 13.5px;
    color: var(--muted);
  }
  .lives {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 20px 32px;
  }
  .life {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    gap: 14px;
    align-items: center;
    color: var(--ink);
  }
  .age {
    font-family: var(--serif);
    font-size: 34px;
    line-height: 1;
    font-variant-numeric: lining-nums;
  }
  .life-name {
    display: block;
    font-size: 16px;
    font-weight: 600;
  }
  a.life:hover .life-name {
    color: var(--cobalt);
  }
  .life-place {
    font-weight: 400;
    color: var(--muted);
  }
  .life-blurb {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--ink-2);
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
    border-radius: 12px;
    background: #eef0f4;
  }
  .thing-kind {
    margin-top: 10px;
    font-size: 12.5px;
    color: var(--muted);
  }
  .thing-name {
    margin-top: 4px;
    font-family: var(--serif);
    font-size: 16.5px;
    font-weight: 500;
    line-height: 1.35;
  }
  a.thing:hover .thing-name {
    color: var(--cobalt);
  }
  .thing-credit {
    margin-top: 4px;
    font-size: 12.5px;
    color: var(--muted);
  }
  .note {
    padding-top: 30px;
    border-top: 1px solid var(--line);
  }
  .note p {
    margin: 12px 0 0;
    font-size: 16px;
    line-height: 1.75;
    color: var(--reading);
  }
  .sources {
    margin: 16px 0 0;
    padding-left: 22px;
    display: grid;
    gap: 10px;
    font-size: 14.5px;
    line-height: 1.55;
  }
  .sources a {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: #c9cfdb;
  }
  .licence {
    color: var(--muted);
  }
  .keep-going {
    border-top: 1px solid var(--line);
    background: var(--paper-2);
  }
  .keep-inner {
    max-width: 1240px;
    margin: 0 auto;
    padding: 56px 32px 64px;
  }
  .keep-inner h2 {
    margin: 0 0 24px;
    font-size: 28px;
  }
  .keep-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
  .keep-card {
    display: flex;
    flex-direction: column;
    padding: 20px 22px 22px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    background: var(--paper);
    color: var(--ink);
  }
  .keep-card:hover {
    border-color: var(--line-strong);
    color: var(--ink);
  }
  .keep-tag {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 600;
  }
  .keep-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }
  .keep-title {
    margin: 10px 0 6px;
    font-family: var(--serif);
    font-size: 18px;
    font-weight: 500;
    line-height: 1.35;
  }
  .keep-note {
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  @media (max-width: 900px) {
    .hero {
      padding: 20px 20px 28px;
      gap: 24px;
    }
    h1 {
      font-size: 32px;
      line-height: 1.15;
      margin: 12px 0 10px;
    }
    .hero-sub {
      font-size: 17px;
      margin-bottom: 18px;
    }
    .hero-actions .primary {
      width: 100%;
      min-height: 50px;
    }
    .hero-globe {
      order: -1;
      max-width: 320px;
    }
    .chip-nav {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding: 10px 20px;
      background: rgba(255, 255, 255, 0.97);
      border-top: 1px solid var(--line);
      border-bottom: 1px solid var(--line);
      scrollbar-width: none;
    }
    .chip-nav::-webkit-scrollbar {
      display: none;
    }
    .chip-nav a {
      flex: none;
      display: flex;
      align-items: center;
      height: 36px;
      padding: 0 14px;
      border: 1px solid var(--line-strong);
      border-radius: var(--r-control);
      color: var(--ink);
      font-size: 14px;
      font-weight: 500;
      white-space: nowrap;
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
      font-size: 23px;
    }
    .lede {
      font-size: 23px;
      line-height: 1.35;
    }
    .reading p {
      font-size: 17px;
    }
    .beats {
      grid-template-columns: 1fr;
      gap: 2px;
    }
    .beats dd {
      margin-bottom: 8px;
    }
    .reign {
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
    .letter {
      padding: 20px 18px 16px;
    }
    .letter blockquote {
      font-size: 18px;
    }
    .silence {
      font-size: 19px;
      padding-left: 18px;
    }
    .keep-inner {
      padding: 40px 20px 48px;
    }
  }
</style>
