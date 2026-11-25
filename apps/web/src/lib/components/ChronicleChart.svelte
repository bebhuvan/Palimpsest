<script lang="ts">
import {
  type DossierSummary,
  formatYear,
  REGION_LABELS,
  SLIDER_MAX,
  WORLD_REGIONS,
  type Year,
  yearToWarpedSlider,
} from "@palimpsest/schema";
import { titleParts } from "#lib/dossier-view.ts";
import { REGION_TONE } from "#lib/glaze.ts";

interface Props {
  dossiers: readonly DossierSummary[];
}

const { dossiers }: Props = $props();

/*
 * A chart of history after Joseph Priestley's of 1765: time runs across, the world's regions run
 * down as ruled bands, and every dossier sits in its band at its year. The scale is the globe's
 * own, wider in recent centuries, so the chart and the timeline agree.
 */
const ERAS = [
  { label: "Ancient world", from: -3400, to: 500 },
  { label: "Medieval", from: 500, to: 1500 },
  { label: "Early modern", from: 1500, to: 1800 },
  { label: "Modern", from: 1800, to: 2024 },
] as const;
const AXIS = [-3000, -2000, -1000, 1, 500, 1000, 1500, 1800, 2000];
const ROW = 66;
const TOP = 34;
/** Average advance of a 14px Newsreader character, for fitting names without measuring. */
const CHAR_W = 6.7;

let width = $state(1100);
let hover = $state<string | null>(null);

const narrow = $derived(width < 640);
const left = $derived(narrow ? 0 : 168);
const right = $derived(width - 12);
const x = (y: number) => left + (yearToWarpedSlider(y as Year) / SLIDER_MAX) * (right - left);

const rows = $derived(
  WORLD_REGIONS.map((region, i) => {
    const y = TOP + i * ROW + ROW / 2 + (narrow ? 8 : 0);
    const items = dossiers
      .filter((d) => d.region === region)
      .sort((a, b) => a.focalYear - b.focalYear)
      .map((d) => ({ d, x: x(d.focalYear), place: titleParts(d.title).place }));
    // Names take the lane above the rule, then the lane below; a name with no room is left to its mark.
    const lanes: number[] = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
    const named = narrow
      ? []
      : items.flatMap((it) => {
          const w = it.place.length * CHAR_W;
          const lo = it.x - w / 2;
          if (lo < left - 4 || lo + w > right + 8) return [];
          const lane = lanes.findIndex((end) => lo > end + 14);
          if (lane < 0) return [];
          lanes[lane] = lo + w;
          return [{ ...it, lane }];
        });
    return { region, y, items, named, tone: REGION_TONE[region] };
  }).filter((r) => r.items.length > 0),
);
/** Labels along a line, each kept only where it clears the one before it. */
function spaced<T>(items: readonly T[], at: (t: T) => number, text: (t: T) => string, charW: number): T[] {
  let end = Number.NEGATIVE_INFINITY;
  return items.filter((t) => {
    const w = text(t).length * charW;
    const lo = at(t) - w / 2;
    if (lo < end + 12 || lo < -4 || lo + w > width + 4) return false;
    end = lo + w;
    return true;
  });
}
const axisYear = (a: number) => (a === 1 ? "1 CE" : formatYear(a as Year));
const axis = $derived(spaced(AXIS, x, axisYear, 7.2));
const eraNames = $derived(spaced(ERAS, (e) => (x(e.from) + x(e.to)) / 2, (e) => e.label, 10.2));
const height = $derived(TOP + rows.length * ROW + (narrow ? 44 : 36));
</script>

<figure class="chart" bind:clientWidth={width}>
  <svg {width} {height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Chart of ${dossiers.length} dossiers by region and year`}>
    {#each ERAS as e (e.label)}
      {#if e.from > -3400}<line x1={x(e.from)} x2={x(e.from)} y1={TOP - 22} y2={height - 26} class="era-edge" />{/if}
    {/each}
    {#each eraNames as e (e.label)}
      <text x={(x(e.from) + x(e.to)) / 2} y={TOP - 14} text-anchor="middle" class="era">{e.label}</text>
    {/each}
    {#each rows as r (r.region)}
      <g style:--deep={r.tone.deep}>
        {#if narrow}
          <text x="0" y={r.y - 14} class="region-n">{REGION_LABELS[r.region]}</text>
        {:else}
          <text x="0" y={r.y + 5} class="region">{REGION_LABELS[r.region]}</text>
        {/if}
        <line x1={left} x2={right} y1={r.y} y2={r.y} class="rule" />
        {#each r.named as n (n.d.slug)}
          <text
            x={n.x}
            y={n.lane === 0 ? r.y - 12 : r.y + 23}
            text-anchor="middle"
            class="name"
            class:hot={hover === n.d.slug}>{n.place}</text
          >
        {/each}
        {#each r.items as it (it.d.slug)}
          <a
            href={`/dossier/${it.d.slug}`}
            aria-label={`${it.d.title}, ${formatYear(it.d.focalYear)}`}
            onmouseenter={() => (hover = it.d.slug)}
            onmouseleave={() => (hover = null)}
            onfocus={() => (hover = it.d.slug)}
            onblur={() => (hover = null)}
          >
            <title>{formatYear(it.d.focalYear)}: {it.d.title}</title>
            <circle cx={it.x} cy={r.y} r="11" class="hit" />
            <path d={`M${it.x} ${r.y - 5.5}l5.5 5.5-5.5 5.5-5.5-5.5z`} class="mark" class:hot={hover === it.d.slug} />
          </a>
        {/each}
      </g>
    {/each}
    <line x1={left} x2={right} y1={height - 26} y2={height - 26} class="axis" />
    {#each AXIS as a (a)}
      <line x1={x(a)} x2={x(a)} y1={height - 26} y2={height - 20} class="axis" />
    {/each}
    {#each axis as a (a)}
      <text x={x(a)} y={height - 4} text-anchor="middle" class="year">{axisYear(a)}</text>
    {/each}
  </svg>
</figure>

<style>
  .chart {
    margin: 0;
  }
  svg {
    display: block;
    overflow: visible;
  }
  .era {
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    fill: var(--muted);
  }
  .era-edge {
    stroke: var(--ink);
    stroke-width: 0.6;
    stroke-dasharray: 1 3;
    opacity: 0.55;
  }
  .region {
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    fill: var(--deep);
  }
  .region-n {
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    fill: var(--deep);
  }
  .rule {
    stroke: var(--deep);
    stroke-width: 1;
    opacity: 0.4;
  }
  .name {
    font-family: var(--serif);
    font-size: 14px;
    fill: var(--ink-2);
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 5px;
    stroke-linejoin: round;
    pointer-events: none;
    transition: fill 160ms ease;
  }
  .name.hot {
    fill: var(--rubric);
  }
  .hit {
    fill: transparent;
  }
  .mark {
    fill: var(--deep);
    stroke: var(--paper);
    stroke-width: 1.4;
    transition: fill 160ms ease;
  }
  .mark.hot {
    fill: var(--rubric);
  }
  a:focus-visible .mark {
    stroke: var(--rubric);
    stroke-width: 2;
  }
  .axis {
    stroke: var(--ink);
    stroke-width: 1;
  }
  .year {
    font-family: var(--serif);
    font-size: 14px;
    fill: var(--ink-2);
    font-variant-numeric: oldstyle-nums;
  }
</style>
