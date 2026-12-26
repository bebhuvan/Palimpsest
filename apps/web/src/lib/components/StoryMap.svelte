<script lang="ts">
import type { MapSheet, StorySheets } from "@palimpsest/schema";

/** A still map of a story: drawn land on the year's own sea, with its routes and names laid over it. */
interface Props {
  sheets: Pick<StorySheets, "wide" | "tall">;
  /** What a phone shows: a tall sheet of its own, a square from the middle, or the whole width. */
  phone?: "tall" | "square" | "strip";
  label: string;
  /** Not at the head of its page, so it can wait until it is near. */
  later?: boolean;
}

const { sheets, label, phone = "tall", later = false }: Props = $props();
/** Marks for lives stay apart however short the crossing is drawn, so that each can be counted. */
const markSize = ([a, b]: readonly (readonly [number, number])[] = []) =>
  a && b ? Math.min(5, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.32) : 5;
const srcset = (sheet: MapSheet) => sheet.files.map((f) => `${f.src} ${f.width}w`).join(", ");
</script>

{#snippet over(sheet: MapSheet, frame: "wide" | "tall")}
  <svg class={frame} viewBox={`0 0 ${sheet.w} ${sheet.h}`} preserveAspectRatio="none" aria-hidden="true">
    {#each sheet.routes as d, i (i)}<path {d} pathLength="1" />{/each}
    {#each sheet.lives ?? [] as [x, y], i (i)}<circle cx={x} cy={y} r={markSize(sheet.lives)} />{/each}
  </svg>
  <ul class={`marks ${frame}`} aria-label="Names on the map">
    {#each sheet.marks as m, i (i)}
      <li class={`${m.kind} ${m.side}`} style:left={`${m.x}%`} style:top={`${m.y}%`}><i></i><b>{m.name}</b></li>
    {/each}
  </ul>
{/snippet}

<figure class={`map on-phone-${phone}`} style:--wide={sheets.wide.w / sheets.wide.h} style:--tall={sheets.tall.w / sheets.tall.h}>
  <div class="sheet">
    <picture>
      <source media="(max-width: 860px)" srcset={srcset(sheets.tall)} sizes="max(100vw, 51vh)" type="image/avif" />
      <img src={sheets.wide.files[0]?.src} srcset={srcset(sheets.wide)} sizes="max(100vw, 133vh)" width={sheets.wide.w} height={sheets.wide.h} alt={label} loading={later ? "lazy" : "eager"} fetchpriority={later ? "auto" : "high"} />
    </picture>
    {@render over(sheets.wide, "wide")}
    {@render over(sheets.tall, "tall")}
  </div>
</figure>

<style>
  .map {
    --high: min(72svh, 840px);
    --ar: var(--wide);
    position: relative;
    height: var(--high);
    margin: 0;
    overflow: hidden;
    background: var(--sea);
    color: var(--on-map);
  }
  /* As wide as the page, or wider where the map would otherwise not fill its height. */
  .sheet {
    position: absolute;
    left: 50%;
    top: 50%;
    width: max(100%, calc(var(--high) * var(--ar)));
    aspect-ratio: var(--ar);
    transform: translate(-50%, -50%);
  }
  img,
  svg,
  .marks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .tall {
    display: none;
  }
  path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-dasharray: 1;
    animation: draw 1.8s 0.3s cubic-bezier(0.5, 0, 0.2, 1) both;
  }
  circle {
    fill: currentColor;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  li {
    position: absolute;
    white-space: nowrap;
  }
  i {
    position: absolute;
    width: 9px;
    height: 9px;
    margin: -4.5px;
    border: 1.5px solid currentColor;
    border-radius: 50%;
    background: var(--map-ground);
  }
  .here i {
    width: 13px;
    height: 13px;
    margin: -6.5px;
    border: 2px solid #fff;
    background: var(--rubric);
  }
  .leaving i,
  .land i {
    display: none;
  }
  b {
    position: absolute;
    top: -0.6em;
    left: 13px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.2;
    text-shadow:
      0 0 3px var(--map-ground),
      0 0 1px var(--map-ground);
  }
  .left b {
    left: auto;
    right: 13px;
  }
  .above b,
  .below b {
    left: 0;
    transform: translateX(-50%);
  }
  .above b {
    top: -2.1em;
  }
  .below b {
    top: 0.9em;
  }
  .upright b,
  .downright b {
    left: 8px;
  }
  .upleft b,
  .downleft b {
    left: auto;
    right: 8px;
  }
  .upright b,
  .upleft b {
    top: -1.75em;
  }
  .downright b,
  .downleft b {
    top: 0.45em;
  }
  .none b {
    display: none;
  }
  /* A realm's name lies across its own land, as on an old atlas. */
  .land b {
    display: block;
    left: 0;
    transform: translateX(-50%);
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 440;
  }
  .leaving b {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-style: italic;
    font-weight: 400;
  }
  .here b {
    font-family: var(--serif);
    font-size: var(--fs-lead);
    font-weight: 440;
    line-height: 1;
    letter-spacing: -0.012em;
  }
  .here.right b,
  .here.left b {
    top: -0.52em;
  }
  .here.above b {
    top: -1.55em;
  }
  .here.upright b,
  .here.upleft b {
    top: -1.35em;
  }
  @media (max-width: 860px) {
    .map {
      --ar: var(--tall);
      --high: min(66svh, 620px);
    }
    .on-phone-square {
      --high: 100vw;
    }
    .on-phone-strip {
      --high: calc(100vw / var(--ar));
    }
    .tall {
      display: block;
    }
    .wide {
      display: none;
    }
    path {
      stroke-width: 4;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    path {
      animation: none;
    }
  }
</style>
