<script lang="ts">
import { onMount } from "svelte";
import { arrowAt, type HomeStory, nearestStory, storyLine } from "#lib/home.ts";
import { yearLabel } from "#lib/time-bar.ts";

/** The way through time: a line across the page, a tick for every story, and a handle that carries the year. */
interface Props {
  stories: readonly HomeStory[];
  at: number;
  onMove: (index: number) => void;
}

const { stories, at, onMove }: Props = $props();

let width = $state(0);
/** Where the handle is held, while it is; let go, it rests on the nearest story. */
let held = $state<number | null>(null);
let hint = $state(false);

const story = $derived(stories[at]);
const placeOf = $derived(storyLine(stories[0]?.year ?? -3000, stories.at(-1)?.year ?? 2000));
const places = $derived(stories.map((s) => placeOf(s.year)));
const hand = $derived(held ?? places[at] ?? 0);

/** Stories closer than four pixels share a tick, or a phone shows a barcode. */
const ticks = $derived.by(() => {
  let last = Number.NEGATIVE_INFINITY;
  return places.filter((p) => {
    if ((p - last) * width < 4) return false;
    last = p;
    return true;
  });
});
/** In the order they are wanted: as many as there is room to read. */
const MARKS = [1000, 1500, -1000, 1, 1900, 500, 1700, -2000, 1250, 1800, 1600, 750, -500, 1400, 1100];
const marks = $derived.by(() => {
  const apart = width < 620 ? 50 : 92;
  const kept: { x: number; y: number }[] = [];
  for (const y of MARKS) {
    const x = placeOf(y as HomeStory["year"]) * width;
    if (x > 14 && x < width - 14 && kept.every((k) => Math.abs(k.x - x) > apart)) kept.push({ x, y });
  }
  return kept;
});
const label = (y: number) => (y > 0 && y < 1000 ? `${y} CE` : yearLabel(y));
/** "Thebes, Deir el-Bahari & Punt Expedition" is a signpost to Thebes. */
const firstOf = (place: string) => place.split(/, | & /)[0];
const ways = $derived([
  { id: "earlier", word: "Earlier", to: at - 1, d: "M20 12H4M10 6l-6 6 6 6" },
  { id: "later", word: "Later", to: at + 1, d: "M4 12h16M14 6l6 6-6 6" },
]);

const MOVED_KEY = "palimpsest-moved";
onMount(() => {
  try {
    hint = sessionStorage.getItem(MOVED_KEY) === null;
  } catch {
    // Storage blocked: the handle does without its nudge.
  }
});
function moved() {
  hint = false;
  try {
    sessionStorage.setItem(MOVED_KEY, "1");
  } catch {
    // Storage blocked: it may nudge again on the next page.
  }
}

function carryTo(place: number) {
  held = place;
  const next = nearestStory(places, place);
  if (next !== at) onMove(next);
}

/** The handle under a finger: where it was taken hold of, and whether it has been carried since. */
let grip: { x: number; from: number; carried: boolean } | null = null;
type Press = PointerEvent & { currentTarget: HTMLElement };
function take(ev: Press) {
  ev.currentTarget.setPointerCapture(ev.pointerId);
  grip = { x: ev.clientX, from: hand, carried: false };
}
function carry(ev: Press) {
  if (!grip) return;
  const far = ev.clientX - grip.x;
  grip.carried ||= Math.abs(far) > 4;
  if (grip.carried) carryTo(Math.max(0, Math.min(1, grip.from + far / width)));
}
/** Let go without being carried, it was a tap: its arrows go one story, as arrows should. */
function letGo(ev: Press) {
  const box = ev.currentTarget.getBoundingClientRect();
  const by = grip && !grip.carried ? arrowAt(ev.clientX - box.left, box.width) : 0;
  grip = null;
  held = null;
  if (by !== 0) onMove(at + by);
}
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
function key(ev: KeyboardEvent) {
  const by = STEPS[ev.key] ?? (ev.key === "Home" ? -stories.length : ev.key === "End" ? stories.length : 0);
  if (by === 0) return;
  ev.preventDefault();
  onMove(at + by);
}
</script>

<div class="axis" class:hint class:held={held !== null} style:--at={hand} onpointerdown={moved} onanimationend={moved} role="group" aria-label="Travel through time">
  <div class="line">
    <div class="scale" bind:clientWidth={width} aria-hidden="true">
      {#each ticks as t (t)}<i style:left={`${t * 100}%`}></i>{/each}
      {#each marks as m (m.y)}<span style:left={`${m.x}px`}>{label(m.y)}</span>{/each}
    </div>
    <input
      type="range"
      min="0"
      max="1"
      step="0.001"
      value={hand}
      aria-label="Year, story by story"
      aria-valuetext={story ? `${label(story.year)}, ${story.place}` : undefined}
      oninput={(ev) => carryTo(ev.currentTarget.valueAsNumber)}
      onchange={() => (held = null)}
      onkeydown={key}
    />
    <div class="hand" aria-hidden="true"><span role="presentation" onpointerdown={take} onpointermove={carry} onpointerup={letGo} onpointercancel={() => { grip = null; held = null; }}>{story ? label(story.year) : ""}</span></div>
  </div>
  {#each ways as w (w.id)}
    {@const next = stories[w.to]}
    {#if next}
      <button type="button" class={["way", w.id]} aria-label={`${w.word}: ${next.place}, ${label(next.year)}`} onclick={() => onMove(w.to)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={w.d} /></svg>
        <span><small>{label(next.year)}</small><b>{firstOf(next.place)}</b></span>
      </button>
    {/if}
  {/each}
</div>

<style>
  .axis {
    --half: 66px;

    position: absolute;
    inset: auto 0 0;
    z-index: 2;
    height: var(--foot);
    border-top: 1.5px solid var(--ink);
  }
  .line {
    position: absolute;
    top: -1.5px;
    left: calc(var(--page-x) + var(--half));
    right: calc(var(--page-x) + var(--half));
    height: 0;
  }
  .scale {
    position: absolute;
    inset: 0;
  }
  .scale i {
    position: absolute;
    top: 1px;
    width: 1px;
    height: 9px;
    background: color-mix(in srgb, var(--ink) 42%, transparent);
  }
  .scale span {
    position: absolute;
    top: 30px;
    transform: translateX(-50%);
    font-size: var(--fs-label);
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    color: color-mix(in srgb, var(--ink) 78%, transparent);
  }
  .hand {
    position: absolute;
    top: 0.75px;
    left: calc(var(--at) * 100%);
    transition: left 0.5s cubic-bezier(0.3, 0, 0.2, 1);
    pointer-events: none;
  }
  .held .hand {
    transition: none;
  }
  .hand span {
    position: absolute;
    top: -21px;
    left: calc(var(--half) * -1);
    width: calc(var(--half) * 2);
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px 0 16px;
    border-radius: 21px;
    background: var(--ink);
    color: var(--ground);
    font-size: var(--fs-handle);
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    cursor: grab;
    pointer-events: auto;
    touch-action: pan-y;
    user-select: none;
    transition: background-color 0.2s;
  }
  .hand span::before,
  .hand span::after {
    content: "";
    flex: none;
    width: 7px;
    height: 7px;
    border: solid currentColor;
    border-width: 0 0 1.75px 1.75px;
    transform: rotate(45deg);
  }
  .hand span::after {
    transform: rotate(-135deg);
  }
  input {
    position: absolute;
    top: -24px;
    left: calc(var(--half) * -1);
    width: calc(100% + var(--half) * 2);
    height: 48px;
    margin: 0;
    opacity: 0;
    appearance: none;
    cursor: grab;
    touch-action: pan-y;
  }
  input:active {
    cursor: grabbing;
  }
  input::-webkit-slider-thumb {
    appearance: none;
    width: calc(var(--half) * 2);
    height: 48px;
  }
  input::-moz-range-thumb {
    width: calc(var(--half) * 2);
    height: 48px;
    border: 0;
  }
  input:is(:hover, :active) + .hand span,
  .hand span:hover {
    background: #e5402a;
    color: #ffffff;
  }
  input:focus-visible + .hand span {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
  }
  .way {
    position: absolute;
    bottom: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 40vw;
    min-height: var(--touch);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .earlier {
    left: var(--page-x);
  }
  .later {
    right: var(--page-x);
    flex-direction: row-reverse;
    text-align: right;
  }
  .way span {
    min-width: 0;
  }
  small,
  b {
    display: block;
  }
  small {
    font-size: var(--fs-label);
    font-weight: 500;
    line-height: 1.3;
    color: color-mix(in srgb, var(--ink) 72%, transparent);
  }
  b {
    overflow: hidden;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  svg {
    flex: none;
    width: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    transition: transform 0.2s;
  }
  .way:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  .earlier:hover svg {
    transform: translateX(-3px);
  }
  .later:hover svg {
    transform: translateX(3px);
  }
  @media (prefers-reduced-motion: no-preference) {
    .hint .hand span {
      animation: nudge 1.5s 1.8s cubic-bezier(0.4, 0, 0.2, 1) 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hand,
    svg {
      transition: none;
    }
  }
  @keyframes nudge {
    30% {
      transform: translateX(26px);
    }
    65% {
      transform: translateX(-12px);
    }
  }
  @media (max-width: 860px) {
    .axis {
      --half: 60px;
      --fs-handle: 15px;
    }
    .way {
      top: 66px;
      bottom: auto;
      align-items: flex-start;
      gap: 10px;
      max-width: 43vw;
    }
    b {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      font-size: var(--fs-small);
      white-space: normal;
      text-wrap: balance;
    }
    svg {
      margin-top: 8px;
    }
  }
</style>
