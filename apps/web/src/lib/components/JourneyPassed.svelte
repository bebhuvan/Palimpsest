<script lang="ts">
/** Turn the globe, touch a place, and read when the wave went over it and who near there heard it. */
import type { Coords } from "@palimpsest/schema";
import { onMount } from "svelte";
import {
  distanceKm,
  drawFront,
  drawGlobe,
  drawMark,
  type Land,
  loadJourneyLand,
  unproject,
  type View,
} from "#lib/journey/globe.ts";
import type { HeardReport, JourneyMark } from "#lib/journey/types.ts";
import { greenwich, passages } from "#lib/journey/wave.ts";

interface Props {
  origin: JourneyMark;
  reports: readonly HeardReport[];
}

const { origin, reports }: Props = $props();

const CITIES: readonly { name: string; at: Coords }[] = [
  { name: "Bengaluru", at: [77.59, 12.97] },
  { name: "Mumbai", at: [72.88, 19.08] },
  { name: "Delhi", at: [77.21, 28.61] },
  { name: "Kolkata", at: [88.36, 22.57] },
  { name: "Beijing", at: [116.4, 39.9] },
  { name: "Tokyo", at: [139.75, 35.69] },
  { name: "Sydney", at: [151.21, -33.87] },
  { name: "Cairo", at: [31.24, 30.04] },
  { name: "Lagos", at: [3.38, 6.52] },
  { name: "Nairobi", at: [36.82, -1.29] },
  { name: "Cape Town", at: [18.42, -33.92] },
  { name: "Istanbul", at: [28.98, 41.01] },
  { name: "London", at: [-0.12, 51.5] },
  { name: "New York", at: [-74.0, 40.7] },
  { name: "Mexico City", at: [-99.13, 19.43] },
  { name: "Bogotá", at: [-74.07, 4.71] },
  { name: "São Paulo", at: [-46.63, -23.55] },
  { name: "San Francisco", at: [-122.42, 37.77] },
];
const COLOURS = { ground: "#e3f2fb", sea: "#7cc6ec", land: "#ffffff" };
/** Rodrigues, the farthest place in the report, with a little over. */
const HEARD_KM = 5000;
const number = new Intl.NumberFormat("en-GB");

let chosen = $state<{ name: string | null; at: Coords }>({ name: "Bengaluru", at: [77.59, 12.97] });
let centre = $state<Coords>([84, 8]);
let land = $state.raw<Land | null>(null);
let size = $state(0);
let canvasEl: HTMLCanvasElement | undefined = $state();
let drag: { x: number; y: number; from: Coords; moved: boolean } | null = null;

const km = $derived(distanceKm(origin.at, chosen.at));
const wave = $derived(passages(origin.at, chosen.at));
const nearest = $derived(
  reports
    .map((r) => ({ ...r, km: distanceKm(r.at, chosen.at) }))
    .reduce((best, r) => (r.km < best.km ? r : best)),
);
const view = $derived<View>({ centre, radius: size / 2 - 2, x: size / 2, y: size / 2 });
const hours = (n: number) => {
  const rounded = Math.round(n);
  return rounded < 1 ? "less than an hour" : `${rounded} ${rounded === 1 ? "hour" : "hours"}`;
};

$effect(() => {
  const ctx = canvasEl?.getContext("2d");
  if (!ctx || !canvasEl || size === 0) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvasEl.width = canvasEl.height = Math.round(size * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawGlobe(ctx, view, COLOURS, land);
  drawFront(ctx, view, origin.at, km, "#e0482c");
  const look = { ink: "#121417", accent: "#e0482c", family: getComputedStyle(canvasEl).fontFamily, alpha: 1 };
  drawMark(ctx, view, origin, { ...look, focal: true });
  drawMark(ctx, view, { name: chosen.name ?? "Here", at: chosen.at }, look);
});

onMount(() => {
  void loadJourneyLand()
    .then((loaded) => {
      land = loaded;
    })
    .catch((err: unknown) => console.error("Journey coastlines unavailable", err));
});

function down(e: PointerEvent) {
  drag = { x: e.clientX, y: e.clientY, from: centre, moved: false };
  canvasEl?.setPointerCapture(e.pointerId);
}

function move(e: PointerEvent) {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 5) drag.moved = true;
  if (!drag.moved) return;
  const turn = 180 / Math.PI / view.radius;
  centre = [
    ((drag.from[0] - dx * turn + 540) % 360) - 180,
    Math.max(-80, Math.min(80, drag.from[1] + dy * turn)),
  ];
}

function up(e: PointerEvent) {
  const wasTap = drag && !drag.moved;
  drag = null;
  if (!wasTap || !canvasEl) return;
  const box = canvasEl.getBoundingClientRect();
  const at = unproject(view, e.clientX - box.left, e.clientY - box.top);
  if (at) chosen = { name: null, at };
}

function pick(e: Event & { currentTarget: HTMLSelectElement }) {
  const city = CITIES.find((c) => c.name === e.currentTarget.value);
  if (!city) return;
  chosen = city;
  centre = city.at;
}
</script>

<section class="passed own-day" aria-labelledby="passed-title">
  <div class="inner">
  <div class="words">
    <h2 id="passed-title">It went over you, too</h2>
    <p class="how">
      Turn the globe and touch any place, or
      <label>
        <span class="visually-hidden">Choose a city</span>
        <select onchange={pick} value={chosen.name ?? ""}>
          <option value="" disabled>choose a city</option>
          {#each CITIES as c (c.name)}<option value={c.name}>{c.name}</option>{/each}
        </select>
      </label>
    </p>
    <div class="answer" aria-live="polite">
      <p>
        The wave in the air crossed {chosen.name ?? "this place"} {hours(wave.out)} after the explosion, at about
        {greenwich(wave.out)} by Greenwich time.
      </p>
      <p>It came over again from the opposite side {hours(wave.back)} after the explosion.</p>
      <p>
        {#if km > HEARD_KM}No one here is known to have heard anything.{/if}
        The nearest report we have of the sound is from {nearest.place}, {number.format(Math.round(nearest.km / 10) * 10)}
        kilometres from here. They took it for {nearest.took}.
      </p>
    </div>
    <p class="note">
      Worked out from the distance and the lap times published in December 1883. Recorded arrivals differ from it by an
      hour or so. We hold eleven of the hundred or so places in the Royal Society’s list.
    </p>
  </div>
  <div class="globe" bind:clientWidth={size}>
    <canvas
      bind:this={canvasEl}
      style:height={`${size}px`}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={() => (drag = null)}
      aria-hidden="true"
    ></canvas>
  </div>
  </div>
</section>

<style>
  .passed {
    background: #e3f2fb;
    color: #121417;
    color-scheme: only light;
  }
  .inner {
    display: grid;
    grid-template-columns: minmax(0, 460px) minmax(0, 640px);
    justify-content: space-between;
    align-items: center;
    gap: var(--s-10);
    max-width: 1440px;
    margin: 0 auto;
    padding: var(--s-12) var(--page-x);
  }
  h2 {
    margin: 0;
    font: var(--type-display);
    color: inherit;
  }
  .how {
    margin: var(--s-5) 0 0;
    font-size: var(--fs-ui);
  }
  select {
    min-height: var(--touch);
    padding: 0;
    border: 0;
    border-bottom: 1px solid currentColor;
    border-radius: 0;
    background: none;
    color: inherit;
    font-weight: 500;
  }
  .answer {
    margin-top: var(--s-7);
  }
  .answer p {
    margin: 0 0 var(--s-4);
    font: var(--type-lead);
  }
  .note {
    margin: var(--s-6) 0 0;
    font-size: var(--fs-ui);
  }
  canvas {
    display: block;
    width: 100%;
    font-family: var(--sans);
    cursor: grab;
    touch-action: pan-y;
  }
  canvas:active {
    cursor: grabbing;
  }
  @media (max-width: 900px) {
    .inner {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--s-7);
      padding-block: var(--s-10);
    }
    .globe {
      order: -1;
    }
  }
</style>
