<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import { onMount, untrack } from "svelte";
import Icon from "./Icon.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import RealmAlmanac from "./RealmAlmanac.svelte";
import RealmTimelineChart from "./RealmTimelineChart.svelte";
import {
  arcMidpointAndZoom,
  type ConnectionArc,
  type Coords,
  type Dossier,
  type DossierFacet,
  type EntitySummary,
  FACET_LABELS,
  formatYear,
  formatYearSpan,
  type HistoricalConflict,
  type MapLens,
  type PolityBrief,
  REGION_LABELS,
  segmentTextWithDoors,
  type Year,
} from "@palimpsest/schema";
import { ageIn, bareTitle, dossierKindLabel, sentenceCase } from "#lib/dossier-view.ts";
import { bridgeView, DISCIPLINE_LABEL, LENS_COLOR, REGION_TONE } from "#lib/glaze.ts";
import { nextTextSize, savedTextSize } from "#lib/text-size.ts";
import { yearLabel } from "#lib/time-bar.ts";
import { pickLensHighlight } from "#lib/lens-focus.ts";
import { buildLineageTimeline } from "#lib/realm-timeline.ts";
import ArchivalTableView from "./ArchivalTableView.svelte";
import DoorText from "./DoorText.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import WatchList from "./WatchList.svelte";

interface Props {
  dossier: Dossier;
  activeLens?: MapLens | undefined;
  hostBrief?: PolityBrief | null | undefined;
  hostBriefLoading?: boolean | undefined;
  conflicts?: readonly HistoricalConflict[] | undefined;
  entities?: readonly EntitySummary[] | undefined;
  onClose: () => void;
  onHoverArc: (arcId: string | null) => void;
  onFlyTo: (coords: Coords, zoom?: number) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onSelectPolity?: ((slug: string, year?: Year) => void) | undefined;
  onPeekEntity: (slug: string) => void;
  onJumpYear?: ((year: Year) => void) | undefined;
  /** The way back, named: "Stories near 1543". */
  backLabel?: string | undefined;
  /** Where this story stands in the list it was opened from, and how to step along it. */
  pager?: { index: number; total: number; onPrev: () => void; onNext: () => void } | undefined;
}

const {
  dossier,
  activeLens = "routes",
  hostBrief = null,
  hostBriefLoading = false,
  conflicts = [],
  entities = [],
  onClose,
  onHoverArc,
  onFlyTo,
  onSelectDossier,
  onSelectPolity,
  onPeekEntity,
  onJumpYear,
  backLabel = "Back to the stories",
  pager,
}: Props = $props();

let aa = $state(1);
let articleEl = $state<HTMLElement | null>(null);
let progress = $state(0);
let notice = $state("");
onMount(() => {
  aa = savedTextSize();
  // Reading progress follows whichever box scrolls the panel (the side pane, or the phone sheet).
  let box = articleEl?.parentElement ?? null;
  while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
  if (!box) return;
  const scroller = box;
  const onScroll = () => {
    const max = scroller.scrollHeight - scroller.clientHeight;
    progress = max > 0 ? Math.min(1, scroller.scrollTop / max) : 1;
  };
  onScroll();
  scroller.addEventListener("scroll", onScroll, { passive: true });
  return () => scroller.removeEventListener("scroll", onScroll);
});
function cycleAa() {
  aa = nextTextSize(aa);
}
/** The lenses the story is seen through: those of its threads, in the atlas's order. */
const lensesSeen = $derived([...new Set(dossier.connections.flatMap((c) => c.lenses))]);
const pageUrl = $derived(`${typeof location === "undefined" ? "" : location.origin}/dossier/${dossier.slug}`);
const readMinutes = $derived(
  Math.max(1, Math.round(dossier.historianIntro.paragraphs.join(" ").split(/\s+/).length / 230)),
);
async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    notice = done;
  } catch {
    notice = "Copying is blocked here; the address is in the bar above.";
  }
  setTimeout(() => (notice = ""), 2400);
}
function cite() {
  const accessed = new Date().toISOString().slice(0, 10);
  void copy(`"${dossier.title}." Palimpsest. ${pageUrl} (accessed ${accessed}).`, "Citation copied");
}
function share() {
  if (navigator.share) void navigator.share({ title: dossier.title, url: pageUrl }).catch(() => undefined);
  else void copy(pageUrl, "Link copied");
}

type Tab = "realm" | "brief" | "deep" | "conn" | "sky";
let tab = $state<Tab>("brief");
let pickedArc = $state<string | null>(null);

$effect(() => {
  const _slug = dossier.slug;
  untrack(() => {
    tab =
      dossier.hostPolitySlug &&
      dossier.kind === "place" &&
      dossier.lineageKind !== "intellectual"
        ? "realm"
        : "brief";
    pickedArc = null;
    plateFailed = {};
  });
});

const hasRealmTab = $derived(
  Boolean(dossier.hostPolitySlug) || dossier.dynastyTree.length >= 2,
);
const realmTabLabel = $derived(dossier.hostPolitySlug ? "Realm" : "Lineage");

const facetEntries = $derived(
  (
    Object.entries(dossier.facetBriefings ?? {}) as [
      DossierFacet,
      { headline: string; summary: string; citations: string[] } | undefined,
    ][]
  ).flatMap(([facet, briefing]) => (briefing ? [[facet, briefing] as const] : [])),
);
const perspectives = $derived(dossier.multilingualPerspectives ?? []);
const deepCount = $derived(dossier.deepInsights?.length ?? 0);
const mythCount = $derived(dossier.mythVsEvidence?.length ?? 0);
const chainCount = $derived(dossier.causalChain?.length ?? 0);
const entityCount = $derived(dossier.entities.length);
const hasDeep = $derived(
  deepCount +
    mythCount +
    chainCount +
    entityCount +
    facetEntries.length +
    perspectives.length +
    (dossier.fromTheSource?.length ?? 0) +
    (dossier.historiographicalNote ? 1 : 0) +
    (dossier.archivalTable ? 1 : 0) >
    0,
);
const deepTeaser = $derived(
  [
    deepCount ? `${deepCount} deep ${deepCount === 1 ? "insight" : "insights"}` : "",
    facetEntries.length ? `${facetEntries.length} ${facetEntries.length === 1 ? "lens" : "lenses"}` : "",
    mythCount ? `${mythCount} myth ${mythCount === 1 ? "check" : "checks"}` : "",
    chainCount ? `${chainCount}-step chain` : "",
    dossier.archivalTable ? "archival table" : "",
    perspectives.length ? `${perspectives.length} ${perspectives.length === 1 ? "language" : "languages"}` : "",
    entityCount ? `${entityCount} ${entityCount === 1 ? "figure" : "figures"}` : "",
  ]
    .filter(Boolean)
    .join(" · "),
);

const tabs = $derived(
  (
    [
      ["realm", realmTabLabel, hasRealmTab],
      ["brief", "Briefing", true],
      ["deep", "Deep dive", hasDeep],
      ["conn", "Connections", dossier.connections.length > 0],
      ["sky", "Same sky", dossier.contemporaries.length > 0],
    ] as [Tab, string, boolean][]
  ).filter(([, , show]) => show),
);

const introParagraphs = $derived.by(() => {
  const linked = new Set<string>();
  return dossier.historianIntro.paragraphs
    .slice(0, 3)
    .map((p) =>
      segmentTextWithDoors(p, dossier.peekDoors ?? [], linked, dossier.wikiLinks ?? []),
    );
});
const histNoteSegments = $derived(
  dossier.historiographicalNote
    ? segmentTextWithDoors(
        dossier.historiographicalNote,
        dossier.peekDoors ?? [],
        new Set<string>(),
        dossier.wikiLinks ?? [],
      )
    : [],
);
const histNoteSources = $derived.by(() => {
  const ids = new Set(dossier.historiographicalCitations ?? []);
  const matched = dossier.sources.filter((s) => ids.has(s.id) && Boolean(s.url));
  return matched.length > 0 ? matched : dossier.sources.filter((s) => Boolean(s.url)).slice(0, 3);
});
const lensHighlight = $derived(pickLensHighlight(dossier, activeLens));
const voice = $derived(dossier.voices[0]);
let plateFailed = $state<Record<string, boolean>>({});
/** The frontispiece: one real picture from the dossier, preferring a portrait-ish shape. */
const plate = $derived.by(() => {
  const withMedia = dossier.entities.filter((e) => e.media && !plateFailed[e.id]);
  const shaped = withMedia.find((e) => {
    const r = (e.media?.width ?? 0) / (e.media?.height || 1);
    return r > 0.55 && r < 1.3;
  });
  return shaped ?? withMedia[0];
});
const nextThread = $derived(dossier.relatedCards.find((c) => bridgeView(c) !== null));

const lifeRange = $derived.by(() => {
  const people = dossier.contemporaries;
  if (people.length === 0) return null;
  const start = Math.min(...people.map((p) => p.birthYear));
  const end = Math.max(...people.map((p) => p.deathYear));
  const w = Math.max(1, end - start);
  return {
    start,
    end,
    focal: ((dossier.focalYear - start) / w) * 100,
    rows: people.map((p) => ({
      p,
      age: ageIn(dossier.focalYear, p.birthYear),
      l: ((p.birthYear - start) / w) * 100,
      w: ((p.deathYear - p.birthYear) / w) * 100,
    })),
  };
});

function pickArc(arc: ConnectionArc) {
  if (pickedArc === arc.id) {
    pickedArc = null;
    onHoverArc(null);
    return;
  }
  pickedArc = arc.id;
  const { coords, zoom } = arcMidpointAndZoom(arc.from.coords, arc.to.coords);
  onHoverArc(arc.id);
  onFlyTo(coords, zoom);
}

function traceVoice() {
  if (!voice) return;
  const match =
    dossier.connections.find((c) => c.id === voice.arcId) ??
    dossier.connections.find((c) => c.kind === "letter");
  if (match) pickArc(match);
  else onFlyTo(voice.origin.coords, 3.2);
}

function peek(ev: MouseEvent, slug: string) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onPeekEntity(slug);
}
</script>

<article
  class="gz-studio reading-panel"
  aria-label={dossier.title}
  bind:this={articleEl}
  style:--aa={aa}
  style:--deep={REGION_TONE[dossier.region].deep}
>
  <div class="topline">
    <button type="button" class="back" onclick={onClose}>‹ {backLabel}</button>
    <span class="tools">
      <button type="button" class="pg aa" title={`Text size (${Math.round(aa * 100)}%)`} onclick={cycleAa}
        >Aa<span class="visually-hidden">, text size</span></button
      >
      {#if pager}
        <span class="label">{pager.index + 1} of {pager.total}</span>
        <button type="button" class="pg" aria-label="Previous story" disabled={pager.index === 0} onclick={pager.onPrev}>‹</button>
        <button type="button" class="pg" aria-label="Next story" disabled={pager.index >= pager.total - 1} onclick={pager.onNext}
          >›</button
        >
      {/if}
      <a href={`/dossier/${dossier.slug}`} class="pg" aria-label="Open the full dossier page" title="Open the full page">↗</a>
    </span>
  </div>

  <header class="gz-head">
    <p class="kicker">
      <span class="dots" aria-hidden="true">
        {#each lensesSeen as l (l)}<i style:background={LENS_COLOR[l]}></i>{/each}
      </span>
      <span class="label">{dossierKindLabel(dossier)} · {REGION_LABELS[dossier.region]} · {yearLabel(dossier.yearSpan[0])}{dossier.yearSpan[1] !== dossier.yearSpan[0] ? `–${yearLabel(dossier.yearSpan[1])}` : ""}</span>
    </p>
    <h1>{bareTitle(dossier.title)}</h1>
    <p class="subtitle">{dossier.subtitle}</p>
    {#if hostBrief}
      <p class="host-line">Part of {hostBrief.name}, {formatYearSpan(hostBrief.from, hostBrief.to)}</p>
    {/if}
    <div class="meta-row">
      <span>{readMinutes} min read · {dossier.sources.length} {dossier.sources.length === 1 ? "source" : "sources"}</span>
      <span class="acts">
        <button type="button" onclick={cite}>Cite</button>
        <button type="button" onclick={share}>Share</button>
      </span>
    </div>
    <p class="notice" role="status">{notice}</p>
  </header>

  <div class="gz-tabs" role="tablist" aria-label="Dossier sections">
    {#each tabs as [id, label] (id)}
      <button type="button" class="gz-tab" role="tab" aria-selected={tab === id} onclick={() => (tab = id)}>{label}</button>
    {/each}
    <!-- How far through: a 2px ink line along the foot of the sticky tabs. -->
    <i class="progress" aria-hidden="true"><i style:width={`${progress * 100}%`}></i></i>
  </div>

  <div class="gz-studio-body">
    {#if tab === "realm"}
      {#if hostBrief}
        <RealmAlmanac
          brief={hostBrief}
          {dossier}
          {conflicts}
          {entities}
          focalYear={dossier.focalYear}
          {activeLens}
          mode="dossier-tab"
          compact={true}
          {onPeekEntity}
          onSelectPolity={(slug, y) => onSelectPolity?.(slug, y)}
          {onSelectDossier}
          onJumpYear={(y) => onJumpYear?.(y)}
          onSwitchToBriefing={() => (tab = "brief")}
        />
      {:else if hostBriefLoading}
        <div class="realm-loading" role="status">
          <p class="gz-label">Opening realm almanac…</p>
          <p class="tab-intro">Gathering sovereign timeline, rulers, wars, and deeper cuts.</p>
        </div>
      {:else}
        {#if dossier.dynastyTree.length >= 2}
          <p class="tab-intro">
            {dossier.lineageKind === "intellectual"
              ? "Line of teachers and thinkers drawn to scale."
              : "Ruling line drawn to scale."}
          </p>
          <RealmTimelineChart
            timeline={buildLineageTimeline(dossier)}
            region={dossier.region}
            {onPeekEntity}
            {onJumpYear}
          />
        {:else}
          <p class="tab-intro">No sovereign realm record available for this story.</p>
        {/if}
        <div class="realm-cta">
          <button type="button" class="gz-action primary" onclick={() => (tab = "brief")}>
            <span class="gz-medal"><Icon name="arrow" size={18} /></span>
            Continue to the {formatYear(dossier.focalYear)} briefing →
          </button>
        </div>
      {/if}
    {:else if tab === "brief"}
      <p class="lede">{dossier.historianIntro.headline}</p>
      {#each introParagraphs as segs, idx (idx)}
        <p class={idx === 0 ? "reading" : "reading-next"}>
          <DoorText segments={segs} onPeek={onPeekEntity} />
        </p>
        {#if idx === 0 && plate?.media}
          {@const media = plate.media}
          {@const id = plate.id}
          <figure class="gz-plate">
            <img class="gz-pic" decoding="async" src={media.url} alt={media.alt} use:onBroken={() => (plateFailed = { ...plateFailed, [id]: true })} />
            <figcaption>{plate.name}<span>, {plate.dateLabel}</span></figcaption>
          </figure>
        {/if}
      {/each}
      {#if lensHighlight}
        <aside class="lens-focus" aria-label="Active lens angle">
          <span class="gz-label">{lensHighlight.kicker}</span>
          <h3 class="lens-focus-head">{lensHighlight.headline}</h3>
          <p class="lens-focus-body">{lensHighlight.body}</p>
        </aside>
      {/if}
      {#if hasDeep}
        <button type="button" class="deep-pull" onclick={() => (tab = "deep")}>
          <span class="gz-label">Deep dive</span>
          <span class="deep-pull-meta">{deepTeaser} →</span>
        </button>
      {/if}
      <h2 class="gz-label">What to watch for</h2>
      <div class="watch"><WatchList notes={dossier.historianIntro.watchFor} /></div>
      {#if voice}
        <figure class="letter">
          <div class="gz-label">From the archive</div>
          <div class="letter-title">{voice.title}</div>
          <blockquote>{voice.excerpt.length > 260 ? `${voice.excerpt.slice(0, 260).trimEnd()}…` : voice.excerpt}</blockquote>
          <div class="dateline">{voice.dateline}</div>
          <figcaption>
            <span class="parties">{voice.author}{voice.recipient ? ` to ${voice.recipient}` : ""}</span>
            {#if voice.destination}
              <button type="button" class="gz-action trace" onclick={traceVoice}>
                <span class="gz-medal"><Icon name="routes" size={18} /></span>Trace on the globe
              </button>
            {/if}
          </figcaption>
        </figure>
      {/if}
      <RabbitHoleStrip
        wikiLinks={dossier.wikiLinks}
        backlinks={dossier.backlinks}
        onSelectDossier={(slug) => onSelectDossier(slug)}
        onSelectPolity={onSelectPolity ? (slug) => onSelectPolity(slug, dossier.focalYear) : undefined}
        {onPeekEntity}
      />
    {:else if tab === "deep"}

      {#if dossier.deepInsights && dossier.deepInsights.length > 0}
        <section class="deep-sec" aria-label="Deeper currents">
          <h2 class="gz-label">Deeper currents</h2>
          <div class="deep-list">
            {#each dossier.deepInsights as item (`insight-${item.discipline}`)}
              <article class="deep-card">
                <span class="deep-kicker">{DISCIPLINE_LABEL[item.discipline] ?? item.discipline}</span>
                <h3>{item.headline}</h3>
                <p>{item.insight}</p>
              </article>
            {/each}
          </div>
        </section>
      {/if}

      {#if dossier.mythVsEvidence && dossier.mythVsEvidence.length > 0}
        <section class="deep-sec" aria-label="Myth versus evidence">
          <h2 class="gz-label">Often said, and the evidence</h2>
          <div class="deep-list">
            {#each dossier.mythVsEvidence as check, idx (`myth-${idx}`)}
              <article class="myth-card">
                <p class="myth-claim">“{check.myth}”</p>
                <p class="myth-ev">{check.evidence}</p>
              </article>
            {/each}
          </div>
        </section>
      {/if}

      {#if dossier.causalChain && dossier.causalChain.length > 0}
        <section class="deep-sec" aria-label="Causal chain">
          <h2 class="gz-label">How it unfolded</h2>
          <ol class="chain-list">
            {#each dossier.causalChain as step (`step-${step.step}`)}
              <li class="chain-step">
                <span class="chain-num tabular">{step.step}.</span>
                <div class="chain-body">
                  <div class="chain-head">
                    <strong>{step.title}</strong>
                    <span class="deep-kicker">{DISCIPLINE_LABEL[step.discipline] ?? step.discipline}</span>
                  </div>
                  <p>{step.detail}</p>
                </div>
              </li>
            {/each}
          </ol>
        </section>
      {/if}

      {#if dossier.archivalSilences}
        <aside class="silence-box" aria-label="What the record leaves out">
          <h2 class="gz-label">What the record leaves out</h2>
          <p>{dossier.archivalSilences}</p>
        </aside>
      {/if}

      {#if facetEntries.length > 0}
        <section class="deep-sec" aria-label="Through the lenses">
          <h2 class="gz-label">Through {facetEntries.length} lenses</h2>
          <div class="deep-list">
            {#each facetEntries as [facet, fb] (facet)}
              <article class="deep-card">
                <span class="deep-kicker">{sentenceCase(FACET_LABELS[facet])}</span>
                <h3>{fb.headline}</h3>
                <p>{fb.summary}</p>
              </article>
            {/each}
          </div>
        </section>
      {/if}

      {#if perspectives.length > 0}
        <section class="deep-sec" aria-label="In other languages">
          <h2 class="gz-label">In other languages</h2>
          <div class="lang-list">
            {#each perspectives as m (`lang-${m.lang}`)}
              <article class="lang-card" dir="auto">
                <div class="lang-head">
                  <span class="deep-kicker">{m.langLabel}</span>
                  {#if m.url}
                    <a href={m.url} target="_blank" rel="noopener noreferrer" class="gz-meta">Wikipedia ↗</a>
                  {/if}
                </div>
                <h3 class="lang-title" lang={m.lang}>{m.nativeTitle}</h3>
                {#if m.englishContrast}
                  <p class="lang-contrast">{m.englishContrast}</p>
                {/if}
                <p class="lang-sum" lang={m.lang}>{m.summary}</p>
              </article>
            {/each}
          </div>
        </section>
      {/if}

      {#if dossier.historiographicalNote}
        <aside class="silence-box note-box" aria-label="Competing perspectives and the sources">
          <h2 class="gz-label">Competing perspectives &amp; the sources</h2>
          <p><DoorText segments={histNoteSegments} onPeek={onPeekEntity} /></p>
          {#if histNoteSources.length > 0}
            <p class="gz-meta">
              {#each histNoteSources as src, idx (src.id)}
                {#if idx > 0} · {/if}<a href={src.url} target="_blank" rel="noopener noreferrer" class="inline-door">{src.title} ↗</a>
              {/each}
            </p>
          {/if}
        </aside>
      {/if}

      {#if dossier.archivalTable}
        {@const table = dossier.archivalTable}
        {@const tableSource = dossier.sources.find((s) => s.id === table.citationId)}
        <section class="deep-sec" aria-label={table.title}>
          <h2 class="gz-label">{table.title}</h2>
          <ArchivalTableView
            {table}
            sourceTitle={tableSource?.title}
            compact
            maxRows={6}
            fullHref={`/dossier/${dossier.slug}#table`}
          />
        </section>
      {/if}

      {#if dossier.entities.length > 0}
        <section class="deep-sec" aria-label="People, events, and objects">
          <h2 class="gz-label">Figures & artifacts in this dossier</h2>
          <div class="deep-entities">
            {#each dossier.entities as ent (ent.id)}
              {#if ent.entitySlug}
                {@const slug = ent.entitySlug}
                <button type="button" class="ent-btn" onclick={() => onPeekEntity(slug)}>
                  <span class="ent-meta">{FACET_LABELS[ent.facet]} · {ent.dateLabel}</span>
                  <strong class="ent-name">{ent.name} →</strong>
                  <span class="ent-blurb">{ent.shortBlurb}</span>
                </button>
              {:else}
                <div class="ent-static">
                  <span class="ent-meta">{FACET_LABELS[ent.facet]} · {ent.dateLabel}</span>
                  <strong class="ent-name">{ent.name}</strong>
                  <span class="ent-blurb">{ent.shortBlurb}</span>
                </div>
              {/if}
            {/each}
          </div>
        </section>
      {/if}
      {#if dossier.fromTheSource && dossier.fromTheSource.length > 0}
        <FromTheSourceShelf
          notes={dossier.fromTheSource}
          focalYear={dossier.focalYear}
          sources={dossier.sources}
          sourcesHref={`/dossier/${dossier.slug}#sources`}
          compact
        />
      {/if}
      <LiteratureShelf
        dossierSlug={dossier.slug}
        region={dossier.region}
        from={dossier.yearSpan[0]}
        to={dossier.yearSpan[1]}
        quotes={dossier.furtherReadingQuotes}
        limit={5}
      />
    {:else if tab === "conn"}
      <p class="tab-intro">No pure people. Each thread is drawn on the globe; choose one to follow it.</p>
      <div class="conns">
        {#each dossier.connections as arc (arc.id)}
          {@const lensOf = arc.lenses[0] ?? "routes"}
          <button
            type="button"
            class="conn"
            aria-pressed={pickedArc === arc.id}
            onclick={() => pickArc(arc)}
            onmouseenter={() => onHoverArc(arc.id)}
            onmouseleave={() => onHoverArc(pickedArc)}
          >
            <span class="gz-medal conn-medal" style:--medal-fill={LENS_COLOR[lensOf]} class:on={pickedArc === arc.id}>
              <Icon name={lensOf} size={18} />
            </span>
            <span class="conn-text">
              <span class="conn-label">{arc.label}</span>
              <span class="conn-route">{arc.from.name.replace(/\s*\(.*\)$/, "")} to {arc.to.name.replace(/\s*\(.*\)$/, "")}</span>
            </span>
            <span class="conn-date tabular">{formatYearSpan(arc.yearSpan[0], arc.yearSpan[1])}</span>
          </button>
        {/each}
      </div>
    {:else if lifeRange}
      <p class="tab-intro">Who else was alive under the same sky in {formatYear(dossier.focalYear)}, and how old they were.</p>
      <div class="lives">
        {#each lifeRange.rows as row (row.p.id)}
          <div class="life">
            <span class="age">{row.age >= 0 ? row.age : "–"}</span>
            <div class="life-main">
              <div class="life-head">
                {#if row.p.entitySlug}
                  {@const slug = row.p.entitySlug}
                  <a href={`/entity/${slug}`} class="life-name" onclick={(ev) => peek(ev, slug)}>{row.p.name}</a>
                {:else}
                  <span class="life-name">{row.p.name}</span>
                {/if}
                <span class="life-place">{row.p.place}</span>
              </div>
              <div class="life-bar">
                <span class="span" style:left={`${row.l}%`} style:width={`${row.w}%`}></span>
                <span class="focal" style:left={`${lifeRange.focal}%`}></span>
              </div>
            </div>
          </div>
        {/each}
      </div>
      <div class="life-axis">
        <span>{formatYear(lifeRange.start)}</span><span>{formatYear(dossier.focalYear)}</span><span>{formatYear(lifeRange.end)}</span>
      </div>
    {/if}

    <div class="ending">
      <div class="ending-actions">
        {#if dossier.contemporaries.length > 0 && tab !== "sky"}
          <button type="button" class="text-link pull-sky" onclick={() => (tab = "sky")}>
            Same sky in {formatYear(dossier.focalYear)} →
          </button>
        {/if}
      </div>
      {#if nextThread}
        {@const next = nextThread}
        <a
          href={`/dossier/${next.slug}`}
          class="next-thread"
          style:--next={REGION_TONE[next.region].deep}
          onclick={(ev) => {
            if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
            ev.preventDefault();
            onSelectDossier(next.slug, next.focalYear);
          }}
        >
          <span class="gz-label">Next thread</span>
          <span class="next-title">{bareTitle(next.title)}</span>
          <span class="next-era">{next.eraLabel}</span>
        </a>
      {/if}
    </div>
    <!-- Who drafted this and from what: the last line of the panel, a colophon, never a banner. -->
    <div class="provenance">
        <ProvenanceSeal
          drafted={Boolean(dossier.synthesisMeta)}
          sources={dossier.sources.length}
          href={`/dossier/${dossier.slug}#sources`}
          model={dossier.synthesisMeta?.model}
          promptVersion={dossier.synthesisMeta?.promptVersion}
        />
    </div>
  </div>

  <!-- The foot, where the story ends: the way into the whole dossier. -->
  <div class="read-foot">
    <a href={`/dossier/${dossier.slug}`}>Read the full dossier <span aria-hidden="true">→</span></a>
    <a class="culture" href={`/culture?year=${dossier.focalYear}`}
      >What was made in {yearLabel(dossier.focalYear)} <span aria-hidden="true">→</span></a
    >
  </div>
</article>

<style>
  .reading-panel {
    display: flex;
    flex-direction: column;
    min-height: 100%;
  }
  .label {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  .topline {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--s-3);
    padding: var(--s-5) var(--s-9) 0 44px;
  }
  .topline button:not(.pg),
  .meta-row button {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  .back {
    min-height: var(--touch);
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--muted);
  }
  .back:hover,
  .meta-row button:hover {
    color: var(--rubric-ink);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }
  .pg.aa {
    font-family: var(--serif);
    font-size: var(--fs-data);
    letter-spacing: -0.01em;
  }
  .pg {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: none;
    cursor: pointer;
    font-size: var(--fs-data);
    line-height: 1;
    color: var(--ink);
    text-decoration: none;
  }
  .pg:hover:not(:disabled) {
    border-color: var(--ink);
  }
  .pg:disabled {
    color: var(--ghost);
    cursor: default;
  }
  .kicker {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    margin: 0;
  }
  .dots {
    display: flex;
    gap: 3px;
  }
  .dots i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .gz-head {
    position: relative;
    padding-bottom: var(--s-5);
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: var(--s-4);
    padding-top: var(--s-3);
    border-top: 1px solid var(--ink);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .acts {
    display: flex;
    gap: var(--s-5);
  }
  .acts button {
    min-height: 32px;
    font-weight: 500;
    color: var(--ink);
  }
  /* "Citation copied" and the like: drawn over the space under the meta line, so an empty notice
     costs the story no height. */
  .notice {
    position: absolute;
    right: 44px;
    bottom: 0;
    margin: 0;
    font-size: var(--fs-data);
    color: var(--rubric-ink);
  }
  .read-foot {
    margin-top: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 28px;
    padding: var(--s-6) 44px var(--s-8);
  }
  .read-foot a.culture {
    color: var(--ink-2);
  }
  .read-foot a.culture:hover {
    color: var(--rubric-ink);
  }
  .progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    pointer-events: none;
  }
  .progress i {
    display: block;
    height: 100%;
    background: var(--ink);
  }
  .read-foot a {
    font-size: var(--fs-ui);
    font-weight: 500;
    color: var(--rubric-ink);
    text-decoration: none;
  }
  @media (max-width: 860px) {
    .topline {
      padding: 0 var(--s-5);
    }
    .read-foot {
      padding: var(--s-5) var(--s-5) var(--s-7);
    }
    .notice {
      right: var(--s-5);
    }
  }
  .subtitle {
    margin: 0;
    font: var(--type-dek);
    color: var(--ink-2);
  }
  .host-line {
    margin: 8px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--deep);
  }
  .realm-loading {
    padding: 8px 0 12px;
  }
  .realm-loading .gz-label {
    margin: 0 0 8px;
  }
  .realm-cta {
    margin-top: 12px;
  }
  .lang-list {
    display: grid;
    gap: 16px;
  }
  .lang-card {
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .lang-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .lang-title {
    margin: 4px 0 5px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 450;
    color: var(--ink);
  }
  .lang-contrast {
    margin: 0 0 6px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .lang-sum {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--reading);
  }
  .note-box {
    margin-top: 26px;
  }
  .provenance {
    margin: 36px 0 8px;
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }
  /* The briefing's own headline: a step below the title, balanced, set close so it reads as a
     heading over the text rather than a first paragraph. */
  .lede {
    max-width: 22em;
    margin: 0 0 var(--s-5);
    font-family: var(--serif);
    font-size: calc(var(--fs-lead) * var(--aa));
    font-weight: 400;
    line-height: 1.24;
    letter-spacing: -0.014em;
    text-wrap: balance;
    color: var(--ink);
  }
  /* Reading text: ink-soft on white, a book's leading, old-style figures, paragraphs parted by
     space, and a ragged edge without stranded words. */
  .reading,
  .reading-next {
    max-width: var(--measure);
    margin: 0 0 1em;
    font-family: var(--serif);
    font-size: calc(var(--fs-text) * var(--aa));
    font-weight: 400;
    line-height: 1.62;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
    font-kerning: normal;
    text-wrap: pretty;
    hanging-punctuation: first;
  }
  .lens-focus {
    margin: 4px 0 28px;
    padding: 14px 0 0;
    border-top: 1px solid var(--line);
  }
  .lens-focus-head {
    margin: 4px 0 6px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  .lens-focus-body {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
  }
  .deep-pull {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    margin: 0 0 28px;
    padding: 12px 0;
    border: 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    background: transparent;
    text-align: left;
    cursor: pointer;
  }
  .deep-pull-meta {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
    transition: color 180ms ease;
  }
  .deep-pull:hover .deep-pull-meta {
    color: var(--rubric-ink);
  }
  /* Sections open under a firm rule, as in a book; items inside are parted by hairlines. */
  .deep-sec + .deep-sec,
  .deep-sec + .silence-box,
  .silence-box + .deep-sec {
    margin-top: 40px;
    padding-top: 16px;
    border-top: 1px solid var(--ink);
  }
  .deep-list {
    display: grid;
  }
  .deep-card,
  .myth-card {
    padding: 14px 0 16px;
    border-top: 1px solid var(--line);
  }
  .deep-list > :first-child {
    border-top: 0;
    padding-top: 4px;
  }
  .deep-kicker {
    font: var(--type-label);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .deep-card h3 {
    margin: 6px 0 6px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    line-height: 1.35;
  }
  .deep-card p,
  .myth-ev,
  .chain-body p,
  .silence-box p {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.62;
    color: var(--reading);
  }
  .myth-claim {
    margin: 0 0 8px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    line-height: 1.45;
    color: var(--ink);
  }
  .chain-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 14px;
  }
  .chain-step {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr);
    gap: 8px;
  }
  .chain-num {
    font-family: var(--serif);
    font-size: var(--fs-text);
    color: var(--rubric-ink);
  }
  .chain-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    margin-bottom: 3px;
  }
  .chain-head strong {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 500;
  }
  .silence-box {
    padding: 0;
  }
  .silence-box h2 {
    margin: 0 0 8px;
  }
  .deep-entities {
    display: grid;
    gap: 10px;
  }
  .ent-btn,
  .ent-static {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    width: 100%;
    padding: 12px 0;
    border: 0;
    border-top: 1px solid var(--line);
    background: transparent;
    text-align: left;
  }
  .ent-btn {
    cursor: pointer;
  }
  .ent-btn:hover .ent-name {
    color: var(--rubric-ink);
  }
  .ent-meta {
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .ent-name {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  .ent-blurb {
    font-size: var(--fs-data);
    line-height: 1.48;
    color: var(--ink-2);
  }
  .gz-studio-body h2 {
    margin: 0 0 14px;
  }
  .watch {
    margin: 0 0 34px;
  }
  .letter {
    margin: 0 0 6px;
    padding: 22px 0 18px 28px;
    border-top: 1px solid var(--ink);
  }
  .letter-title {
    margin: 6px 0 14px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--ink-2);
  }
  .letter blockquote {
    position: relative;
    margin: 0;
    font: var(--type-dek);
  }
  .letter blockquote::before {
    content: "“";
    font: var(--type-title);
    position: absolute;
    left: -0.62em;
    top: -0.08em;
    line-height: 1;
    color: var(--rubric-ink);
  }
  .dateline {
    margin-top: 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--ink-2);
  }
  .letter figcaption {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 14px;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .parties {
    font-size: var(--fs-data);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .trace .gz-medal {
    --medal-size: 22px;
  }
  .tab-intro {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .conns {
    display: grid;
  }
  .conn {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    gap: 14px;
    align-items: center;
    padding: 14px 0;
    border: 0;
    border-top: 1px solid var(--line);
    background: transparent;
    text-align: left;
  }
  .conn-medal {
    --medal-size: 36px;
    color: var(--medal-fill);
    border-color: color-mix(in srgb, var(--medal-fill) 45%, transparent);
  }
  .conn:hover .conn-label {
    color: var(--rubric-ink);
  }
  .conn-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .conn-label {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.35;
  }
  .conn-route {
    margin-top: 2px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--ink-2);
  }
  .conn-date {
    font-size: var(--fs-data);
    color: var(--muted);
    white-space: nowrap;
  }
  .lives {
    display: grid;
    gap: 16px;
  }
  .life {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    gap: 12px;
    align-items: center;
  }
  .age {
    font: var(--type-title);
    line-height: 1;
    font-variant-numeric: oldstyle-nums;
    color: var(--deep);
  }
  .life-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .life-name {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--ink);
  }
  a.life-name:hover {
    color: var(--rubric-ink);
  }
  .life-place {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--muted);
  }
  .life-bar {
    position: relative;
    height: 1px;
    margin-top: 10px;
    background: var(--line-strong);
  }
  .life-bar .span {
    position: absolute;
    top: -1px;
    height: 3px;
    background: var(--ink);
  }
  .life-bar .focal {
    position: absolute;
    top: -5px;
    width: 1px;
    height: 11px;
    background: var(--rubric);
  }
  .life-axis {
    display: flex;
    justify-content: space-between;
    margin: 10px 0 0 64px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .ending {
    margin-top: 36px;
    padding-top: 22px;
    border-top: 1px solid var(--line);
    display: grid;
    gap: 22px;
  }
  .ending-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 16px;
  }
  .pull-sky {
    background: none;
    border: 0;
    padding: 0;
    font-size: var(--fs-data);
    font-weight: 600;
    cursor: pointer;
  }
  .next-thread {
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: var(--ink);
  }
  .next-thread .gz-label {
    color: var(--next);
  }
  .next-title {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.3;
  }
  .next-thread:hover .next-title {
    color: var(--rubric-ink);
  }
  .next-era {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .subtitle {
      font-size: var(--fs-text);
    }
    .letter {
      margin: 0 -20px 6px;
      padding: 22px 20px 18px;
    }
    .lede {
      font-size: var(--fs-dek);
      font-weight: 400;
    }
  }
</style>
