<script lang="ts">
import { formatYear, formatYearSpan, type WorldRegion, type Year } from "@palimpsest/schema";
import { REGION_TONE } from "#lib/glaze.ts";
import type { RealmEventKind, RealmRulerBar, RealmTimeline } from "#lib/realm-timeline.ts";

interface Props {
  timeline: RealmTimeline;
  region: WorldRegion;
  onPeekEntity?: ((slug: string) => void) | undefined;
  onJumpYear?: ((year: Year) => void) | undefined;
}

const { timeline, region, onPeekEntity, onJumpYear }: Props = $props();

/*
 * A register of the realm, set as text so no name is ever cut short. Each row is a name and its
 * dates, with a fine line beneath on one shared scale of years; a vermilion tick on every line marks
 * the year being read, so the eye can run down the page and see who held power then. Wars and
 * turning points follow as a dated list on the same scale.
 */
const EVENT_KIND_LABEL: Record<RealmEventKind, string> = {
  war: "War",
  "civil-war": "Civil war",
  rebellion: "Rebellion",
  siege: "Siege",
  treaty: "Treaty",
  shock: "Shock",
  milestone: "Milestone",
};

let selectedId = $state<string | null>(null);

$effect(() => {
  timeline;
  selectedId = null;
});

const spanYears = $derived(Math.max(1, timeline.maxYear - timeline.minYear));
const pct = (y: number) =>
  ((Math.max(timeline.minYear, Math.min(timeline.maxYear, y)) - timeline.minYear) / spanYears) * 100;

const reigns = $derived(timeline.rulers.filter((r) => r.isReign && !r.isConsort));
const court = $derived(timeline.rulers.filter((r) => !r.isReign || r.isConsort));
const selectedRuler = $derived(timeline.rulers.find((r) => r.id === selectedId) ?? null);
const selectedEvent = $derived(timeline.events.find((e) => e.id === selectedId) ?? null);

function compactDate(r: RealmRulerBar): string {
  const first = r.spans[0];
  const last = r.spans.at(-1);
  if (!first || !last) return r.dateLabel;
  return formatYearSpan(first[0], last[1]).replace(/\s+CE$/, "");
}

function toggle(id: string): void {
  selectedId = selectedId === id ? null : id;
}

function rulerJumpYear(r: RealmRulerBar): Year {
  return r.spans[0]?.[0] ?? timeline.minYear;
}
</script>

{#snippet track(spans: readonly (readonly [number, number])[], kind: string)}
  <span class="track" aria-hidden="true">
    {#each spans as [a, b], k (k)}
      <span class={`span ${kind}`} style:left={`${pct(a)}%`} style:width={`max(2px, ${pct(b) - pct(a)}%)`}></span>
    {/each}
    {#if timeline.focalPct !== undefined}<span class="now" style:left={`${timeline.focalPct}%`}></span>{/if}
  </span>
{/snippet}

{#snippet rulerRows(list: readonly RealmRulerBar[], kind: string)}
  <ol class="rows">
    {#each list as r (r.id)}
      <li>
        <button type="button" class="row" aria-pressed={selectedId === r.id} onclick={() => toggle(r.id)}>
          <span class="line">
            <span class="name" class:kin={kind !== "reign"}>{r.name}</span>
            <span class="dates">{compactDate(r)}</span>
          </span>
          {@render track(r.spans, r.isConsort ? "consort" : kind)}
        </button>
      </li>
    {/each}
  </ol>
{/snippet}

<figure class="realm-chart" style:--deep={REGION_TONE[region].deep}>
  <div class="scale" aria-hidden="true">
    <span>{formatYear(timeline.minYear)}</span>
    {#if timeline.focalYear !== undefined}<span class="reading">{formatYear(timeline.focalYear)}</span>{/if}
    <span>{formatYear(timeline.maxYear)}</span>
  </div>

  {#if reigns.length > 0}
    <h4 class="kicker">Rulers</h4>
    {@render rulerRows(reigns, "reign")}
  {/if}
  {#if court.length > 0}
    <h4 class="kicker">At court</h4>
    {@render rulerRows(court, "life")}
  {/if}

  {#if timeline.events.length > 0}
    <h4 class="kicker">Wars &amp; turning points</h4>
    <ol class="rows">
      {#each timeline.events as ev (ev.id)}
        <li>
          <button type="button" class="row event" aria-pressed={selectedId === ev.id} onclick={() => toggle(ev.id)}>
            <span class="line">
              <span class="year">{formatYear(ev.year).replace(/\s+CE$/, "")}</span>
              <span class="title" class:crisis={ev.isMilitaryOrCrisis}>{ev.title}</span>
            </span>
            {@render track([[ev.year, ev.endYear ?? ev.year]], ev.isMilitaryOrCrisis ? "crisis" : "milestone")}
          </button>
        </li>
      {/each}
    </ol>
  {/if}

  {#if selectedRuler || selectedEvent}
  <figcaption class="caption-strip">
    {#if selectedRuler}
      <div class="cap-head">
        <span class="gz-label">{selectedRuler.role}{selectedRuler.dynastyBranch ? ` · ${selectedRuler.dynastyBranch}` : ""}</span>
        <span class="gz-aside tabular">{selectedRuler.dateLabel}</span>
      </div>
      <div class="cap-title">{selectedRuler.name}</div>
      {#if selectedRuler.humanDetail || selectedRuler.portrait}
        <p class="cap-detail">{selectedRuler.humanDetail ?? selectedRuler.portrait}</p>
      {/if}
      <div class="cap-actions">
        {#if onJumpYear}
          {@const jumpY = rulerJumpYear(selectedRuler)}
          <button type="button" class="text-link" onclick={() => onJumpYear(jumpY)}>
            Scrub globe to {formatYear(jumpY)}
          </button>
        {/if}
        {#if selectedRuler.entitySlug && onPeekEntity}
          {@const slug = selectedRuler.entitySlug}
          <button type="button" class="text-link" onclick={() => onPeekEntity(slug)}>
            Open record →
          </button>
        {/if}
      </div>
    {:else if selectedEvent}
      <div class="cap-head">
        <span class="gz-label">{EVENT_KIND_LABEL[selectedEvent.kind]}</span>
        <span class="gz-aside tabular">{selectedEvent.dateLabel}</span>
      </div>
      <div class="cap-title">{selectedEvent.title}</div>
      {#if selectedEvent.opponents}
        <p class="cap-opponents">{selectedEvent.opponents}</p>
      {/if}
      <p class="cap-detail">{selectedEvent.outcome ?? selectedEvent.summary}</p>
      <div class="cap-actions">
        {#if onJumpYear}
          {@const jumpY = selectedEvent.year}
          <button type="button" class="text-link" onclick={() => onJumpYear(jumpY)}>
            Scrub globe to {formatYear(jumpY)}
          </button>
        {/if}
        {#if selectedEvent.entitySlug && onPeekEntity}
          {@const slug = selectedEvent.entitySlug}
          <button type="button" class="text-link" onclick={() => onPeekEntity(slug)}>
            Open record →
          </button>
        {/if}
      </div>
    {/if}
  </figcaption>
  {/if}
</figure>

<style>
  .realm-chart {
    margin: 22px 0 24px;
    padding: 12px 0 0;
    border-top: 1px solid var(--ink);
  }
  .scale {
    display: flex;
    justify-content: space-between;
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .scale .reading {
    color: var(--rubric-ink);
  }
  .kicker {
    font: var(--type-label);
    margin: 18px 0 2px;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--ink);
  }
  .rows {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .row {
    display: block;
    width: 100%;
    padding: 7px 0 6px;
    border: 0;
    background: none;
    text-align: left;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .line {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }
  .name,
  .title {
    flex: 1;
    min-width: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.3;
    color: var(--ink);
    transition: color 150ms ease;
  }
  .name.kin {
    font-style: italic;
    color: var(--ink-2);
  }
  .title {
    font-size: var(--fs-small);
  }
  .dates,
  .year {
    flex: none;
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-variant-numeric: oldstyle-nums tabular-nums;
    color: var(--muted);
  }
  .year {
    order: -1;
    min-width: 3.2em;
  }
  .row:hover .name,
  .row:hover .title,
  .row[aria-pressed="true"] .name,
  .row[aria-pressed="true"] .title {
    color: var(--rubric-ink);
  }
  .row:focus-visible {
    outline: 1px solid var(--rubric);
    outline-offset: 2px;
  }
  /* The shared scale: a hairline for the realm's whole span, the row's own years drawn firm on it. */
  .track {
    position: relative;
    display: block;
    height: 7px;
    margin-top: 5px;
  }
  .track::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 3px;
    border-top: 1px solid var(--line);
  }
  .span {
    position: absolute;
    top: 2px;
    height: 3px;
    background: var(--ink);
  }
  .span.life,
  .span.consort {
    top: 3px;
    height: 0;
    border-top: 1px solid var(--ink-2);
    background: none;
  }
  .span.consort {
    border-top-style: dotted;
  }
  .span.crisis {
    background: var(--deep);
  }
  .span.milestone {
    background: var(--ink-2);
  }
  .row:hover .span,
  .row[aria-pressed="true"] .span {
    background: var(--rubric);
    border-color: var(--rubric);
  }
  .now {
    position: absolute;
    top: 0;
    width: 1px;
    height: 7px;
    background: var(--rubric);
  }
  .row.event .line {
    gap: 8px;
  }
  .caption-strip {
    margin-top: 10px;
    padding: 10px 0 12px;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .cap-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 4px 10px;
  }
  .cap-title {
    margin: 4px 0 4px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  .cap-opponents {
    margin: 0 0 4px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-data);
    color: var(--ink-2);
  }
  .cap-detail {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--ink-2);
  }
  .cap-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    margin-top: 8px;
  }
</style>
