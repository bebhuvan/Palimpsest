<script lang="ts" module>
import { LandOutlineSchema } from "@palimpsest/schema";
import { dataUrl } from "#lib/api.ts";
import { LENS_COLOR } from "#lib/glaze.ts";

let landPromise: Promise<[number, number][][]> | null = null;

/** One fetch per page load; a failure is logged and the globe draws without land. */
export function loadLand(): Promise<[number, number][][]> {
  landPromise ??= fetch(dataUrl("/api/v1/land.json"))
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
import type { ConnectionArc, Coords } from "@palimpsest/schema";
import { onMount } from "svelte";

interface Props {
  center: Coords;
  arcs?: readonly (Pick<ConnectionArc, "id" | "kind" | "from" | "to"> & Partial<Pick<ConnectionArc, "lenses">>)[];
  /** Places to mark without an arc, such as a record's home. */
  pins?: readonly { name: string; coords: Coords }[];
  /** A journey: consecutive places joined by arcs, as on an origin trail. */
  route?: readonly { name: string; coords: Coords }[];
  label: string;
  /** Turn the globe so every place in the story faces the reader, not just `center`. */
  fit?: boolean;
  /** Letter the place names; off draws dots only. */
  lettered?: boolean;
  /** One arc to draw in vermilion while the others step back, e.g. the row being read. */
  highlight?: string | null;
  /** A thumbnail that only says where: land, the limb and vermilion points (pins, else the centre). */
  locator?: boolean;
}

const {
  center,
  arcs = [],
  pins = [],
  route = [],
  label,
  fit = false,
  lettered = true,
  highlight = null,
  locator = false,
}: Props = $props();
const uid = $props.id();

/** Every leg drawn: the story's connections, then the journey's steps. */
const legs = $derived([
  ...arcs.map((a) => ({ id: a.id, from: a.from, to: a.to, dashed: a.kind === "conflict" || a.kind === "plague", color: a.lenses?.[0] ? LENS_COLOR[a.lenses[0]] : undefined })),
  ...route.slice(1).map((to, i) => ({ id: `leg-${i}`, from: route[i] ?? to, to, dashed: false, color: undefined })),
]);
const R = 240;
const RAD = Math.PI / 180;
// Raw: the outline is replaced whole, never edited, and a deep proxy over ~7,700 points made
// every projection pay a proxy trap per coordinate (most of the home page's main-thread time).
let land = $state.raw<[number, number][][]>([]);
let locatorEl = $state<SVGSVGElement>();

onMount(() => {
  const draw = () =>
    void loadLand().then((rings) => {
      land = rings;
    });
  // Locators sit in lists that are often off screen (a phone's collapsed story sheet), and each one
  // projects the whole coastline, so they wait until they are about to be seen.
  if (!locator || !locatorEl || !("IntersectionObserver" in window)) {
    draw();
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      draw();
    },
    { rootMargin: "200px" },
  );
  io.observe(locatorEl);
  return () => io.disconnect();
});

/** A locator is ~46px across, so coastline points closer than a few units of its 480 box are one pixel. */
const LOCATOR_STEP = 6;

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
      (ring) => {
        const pts: [number, number][] = [];
        for (const pt of ring) {
          const xy = projectClamped(pt);
          const prev = pts.at(-1);
          if (locator && prev && Math.abs(xy[0] - prev[0]) + Math.abs(xy[1] - prev[1]) < LOCATOR_STEP) continue;
          pts.push(xy);
        }
        return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
      },
    )
    .join(""),
);

/** The shore alone: the runs of coastline on the near side, so no line is drawn along the limb. */
const coastPath = $derived(locator ? "" : land.map((ring) => pathOf(ring[0] ? [...ring, ring[0]] : ring)).join(""));

/** Spherical mean of every place, used when it keeps them all on the near side. */
const view = $derived.by((): Coords => {
  if (!fit) return center;
  const pts = [center, ...legs.flatMap((a) => [a.from.coords, a.to.coords]), ...pins.map((p) => p.coords)];
  const sum = pts.map(toVec).reduce((acc, v) => [acc[0] + v[0], acc[1] + v[1], acc[2] + v[2]], [0, 0, 0]);
  const n = Math.hypot(...sum);
  if (n < 1e-6) return center;
  const mean: [number, number, number] = [sum[0] / n, sum[1] / n, sum[2] / n];
  const allNear = pts.every((pt) => {
    const v = toVec(pt);
    return v[0] * mean[0] + v[1] * mean[1] + v[2] * mean[2] > Math.cos(80 * RAD);
  });
  return allNear ? [Math.atan2(mean[1], mean[0]) / RAD, Math.asin(mean[2]) / RAD] : center;
});

/** Orthographic projection centred on `view`; `visible` is false on the far side. */
function orth([lon, lat]: Coords): { x: number; y: number; visible: boolean } {
  const l0 = view[0] * RAD;
  const p0 = view[1] * RAD;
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

const ARC_STEPS = 72;

function toVec([lon, lat]: Coords): [number, number, number] {
  const l = lon * RAD;
  const p = lat * RAD;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

/**
 * A route drawn the way good flight maps draw them: the great circle, lifted off the surface for
 * long journeys (so it clears the horizon), then bowed on screen away from the globe's centre, so
 * every route reads as a graceful arc rather than a ruled line.
 */
function liftedArc(from: Coords, to: Coords): string {
  const a = toVec(from);
  const b = toVec(to);
  const omega = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (omega < 1e-6) return "";
  const peak = 0.03 + 0.2 * (omega / Math.PI);
  const pts: { x: number; y: number; t: number; on: boolean }[] = [];
  for (let i = 0; i <= ARC_STEPS; i += 1) {
    const t = i / ARC_STEPS;
    const k1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const k2 = Math.sin(t * omega) / Math.sin(omega);
    const v = [k1 * a[0] + k2 * b[0], k1 * a[1] + k2 * b[1], k1 * a[2] + k2 * b[2]];
    const lon = Math.atan2(v[1] as number, v[0] as number) / RAD;
    const lat = Math.asin(Math.max(-1, Math.min(1, v[2] as number))) / RAD;
    const o = orth([lon, lat]);
    const r = 1 + peak * Math.sin(Math.PI * t);
    pts.push({ x: R + o.x * r * R, y: R - o.y * r * R, t, on: o.visible || Math.hypot(o.x, o.y) * r > 1 });
  }
  const first = pts[0] as (typeof pts)[number];
  const last = pts[pts.length - 1] as (typeof pts)[number];
  const cx = last.x - first.x;
  const cy = last.y - first.y;
  const len = Math.hypot(cx, cy) || 1;
  let nx = -cy / len;
  let ny = cx / len;
  const mid = pts[Math.floor(pts.length / 2)] as (typeof pts)[number];
  if (nx * (mid.x - R) + ny * (mid.y - R) < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(60, 0.16 * len);
  let d = "";
  let pen = false;
  for (const p of pts) {
    if (!p.on) {
      pen = false;
      continue;
    }
    const k = bow * Math.sin(Math.PI * p.t);
    d += `${pen ? "L" : "M"}${(p.x + nx * k).toFixed(1)} ${(p.y + ny * k).toFixed(1)}`;
    pen = true;
  }
  return d;
}

const drawn = $derived(
  legs.map((leg) => ({ id: leg.id, d: liftedArc(leg.from.coords, leg.to.coords), dashed: leg.dashed, color: leg.color })),
);

/** Every visible place gets a dot; the one at the centre of the story is drawn larger. */
const places = $derived.by(() => {
  const seen = new Map<string, { key: string; name: string; xy: [number, number]; focal: boolean }>();
  const all = [...legs.flatMap((leg) => [leg.from, leg.to]), ...pins];
  for (const pin of all) {
    const key = `${pin.coords[0].toFixed(2)},${pin.coords[1].toFixed(2)}`;
    const xy = project(pin.coords);
    if (!xy || seen.has(key)) continue;
    const c = project(center);
    const focal = c !== null && Math.hypot(xy[0] - c[0], xy[1] - c[1]) < 6;
    seen.set(key, { key, name: pin.name.replace(/\s*\(.*\)$/, ""), xy, focal });
  }
  return [...seen.values()];
});

/* The drawing is 540 units wide however large it is shown; labels are sized for the screen, not the
   drawing, so a small globe does not shrink its names to an unreadable few pixels. */
let shownW = $state(360);
const unit = $derived(540 / Math.max(120, shownW));
const labelSize = $derived(15 * unit);

/** Labels give way: one that would overlap an earlier label is left out; a small globe names only its centre. */
const labels = $derived.by(() => {
  if (!lettered) return [];
  const named = pins.length > 0 ? pins.map((p) => p.name.replace(/\s*\(.*\)$/, "")) : null;
  const kept: { key: string; name: string; x: number; y: number; anchor: "start" | "end"; w: number }[] = [];
  const order = [...places].sort((p, q) => Number(q.focal) - Number(p.focal));
  for (const p of order) {
    if (named && !named.includes(p.name)) continue;
    if (shownW < 240 && kept.length > 0) break;
    const anchor = p.xy[0] > R ? "end" : "start";
    const w = p.name.length * labelSize * 0.48;
    const x = p.xy[0] + (anchor === "end" ? -9 : 9) * unit;
    const y = p.xy[1] - 5 * unit;
    const left = anchor === "end" ? x - w : x;
    if (kept.some((k) => Math.abs(k.y - y) < labelSize * 1.1 && left < (k.anchor === "end" ? k.x : k.x + k.w) && left + w > (k.anchor === "end" ? k.x - k.w : k.x))) {
      continue;
    }
    kept.push({ key: p.key, name: p.name, x, y, anchor, w });
  }
  return kept;
});
</script>

{#if locator}
  {@const at = project(center)}
  <svg bind:this={locatorEl} class="locator" viewBox="-6 -6 492 492" role="img" aria-label={label}>
    <circle cx={R} cy={R} r={R} class="sea" />
    <path d={landPath} class="land" />
    <circle cx={R} cy={R} r={R} class="limb" />
    {#if pins.length > 0}
      {#each pins as p (p.name)}
        {@const xy = project(p.coords)}
        {#if xy}<circle cx={xy[0]} cy={xy[1]} r="16" class="spot" />{/if}
      {/each}
    {:else if at}
      <circle cx={at[0]} cy={at[1]} r="34" class="spot" />
    {/if}
  </svg>
{:else}
<div class="plate" bind:clientWidth={shownW}>
<svg class="engraved" viewBox="-20 -20 520 520" role="img" aria-label={label}>
  <defs>
    <clipPath id={`${uid}-disc`}><circle cx={R} cy={R} r={R} /></clipPath>
  </defs>
  <circle cx={R} cy={R} r={R} class="sea" />
  <g clip-path={`url(#${uid}-disc)`}>
  {#each graticule as d, i (i)}
    <path {d} class="graticule" />
  {/each}
  <!-- The shallows: paler water stepping out from every coast, as on the big globe. -->
  {#each [15, 9] as w (w)}
    <path d={coastPath} class="shallow" stroke-width={w} />
  {/each}
  <path d={coastPath} class="coast" />
  <!-- The land outline is cut from countries, thinned one by one, so hairline gaps open between
       neighbours; a stroke in the land's own colour closes them. -->
  <path d={landPath} class="land" />
  </g>
  {#each drawn as arc, i (arc.id)}
    <g style:--delay={`${i * 160}ms`} style:--route={arc.color}>
      <path d={arc.d} pathLength="1" class="line casing" class:dim={highlight !== null && highlight !== arc.id} />
      <path
        d={arc.d}
        pathLength="1"
        class="line"
        class:dashed={arc.dashed}
        class:hl={highlight === arc.id}
        class:dim={highlight !== null && highlight !== arc.id}
      />
    </g>
  {/each}
  {#each places as p (p.key)}
    <circle cx={p.xy[0]} cy={p.xy[1]} r={p.focal ? 6.5 : 4.2} class="place-dot" class:focal={p.focal} />
  {/each}
  {#each labels as l (l.key)}
    <text x={l.x} y={l.y} text-anchor={l.anchor} class="place" font-size={labelSize} stroke-width={3.2 * unit}>{l.name}</text>
  {/each}
</svg>
</div>
{/if}

<style>
  .locator {
    display: block;
    width: 100%;
    height: auto;
  }
  /* The small globes share the big one's palette: lapis sea, pale land, a cinnabar point. */
  .locator .sea {
    fill: var(--map-ocean);
  }
  .locator .limb {
    fill: none;
    stroke: var(--line-strong);
    stroke-width: 5;
  }
  .locator .land {
    fill: var(--map-land);
    stroke: none;
  }
  .spot {
    fill: var(--rubric);
    stroke: var(--paper);
    stroke-width: 10;
  }
  .engraved .coast {
    stroke: color-mix(in srgb, var(--map-shade) 70%, var(--map-sea));
    stroke-width: 5.4;
  }
  .engraved .land {
    stroke: var(--map-land);
    stroke-width: 4;
    stroke-linejoin: round;
  }
  .shallow {
    fill: none;
    stroke: var(--map-shallow);
    stroke-linejoin: round;
    opacity: 0.32;
  }
  .line {
    fill: none;
    stroke: var(--route, var(--map-label));
    stroke-width: 2;
    stroke-linecap: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
    transition:
      opacity 200ms ease,
      stroke 200ms ease;
    animation: draw 1400ms cubic-bezier(0.3, 0.7, 0.2, 1) both;
    animation-delay: var(--delay);
  }
  .line.casing {
    stroke: #fff;
    stroke-width: 4.6;
    opacity: 0.7;
  }
  .line.hl {
    stroke: var(--rubric);
    stroke-width: 2.6;
    opacity: 1;
  }
  .line.dim {
    opacity: 0.25;
  }
  .line.dashed {
    stroke-dasharray: 0.01 0.012;
    animation: none;
  }
  /* White discs ringed in ink for places, a vermilion point for the story's own (§13.5). */
  .place-dot {
    fill: var(--paper);
    stroke: var(--map-label);
    stroke-width: 1.6;
  }
  .place-dot.focal {
    fill: var(--rubric);
    stroke: var(--paper);
    stroke-width: 1.6;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .line {
      animation: none;
    }
  }
  .plate {
    display: block;
    width: 100%;
  }
  /* Places in upright serif, as an atlas sets towns; italic is kept for water. */
  .place {
    font-family: var(--serif);
    font-weight: 500;
    fill: var(--map-place);
    paint-order: stroke;
    stroke: var(--map-halo);
    stroke-linejoin: round;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
