<script lang="ts">
import type { Coords } from "@palimpsest/schema";
import { geoNaturalEarth1, geoOrthographic, geoPath } from "d3-geo";
import { onMount } from "svelte";
import { type Coast, loadCoast } from "#lib/coast.ts";

/**
 * White land on the page's own flat sea, filling the space it is given (BUILD_PLAN §13.10). With no
 * places it is the whole world; with places it is the side of the globe they stand on.
 */
export interface SeaPlace {
  name: string;
  coords: Coords;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Props {
  places?: readonly SeaPlace[];
  /** Join the places in order, as a journey. */
  route?: boolean;
  /** The first place is where the page stands. A realm stands nowhere in particular. */
  here?: boolean;
  /** Where the page's own words stand, which the names keep off. */
  words?: readonly Box[];
}

const { places = [], route = false, here = true, words = [] }: Props = $props();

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

const LETTER = 8.4;
const GAP = 13;
type Name = { x: number; y: number; end: boolean; box: Box };

/** The places a name may stand by its point: clear of the route first, then wherever there is room. */
function* standings(name: string, x: number, y: number, [sx, sy]: [number, number]): Generator<Name> {
  const lift = -Math.sign(Math.round(sy * 2)) * 9;
  for (const dy of new Set([lift, -9, 9, -20, 20])) {
    for (const end of sx > 0.2 ? [true, false] : [false, true]) {
      const from = end ? x - GAP - name.length * LETTER : x + GAP;
      const base = y + 5 + dy;
      const box = { left: from, right: from + name.length * LETTER, top: base - 15, bottom: base + 5 };
      yield { x: end ? x - GAP : x + GAP, y: base, end, box };
    }
  }
}

const apart = (a: Box, b: Box) =>
  a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;

/** Every place has its point; a name with nowhere clear to stand is left off. */
const points = $derived.by(() => {
  const taken: Box[] = [...words];
  return places.flatMap((p, i) => {
    if (!here && !p.name) return [];
    const [x, y] = spot(p) ?? [-99, -99];
    const clear = (n: Name) => n.box.left > 8 && n.box.right < w - 8 && taken.every((t) => apart(n.box, t));
    const name = p.name ? standings(p.name, x, y, heading(i, x, y)).find(clear) : undefined;
    if (name) taken.push(name.box);
    return [{ label: p.name, x, y, name, first: here && i === 0 }];
  });
});
</script>

<div class="sea-map" bind:clientWidth={w} bind:clientHeight={h} aria-hidden="true">
  {#if land}
    <svg width={w} height={h}>
      <path d={land} class="land" />
      {#if way}<path d={way} class="way" pathLength="1" />{/if}
      {#each points as p, i (i)}
        <circle cx={p.x} cy={p.y} r={p.first ? 7 : 4.5} class:first={p.first} />
        {#if p.name}
          <text x={p.name.x} y={p.name.y} text-anchor={p.name.end ? "end" : "start"}>{p.label}</text>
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
