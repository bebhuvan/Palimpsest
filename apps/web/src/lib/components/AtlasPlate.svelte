<script lang="ts">
import { type DossierSummary, formatYear, REGION_LABELS } from "@atlas/schema";
import { onMount } from "svelte";
import { REGION_TONE } from "#lib/glaze.ts";
import { loadLand } from "./MiniGlobe.svelte";

interface Props {
  dossiers: readonly DossierSummary[];
}

const { dossiers }: Props = $props();

/** A flat plate cropped to the inhabited latitudes, like a world chart in an atlas. */
const W = 1000;
const NORTH = 76;
const SOUTH = -56;
const H = Math.round((W * (NORTH - SOUTH)) / 360);
const x = (lon: number) => ((lon + 180) / 360) * W;
const y = (lat: number) => ((NORTH - lat) / (NORTH - SOUTH)) * H;

let land = $state<[number, number][][]>([]);
let hover = $state<DossierSummary | null>(null);

onMount(() => {
  void loadLand().then((rings) => {
    land = rings;
  });
});

const landPath = $derived(
  land
    .map((ring) => ring.map(([lon, lat], i) => `${i ? "L" : "M"}${x(lon).toFixed(1)} ${y(lat).toFixed(1)}`).join("") + "Z")
    .join(""),
);

const graticule = $derived([
  ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => `M${x(lon)} 0V${H}`),
  ...[60, 30, 0, -30].map((lat) => `M0 ${y(lat)}H${W}`),
]);

const marks = $derived(
  dossiers.map((d) => ({ d, cx: x(d.coords[0]), cy: y(d.coords[1]), tone: REGION_TONE[d.region].deep })),
);
</script>

<figure class="plate">
  <svg class="engraved" viewBox={`-14 -14 ${W + 28} ${H + 28}`} role="img" aria-label={`World chart with all ${dossiers.length} dossiers placed`}>
    <rect x="-10" y="-10" width={W + 20} height={H + 20} class="neat" />
    <rect x="-14" y="-14" width={W + 28} height={H + 28} class="neat thin" />
    <clipPath id="plate-clip"><rect x="0" y="0" width={W} height={H} /></clipPath>
    <rect x="0" y="0" width={W} height={H} class="sea" />
    <g clip-path="url(#plate-clip)">
      {#each graticule as g, i (i)}<path d={g} class="graticule" />{/each}
      {#each [9, 5] as w (w)}
        <path d={landPath} class="ripple" stroke-width={w} />
        <path d={landPath} class="ripple-gap" stroke-width={w - 1} />
      {/each}
      <path d={landPath} class="coast" />
      <path d={landPath} class="land" />
    </g>
    {#each marks as m (m.d.slug)}
      <a href={`/dossier/${m.d.slug}`} aria-label={`${m.d.title}, ${formatYear(m.d.focalYear)}`}>
        <path
          d={`M${m.cx} ${m.cy - 6}L${m.cx + 6} ${m.cy}L${m.cx} ${m.cy + 6}L${m.cx - 6} ${m.cy}Z`}
          class="mark"
          class:on={hover?.slug === m.d.slug}
          style:--tone={m.tone}
          role="presentation"
          onmouseenter={() => (hover = m.d)}
          onmouseleave={() => (hover = null)}
          onfocus={() => (hover = m.d)}
        />
      </a>
    {/each}
  </svg>
  <figcaption>
    {#if hover}
      <span class="cap-region" style:color={REGION_TONE[hover.region].deep}>{REGION_LABELS[hover.region]}</span>
      <span class="cap-title">{hover.title}</span>
      <span class="cap-year">{formatYear(hover.focalYear)}</span>
    {:else}
      <span class="cap-hint">Every story in the atlas, where it happened. Point at a mark to read its name.</span>
    {/if}
  </figcaption>
</figure>

<style>
  .coast {
    stroke-width: 1.6;
  }
  .plate {
    margin: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .mark {
    fill: var(--tone);
    stroke: var(--paper);
    stroke-width: 1.4;
    cursor: pointer;
    transform-box: fill-box;
    transform-origin: center;
    transition:
      transform 180ms ease,
      fill 180ms ease;
  }
  .mark.on,
  .mark:hover {
    fill: var(--rubric);
    transform: scale(1.5);
  }
  figcaption {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 14px;
    min-height: 34px;
    margin-top: 14px;
  }
  .cap-region {
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .cap-title {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 400;
  }
  .cap-year,
  .cap-hint {
    font-family: var(--serif);
    font-style: italic;
    font-size: 15px;
    font-weight: 400;
    color: var(--ink-2);
  }
</style>
