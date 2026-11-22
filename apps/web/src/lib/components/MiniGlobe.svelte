<script lang="ts" module>
import { LandOutlineSchema } from "@atlas/schema";

let landPromise: Promise<[number, number][][]> | null = null;

/** One fetch per page load; a failure is logged and the globe draws without land. */
function loadLand(): Promise<[number, number][][]> {
  landPromise ??= fetch("/api/v1/land.json")
    .then(async (res) => {
      if (!res.ok) throw new Error(`land.json ${res.status}`);
      return LandOutlineSchema.parse(await res.json()).rings;
    })
    .catch((err: unknown) => {
      console.error("Land outline unavailable", err);
      return [];
    });
  return landPromise;
}
</script>

<script lang="ts">
import { type ConnectionArc, type Coords, greatCircleSegments } from "@atlas/schema";
import { onMount } from "svelte";

interface Props {
  center: Coords;
  arcs?: readonly ConnectionArc[];
  /** Places to mark without an arc, such as a record's home. */
  pins?: readonly { name: string; coords: Coords }[];
  label: string;
}

const { center, arcs = [], pins = [], label }: Props = $props();
const R = 240;
const RAD = Math.PI / 180;
let land = $state<[number, number][][]>([]);

onMount(() => {
  void loadLand().then((rings) => {
    land = rings;
  });
});

/** Like project(), but a point past the horizon is pinned to the limb so land clips cleanly. */
function projectClamped(pt: Coords): [number, number] {
  const o = orth(pt);
  const n = o.visible ? 1 : Math.hypot(o.x, o.y) || 1;
  return [R + (o.x / n) * R, R - (o.y / n) * R];
}

const landPath = $derived(
  land
    .filter((ring) => ring.some((pt) => project(pt) !== null))
    .map(
      (ring) =>
        `M${ring
          .map((pt) => {
            const [x, y] = projectClamped(pt);
            return `${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join("L")}Z`,
    )
    .join(""),
);

/** Orthographic projection centred on the dossier; `visible` is false on the far side. */
function orth([lon, lat]: Coords): { x: number; y: number; visible: boolean } {
  const l0 = center[0] * RAD;
  const p0 = center[1] * RAD;
  const l = lon * RAD;
  const p = lat * RAD;
  const cosC = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l - l0);
  const x = Math.cos(p) * Math.sin(l - l0);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l - l0);
  return { x, y, visible: cosC >= 0 };
}

function project(pt: Coords): [number, number] | null {
  const o = orth(pt);
  return o.visible ? [R + o.x * R, R - o.y * R] : null;
}

function pathOf(points: readonly Coords[]): string {
  let d = "";
  let pen = false;
  for (const pt of points) {
    const xy = project(pt);
    if (!xy) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${xy[0].toFixed(1)} ${xy[1].toFixed(1)}`;
    pen = true;
  }
  return d;
}

const graticule = $derived.by(() => {
  const lines: string[] = [];
  for (let lon = -180; lon < 180; lon += 20) {
    lines.push(pathOf(Array.from({ length: 37 }, (_, i) => [lon, -90 + i * 5] as Coords)));
  }
  for (let lat = -60; lat <= 60; lat += 20) {
    lines.push(pathOf(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, lat] as Coords)));
  }
  return lines.filter(Boolean);
});

const drawn = $derived(
  arcs.map((arc) => ({
    id: arc.id,
    d: greatCircleSegments(arc.from.coords, arc.to.coords)
      .map((seg) => pathOf(seg))
      .join(""),
    dashed: arc.kind === "conflict" || arc.kind === "plague",
  })),
);

/** Arc ends get dots; names come from pins when given, so one place is never labelled twice. */
const dots = $derived(
  arcs.flatMap((arc) => [arc.from.coords, arc.to.coords]).flatMap((c) => {
    const xy = project(c);
    return xy ? [xy] : [];
  }),
);

const ends = $derived.by(() => {
  const seen = new Map<string, { name: string; xy: [number, number] }>();
  for (const arc of pins.length > 0 ? [] : arcs) {
    for (const pin of [arc.from, arc.to]) {
      const xy = project(pin.coords);
      if (xy) seen.set(pin.name, { name: pin.name, xy });
    }
  }
  for (const pin of pins) {
    const xy = project(pin.coords);
    if (xy) seen.set(pin.name, { name: pin.name, xy });
  }
  return [...seen.values()];
});
</script>

<svg viewBox="-8 -8 496 496" role="img" aria-label={label}>
  <defs>
    <radialGradient id="mini-sea" cx="45%" cy="40%" r="65%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="75%" stop-color="#F6F8FC" />
      <stop offset="100%" stop-color="#E9EEF7" />
    </radialGradient>
  </defs>
  <circle cx={R} cy={R} r={R} fill="url(#mini-sea)" stroke="#C3CDE3" stroke-width="1" />
  <path d={landPath} fill="#DCE2EE" />
  {#each graticule as d, i (i)}
    <path {d} fill="none" stroke="#E4E9F3" stroke-width="0.8" />
  {/each}
  {#each drawn as arc, i (arc.id)}
    <g class="arc" style:--delay={`${i * 140}ms`}>
      <path d={arc.d} pathLength="1" class="casing" />
      <path d={arc.d} pathLength="1" class="line" class:dashed={arc.dashed} />
    </g>
  {/each}
  {#each [...dots, ...ends.map((e) => e.xy)] as xy, i (i)}
    <circle cx={xy[0]} cy={xy[1]} r="4" fill="#FFFFFF" stroke="#2443C9" stroke-width="2" />
  {/each}
  {#each ends as end (end.name)}
    <text
      x={end.xy[0] + (end.xy[0] > R ? -8 : 8)}
      y={end.xy[1] - 8}
      text-anchor={end.xy[0] > R ? "end" : "start"}
      class="place">{end.name.replace(/\s*\(.*\)$/, "")}</text
    >
  {/each}
</svg>

<style>
  .casing,
  .line {
    fill: none;
    stroke-linecap: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
    animation: draw 1100ms cubic-bezier(0.3, 0.7, 0.2, 1) both;
    animation-delay: var(--delay);
  }
  .casing {
    stroke: #ffffff;
    stroke-width: 6;
    opacity: 0.92;
  }
  .line {
    stroke: #2443c9;
    stroke-width: 2.2;
  }
  .line.dashed {
    stroke-dasharray: 0.012 0.014;
    animation: none;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .casing,
    .line {
      animation: none;
    }
  }
  .place {
    font-family: var(--sans);
    font-size: 12.5px;
    font-weight: 600;
    fill: #26345f;
    paint-order: stroke;
    stroke: #ffffff;
    stroke-width: 4px;
    stroke-linejoin: round;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
