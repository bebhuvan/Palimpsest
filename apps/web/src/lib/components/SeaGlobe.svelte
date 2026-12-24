<script lang="ts">
import type { Coords } from "@palimpsest/schema";
import { geoDistance, geoOrthographic, geoPath } from "d3-geo";
import { onMount } from "svelte";
import coastUrl from "#lib/assets/coast.json?url";
import { blend, type HomeStory } from "#lib/home.ts";
import type { EraFile } from "#lib/realm-borders.ts";
import { TEMPER_SEA } from "@palimpsest/schema";

/**
 * The home page's globe: one flat sea in the open story's colour, white land, that year's borders in
 * a hairline, and a point for every story. Drag to turn it; a point opens its story.
 */
interface Props {
  stories: readonly HomeStory[];
  at: number;
  eras: readonly EraFile[];
  onPick: (index: number) => void;
}

const { stories, at, eras, onPick }: Props = $props();

const INK = "#121417";
const NIGHT_LAND = "#3a4048";
const RUBRIC = "#e0482c";
const FLIGHT_MS = 1100;

const story = $derived(stories[at]);
const night = $derived(story?.temper === "night");

let canvas: HTMLCanvasElement;
let pen: CanvasRenderingContext2D | null = null;
let coast: { type: "MultiPolygon"; coordinates: Coords[][][] } | null = null;
let borders: Coords[][] = [];
let size = { w: 0, h: 0, r: 0 };
let turn: [number, number] = [0, 0];
let sea = "#ffffff";
let land = "#ffffff";
let flight = 0;
let asked = 0;
let shown: number | null = null;
let hits: { x: number; y: number; index: number }[] = [];
let hover = $state(-1);
let held: { x: number; y: number; turn: [number, number]; far: number } | null = null;

// Coastline and borders are drawn in short straight steps already, so nothing is resampled.
const proj = geoOrthographic().clipAngle(90).precision(0);

/** Where the open story stands on the screen, for the page that opens out of it. */
export function pointOf(): [number, number] {
  const box = canvas.getBoundingClientRect();
  const [x, y] = (story && proj(story.at)) ?? [size.w / 2, size.h / 2];
  return [box.left + x, box.top + y];
}

function draw() {
  asked = 0;
  if (!pen) return;
  const g = pen;
  const k = window.devicePixelRatio;
  const ink = night ? "#ffffff" : INK;
  const path = geoPath(proj, g);
  const [cx, cy] = proj.rotate(turn).translate();
  const disc = () => {
    g.beginPath();
    g.arc(cx, cy, size.r, 0, 7);
  };
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, size.w, size.h);
  disc();
  g.fillStyle = sea;
  g.fill();
  if (coast) {
    g.save();
    g.beginPath();
    path(coast);
    g.fillStyle = land;
    g.fill();
    if (borders.length > 0) {
      // Borders show on land only: the two sources disagree about the shore by a hair.
      g.clip();
      g.beginPath();
      path({ type: "MultiLineString", coordinates: borders });
      g.globalAlpha = 0.34;
      g.lineWidth = 0.8;
      g.strokeStyle = ink;
      g.stroke();
    }
    g.restore();
  }
  disc();
  g.lineWidth = 1;
  g.strokeStyle = night ? "#6b727c" : INK;
  g.stroke();
  drawPoints(g, ink);
}

function drawPoints(g: CanvasRenderingContext2D, ink: string) {
  const middle: Coords = [-turn[0], -turn[1]];
  hits = [];
  for (const [index, s] of stories.entries()) {
    if (index === at || geoDistance(s.at, middle) > 1.5) continue;
    const [x, y] = proj(s.at) ?? [0, 0];
    const near = Math.abs(s.year - (story?.year ?? 0)) <= 50;
    hits.push({ x, y, index });
    g.beginPath();
    g.arc(x, y, near ? 4 : 2, 0, 7);
    g.globalAlpha = near ? 1 : 0.32;
    g.fillStyle = ink;
    g.fill();
  }
  g.globalAlpha = 1;
  if (story && geoDistance(story.at, middle) < 1.55) {
    const [x, y] = proj(story.at) ?? [0, 0];
    g.beginPath();
    g.arc(x, y, 9, 0, 7);
    g.fillStyle = RUBRIC;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "#ffffff";
    g.stroke();
  }
  const over = hits.find((h) => h.index === hover);
  const named = over && stories[over.index];
  if (named) nameAt(g, named, over, ink);
}

/** The story under the pointer, lettered beside its point. */
function nameAt(g: CanvasRenderingContext2D, s: HomeStory, { x, y }: { x: number; y: number }, ink: string) {
  const left = x > size.w * 0.7;
  const text = `${Math.abs(s.year)}${s.year < 0 ? " BCE" : ""}  ${s.title.split(": ")[0]}`;
  g.beginPath();
  g.arc(x, y, 6, 0, 7);
  g.fillStyle = ink;
  g.fill();
  g.font = `500 19px ${getComputedStyle(canvas).fontFamily}`;
  g.textAlign = left ? "right" : "left";
  g.lineJoin = "round";
  g.lineWidth = 5;
  g.strokeStyle = land;
  g.strokeText(text, x + (left ? -14 : 14), y + 6);
  g.fillText(text, x + (left ? -14 : 14), y + 6);
}

function ask() {
  asked ||= requestAnimationFrame(draw);
}

function measure() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const phone = w <= 760;
  const r = phone ? w * 0.66 : Math.min(h * 0.74, w * 0.46);
  size = { w, h, r };
  canvas.width = w * window.devicePixelRatio;
  canvas.height = h * window.devicePixelRatio;
  proj.scale(r).translate(phone ? [w * 0.56, h * 0.36] : [w * 0.645, h * 0.56]);
  draw();
}

/** Turn to a story while its colour comes into the sea. */
function flyTo(s: HomeStory, still: boolean) {
  const from = { turn, sea, land };
  const to = { sea: TEMPER_SEA[s.temper], land: s.temper === "night" ? NIGHT_LAND : "#ffffff" };
  const dx = ((-s.at[0] - turn[0] + 540) % 360) - 180;
  const dy = -s.at[1] * 0.8 - turn[1];
  const started = performance.now();
  const mine = ++flight;
  const step = (now: number) => {
    if (mine !== flight) return;
    const t = still ? 1 : Math.min(1, Math.max(0, (now - started) / FLIGHT_MS));
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    turn = [from.turn[0] + dx * e, from.turn[1] + dy * e];
    sea = blend(from.sea, to.sea, e);
    land = blend(from.land, to.land, e);
    draw();
    if (t < 1) requestAnimationFrame(step);
  };
  step(started);
}

async function loadBorders(s: HomeStory) {
  const { bordersIn } = await import("#lib/realm-borders.ts");
  const lines = await bordersIn(s.year, eras);
  if (story !== s) return;
  borders = lines;
  ask();
}

onMount(() => {
  pen = canvas.getContext("2d");
  void fetch(coastUrl)
    .then((res) => res.json())
    .then((shape: typeof coast) => {
      coast = shape;
      ask();
    })
    .catch((err: unknown) => console.error("Coastline unavailable", err));
  const watch = new ResizeObserver(measure);
  watch.observe(canvas);
  return () => {
    watch.disconnect();
    flight += 1;
    // A frame already asked for must not draw a page that has gone.
    pen = null;
  };
});

$effect(() => {
  const s = story;
  if (!s || shown === at) return;
  const first = shown === null;
  shown = at;
  if (first) {
    sea = TEMPER_SEA[s.temper];
    land = s.temper === "night" ? NIGHT_LAND : "#ffffff";
  }
  flyTo(s, first || matchMedia("(prefers-reduced-motion: reduce)").matches);
  // A reader moving quickly through the years passes most of them; read borders where they stop.
  const wait = setTimeout(() => void loadBorders(s), first ? 0 : 250);
  return () => clearTimeout(wait);
});

function nearest(ev: PointerEvent, within: number): number {
  const box = canvas.getBoundingClientRect();
  const [px, py] = [ev.clientX - box.left, ev.clientY - box.top];
  let best = { index: -1, off: within };
  for (const h of hits) {
    const off = Math.hypot(h.x - px, h.y - py);
    if (off < best.off) best = { index: h.index, off };
  }
  return best.index;
}

function down(ev: PointerEvent) {
  flight += 1;
  held = { x: ev.clientX, y: ev.clientY, turn, far: 0 };
  canvas.setPointerCapture(ev.pointerId);
}

function move(ev: PointerEvent) {
  if (!held) {
    const next = ev.pointerType === "mouse" ? nearest(ev, 16) : -1;
    if (next !== hover) {
      hover = next;
      ask();
    }
    return;
  }
  const [dx, dy] = [ev.clientX - held.x, ev.clientY - held.y];
  held.far = Math.max(held.far, Math.hypot(dx, dy));
  if (held.far < 4) return;
  const perPixel = 57 / size.r;
  turn = [held.turn[0] + dx * perPixel, Math.max(-75, Math.min(75, held.turn[1] - dy * perPixel))];
  ask();
}

function up(ev: PointerEvent) {
  const was = held;
  held = null;
  const picked = was && was.far < 4 ? nearest(ev, 22) : -1;
  if (picked < 0) return;
  hover = -1;
  onPick(picked);
}
</script>

<canvas
  bind:this={canvas}
  class:over={hover >= 0}
  aria-hidden="true"
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={() => (held = null)}
></canvas>

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    font-family: var(--serif);
    cursor: grab;
    touch-action: pan-y;
  }
  canvas:active {
    cursor: grabbing;
  }
  canvas.over {
    cursor: pointer;
  }
</style>
