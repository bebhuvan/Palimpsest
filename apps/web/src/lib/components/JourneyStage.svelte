<script lang="ts">
/**
 * One map held still behind a column of scenes. Scrolling is the only control: it moves the camera,
 * changes the colour of the sea and pushes the wave outwards, so the reader sets the pace and can
 * always go back. Nothing plays by itself. On an upright phone the map fills the screen and the words
 * hold still at its foot, one scene giving way to the next, so they never travel across the map.
 */
import type { Coords } from "@palimpsest/schema";
import { onMount } from "svelte";
import JourneyPassages from "#lib/components/JourneyPassages.svelte";
import {
  between,
  drawFront,
  drawGlobe,
  drawMark,
  EARTH_KM,
  type Land,
  loadJourneyLand,
  type View,
} from "#lib/journey/globe.ts";
import type { JourneyMark, JourneyScene, Palette } from "#lib/journey/types.ts";

interface Props {
  scenes: readonly JourneyScene[];
  origin: Coords;
  /** Numbers for a scene's citations, in the page's source list. */
  cite: (ids: readonly string[]) => readonly number[];
  opening?: { title: string; dek: string } | undefined;
}

const { scenes, origin, cite, opening }: Props = $props();

/** The part of a scene over which it hands on to the next one. */
const HANDOVER = 0.36;
/** How far through a scene its wave has arrived. */
const ARRIVAL = 0.5;
const PHONE = "(max-width: 900px) and (orientation: portrait)";
/** On a phone a scene begins once the one before has all but left the top of the screen. */
const PHONE_LINE = 0.12;
const INK = { dark: "#121417", light: "#f3f4f6", accent: "#e0482c", accentOnDark: "#ff6a4d" };

let stageEl: HTMLElement | undefined = $state();
let mapEl: HTMLElement | undefined = $state();
let canvasEl: HTMLCanvasElement | undefined = $state();
let sceneEls: HTMLElement[] = $state([]);
let titleEl: HTMLElement | undefined = $state();
let wordEls: HTMLElement[] = $state([]);
let live = $state(false);

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

function mix(a: string, b: string, t: number): string {
  if (a === b || t <= 0) return a;
  if (t >= 1) return b;
  const to = rgb(b);
  return `#${rgb(a)
    .map((v, i) => Math.round(v + ((to[i] ?? 0) - v) * t).toString(16).padStart(2, "0"))
    .join("")}`;
}

const isDark = (hex: string) => {
  const [r = 0, g = 0, b = 0] = rgb(hex);
  return 0.3 * r + 0.59 * g + 0.11 * b < 120;
};

function radiusFor(scene: JourneyScene, room: number): number {
  return scene.camera.span ? (room * EARTH_KM) / scene.camera.span : room * 0.46;
}

/** Marks shared by two scenes hold; the others fade across the handover. */
function blendMarks(from: JourneyScene, to: JourneyScene, t: number): { mark: JourneyMark; alpha: number }[] {
  const key = (m: JourneyMark) => `${m.name}|${m.kind ?? "dot"}|${m.at.join()}`;
  const next = new Map((to.marks ?? []).map((m) => [key(m), m]));
  const out = (from.marks ?? []).map((mark) => ({ mark, alpha: next.delete(key(mark)) ? 1 : 1 - t }));
  for (const mark of next.values()) out.push({ mark, alpha: t });
  return out;
}

/** Which scene is being read, and how far through it the reader is. */
function readingPlace(line: number): { index: number; within: number } {
  for (let i = sceneEls.length - 1; i > 0; i -= 1) {
    const box = sceneEls[i]?.getBoundingClientRect();
    if (box && box.top <= line) return { index: i, within: Math.min(1, (line - box.top) / box.height) };
  }
  const first = sceneEls[0]?.getBoundingClientRect();
  return { index: 0, within: first ? Math.max(0, Math.min(1, (line - first.top) / first.height)) : 0 };
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Phone only. The words of the scene being left are gone before the next scene's arrive, and a
 * stage's first and last words keep clear of what comes before and after it on the page.
 */
function showWords(index: number, t: number, h: number) {
  const stage = stageEl?.getBoundingClientRect();
  const first = sceneEls[0]?.getBoundingClientRect();
  if (!stage || !first) return;
  const entered = clamp((h * PHONE_LINE - first.top) / (h * 0.1));
  const leaving = clamp((stage.bottom - h) / (h * 0.1));
  wordEls.forEach((el, i) => {
    const last = index === scenes.length - 1;
    let shown = 0;
    if (i === index) shown = last ? 1 : clamp(1 - t / 0.45);
    else if (i === index + 1) shown = clamp((t - 0.55) / 0.45);
    el.style.setProperty("--shown", String(shown * entered * leaving));
  });
}

/** The height left clear above a scene's words on a phone; the map is framed in it. */
function clearAbove(index: number): number {
  const first = wordEls[index]?.firstElementChild;
  const clear = first instanceof HTMLElement ? first.offsetTop : 0;
  if (index > 0 || !titleEl) return clear;
  // Under the title the map is framed above it, and settles as the title scrolls away.
  return titleEl.offsetTop + (clear - titleEl.offsetTop) * titleGone();
}

/** How far the title has scrolled up a phone's screen: 0 at rest, 1 when it reaches the top. */
function titleGone(): number {
  if (!titleEl || !stageEl) return 1;
  return clamp(-stageEl.getBoundingClientRect().top / titleEl.offsetTop);
}

/** The first scene's marks step out of the way while the title passes over them. */
function underTitle(h: number): number {
  const first = sceneEls[0]?.getBoundingClientRect();
  if (!titleEl || !first) return 1;
  return Math.max(clamp(1 - titleGone() / 0.2), clamp((h * 0.35 - first.top) / (h * 0.15)));
}

function draw(land: Land | null) {
  const ctx = canvasEl?.getContext("2d");
  if (!ctx || !canvasEl || !stageEl || !mapEl) return;
  const { clientWidth: w, clientHeight: h } = mapEl;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvasEl.width !== Math.round(w * ratio) || canvasEl.height !== Math.round(h * ratio)) {
    canvasEl.width = Math.round(w * ratio);
    canvasEl.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const phone = window.matchMedia(PHONE).matches;
  const { index, within } = readingPlace(phone ? h * PHONE_LINE : window.innerHeight * 0.5);
  const scene = scenes[index];
  if (!scene) return;
  const next = scenes[index + 1] ?? scene;
  const raw = Math.max(0, (within - (1 - HANDOVER)) / HANDOVER);
  const t = raw * raw * (3 - 2 * raw);

  const colours: Palette = {
    ground: mix(scene.palette.ground, next.palette.ground, t),
    sea: mix(scene.palette.sea, next.palette.sea, t),
    land: mix(scene.palette.land, next.palette.land, t),
  };
  const ink = isDark(colours.ground) ? INK.light : INK.dark;
  const accent = isDark(colours.ground) ? INK.accentOnDark : INK.accent;
  stageEl.style.setProperty("--ground", colours.ground);
  stageEl.style.setProperty("--on-ground", ink);

  // The words keep the left of a wide screen; the map is framed in what is left.
  const clear = phone ? clearAbove(index) : h;
  const nextClear = phone ? clearAbove(Math.min(index + 1, scenes.length - 1)) : h;
  const across = phone ? w : w * 0.58;
  const r0 = radiusFor(scene, Math.min(across, clear));
  const r1 = radiusFor(next, Math.min(across, nextClear));
  if (phone) showWords(index, t, h);
  const view: View = {
    centre: between(scene.camera.at, next.camera.at, t),
    radius: r0 * (r1 / r0) ** t,
    x: phone ? w / 2 : w * 0.69,
    y: (clear + (nextClear - clear) * t) / 2,
  };
  ctx.fillStyle = colours.ground;
  ctx.fillRect(0, 0, w, h);
  drawGlobe(ctx, view, colours, land);
  if (scene.front) {
    const [from, to] = scene.front;
    // The front reaches the scene's place as its words reach the middle of the screen, then waits.
    const run = Math.min(1, within / ARRIVAL);
    ctx.globalAlpha = next.front ? 1 : 1 - t;
    drawFront(ctx, view, origin, from + (to - from) * run, accent);
    ctx.globalAlpha = 1;
  }
  const seen = phone && index === 0 ? underTitle(h) : 1;
  const family = getComputedStyle(mapEl).fontFamily;
  for (const { mark, alpha } of blendMarks(scene, next, t)) {
    drawMark(ctx, view, mark, {
      ink,
      accent: mark.kind === "sun" ? "#1b6f59" : accent,
      family,
      alpha: alpha * seen,
      focal: mark.at[0] === origin[0] && mark.at[1] === origin[1],
    });
  }
}

onMount(() => {
  live = true;
  let land: Land | null = null;
  let frame = 0;
  const queue = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      draw(land);
    });
  };
  queue();
  loadJourneyLand()
    .then((loaded) => {
      land = loaded;
      queue();
    })
    .catch((err: unknown) => console.error("Journey coastlines unavailable", err));
  void document.fonts?.ready.then(queue);
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
  };
});
</script>

<section
  class="stage own-day"
  class:live
  bind:this={stageEl}
  style:--ground={scenes[0]?.palette.ground}
  style:--on-ground={isDark(scenes[0]?.palette.ground ?? "#ffffff") ? INK.light : INK.dark}
>
  <div class="map" bind:this={mapEl} aria-hidden="true"><canvas bind:this={canvasEl}></canvas></div>
  <div class="scenes">
    {#if opening}
      <header class="opening">
        <h1 bind:this={titleEl}>{opening.title}</h1>
        <p class="dek">{opening.dek}</p>
      </header>
    {/if}
    {#each scenes as scene, i (scene.id)}
      <article class="scene" id={scene.id} bind:this={sceneEls[i]}>
        <div class="words" bind:this={wordEls[i]}>
          {#if scene.when}<p class="when">{scene.when}</p>{/if}
          {#if scene.figure}<p class="figure">{scene.figure}</p>{/if}
          {#if scene.quote}
            <figure class="quote">
              {#if scene.quote.original}
                <p class="original" lang="ms">{#each scene.quote.original.split(" / ") as line (line)}<span>{line}</span>{/each}</p>
              {/if}
              <blockquote>“{scene.quote.text}”</blockquote>
              <figcaption>{scene.quote.by}{#if scene.text.length === 0}{@render sources(scene.cites)}{/if}</figcaption>
            </figure>
          {/if}
          {#each scene.text as para, p (para)}
            <p class="para">
              {para}{#if p === scene.text.length - 1}{@render sources(scene.cites)}{/if}
            </p>
          {/each}
          {#if scene.passages}<JourneyPassages {...scene.passages} />{/if}
          {#if scene.note}<p class="note">{scene.note}</p>{/if}
        </div>
      </article>
    {/each}
  </div>
</section>

{#snippet sources(ids: readonly string[])}<sup
    >{#each cite(ids) as n, k (n)}{k > 0 ? ", " : ""}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{/each}</sup
  >{/snippet}

<style>
  .stage {
    position: relative;
    background: var(--ground);
    color: var(--on-ground);
    color-scheme: only light;
  }
  .map {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100svh;
    font-family: var(--sans);
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .scenes {
    position: relative;
    max-width: 1440px;
    margin: -100vh auto 0;
    margin-top: -100svh;
    padding: 0 var(--page-x);
    pointer-events: none;
  }
  .scenes a {
    pointer-events: auto;
  }
  .opening,
  .scene {
    display: flex;
    flex-direction: column;
    justify-content: center;
    max-width: 460px;
  }
  .opening {
    min-height: 92svh;
    max-width: 620px;
  }
  .scene {
    min-height: 135svh;
  }
  h1 {
    margin: 0;
    font: var(--type-year);
    letter-spacing: -0.035em;
    color: inherit;
  }
  .dek {
    max-width: 23em;
    margin: var(--s-7) 0 0;
    font: var(--type-lead);
  }
  .when {
    margin: 0 0 var(--s-5);
    font-size: var(--fs-ui);
    font-weight: 500;
  }
  .figure {
    margin: 0;
    font: var(--type-numeral);
    letter-spacing: -0.045em;
    font-variant-numeric: lining-nums;
  }
  .quote {
    margin: 0 0 var(--s-6);
  }
  blockquote {
    margin: 0;
    font: var(--type-title);
    letter-spacing: -0.015em;
    line-height: 1.14;
  }
  .original {
    margin: 0 0 var(--s-4);
    font: var(--type-dek);
  }
  .original span {
    display: block;
  }
  figcaption {
    margin-top: var(--s-4);
    font-size: var(--fs-ui);
  }
  .para {
    margin: 0 0 var(--s-4);
    font: var(--type-lead);
    font-variant-numeric: oldstyle-nums proportional-nums;
  }
  .note {
    max-width: 34em;
    margin: var(--s-4) 0 0;
    font-size: var(--fs-ui);
    line-height: 1.5;
  }
  sup {
    margin-left: 3px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    font-weight: 500;
  }
  sup a {
    color: inherit;
  }
  sup a:hover {
    text-decoration: underline;
  }
  /* A phone on its side keeps the wide layout, with a narrower column. */
  @media (max-width: 900px) and (orientation: landscape) {
    .scene {
      max-width: 42vw;
    }
  }
  /* Upright, the map is the whole screen. Its height is the largest the screen gets and the words'
     the smallest, so neither jumps when the browser's address bar slides away. */
  @media (max-width: 900px) and (orientation: portrait) {
    .map {
      height: 100lvh;
    }
    .scenes {
      margin-top: -100lvh;
    }
    .opening {
      justify-content: flex-end;
      min-height: 82svh;
      padding-bottom: var(--s-8);
    }
    .scene {
      min-height: 115svh;
    }
    .scene:last-child {
      min-height: 200svh;
    }
    .live .words {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      height: 100svh;
      max-width: 34em;
      padding: 0 var(--page-x) calc(var(--s-7) + env(safe-area-inset-bottom));
      opacity: var(--shown, 0);
    }
    .para {
      margin-bottom: var(--s-3);
      font: var(--type-text);
      line-height: 1.45;
    }
    .note {
      margin-top: var(--s-1);
      font-size: var(--fs-data);
    }
    .quote {
      margin-bottom: var(--s-4);
    }
    .when {
      margin-bottom: var(--s-3);
    }
    .para:last-child,
    .quote:last-child {
      margin-bottom: 0;
    }
  }
</style>
