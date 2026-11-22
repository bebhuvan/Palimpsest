<script lang="ts">
import { type ConnectionArc, type Coords, greatCircleSegments } from "@atlas/schema";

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

/** Orthographic projection centred on the dossier; null when the point is on the far side. */
function project([lon, lat]: Coords): [number, number] | null {
  const l0 = center[0] * RAD;
  const p0 = center[1] * RAD;
  const l = lon * RAD;
  const p = lat * RAD;
  const cosC = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l - l0);
  if (cosC < 0) return null;
  const x = Math.cos(p) * Math.sin(l - l0);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l - l0);
  return [R + x * R, R - y * R];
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
  {#each graticule as d, i (i)}
    <path {d} fill="none" stroke="#E4E9F3" stroke-width="0.8" />
  {/each}
  {#each drawn as arc (arc.id)}
    <path d={arc.d} fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.92" />
    <path
      d={arc.d}
      fill="none"
      stroke="#2443C9"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-dasharray={arc.dashed ? "6 7" : undefined}
    />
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
