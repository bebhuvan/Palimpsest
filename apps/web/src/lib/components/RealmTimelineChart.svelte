<script lang="ts">
import { tick } from "svelte";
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
 * The realm as a register on one scale of years: names and dates in a steady column on the left
 * (wrapping, never cut short), every bar on one track to the right under an axis of round years;
 * the year being read as one vermilion line down the track, the reign that holds it in ink.
 * On a narrow column the name sits above a full-width track, and the year is a short vermilion
 * mark on each track, so the line never crosses a name. Wars and turning points
 * are a dated list beneath, keyed brick for war and crisis. Any row opens its note below.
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

let caption = $state<HTMLElement | undefined>();

// The note sits below the whole events list; in a realm with many wars it would open off screen.
async function toggle(id: string): Promise<void> {
  selectedId = selectedId === id ? null : id;
  await tick();
  caption?.scrollIntoView({ block: "nearest" });
}

/** Does this ruler hold the year being read? */
function holds(r: RealmRulerBar): boolean {
  const y = timeline.focalYear;
  return y !== undefined && r.spans.some(([a, b]) => a <= y && y <= b);
}


function rulerJumpYear(r: RealmRulerBar): Year {
  return r.spans[0]?.[0] ?? timeline.minYear;
}
</script>

{#snippet lanes(list: readonly RealmRulerBar[], kind: "reign" | "court")}
  <ol class="lanes">
    {#each list as r (r.id)}
      <li>
        <button
          type="button"
          class="lane"
          class:court={kind === "court"}
          class:holds={holds(r)}
          aria-pressed={selectedId === r.id}
          onclick={() => toggle(r.id)}
        >
          <span class="lane-label">
            <span class="name">{r.name}</span>
            <span class="dates">{compactDate(r)}</span>
          </span>
          <span class="bar-track" aria-hidden="true">
            {#each r.spans as [a, b], k (k)}
              <span
                class="bar"
                class:consort={r.isConsort}
                style:left={`${pct(a)}%`}
                style:width={`max(4px, ${pct(b) - pct(a)}%)`}
              ></span>
            {/each}
            {#if timeline.focalPct !== undefined}
              <span class="now-mark" style:left={`${timeline.focalPct}%`}></span>
            {/if}
          </span>
        </button>
      </li>
    {/each}
  </ol>
{/snippet}

<figure class="realm-chart" style:--deep={REGION_TONE[region].deep}>
  <div class="plot">
    {#if timeline.focalPct !== undefined}
      <span class="now-line" style:--f={timeline.focalPct / 100} aria-hidden="true"></span>
    {/if}
    <div class="axis" aria-hidden="true">
      {#each timeline.ticks as t, i (t)}
        <span
          class="tick"
          class:first={i === 0 && pct(t) < 6}
          class:last={i === timeline.ticks.length - 1 && pct(t) > 94}
          class:hidden={timeline.focalPct !== undefined && Math.abs(pct(t) - timeline.focalPct) < 16}
          style:left={`${pct(t)}%`}>{formatYear(t).replace(/\s+CE$/, "")}</span>
      {/each}
      {#if timeline.focalYear !== undefined && timeline.focalPct !== undefined}
        <span class="tick reading" style:left={`${timeline.focalPct}%`}>{formatYear(timeline.focalYear)}</span>
      {/if}
    </div>

    {#if reigns.length > 0}
      <h4 class="kicker">Rulers</h4>
      {@render lanes(reigns, "reign")}
    {/if}
    {#if court.length > 0}
      <h4 class="kicker">At court</h4>
      {@render lanes(court, "court")}
    {/if}

  </div>

  {#if timeline.events.length > 0}
    <h4 class="kicker">Wars &amp; turning points</h4>
    <ol class="events">
      {#each timeline.events as ev (ev.id)}
        <li>
          <button type="button" class="event" aria-pressed={selectedId === ev.id} onclick={() => toggle(ev.id)}>
            <span class="key" class:crisis={ev.isMilitaryOrCrisis} aria-hidden="true"></span>
            <span class="year">{formatYear(ev.year).replace(/\s+CE$/, "")}</span>
            <span class="title">{ev.title}</span>
          </button>
        </li>
      {/each}
    </ol>
  {/if}

  {#if selectedRuler || selectedEvent}
  <figcaption class="caption-strip" bind:this={caption}>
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
    padding: 0;
    container-type: inline-size;
  }
  /* The plot: a label column and a track. The axis, the bars and the year line all
     live on the track, so every mark shares one scale. */
  .plot {
    --lab: 42%;
    position: relative;
    padding-bottom: 4px;
  }
  .now-line {
    position: absolute;
    top: 18px;
    bottom: 0;
    left: calc(var(--lab) + (100% - var(--lab)) * var(--f));
    width: 1px;
    margin-left: -0.5px;
    background: color-mix(in srgb, var(--rubric) 70%, transparent);
    pointer-events: none;
  }
  .axis {
    position: relative;
    height: 26px;
    margin-left: var(--lab);
    border-bottom: 1px solid var(--ink);
  }
  .tick {
    position: absolute;
    bottom: 6px;
    transform: translateX(-50%);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
    color: var(--faint);
    white-space: nowrap;
  }
  .tick.first {
    transform: none;
  }
  .tick.last {
    transform: translateX(-100%);
  }
  .tick.hidden {
    visibility: hidden;
  }
  .tick.reading {
    bottom: 5px;
    padding: 0 5px;
    background: var(--paper);
    font-family: var(--serif);
    font-size: var(--fs-data);
    font-style: italic;
    color: var(--rubric-ink);
  }
  .kicker {
    position: relative;
    margin: 20px 0 6px;
    font: var(--type-label);
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--faint);
  }
  .lanes,
  .events {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* A reign: its name and years in the label column, its bar on the track, on one baseline. */
  .lane {
    display: grid;
    grid-template-columns: var(--lab) minmax(0, 1fr);
    align-items: center;
    width: 100%;
    padding: 7px 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .lane-label {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 8px;
    padding-right: 14px;
  }
  .name {
    min-width: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.25;
    color: var(--ink-2);
    transition: color var(--t-quick) ease;
  }
  .lane.court .name {
    font-style: italic;
  }
  .dates {
    flex: none;
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  /* Each track carries a hairline for the realm's whole span, so a short reign reads as a place
     on a line rather than a fleck in white space. */
  .bar-track {
    position: relative;
    display: block;
    height: 6px;
    background: linear-gradient(var(--line), var(--line)) 0 50% / 100% 1px no-repeat;
  }
  .bar {
    position: absolute;
    top: 0;
    height: 6px;
    background: color-mix(in srgb, var(--ink) 30%, var(--paper));
    transition: background var(--t-quick) ease;
  }
  .now-mark {
    display: none;
    position: absolute;
    top: -5px;
    bottom: -5px;
    width: 1px;
    margin-left: -0.5px;
    background: var(--rubric);
  }
  .lane.court .bar {
    top: 2px;
    height: 2px;
  }
  .bar.consort {
    background: none;
    border-top: 2px dotted var(--line-strong);
  }
  .lane.holds .name {
    color: var(--ink);
    font-weight: 500;
  }
  .lane.holds .bar {
    background: var(--ink);
  }
  .lane:hover .name,
  .lane[aria-pressed="true"] .name {
    color: var(--rubric-ink);
  }
  .lane:hover .bar,
  .lane[aria-pressed="true"] .bar {
    background: var(--rubric);
  }
  /* The list's key: the same tick, so a row and its mark read as one. */
  .key {
    flex: none;
    align-self: center;
    width: 2px;
    height: 12px;
    background: var(--ink-2);
  }
  .key.crisis {
    background: var(--lens-shocks);
  }
  .events {
    margin-top: 6px;
  }
  .events li + li {
    border-top: 1px solid var(--line);
  }
  .event {
    display: flex;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    min-height: var(--touch);
    padding: 8px 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .year {
    flex: none;
    min-width: 2.6em;
    font-size: var(--fs-data);
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .title {
    flex: 1;
    min-width: 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.35;
    color: var(--ink);
    transition: color var(--t-quick) ease;
  }
  .event:hover .title,
  .event[aria-pressed="true"] .title {
    color: var(--rubric-ink);
  }
  .lane:focus-visible,
  .event:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }
  /* A narrow column: the name over a full-width track. */
  @container (max-width: 560px) {
    .plot {
      --lab: 0%;
    }
    .now-line {
      display: none;
    }
    .now-mark {
      display: block;
    }
    .lane {
      grid-template-columns: minmax(0, 1fr);
      row-gap: 10px;
      padding: 10px 0 14px;
      border-bottom: 0;
    }
    .lane-label {
      padding-right: 0;
    }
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
