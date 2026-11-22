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
  /** The route being read in the list beside the chart, drawn in vermilion above the rest. */
  highlight: string | null;
  onHover: (slug: string | null) => void;
}

const { routes, highlight, onHover }: Props = $props();

/** A flat plate cropped to the inhabited latitudes, like a world chart in an atlas. */
const W = 1000;
const NORTH = 76;
const SOUTH = -56;
const H = Math.round((W * (NORTH - SOUTH)) / 360);
const x = (lon: number) => ((lon + 180) / 360) * W;
const y = (lat: number) => ((NORTH - lat) / (NORTH - SOUTH)) * H;

let land = $state<[number, number][][]>([]);

onMount(() => {
  void loadLand().then((rings) => {
    land = rings;
  });
});

const landPath = $derived(
  land
    .map((ring) => ring.map(([lon, lat], i) => `${i ? "L" : "M"}${x(lon).toFixed(1)} ${y(lat).toFixed(1)}`).join("") + "Z")
    .join(""),
);

const graticule = $derived([
  ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => `M${x(lon)} 0V${H}`),
  ...[60, 30, 0, -30].map((lat) => `M0 ${y(lat)}H${W}`),
]);

/** Each leg bows gently to one side, as a voyage drawn by hand rather than a ruled line. */
const drawn = $derived(
  routes.map((r) => {
    const pts = r.stops.map(([lon, lat]) => [x(lon), y(lat)] as const);
    let d = "";
    pts.forEach(([px, py], i) => {
      if (i === 0) {
        d = `M${px.toFixed(1)} ${py.toFixed(1)}`;
        return;
      }
      const [qx, qy] = pts[i - 1] ?? [px, py];
      const bow = 0.18;
      const cx = (qx + px) / 2 - (py - qy) * bow;
      const cy = (qy + py) / 2 + (px - qx) * bow;
      d += `Q${cx.toFixed(1)} ${cy.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
    });
    return { ...r, d, pts };
  }),
);
const ordered = $derived([...drawn].sort((a, b) => Number(a.slug === highlight) - Number(b.slug === highlight)));
</script>

<figure class="plate">
  <svg class="engraved" viewBox={`-14 -14 ${W + 28} ${H + 28}`} role="img" aria-label={`World chart with the routes of ${routes.length} everyday things`}>
    <rect x="-10" y="-10" width={W + 20} height={H + 20} class="neat" />
    <rect x="-14" y="-14" width={W + 28} height={H + 28} class="neat thin" />
    <clipPath id="plate-clip"><rect x="0" y="0" width={W} height={H} /></clipPath>
    <rect x="0" y="0" width={W} height={H} class="sea" />
    <g clip-path="url(#plate-clip)">
      {#each graticule as g, i (i)}<path d={g} class="graticule" />{/each}
      {#each [9, 5] as w (w)}
        <path d={landPath} class="ripple" stroke-width={w} />
        <path d={landPath} class="ripple-gap" stroke-width={w - 1} />
      {/each}
      <path d={landPath} class="coast" />
      <path d={landPath} class="land" />
    </g>
    {#each ordered as r (r.slug)}
      <a
        href={`/trail/${r.slug}`}
        aria-label={r.label}
        class="route"
        class:on={r.slug === highlight}
        class:dim={highlight !== null && r.slug !== highlight}
        onmouseenter={() => onHover(r.slug)}
        onmouseleave={() => onHover(null)}
        onfocus={() => onHover(r.slug)}
        onblur={() => onHover(null)}
      >
        <path d={r.d} class="leg-hit" />
        <path d={r.d} class="leg" />
        {#each r.pts as [px, py], k (k)}
          <path d={`M${px} ${py - 4.5}l4.5 4.5-4.5 4.5-4.5-4.5z`} class="stop" class:first={k === 0} />
        {/each}
      </a>
    {/each}
  </svg>
</figure>

<style>
  .coast {
    stroke-width: 1.6;
  }
  .plate {
    margin: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .leg-hit {
    fill: none;
    stroke: transparent;
    stroke-width: 14;
    cursor: pointer;
  }
  .leg {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.7;
    opacity: 0.8;
    transition:
      opacity 200ms ease,
      stroke 200ms ease;
  }
  .stop {
    fill: var(--paper);
    stroke: var(--ink);
    stroke-width: 1.2;
  }
  .stop.first {
    fill: var(--ink);
  }
  .route.dim .leg,
  .route.dim .stop {
    opacity: 0.18;
  }
  .route.on .leg {
    stroke: var(--rubric);
    stroke-width: 2.4;
    opacity: 1;
  }
  .route.on .stop {
    stroke: var(--rubric);
  }
  .route.on .stop.first {
    fill: var(--rubric);
  }
</style>
