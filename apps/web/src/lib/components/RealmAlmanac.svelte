<script lang="ts">
import {
  type Dossier,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  type HistoricalConflict,
  type MapLens,
  type PolityBrief,
  type PolityCulturalDomain,
  type PolityLedgerEntry,
  type PolityRabbitHole,
  type PolityWarShock,
  segmentTextWithDoors,
  type Year,
} from "@palimpsest/schema";
import { orderDeepLenses } from "#lib/lens-focus.ts";
import { buildRealmTimeline, parseRulerDateSpan } from "#lib/realm-timeline.ts";
import { loadPolitiesIndex } from "#lib/runtime-client.ts";
import DoorText from "./DoorText.svelte";
import Icon from "./Icon.svelte";
import MiniGlobe from "./MiniGlobe.svelte";
import ModelNote from "./ModelNote.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";
import RealmTimelineChart from "./RealmTimelineChart.svelte";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  brief: PolityBrief;
  dossier?: Dossier | null | undefined;
  conflicts?: readonly HistoricalConflict[] | undefined;
  entities?: readonly EntitySummary[] | undefined;
  focalYear?: Year | undefined;
  activeLens?: MapLens | undefined;
  mode: "dossier-tab" | "polity-tab";
  compact?: boolean | undefined;
  showSources?: boolean | undefined;
  /** Numbers each section to match a contents list; the reading panel leaves them out. */
  numeral?: ((id: string) => string) | undefined;
  onPeekEntity: (slug: string) => void;
  onSelectPolity: (slugOrName: string, year?: Year) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onJumpYear: (year: Year) => void;
  onSwitchToBriefing?: (() => void) | undefined;
}

const {
  brief,
  dossier = null,
  conflicts = [],
  entities = [],
  focalYear,
  activeLens = "peoples",
  mode,
  compact = true,
  showSources = true,
  numeral,
  onPeekEntity,
  onSelectPolity,
  onSelectDossier,
  onJumpYear,
  onSwitchToBriefing,
}: Props = $props();

/** Real links, so crawlers and new tabs reach the realm's page; a plain click stays in the app. */
function followPolity(ev: MouseEvent, slug: string, year?: Year): void {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onSelectPolity(slug, year);
}

const CULTURAL_DOMAIN_LABELS: Record<PolityCulturalDomain, string> = {
  science: "Science",
  religion: "Religion",
  philosophy: "Philosophy",
  literature: "Literature",
  art: "Art",
  "daily-life": "Daily life",
  trade: "Trade",
};

const LENS_DOMAIN_LABELS: Record<"society" | "exchange" | "material" | "mind", string> = {
  society: "Society & coercion",
  exchange: "Trade & fiscal",
  material: "Material & archaeology",
  mind: "Thought & mind",
};

const WAR_KIND_LABELS: Record<PolityWarShock["kind"], string> = {
  war: "War",
  "civil-war": "Civil war",
  rebellion: "Rebellion",
  siege: "Siege",
  treaty: "Treaty",
  shock: "Shock",
};

let rootEl = $state<HTMLDivElement | null>(null);
let expanded = $state<Record<string, boolean>>({});

$effect(() => {
  brief.slug;
  expanded = {};
});

function toggleExpand(key: string): void {
  expanded = { ...expanded, [key]: !expanded[key] };
}

function essayPreview(text: string): string {
  if (text.length <= 185) return text;
  const cut = text.slice(0, 180);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 110 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

const sourceIndexMap = $derived.by(() => {
  const map = new Map<string, number>();
  for (const [i, s] of brief.sources.entries()) map.set(s.id, i + 1);
  return map;
});

const provenance = $derived.by(() => {
  const attrs: { label: string; model: string; promptVersion?: string | undefined }[] = [];
  if (brief.almanacMeta) {
    attrs.push({
      label: "almanac",
      model: brief.almanacMeta.model,
      promptVersion: brief.almanacMeta.promptVersion,
    });
  }
  if (brief.deepLensesMeta) {
    attrs.push({
      label: "deep lenses",
      model: brief.deepLensesMeta.model,
      promptVersion: brief.deepLensesMeta.promptVersion,
    });
  }
  const primary = brief.synthesisMeta ?? brief.almanacMeta ?? brief.deepLensesMeta;
  const secondaryAttrs = brief.synthesisMeta ? attrs : attrs.slice(1);
  return {
    drafted: Boolean(primary),
    model: primary?.model,
    promptVersion: primary?.promptVersion,
    secondary: secondaryAttrs[0],
    extras: secondaryAttrs.slice(1),
  };
});

const overviewParagraphs = $derived.by(() => {
  const raw = [...brief.overview, ...(brief.almanac?.historyExpansion ?? [])];
  const wikis = brief.wikiLinks ?? [];
  if (entities.length === 0 && wikis.length === 0) return raw.map((text) => ({ text, segs: null }));
  const linked = new Set<string>();
  return raw.map((text) => ({ text, segs: segmentTextWithDoors(text, entities, linked, wikis) }));
});

const timeline = $derived(
  buildRealmTimeline({
    brief,
    dossier,
    conflicts,
    focalYear,
  }),
);

const rulerProfiles = $derived(brief.almanac?.rulerProfiles ?? []);
const warsAndShocks = $derived(brief.almanac?.warsAndShocks ?? []);
const achievements = $derived(brief.almanac?.achievements ?? []);
const disachievements = $derived(brief.almanac?.disachievements ?? []);
const culturalCuts = $derived(brief.almanac?.culturalCuts ?? []);
const strangeTruths = $derived(brief.almanac?.strangeTruths ?? []);
const orderedDeepLenses = $derived(orderDeepLenses(brief.deepLenses, activeLens));

const hasRulers = $derived(rulerProfiles.length > 0 || brief.rulers.length > 0);
const hasWars = $derived(warsAndShocks.length > 0 || brief.turningPoints.length > 0);
const hasBalance = $derived(achievements.length > 0 || disachievements.length > 0);
const hasCuts = $derived(culturalCuts.length > 0 || orderedDeepLenses.length > 0);
const hasTruths = $derived(strangeTruths.length > 0 || Boolean(brief.closerLook));

const visibleRulers = $derived(
  compact && !expanded.rulers ? rulerProfiles.slice(0, 3) : rulerProfiles,
);
const visibleRulerRefs = $derived(
  compact && !expanded.rulersRef ? brief.rulers.slice(0, 6) : brief.rulers,
);
const visibleWars = $derived(
  compact && !expanded.wars ? warsAndShocks.slice(0, 3) : warsAndShocks,
);
const visibleCuts = $derived(
  compact && !expanded.cuts ? culturalCuts.slice(0, 2) : culturalCuts,
);
const visibleTruths = $derived(
  compact && !expanded.truths ? strangeTruths.slice(0, 2) : strangeTruths,
);

const jumpSections = $derived(
  [
    { id: "rulers", label: "Rulers", show: hasRulers },
    { id: "wars", label: "Wars", show: hasWars },
    { id: "balance", label: "Balance Sheet", show: hasBalance },
    { id: "cuts", label: "Cuts", show: hasCuts },
    { id: "truths", label: "Strange Truths", show: hasTruths },
  ].filter((s) => s.show),
);

const successionGroups = $derived.by(() =>
  [
    { label: "Predecessors", items: brief.predecessors, jumpIdx: 1 as const },
    { label: "Successors", items: brief.successors, jumpIdx: 0 as const },
  ].filter((g) => g.items.length > 0),
);

/* The realms this one is linked to, placed from the shared polity index (fetched once per page). */
let polityCoords = $state.raw<Map<string, [number, number]>>(new Map());
$effect(() => {
  if (!brief.graphLinks || brief.graphLinks.length === 0 || polityCoords.size > 0) return;
  void loadPolitiesIndex().then((list) => {
    polityCoords = new Map(list.flatMap((p) => (p.slug ? [[p.slug, p.coords] as [string, [number, number]]] : [])));
  });
});
const RELATION_ARC = { war: "conflict", trade: "trade", diplomacy: "diplomacy", vassalage: "diplomacy", faith: "pilgrimage", science: "science" } as const;
const connectionArcs = $derived(
  (brief.graphLinks ?? []).flatMap((edge) => {
    const to = polityCoords.get(edge.targetSlug);
    if (!to) return [];
    return [
      {
        id: edge.targetSlug,
        kind: RELATION_ARC[edge.relation],
        from: { name: brief.name, coords: brief.coords },
        to: { name: edge.targetName, coords: to },
      },
    ];
  }),
);

/** One axis for the realm and those before and after it, so overlaps and gaps show. */
const lineageAxis = $derived.by(() => {
  const spans: (readonly [number, number])[] = [
    [brief.from, brief.to],
    ...[...brief.predecessors, ...brief.successors].flatMap((r) => (r.yearSpan ? [r.yearSpan] : [])),
  ];
  const lo = Math.min(...spans.map(([a]) => a));
  const hi = Math.max(...spans.map(([, b]) => b));
  const pct = (y: number) => ((y - lo) / Math.max(1, hi - lo)) * 100;
  return { lo, hi, pct };
});

function scrollToSection(secId: string): void {
  const el = rootEl?.querySelector(`[data-sec="${secId}"]`);
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}
</script>

{#snippet mark(id: string)}
  {#if numeral}<span class="gz-n sec-n">{numeral(id)}</span>{/if}
{/snippet}

{#snippet citeRefs(cids: readonly string[])}
  <span class="cites tabular">
    {#each cids as cid (cid)}
      {@const num = sourceIndexMap.get(cid)}
      {#if num}
        <a href="#polity-sources" class="cite-ref">[{num}]</a>
      {/if}
    {/each}
  </span>
{/snippet}

{#snippet rabbitRow(holes: readonly PolityRabbitHole[] | undefined)}
  {#if holes && holes.length > 0}
    <div class="rabbit-row">
      <span class="rabbit-kicker">Follow</span>
      {#each holes as hole (`${hole.label}-${hole.entitySlug ?? hole.url ?? ""}`)}
        {#if hole.entitySlug}
          {@const slug = hole.entitySlug}
          <button type="button" class="rabbit-link" onclick={() => onPeekEntity(slug)}>
            {hole.label}
          </button>
        {:else if hole.url}
          <a href={hole.url} target="_blank" rel="noopener noreferrer" class="rabbit-link">
            {hole.label} <span aria-hidden="true">↗</span>
          </a>
        {/if}
      {/each}
    </div>
  {/if}
{/snippet}

{#snippet moreToggle(key: string, total: number, limit: number, noun: string)}
  {#if compact && total > limit}
    <button type="button" class="text-link more-btn" onclick={() => toggleExpand(key)}>
      {expanded[key] ? "Show fewer" : `Show all ${total} ${noun} →`}
    </button>
  {/if}
{/snippet}

{#snippet ledgerGroup(
  label: string,
  items: readonly PolityLedgerEntry[],
  isReckoning: boolean,
  toggleKey: string,
)}
  {#if items.length > 0}
    {@const shown = compact && !expanded[toggleKey] ? items.slice(0, 2) : items}
    <div class="balance-col" class:reckoning={isReckoning}>
      <h3 class="sub-kicker">{label}</h3>
      <ul class="entry-list">
        {#each shown as entry (`${label}-${entry.title}`)}
          <li class="entry-row">
            <div class="entry-head">
              <strong>{entry.title}</strong>
              {@render citeRefs(entry.citations)}
            </div>
            <p class="entry-detail">{entry.detail}</p>
            {@render rabbitRow(entry.rabbitHoles)}
          </li>
        {/each}
      </ul>
      {@render moreToggle(toggleKey, items.length, 2, label.toLowerCase())}
    </div>
  {/if}
{/snippet}

<div id="overview" class="almanac" bind:this={rootEl}>

  {#each overviewParagraphs as para, idx (`ov-${idx}`)}
    <p class={idx === 0 ? "reading" : "reading-next"}>
      {#if para.segs}
        <DoorText segments={para.segs} onPeek={onPeekEntity} />
      {:else}
        {para.text}
      {/if}
    </p>
  {/each}

  {#if timeline.rulers.length > 0 || timeline.events.length > 0}
    <RealmTimelineChart
      {timeline}
      region={brief.region}
      {onPeekEntity}
      {onJumpYear}
    />
  {/if}

  {#if compact}
    <div class="compact-nav">
      {#if jumpSections.length > 0}
        <nav class="jump-strip" aria-label="Jump to realm sections">
          {#each jumpSections as sec (sec.id)}
            <button type="button" class="jump-btn" onclick={() => scrollToSection(sec.id)}>
              {sec.label}
            </button>
          {/each}
        </nav>
      {/if}
      <a href={polityHref(brief.slug)} class="text-link broadsheet-link">
        Open full Realm Broadsheet →
      </a>
    </div>
  {/if}

  {#if hasRulers}
    <section id="rulers" class="sec" data-sec="rulers" aria-label="Rulers and characters">
      <h2 class="gz-label">{@render mark("rulers")}Rulers &amp; characters</h2>
      {#if rulerProfiles.length > 0}
        <ul class="entry-list">
          {#each visibleRulers as rp (`rp-${rp.name}`)}
            <li class="entry-row">
              <div class="entry-head">
                <strong>{rp.name}</strong>
                <span class="gz-aside tabular">{rp.reignLabel}</span>
                {@render citeRefs(rp.citations)}
              </div>
              <div class="entry-sub">
                {rp.role}{rp.dynastyBranch ? ` · ${rp.dynastyBranch}` : ""}
              </div>
              <p class="entry-detail">{rp.portrait}</p>
              {#if rp.humanDetail}
                <p class="callout-detail gz-quote">{rp.humanDetail}</p>
              {/if}
              {#if rp.entitySlug}
                {@const slug = rp.entitySlug}
                <button type="button" class="text-link inline-peek" onclick={() => onPeekEntity(slug)}>
                  Open record →
                </button>
              {/if}
              {@render rabbitRow(rp.rabbitHoles)}
            </li>
          {/each}
        </ul>
        {@render moreToggle("rulers", rulerProfiles.length, 3, "rulers")}
      {:else}
        <ul class="entry-list">
          {#each visibleRulerRefs as r (`ref-${r.name}-${r.qid ?? ""}`)}
            {@const span = r.dateLabel ? parseRulerDateSpan(r.dateLabel) : null}
            {@const startY = span?.spans[0]?.[0]}
            <li class="entry-row ruler-fallback">
              <div>
                <strong>{r.name}</strong>
                {#if r.dateLabel && startY !== undefined}
                  <button
                    type="button"
                    class="turn-date tabular ruler-jump"
                    onclick={() => onJumpYear(startY)}
                    title={`Scrub globe to ${r.dateLabel}`}
                  >
                    {r.dateLabel}
                  </button>
                {:else if r.dateLabel}
                  <span class="gz-aside tabular"> · {r.dateLabel}</span>
                {/if}
                {#if r.role}<div class="entry-sub">{r.role}</div>{/if}
              </div>
              {#if r.entitySlug}
                {@const slug = r.entitySlug}
                <button type="button" class="text-link inline-action" onclick={() => onPeekEntity(slug)}>
                  Open record →
                </button>
              {:else if r.qid}
                <a href={`https://www.wikidata.org/wiki/${r.qid}`} target="_blank" rel="noreferrer" class="gz-meta">
                  {r.qid} ↗
                </a>
              {/if}
            </li>
          {/each}
        </ul>
        {@render moreToggle("rulersRef", brief.rulers.length, 6, "rulers")}
      {/if}
    </section>
  {/if}

  {#if hasWars}
    <section id="wars" class="sec" data-sec="wars" aria-label="Wars, rebellions, and turning points">
      <h2 class="gz-label">{@render mark("wars")}Wars, rebellions &amp; turning points</h2>
      {#if warsAndShocks.length > 0}
        <ol class="entry-list">
          {#each visibleWars as ws, idx (`ws-${idx}-${ws.title}`)}
            {@const wsYear = ws.year}
            <li class="entry-row">
              <div class="turn-head">
                <button
                  type="button"
                  class="turn-date tabular"
                  onclick={() => onJumpYear(wsYear)}
                  title={`Scrub globe to ${ws.dateLabel}`}
                >
                  {ws.dateLabel}
                </button>
                <span class="sub-kicker inline-kicker">{WAR_KIND_LABELS[ws.kind]}</span>
                <strong class="turn-title">{ws.title}</strong>
                {@render citeRefs(ws.citations)}
              </div>
              {#if ws.opponents}
                <div class="entry-sub">{ws.opponents}</div>
              {/if}
              <p class="entry-detail">{ws.summary}</p>
              <p class="outcome-line"><strong>Outcome:</strong> {ws.outcome}</p>
              {@render rabbitRow(ws.rabbitHoles)}
            </li>
          {/each}
        </ol>
        {@render moreToggle("wars", warsAndShocks.length, 3, "wars & shocks")}
      {:else}
        <ol class="entry-list">
          {#each brief.turningPoints as tp, idx (`tp-${idx}`)}
            {@const tpYear = tp.year}
            <li class="entry-row">
              <div class="turn-head">
                {#if tpYear !== undefined}
                  <button
                    type="button"
                    class="turn-date tabular"
                    onclick={() => onJumpYear(tpYear)}
                    title={`Scrub globe to ${tp.dateLabel}`}
                  >
                    {tp.dateLabel}
                  </button>
                {:else}
                  <span class="turn-date-static tabular">{tp.dateLabel}</span>
                {/if}
                <strong class="turn-title">{tp.title}</strong>
                {@render citeRefs(tp.citations)}
              </div>
              <p class="entry-detail">{tp.detail}</p>
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  {/if}

  {#if hasBalance}
    <section id="balance" class="sec" data-sec="balance" aria-label="Achievements and reckoning">
      <h2 class="gz-label">{@render mark("balance")}Achievements &amp; reckoning</h2>
      <div class="balance-stack">
        {@render ledgerGroup("Achievements", achievements, false, "ach")}
        {@render ledgerGroup("Reckoning", disachievements, true, "dis")}
      </div>
    </section>
  {/if}

  {#if hasCuts}
    <section id="cuts" class="sec" data-sec="cuts" aria-label="Deeper cuts">
      <h2 class="gz-label">{@render mark("cuts")}Deeper cuts</h2>
      {#if culturalCuts.length > 0}
        <div class="cuts-list">
          {#each visibleCuts as cut (`cut-${cut.domain}-${cut.title}`)}
            <article class="cut-card">
              <div class="lens-head">
                <span class="sub-kicker">{CULTURAL_DOMAIN_LABELS[cut.domain]}</span>
                {@render citeRefs(cut.citations)}
              </div>
              <h3 class="cut-title">{cut.title}</h3>
              {#if compact && cut.essay.length > 190}
                <p class="entry-detail">{essayPreview(cut.essay)}</p>
                <details class="essay-fold">
                  <summary class="text-link">Read full essay</summary>
                  <p class="entry-detail">{cut.essay}</p>
                  {#if cut.signatureDetail}
                    <p class="callout-detail gz-quote">{cut.signatureDetail}</p>
                  {/if}
                  {@render rabbitRow(cut.rabbitHoles)}
                </details>
              {:else}
                <p class="entry-detail">{cut.essay}</p>
                {#if cut.signatureDetail}
                  <p class="callout-detail gz-quote">{cut.signatureDetail}</p>
                {/if}
                {@render rabbitRow(cut.rabbitHoles)}
              {/if}
            </article>
          {/each}
        </div>
        {@render moreToggle("cuts", culturalCuts.length, 2, "deeper cuts")}
      {/if}

      {#if orderedDeepLenses.length > 0}
        <div class="lenses-block" class:after-cuts={culturalCuts.length > 0}>
          {#if culturalCuts.length > 0}
            <h3 class="sub-kicker">Structural lenses</h3>
          {/if}
          {#if brief.deepLensesMeta}
            <ModelNote
              model={brief.deepLensesMeta.model}
              promptVersion={brief.deepLensesMeta.promptVersion}
            />
          {/if}
          <div class="cuts-list">
            {#each orderedDeepLenses as lens, idx (`lens-${lens.domain}`)}
              <article class="cut-card">
                <div class="lens-head">
                  <span class="sub-kicker">{LENS_DOMAIN_LABELS[lens.domain]}</span>
                  {@render citeRefs(lens.citations)}
                </div>
                <h3 class="cut-title">{lens.title}</h3>
                <p class="entry-detail">{lens.summary}</p>
                {#if lens.detail}
                  <p class="callout-detail gz-quote">{lens.detail}</p>
                {/if}
              </article>
            {/each}
          </div>
        </div>
      {/if}
    </section>
  {/if}

  {#if hasTruths}
    <section id="truths" class="sec" data-sec="truths" aria-label="Underappreciated and strange truths">
      <h2 class="gz-label">{@render mark("truths")}Underappreciated &amp; strange truths</h2>
      {#if brief.closerLook}
        <p class="closer-look gz-quote">{brief.closerLook}</p>
      {/if}
      {#if strangeTruths.length > 0}
        <ul class="entry-list">
          {#each visibleTruths as item (`truth-${item.title}`)}
            <li class="entry-row">
              <div class="entry-head">
                <strong>{item.title}</strong>
                {@render citeRefs(item.citations)}
              </div>
              <p class="entry-detail">{item.detail}</p>
              {@render rabbitRow(item.rabbitHoles)}
            </li>
          {/each}
        </ul>
        {@render moreToggle("truths", strangeTruths.length, 2, "strange truths")}
      {/if}
    </section>
  {/if}

  {#if brief.facts.length > 0}
    <section id="ledger" class="sec" aria-label="State ledger">
      <h2 class="gz-label">{@render mark("ledger")}State ledger</h2>
      <dl class="ledger">
        {#each brief.facts as fact (`fact-${fact.label}`)}
          <div class="ledger-row">
            <dt>{fact.label}</dt>
            <dd class="tabular">{fact.value}</dd>
          </div>
        {/each}
      </dl>
    </section>
  {/if}

  {#if successionGroups.length > 0}
    <section id="lineage" class="sec" aria-label="Lineage and succession">
      <h2 class="gz-label">{@render mark("lineage")}Lineage &amp; succession</h2>
      <!-- Before, this realm, after: each on one axis, so it is plain who overlapped whom and where the gaps are. -->
      {#snippet lineTrack(span: readonly [number, number] | undefined, own: boolean)}
        {#if span}
          <span class="lin-track" aria-hidden="true">
            <span class="lin-span" class:own style:left={`${lineageAxis.pct(span[0])}%`} style:width={`max(2px, ${lineageAxis.pct(span[1]) - lineageAxis.pct(span[0])}%)`}></span>
          </span>
        {/if}
      {/snippet}
      <div class="lineage">
        <p class="lin-scale" aria-hidden="true"><span>{formatYear(lineageAxis.lo as Year)}</span><span>{formatYear(lineageAxis.hi as Year)}</span></p>
        {#snippet refRows(items: typeof brief.predecessors, jumpIdx: 0 | 1)}
          {#each items as ref (ref.name)}
            <div class="lin-row">
              <span class="lin-line">
                {#if ref.slug}
                  {@const slug = ref.slug}
                  <a href={polityHref(slug)} class="lin-name lin-link" onclick={(ev) => followPolity(ev, slug, ref.yearSpan?.[jumpIdx])}>{ref.name}</a>
                {:else}
                  <span class="lin-name">{ref.name}</span>
                {/if}
                {#if ref.yearSpan}<span class="lin-dates">{formatYearSpan(ref.yearSpan[0], ref.yearSpan[1])}</span>{/if}
              </span>
              {@render lineTrack(ref.yearSpan, false)}
            </div>
          {/each}
        {/snippet}
        {#if brief.predecessors.length > 0}
          <span class="sub-kicker">Before</span>
          {@render refRows(brief.predecessors, 1)}
        {/if}
        <div class="lin-row own">
          <span class="lin-line"><span class="lin-name">{brief.name}</span><span class="lin-dates">{formatYearSpan(brief.from, brief.to)}</span></span>
          {@render lineTrack([brief.from, brief.to], true)}
        </div>
        {#if brief.successors.length > 0}
          <span class="sub-kicker">After</span>
          {@render refRows(brief.successors, 0)}
        {/if}
      </div>
    </section>
  {/if}

  {#if brief.connectedWorld || (brief.graphLinks && brief.graphLinks.length > 0) || brief.noDocumentedLinksReason}
    <section id="connected" class="sec" aria-label="Connected world">
      <h2 class="gz-label">{@render mark("connected")}Connected world</h2>
      {#if brief.connectedWorld}
        <p class="connected-prose">{brief.connectedWorld}</p>
      {/if}
      {#if ((brief.graphLinks?.length ?? 0) > 0 || brief.noDocumentedLinksReason) && brief.graphLinksMeta}
        <ModelNote
          model={brief.graphLinksMeta.model}
          promptVersion={brief.graphLinksMeta.promptVersion}
        />
      {/if}
      {#if brief.graphLinks && brief.graphLinks.length > 0}
        {#if connectionArcs.length > 0}
          <figure class="connections-globe">
            <MiniGlobe center={brief.coords} arcs={connectionArcs} fit label={`${brief.name} and the realms it was linked to`} />
            <figcaption>Solid lines: trade, diplomacy, faith and learning. Dashed: war.</figcaption>
          </figure>
        {/if}
        <ul class="entry-list">
          {#each brief.graphLinks as edge (`edge-${edge.targetSlug}`)}
            {@const targetSlug = edge.targetSlug}
            <li class="entry-row">
              <div class="turn-head">
                <span class="sub-kicker inline-kicker">{edge.relation}</span>
                <a
                  href={polityHref(targetSlug)}
                  class="text-link inline-action turn-title"
                  onclick={(ev) => followPolity(ev, targetSlug)}
                >
                  {edge.targetName} →
                </a>
                <span class="gz-aside tabular">{edge.yearLabel}</span>
                {@render citeRefs(edge.citations)}
              </div>
              <p class="entry-detail">{edge.summary}</p>
            </li>
          {/each}
        </ul>
      {:else if brief.noDocumentedLinksReason}
        <p class="no-links-reason">{brief.noDocumentedLinksReason}</p>
      {/if}
    </section>
  {/if}

  <RabbitHoleStrip
    wikiLinks={brief.wikiLinks}
    backlinks={brief.backlinks}
    onSelectDossier={(slug) => onSelectDossier(slug)}
    onSelectPolity={(slug) => onSelectPolity(slug)}
    {onPeekEntity}
  />

  {#if showSources}
    <section id="polity-sources" class="sec sources-sec" aria-label="Cited sources">
      <h2 class="gz-label">Sources &amp; provenance</h2>
      <ol class="sources-list">
        {#each brief.sources as src, idx (src.id)}
          <li>
            <span class="src-num tabular">{idx + 1}.</span>
            <div class="src-meta">
              <a href={src.url} target="_blank" rel="noreferrer" class="text-link">{src.title}</a>
              <span class="gz-meta">{src.source} · {src.license}</span>
            </div>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if mode === "dossier-tab"}
    <div class="dossier-cta">
      {#if onSwitchToBriefing}
        <button type="button" class="gz-action primary" onclick={onSwitchToBriefing}>
          <span class="gz-medal"><Icon name="arrow" size={18} /></span>
          Continue to the {formatYear(focalYear ?? brief.peakYear)} briefing →
        </button>
      {/if}
      <button
        type="button"
        class="text-link"
        onclick={() => onSelectPolity(brief.slug, focalYear)}
      >
        Open full {brief.name} record
      </button>
    </div>
  {/if}
  <!-- Who drafted this and from what: a colophon at the end, not a banner over the reading. -->
  <div class="provenance colophon">
    <ProvenanceSeal
      drafted={provenance.drafted}
      sources={brief.sources.length}
      href="#polity-sources"
      model={provenance.model}
      promptVersion={provenance.promptVersion}
      secondary={provenance.secondary}
      extras={provenance.extras}
    />
  </div>
</div>

<style>
  .provenance {
    margin: 36px 0 8px;
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }
  .reading,
  .reading-next {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.68;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
  }
  .compact-nav {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0 0 8px;
  }
  .jump-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    padding: 10px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .broadsheet-link {
    align-self: flex-start;
  }
  .rabbit-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 18px;
    margin-top: 10px;
  }
  .rabbit-kicker {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .rabbit-link {
    border: 0;
    padding: 8px 0;
    background: none;
    cursor: pointer;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.3;
    color: var(--lapis);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }
  .rabbit-link:hover {
    color: var(--rubric-ink);
    text-decoration-color: currentColor;
  }
  .more-btn {
    margin-top: 10px;
    display: inline-block;
  }
  .essay-fold {
    margin-top: 6px;
  }
  .essay-fold summary {
    list-style: none;
    display: inline-block;
    user-select: none;
  }
  .essay-fold summary::-webkit-details-marker {
    display: none;
  }
  .essay-fold[open] summary {
    margin-bottom: 6px;
  }
  .jump-btn {
    font: var(--type-label);
    border: 0;
    padding: 2px 0;
    background: none;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--ink-2);
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 4px;
    transition: color 160ms ease, text-decoration-color 160ms ease;
  }
  .jump-btn:hover {
    color: var(--rubric-ink);
    text-decoration-color: currentColor;
  }
  .sec {
    margin: 36px 0 0;
    padding-top: 14px;
    border-top: 1px solid var(--ink);
  }
  .sec h2 {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin: 0 0 14px;
    color: var(--ink-2);
  }
  .sec-n {
    font-size: var(--fs-dek);
  }
  .entry-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .entry-row {
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
  }
  .entry-row:last-child {
    border-bottom: none;
  }
  .ruler-fallback {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }
  .entry-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .entry-head strong,
  .ruler-fallback strong {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  .entry-sub {
    margin: 3px 0 5px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .entry-detail {
    margin: 5px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.6;
    color: var(--reading);
  }
  .callout-detail {
    margin: 10px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .outcome-line {
    margin: 6px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.48;
    color: var(--ink-2);
  }
  .outcome-line strong {
    font-weight: 500;
    color: var(--ink);
  }
  .inline-peek {
    margin-top: 6px;
    display: inline-block;
  }
  .ruler-jump {
    margin-left: 8px;
  }
  .turn-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .turn-date,
  .turn-date-static {
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .turn-date {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    transition: color var(--t-quick) var(--ease);
  }
  .turn-date:hover {
    color: var(--rubric-ink);
  }
  .turn-title {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  .sub-kicker {
    font: var(--type-label);
    display: block;
    margin: 0 0 6px;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .inline-kicker {
    display: inline;
    margin: 0;
  }
  .balance-stack {
    display: grid;
    gap: 18px;
  }
  .balance-col.reckoning {
    padding-top: 12px;
    border-top: 1px solid var(--line-strong);
  }
  .balance-col.reckoning .sub-kicker {
    color: var(--rubric-ink);
  }
  .cuts-list {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .cut-card {
    padding: 10px 0 12px;
    border-bottom: 1px solid var(--line);
  }
  .cut-card:last-child {
    border-bottom: none;
  }
  .lens-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .cut-title {
    margin: 0 0 6px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  .lenses-block.after-cuts {
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .closer-look {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.56;
    color: var(--ink-2);
  }
  .connected-prose {
    margin: 0 0 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
  }
  .no-links-reason {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--muted);
  }
  .cites {
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .cite-ref {
    color: var(--rubric-ink);
    text-decoration: none;
    margin-left: 2px;
  }
  .ledger {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 24px;
  }
  .ledger-row {
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .ledger-row dt {
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ledger-row dd {
    margin: 3px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink);
  }
  .lineage .sub-kicker {
    display: block;
    margin: 16px 0 2px;
  }
  .lin-scale {
    display: flex;
    justify-content: space-between;
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .lin-row {
    padding: 7px 0 6px;
  }
  .lin-row.own {
    margin-top: 14px;
    padding: 9px 0 8px;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--ink);
  }
  .lin-line {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }
  .lin-name {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink);
  }
  .own .lin-name {
    font-size: var(--fs-text);
    font-weight: 500;
  }
  .lin-link {
    cursor: pointer;
    text-decoration: none;
    transition: color 160ms ease;
  }
  .lin-link:hover {
    color: var(--rubric-ink);
  }
  .lin-dates {
    flex: none;
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .lin-track {
    position: relative;
    display: block;
    height: 7px;
    margin-top: 5px;
  }
  .lin-track::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 3px;
    border-top: 1px solid var(--line);
  }
  .lin-span {
    position: absolute;
    top: 2px;
    height: 3px;
    background: var(--ink-2);
  }
  .lin-span.own {
    top: 1px;
    height: 5px;
    background: var(--rubric);
  }
  .inline-action {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    font: inherit;
    color: var(--ink);
    text-align: left;
  }
  .inline-action:hover {
    color: var(--rubric-ink);
  }
  .sources-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .sources-list li {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .src-num {
    font-size: var(--fs-data);
    color: var(--muted);
    flex-shrink: 0;
  }
  .src-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .dossier-cta {
    margin-top: 28px;
    padding-top: 18px;
    border-top: 1px solid var(--ink);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 18px;
  }
  .connections-globe {
    max-width: 340px;
    margin: 8px auto 22px;
  }
  .connections-globe figcaption {
    margin-top: 8px;
    text-align: center;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    color: var(--muted);
  }
</style>
