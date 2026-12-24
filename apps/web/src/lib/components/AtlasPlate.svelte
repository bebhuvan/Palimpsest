<script lang="ts">
import { onMount } from "svelte";
import { loadLand } from "./MiniGlobe.svelte";

export interface PlateRoute {
  slug: string;
  label: string;
  stops: readonly (readonly [number, number])[];
}

interface Props {
  routes: readonly PlateRoute[];
  /** The route being read in the list beside the chart; the first route stands in when none is. */
  highlight: string | null;
  onHover: (slug: string | null) => void;
}

const { routes, highlight, onHover }: Props = $props();

/*
 * A world chart on the Equal Earth projection, so no continent is swollen by its latitude. Every
 * journey is drawn faintly, one over another, and the one being read is set firm in vermilion with
 * its stops numbered: the older routes show through beneath it, as on a palimpsest.
 */
const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;
const M = Math.sqrt(3) / 2;
const SCALE = 180;
const RAD = Math.PI / 180;

function project(lon: number, lat: number): [number, number] {
  const t = Math.asin(M * Math.sin(lat * RAD));
  const t2 = t * t;
  const t6 = t2 * t2 * t2;
  const x = (2 * Math.sqrt(3) * lon * RAD * Math.cos(t)) / (3 * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [x * SCALE, -y * SCALE];
}

/* Cropped to the inhabited latitudes: Antarctica holds no stops. */
const [, TOP] = project(0, 84);
const [, BOTTOM] = project(0, -58);
const [RIGHT] = project(180, 0);
const [NE_X] = project(180, 84);
const [SE_X] = project(180, -58);
const view = `${(-RIGHT - 8).toFixed(0)} ${(TOP - 8).toFixed(0)} ${(2 * RIGHT + 16).toFixed(0)} ${(BOTTOM - TOP + 16).toFixed(0)}`;

const outline = (() => {
  const east = Array.from({ length: 37 }, (_, i) => project(180, 90 - i * 5));
  const west = Array.from({ length: 37 }, (_, i) => project(-180, -90 + i * 5));
  return `M${[...east, ...west].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
})();

// Raw: the outline is replaced whole, never edited, and a deep proxy over ~7,700 points made
// every projection pay a proxy trap per coordinate (most of the home page's main-thread time).
let land = $state.raw<[number, number][][]>([]);
onMount(() => {
  void loadLand().then((rings) => {
    land = rings;
  });
});

/** A coast that crosses the date line runs on past 180° instead of jumping back across the chart. */
function unwrap(ring: [number, number][]): [number, number][] {
  let turn = 0;
  return ring.map(([lon, lat], i) => {
    const prev = ring[i - 1]?.[0] ?? lon;
    if (Math.abs(lon - prev) > 180) turn += lon < prev ? 360 : -360;
    return [lon + turn, lat];
  });
}

/** Each coast, and again one turn to the west where it ran on; the chart's own outline trims both. */
const landPath = $derived(
  land
    .flatMap((ring) => {
      const run = unwrap(ring);
      return run.some(([lon]) => lon > 180) ? [run, run.map(([lon, lat]): [number, number] => [lon - 360, lat])] : [run];
    })
    .map(
      (ring) =>
        `M${ring
          .map(([lon, lat]) => {
            const [x, y] = project(lon, lat);
            return `${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join("L")}Z`,
    )
    .join(""),
);

/** Each leg bows gently to one side, as a voyage drawn by hand rather than a ruled line. */
const drawn = $derived(
  routes.map((r) => {
    const pts = r.stops.map(([lon, lat]) => project(lon, lat));
    let d = "";
    pts.forEach(([px, py], i) => {
      if (i === 0) {
        d = `M${px.toFixed(1)} ${py.toFixed(1)}`;
        return;
      }
      const [qx, qy] = pts[i - 1] ?? [px, py];
      const cx = (qx + px) / 2 - (py - qy) * 0.18;
      const cy = (qy + py) / 2 + (px - qx) * 0.18;
      d += `Q${cx.toFixed(1)} ${cy.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
    });
    return { ...r, d, pts };
  }),
);
const shownSlug = $derived(highlight ?? drawn[0]?.slug ?? null);
const shown = $derived(drawn.find((r) => r.slug === shownSlug) ?? null);
</script>

<figure class="plate">
  <svg viewBox={view} role="img" aria-label={`World chart with the routes of ${routes.length} everyday things`}>
    <clipPath id="plate-sphere"><path d={outline} /></clipPath>
    <clipPath id="plate-crop"><rect x={-RIGHT - 2} y={TOP} width={2 * RIGHT + 4} height={BOTTOM - TOP} /></clipPath>
    <g clip-path="url(#plate-crop)">
      <path d={outline} class="sphere" />
      <path d={landPath} class="land" clip-path="url(#plate-sphere)" />
      <path d={outline} class="limb" />
    </g>
    <path d={`M${-NE_X} ${TOP}H${NE_X}M${-SE_X} ${BOTTOM}H${SE_X}`} class="limb" />
    {#each drawn as r (r.slug)}
      <a
        href={`/trail/${r.slug}`}
        aria-label={r.label}
        onmouseenter={() => onHover(r.slug)}
        onmouseleave={() => onHover(null)}
        onfocus={() => onHover(r.slug)}
        onblur={() => onHover(null)}
      >
        <path d={r.d} class="leg-hit" />
        <path d={r.d} class="leg" />
      </a>
    {/each}
    {#if shown}
      <g class="shown" aria-hidden="true">
        <path d={shown.d} class="leg-on" />
        {#each shown.pts as [px, py], k (k)}
          <circle cx={px} cy={py} r="4" class="stop" />
          <text x={px + 8} y={py - 7} class="stop-n">{k + 1}</text>
        {/each}
      </g>
    {/if}
  </svg>
  {#if shown}<figcaption>{shown.label}</figcaption>{/if}
</figure>

<style>
  .plate {
    margin: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .sphere {
    fill: var(--map-sea);
  }
  .land {
    fill: var(--map-land);
    stroke: var(--map-land);
    stroke-width: 0.8;
    stroke-linejoin: round;
  }
  .limb {
    fill: none;
    stroke: var(--map-edge);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .leg-hit {
    fill: none;
    stroke: transparent;
    stroke-width: 12;
    cursor: pointer;
  }
  .leg {
    fill: none;
    stroke: var(--night);
    stroke-width: 0.8;
    opacity: 0.24;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }
  .leg-on {
    fill: none;
    stroke: var(--rubric);
    stroke-width: 2.4;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .stop {
    fill: #fff;
    stroke: var(--rubric);
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
  }
  .stop-n {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
    fill: var(--map-place);
    paint-order: stroke;
    stroke: var(--map-halo);
    stroke-width: 4px;
  }
  figcaption {
    margin-top: 10px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    color: var(--ink-2);
  }
</style>
