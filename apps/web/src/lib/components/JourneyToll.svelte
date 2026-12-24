<script lang="ts">
/** The dead, one mark each. The field is as long as it needs to be; it is meant to be scrolled. */
import { onMount } from "svelte";
import type { Journey } from "#lib/journey/types.ts";

interface Props {
  toll: Journey["toll"];
  cite: (ids: readonly string[]) => readonly number[];
}

const { toll, cite }: Props = $props();
const number = new Intl.NumberFormat("en-GB");
const people = (n: number) => `${number.format(n)} ${n === 1 ? "person" : "people"}`;

let canvases: HTMLCanvasElement[] = $state([]);

function draw(canvas: HTMLCanvasElement, count: number) {
  const width = canvas.parentElement?.clientWidth ?? 0;
  const ctx = canvas.getContext("2d");
  if (!ctx || width === 0) return;
  const pitch = width < 700 ? 5 : 8;
  const size = width < 700 ? 1.5 : 2;
  const perRow = Math.floor(width / pitch);
  const height = Math.ceil(count / perRow) * pitch;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.height = `${height}px`;
  ctx.scale(ratio, ratio);
  ctx.fillStyle = "#f3f4f6";
  for (let i = 0; i < count; i += 1) {
    ctx.fillRect((i % perRow) * pitch, Math.floor(i / perRow) * pitch, size, size);
  }
}

onMount(() => {
  let drawnAt = 0;
  // A phone's address bar changes the height as it hides; only a new width needs new rows.
  const all = () => {
    if (window.innerWidth === drawnAt) return;
    drawnAt = window.innerWidth;
    toll.districts.forEach((d, i) => {
      const canvas = canvases[i];
      if (canvas) draw(canvas, d.dead);
    });
  };
  all();
  window.addEventListener("resize", all);
  return () => window.removeEventListener("resize", all);
});
</script>

<section class="toll" aria-labelledby="toll-count">
  <div class="inner">
    <h2 id="toll-count">{number.format(toll.total)}</h2>
    <p class="text">
      {toll.text}<sup>{#each cite(toll.cites) as n, k (n)}{k > 0 ? ", " : ""}<a href="#sources" aria-label={`Source ${n}`}>{n}</a>{/each}</sup>
    </p>
    {#each toll.districts as district, i (district.name)}
      <div class="district">
        <h3>{district.name}<span>{people(district.dead)}</span></h3>
        <div class="field"><canvas bind:this={canvases[i]} aria-hidden="true"></canvas></div>
      </div>
    {/each}
    <p class="text">{toll.after}</p>
  </div>
</section>

<style>
  .toll {
    background: #15181c;
    color: #f3f4f6;
  }
  .inner {
    max-width: 1440px;
    margin: 0 auto;
    padding: var(--s-12) var(--page-x);
  }
  h2 {
    margin: 0;
    font: var(--type-numeral);
    letter-spacing: -0.045em;
    font-variant-numeric: lining-nums;
    color: inherit;
  }
  .text {
    max-width: 25em;
    margin: var(--s-7) 0 0;
    font: var(--type-lead);
  }
  .district {
    margin-top: var(--s-10);
  }
  h3 {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--s-4);
    margin: 0 0 var(--s-5);
    font: var(--type-heading);
    color: inherit;
  }
  h3 span {
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 400;
  }
  canvas {
    display: block;
    width: 100%;
  }
  sup {
    margin-left: 3px;
    font-family: var(--sans);
    font-size: var(--fs-label);
  }
  sup a {
    color: inherit;
  }
  @media (max-width: 900px) {
    .inner {
      padding-block: var(--s-10);
    }
  }
</style>
