<script lang="ts">
import { globeSeaOf, type OpeningMaps, seaOf } from "@palimpsest/schema";
import { onMount } from "svelte";
import type { HomeStory } from "#lib/home.ts";
import { PlasterGlobe } from "#lib/plaster-globe.ts";
import { yearLabel } from "#lib/time-bar.ts";

/** The globe beside the opening words: drag to turn it, press a place to open its story there. */
interface Props {
  stories: readonly HomeStory[];
  /** The story now open; null until the page knows which one today's is. */
  at: number | null;
  pictures: OpeningMaps["globe"];
  realms: OpeningMaps["realms"] | null;
  onPick: (index: number) => void;
}

const { stories, at, pictures, realms, onPick }: Props = $props();

let sheets = $state<Partial<Record<"plaster" | "wash" | "pins", HTMLCanvasElement>>>({});
let globe = $state.raw<PlasterGlobe | null>(null);
let over = $state(-1);
let started = false;
let held: { x: number; y: number; far: number } | null = null;

onMount(() => {
  const { plaster, wash, pins } = sheets;
  if (!plaster || !wash || !pins) return;
  const made = new PlasterGlobe({ plaster, wash, pins }, pictures);
  made.setPoints(stories.map((s, index) => ({ at: s.at, index })));
  const watch = new ResizeObserver(([entry]) => {
    const box = entry?.contentRect;
    if (box) made.resize(box.width, box.height, matchMedia("(max-width: 860px)").matches);
  });
  watch.observe(plaster);
  globe = made;
  return () => {
    watch.disconnect();
    made.destroy();
  };
});

$effect(() => {
  const story = at === null ? undefined : stories[at];
  if (!globe || !story || at === null) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!started) globe.startAside(story.at);
  started = true;
  globe.show(at, story.at, { sea: globeSeaOf(story.year), deep: seaOf(story.year).deep, night: story.night }, still);
});
$effect(() => {
  const story = at === null ? undefined : stories[at];
  if (story) globe?.setRealm(realms?.[story.slug]);
});

const spot = (ev: PointerEvent & { currentTarget: HTMLElement }) => {
  const box = ev.currentTarget.getBoundingClientRect();
  return { x: ev.clientX - box.left, y: ev.clientY - box.top };
};
function press(ev: PointerEvent & { currentTarget: HTMLElement }) {
  ev.currentTarget.setPointerCapture(ev.pointerId);
  held = { ...spot(ev), far: 0 };
}
function move(ev: PointerEvent & { currentTarget: HTMLElement }) {
  const { x, y } = spot(ev);
  if (!held) {
    over = globe?.pick(x, y, 14) ?? -1;
    return;
  }
  const [dx, dy] = [x - held.x, y - held.y];
  held = { x, y, far: held.far + Math.hypot(dx, dy) };
  if (held.far >= 4) globe?.turnBy(dx, dy);
}
function release(ev: PointerEvent & { currentTarget: HTMLElement }) {
  const { x, y } = spot(ev);
  const index = held && held.far < 5 ? (globe?.pick(x, y, ev.pointerType === "touch" ? 24 : 14) ?? -1) : -1;
  held = null;
  if (index >= 0) onPick(index);
}
const named = $derived(stories[over]);
</script>

<!-- The line of time below reaches every story by keyboard; the globe is the same thing for a hand. -->
<div
  class="globe"
  class:pointing={over >= 0}
  class:drawn={globe !== null}
  aria-hidden="true"
  title={named ? `${named.place}, ${yearLabel(named.year)}` : undefined}
  onpointerdown={press}
  onpointermove={move}
  onpointerup={release}
  onpointercancel={() => (held = null)}
  onpointerleave={() => (over = -1)}
>
  <i></i>
  <canvas bind:this={sheets.plaster}></canvas>
  <canvas bind:this={sheets.wash} class="wash"></canvas>
  <canvas bind:this={sheets.pins}></canvas>
</div>

<style>
  .globe {
    container-type: size;
    position: absolute;
    inset: 0 0 var(--foot);
    overflow: hidden;
    cursor: grab;
    touch-action: pan-y;
    user-select: none;
  }
  .globe:active {
    cursor: grabbing;
  }
  .pointing {
    cursor: pointer;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .wash {
    mix-blend-mode: multiply;
  }
  /* The same circle in plain CSS (see frameOf), so the globe has its place before a script has run. */
  i {
    --r: 62cqh;

    position: absolute;
    top: 12px;
    left: calc(max(100cqw - var(--r) * 0.76, 46cqw + var(--r)) - var(--r));
    width: calc(var(--r) * 2);
    aspect-ratio: 1;
    border: 1px solid var(--deep);
    border-radius: 50%;
    background: var(--globe-sea);
  }
  .drawn i {
    display: none;
  }
  @media (max-width: 860px) {
    .globe {
      inset: 0 0 46svh;
    }
    i {
      --r: min(60cqw, 50cqh - 10px);

      top: 10px;
      left: calc(62cqw - var(--r));
    }
  }
  @media (max-width: 860px) and (max-height: 740px) {
    .globe {
      bottom: 54svh;
    }
  }
</style>
