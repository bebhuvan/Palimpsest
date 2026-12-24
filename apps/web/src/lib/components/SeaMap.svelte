<script lang="ts" module>
import coastUrl from "#lib/assets/coast.json?url";

type Coast = { type: "MultiPolygon"; coordinates: Coords[][][] };
let coastPromise: Promise<Coast | null> | null = null;

/** One fetch per visit; a failure is logged and the sea stays empty. */
function loadCoast(): Promise<Coast | null> {
  coastPromise ??= fetch(coastUrl)
    .then((res) => (res.ok ? (res.json() as Promise<Coast>) : Promise.reject(new Error(`coast ${res.status}`))))
    .catch((err: unknown) => {
      console.error("Coastline unavailable", err);
      coastPromise = null;
      return null;
    });
  return coastPromise;
}
</script>

<script lang="ts">
import type { Coords } from "@palimpsest/schema";
import { geoNaturalEarth1, geoOrthographic, geoPath } from "d3-geo";
import { onMount } from "svelte";

/**
 * White land on the page's own flat sea, filling the space it is given (BUILD_PLAN §13.10). With no
 * places it is the whole world; with places it is the side of the globe they stand on.
 */
export interface SeaPlace {
  name: string;
  coords: Coords;
}

interface Props {
  places?: readonly SeaPlace[];
  /** Join the places in order, as a journey. */
  route?: boolean;
  /** The first place is where the page stands. A realm stands nowhere in particular. */
  here?: boolean;
}

const { places = [], route = false, here = true }: Props = $props();

let w = $state(0);
let h = $state(0);
let coast = $state.raw<Coast | null>(null);

onMount(() => {
  void loadCoast().then((c) => (coast = c));
});

const RAD = Math.PI / 180;

/** The middle of the places on the sphere, so a journey across the Pacific does not turn about Africa. */
function middle(pts: readonly SeaPlace[]): Coords {
  let [x, y, z] = [0, 0, 0];
  for (const { coords } of pts) {
    const lon = coords[0] * RAD;
    const lat = coords[1] * RAD;
    x += Math.cos(lat) * Math.cos(lon);
    y += Math.cos(lat) * Math.sin(lon);
    z += Math.sin(lat);
  }
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

const proj = $derived.by(() => {
  if (places.length === 0) {
    const wide = Math.max(w, h * 1.5);
    return geoNaturalEarth1()
      .rotate([-11, 0])
      .scale(wide / 5.3)
      .translate([w / 2, h * 0.56]);
  }
  const phone = w < 760;
  const [lon, lat] = middle(places);
  const globe = geoOrthographic().clipAngle(90).precision(0.3).rotate([-lon, -lat]);
  const at: [number, number] = phone ? [w * 0.56, h * 0.36] : [w * 0.67, h * 0.42];
  globe.scale(1).translate([0, 0]);
  const flat = places.map((p) => globe(p.coords) ?? [0, 0]);
  const reach = (axis: 0 | 1) => Math.max(0.001, ...flat.map((p) => Math.abs(p[axis] as number)));
  const room = phone ? [w * 0.34, h * 0.24] : [w * 0.25, h * 0.3];
  const scale = Math.min((room[0] as number) / reach(0), (room[1] as number) / reach(1));
  const unit = Math.max(w, h);
  return globe.scale(Math.max(Math.min(w, h) * 0.42, Math.min(unit * 0.52, scale))).translate(at);
});

const draw = $derived(geoPath(proj).digits(1));
const land = $derived(coast && w > 0 ? draw(coast) : null);
const way = $derived(
  route && w > 0 ? draw({ type: "LineString", coordinates: places.map((p) => p.coords) }) : null,
);

const spot = (p: SeaPlace | undefined): [number, number] | null => (p && w > 0 ? proj(p.coords) : null);

/** Which way the route runs from a place, so that its name can stand on the other side. */
function heading(i: number, x: number, y: number): [number, number] {
  let [sx, sy] = [0, 0];
  for (const next of route ? [spot(places[i - 1]), spot(places[i + 1])] : []) {
    if (!next) continue;
    const d = Math.hypot(next[0] - x, next[1] - y) || 1;
    sx += (next[0] - x) / d;
    sy += (next[1] - y) / d;
  }
  return [sx, sy];
}

/** Every place has its point; a name that would run into another is left off. */
const points = $derived.by(() => {
  const kept: {
    name: string;
    x: number;
    y: number;
    dy: number;
    end: boolean;
    lettered: boolean;
    first: boolean;
  }[] = [];
  for (const [i, p] of places.entries()) {
    if (!here && !p.name) continue;
    const [x, y] = spot(p) ?? [-99, -99];
    const [sx, sy] = heading(i, x, y);
    const wide = p.name.length * 8.4 + 16;
    const end = x + wide > w - 12 || (sx > 0.2 && x - wide > 12);
    const dy = 5 - Math.sign(Math.round(sy * 2)) * 9;
    const from = end ? x - wide : x;
    const clear = kept.every((k) => {
      const kw = k.name.length * 8.4 + 16;
      const kFrom = k.end ? k.x - kw : k.x;
      return !k.lettered || Math.abs(k.y - y) > 21 || from > kFrom + kw || kFrom > from + wide;
    });
    kept.push({ name: p.name, x, y, dy, end, lettered: clear, first: here && i === 0 });
  }
  return kept;
});
</script>

<div class="sea-map" bind:clientWidth={w} bind:clientHeight={h} aria-hidden="true">
  {#if land}
    <svg width={w} height={h}>
      <path d={land} class="land" />
      {#if way}<path d={way} class="way" pathLength="1" />{/if}
      {#each points as p, i (i)}
        <circle cx={p.x} cy={p.y} r={p.first ? 7 : 4.5} class:first={p.first} />
        {#if p.lettered && p.name}
          <text x={p.x + (p.end ? -13 : 13)} y={p.y + p.dy} text-anchor={p.end ? "end" : "start"}>{p.name}</text>
        {/if}
      {/each}
    </svg>
  {/if}
</div>

<style>
  .sea-map {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  svg {
    display: block;
    animation: rise 0.5s ease-out;
  }
  .land {
    fill: #fff;
  }
  .way {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    animation: sail 2s cubic-bezier(0.4, 0, 0.2, 1) 0.3s backwards;
  }
  circle {
    fill: #fff;
    stroke: var(--ink);
    stroke-width: 1.6;
  }
  .first {
    fill: var(--rubric);
  }
  text {
    fill: var(--ink);
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 500;
  }
  @keyframes rise {
    from {
      opacity: 0;
    }
  }
  @keyframes sail {
    from {
      stroke-dashoffset: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    svg,
    .way {
      animation: none;
    }
  }
</style>
