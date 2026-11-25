<script lang="ts">
import { formatYear, formatYearSpan, type WorldRegion, type Year } from "@palimpsest/schema";
import { REGION_TONE } from "#lib/glaze.ts";
import type {
  RealmEventKind,
  RealmRulerBar,
  RealmTimeline,
  RealmTimelineEvent,
} from "#lib/realm-timeline.ts";

interface Props {
  timeline: RealmTimeline;
  region: WorldRegion;
  onPeekEntity?: ((slug: string) => void) | undefined;
  onJumpYear?: ((year: Year) => void) | undefined;
}

const { timeline, region, onPeekEntity, onJumpYear }: Props = $props();

const EVENT_KIND_LABEL: Record<RealmEventKind, string> = {
  war: "War",
  "civil-war": "Civil war",
  rebellion: "Rebellion",
  siege: "Siege",
  treaty: "Treaty",
  shock: "Shock",
  milestone: "Milestone",
};

const ROW_H = 22;
const RULER_HDR = 16;
const EVENT_BAND = 46;
const AXIS_H = 26;

let width = $state(420);
let selectedId = $state<string | null>(null);
let hoveredId = $state<string | null>(null);

$effect(() => {
  timeline;
  selectedId = null;
  hoveredId = null;
});

const safeW = $derived(Math.max(260, width));
const narrow = $derived(safeW < 360);
const left = $derived(narrow ? 88 : 114);
const right = $derived(safeW - (narrow ? 68 : 84));
const trackW = $derived(Math.max(60, right - left));
const spanYears = $derived(Math.max(1, timeline.maxYear - timeline.minYear));

function xOf(y: number): number {
  const clamped = Math.max(timeline.minYear, Math.min(timeline.maxYear, y));
  return left + ((clamped - timeline.minYear) / spanYears) * trackW;
}

function clipText(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1).trimEnd()}…` : text;
}

function compactDate(r: RealmRulerBar): string {
  const cleaned = r.dateLabel.replace(/^r\.\s*(?:c\.\s*)?/i, "").trim();
  if (cleaned.length <= (narrow ? 11 : 14)) return cleaned;
  const first = r.spans[0];
  const last = r.spans[r.spans.length - 1];
  if (!first || !last) return clipText(cleaned, narrow ? 11 : 14);
  return formatYearSpan(first[0], last[1])
    .replace(/\s+CE$/, "")
    .replace(/\s+BCE$/, " BCE");
}

function shortYear(y: Year): string {
  return y < 0 ? `${-y} BCE` : `${y}`;
}

const hasRulers = $derived(timeline.rulers.length > 0);
const hasEvents = $derived(timeline.events.length > 0);
const rulersTop = $derived(hasRulers ? RULER_HDR : 4);
const eventsY = $derived(
  rulersTop + timeline.rulers.length * ROW_H + (hasRulers && hasEvents ? 22 : hasEvents ? 18 : 0),
);
const axisY = $derived(
  hasEvents
    ? eventsY + EVENT_BAND - 12
    : rulersTop + timeline.rulers.length * ROW_H + 8,
);
const height = $derived(axisY + AXIS_H);

const focalX = $derived(
  timeline.focalPct !== undefined ? left + (timeline.focalPct / 100) * trackW : null,
);

const spacedEvents = $derived.by(() => {
  const out: { ev: RealmTimelineEvent; x: number; lane: 0 | 1 }[] = [];
  const laneEnds = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const ev of timeline.events) {
    const x = xOf(ev.year);
    const label = shortYear(ev.year);
    const w = label.length * 6.2;
    const lo = x - w / 2;
    if (lo < left - 8 || lo + w > right + 8) continue;
    const lane = laneEnds[0] !== undefined && lo > laneEnds[0] + 10 ? 0 : laneEnds[1] !== undefined && lo > laneEnds[1] + 10 ? 1 : -1;
    if (lane === 0 || lane === 1) {
      laneEnds[lane] = lo + w;
      out.push({ ev, x, lane });
    }
  }
  return out;
});

const visibleTicks = $derived.by(() => {
  let end = Number.NEGATIVE_INFINITY;
  return timeline.ticks.filter((t) => {
    const tx = xOf(t);
    if (focalX !== null && Math.abs(tx - focalX) < 34) return false;
    const w = shortYear(t).length * 6.4;
    const lo = tx - w / 2;
    if (lo < end + 10 || lo < left - 18 || lo + w > right + 18) return false;
    end = lo + w;
    return true;
  });
});

const selectedRuler = $derived(
  selectedId ? timeline.rulers.find((r) => r.id === selectedId) ?? null : null,
);
const selectedEvent = $derived(
  selectedId ? timeline.events.find((e) => e.id === selectedId) ?? null : null,
);

function toggleSelect(id: string): void {
  selectedId = selectedId === id ? null : id;
}

function rulerJumpYear(r: RealmRulerBar): Year {
  return r.spans[0]?.[0] ?? timeline.minYear;
}
</script>

<figure
  class="realm-chart"
  bind:clientWidth={width}
  style:--deep={REGION_TONE[region].deep}
>
  <svg
    width={safeW}
    {height}
    viewBox={`0 0 ${safeW} ${height}`}
    role="img"
    aria-label="Realm timeline of rulers, wars, and turning points"
  >
    {#if hasRulers}
      <text x="0" y="10" class="track-kicker">Rulers &amp; lineage</text>
      {#each timeline.rulers as r, i (r.id)}
        {@const rowY = rulersTop + i * ROW_H + ROW_H / 2}
        {@const isActive = selectedId === r.id || hoveredId === r.id}
        <g
          class="row-group"
          role="button"
          tabindex="0"
          aria-pressed={selectedId === r.id}
          aria-label={`${r.name}, ${r.dateLabel}`}
          onclick={() => toggleSelect(r.id)}
          onkeydown={(ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              toggleSelect(r.id);
            }
          }}
          onmouseenter={() => (hoveredId = r.id)}
          onmouseleave={() => (hoveredId = null)}
        >
          <title>{r.name} ({r.role}) — {r.dateLabel}</title>
          <line x1={left} x2={right} y1={rowY} y2={rowY} class="guide" />
          <text x="0" y={rowY + 4} class="r-name" class:hot={isActive}>
            {clipText(r.name, narrow ? 13 : 16)}
          </text>
          {#each r.spans as [s0, s1], k (k)}
            {@const x0 = xOf(s0)}
            {@const x1 = xOf(s1)}
            {@const barW = Math.max(4, x1 - x0)}
            <rect
              x={x0}
              y={rowY - 3.5}
              width={barW}
              height="7"
              rx="1"
              class="r-bar"
              class:reign={r.isReign && !r.isConsort}
              class:lifespan={!r.isReign && !r.isConsort}
              class:consort={r.isConsort}
              class:hot={isActive}
            />
          {/each}
          <text x={safeW} y={rowY + 3.5} text-anchor="end" class="r-date tabular">
            {compactDate(r)}
          </text>
          <rect x="0" y={rowY - ROW_H / 2} width={safeW} height={ROW_H} class="hit" />
        </g>
      {/each}
    {/if}

    {#if hasEvents}
      <text x="0" y={eventsY - 14} class="track-kicker">Wars &amp; turning points</text>
      <line x1={left} x2={right} y1={eventsY} y2={eventsY} class="ev-rule" />
      {#each spacedEvents as lbl (`lbl-${lbl.ev.id}`)}
        <text
          x={lbl.x}
          y={lbl.lane === 0 ? eventsY - 9 : eventsY + 18}
          text-anchor="middle"
          class="ev-yr tabular"
          class:hot={selectedId === lbl.ev.id || hoveredId === lbl.ev.id}
        >
          {shortYear(lbl.ev.year)}
        </text>
      {/each}
      {#each timeline.events as ev (ev.id)}
        {@const ex = xOf(ev.year)}
        {@const isActive = selectedId === ev.id || hoveredId === ev.id}
        <g
          class="ev-group"
          role="button"
          tabindex="0"
          aria-pressed={selectedId === ev.id}
          aria-label={`${ev.title}, ${ev.dateLabel}`}
          onclick={() => toggleSelect(ev.id)}
          onkeydown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleSelect(ev.id);
            }
          }}
          onmouseenter={() => (hoveredId = ev.id)}
          onmouseleave={() => (hoveredId = null)}
        >
          <title>{ev.dateLabel}: {ev.title}</title>
          {#if ev.endYear !== undefined && ev.endYear > ev.year}
            <line
              x1={ex}
              x2={xOf(ev.endYear)}
              y1={eventsY}
              y2={eventsY}
              class={ev.isMilitaryOrCrisis ? "ev-span crisis" : "ev-span"}
            />
          {/if}
          {#if ev.isMilitaryOrCrisis}
            <path
              d={`M${ex} ${eventsY - 5}l5 5-5 5-5-5z`}
              class="ev-diamond"
              class:hot={isActive}
            />
          {:else}
            <circle cx={ex} cy={eventsY} r="4" class="ev-dot" class:hot={isActive} />
          {/if}
          <circle cx={ex} cy={eventsY} r="11" class="hit" />
        </g>
      {/each}
    {/if}

    {#if focalX !== null && timeline.focalYear !== undefined}
      <line
        x1={focalX}
        x2={focalX}
        y1={hasRulers ? rulersTop : eventsY - 12}
        y2={axisY}
        class="focal-line"
      />
      <text x={focalX} y={axisY + 18} text-anchor="middle" class="focal-lbl tabular">
        {formatYear(timeline.focalYear)}
      </text>
    {/if}

    <line x1={left} x2={right} y1={axisY} y2={axisY} class="axis" />
    {#each timeline.ticks as t (t)}
      <line x1={xOf(t)} x2={xOf(t)} y1={axisY} y2={axisY + 4} class="axis" />
    {/each}
    {#each visibleTicks as t (t)}
      <text x={xOf(t)} y={axisY + 18} text-anchor="middle" class="axis-lbl tabular">
        {shortYear(t)}
      </text>
    {/each}
  </svg>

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
    {:else}
      <p class="cap-hint">
        <span class="key-mark crisis" aria-hidden="true">◆</span> War or shock ·
        <span class="key-mark milestone" aria-hidden="true">●</span> Milestone ·
        Select any reign or marker to inspect.
      </p>
    {/if}
  </figcaption>
</figure>

<style>
  .realm-chart {
    margin: 22px 0 24px;
    padding: 14px 0 0;
    border-top: 1px solid var(--ink);
  }
  svg {
    display: block;
    overflow: visible;
  }
  .track-kicker {
    font-family: var(--sans);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    fill: var(--muted);
  }
  .guide {
    stroke: var(--line);
    stroke-width: 1;
  }
  .r-name {
    font-family: var(--serif);
    font-size: 13px;
    fill: var(--ink);
    transition: fill 150ms ease;
  }
  .r-name.hot {
    fill: var(--rubric);
  }
  .r-date {
    font-family: var(--sans);
    font-size: 11px;
    fill: var(--muted);
  }
  .r-bar.reign {
    fill: var(--deep);
    transition: fill 150ms ease;
  }
  .r-bar.lifespan {
    fill: var(--paper);
    stroke: var(--deep);
    stroke-width: 1.25;
  }
  .r-bar.consort {
    fill: color-mix(in srgb, var(--deep) 14%, transparent);
    stroke: var(--deep);
    stroke-width: 1;
    stroke-dasharray: 3 2;
  }
  .r-bar.hot.reign {
    fill: var(--rubric);
  }
  .r-bar.hot.lifespan,
  .r-bar.hot.consort {
    stroke: var(--rubric);
  }
  .row-group,
  .ev-group {
    cursor: pointer;
  }
  .row-group:focus-visible,
  .ev-group:focus-visible {
    outline: none;
  }
  .hit {
    fill: transparent;
  }
  .ev-rule {
    stroke: var(--line-strong);
    stroke-width: 1;
  }
  .ev-span {
    stroke: var(--ink);
    stroke-width: 2;
    opacity: 0.4;
  }
  .ev-span.crisis {
    stroke: var(--rubric);
    opacity: 0.55;
  }
  .ev-diamond {
    fill: var(--rubric);
    stroke: var(--paper);
    stroke-width: 1.2;
    transition: transform 150ms ease;
  }
  .ev-diamond.hot {
    stroke: var(--ink);
    stroke-width: 1.5;
  }
  .ev-dot {
    fill: var(--ink);
    stroke: var(--paper);
    stroke-width: 1.2;
  }
  .ev-dot.hot {
    fill: var(--rubric);
  }
  .ev-yr {
    font-family: var(--sans);
    font-size: 10.5px;
    fill: var(--muted);
    pointer-events: none;
  }
  .ev-yr.hot {
    fill: var(--rubric);
    font-weight: 600;
  }
  .focal-line {
    stroke: var(--rubric);
    stroke-width: 1.2;
    stroke-dasharray: 2 2;
  }
  .focal-lbl {
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    fill: var(--rubric);
  }
  .axis {
    stroke: var(--ink);
    stroke-width: 1;
  }
  .axis-lbl {
    font-family: var(--serif);
    font-size: 12px;
    fill: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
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
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
  }
  .cap-opponents {
    margin: 0 0 4px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 13.5px;
    color: var(--ink-2);
  }
  .cap-detail {
    margin: 0;
    font-family: var(--serif);
    font-size: 14px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .cap-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    margin-top: 8px;
  }
  .cap-hint {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 13.5px;
    color: var(--muted);
  }
  .key-mark.crisis {
    font-style: normal;
    color: var(--rubric);
  }
  .key-mark.milestone {
    font-style: normal;
    color: var(--ink);
  }
</style>
