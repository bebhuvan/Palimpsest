<script lang="ts">
import type { Coords } from "@palimpsest/schema";
import { geoPath } from "d3-geo";
import { onMount } from "svelte";
import coastUrl from "#lib/assets/coast.json?url";
import { type Coast, loadCoast } from "#lib/coast.ts";
import { fittedZoom, mapLibreGlobe, openingZoom, type Stance } from "#lib/map-view.ts";

/**
 * The land the atlas shows until its own has arrived: the committed coastline, drawn exactly where
 * the map will draw it, so the first tints fall into place on it.
 */
interface Props {
  center: Coords;
  /** Left out for the opening globe, which is framed to the pane. */
  zoom?: number | undefined;
  /** Where the map stands now, once it has moved: a story opened on a phone sits above the sheet. */
  stance?: Stance | null;
}

const { center, zoom, stance = null }: Props = $props();

let w = $state(0);
let h = $state(0);
let phone = $state(false);
let coast = $state.raw<Coast | null>(null);

onMount(() => {
  phone = window.matchMedia("(max-width: 860px)").matches;
  void loadCoast().then((c) => (coast = c));
});

const land = $derived.by(() => {
  if (!coast || w === 0) return null;
  if (stance) {
    const moved = mapLibreGlobe(stance.center, stance.zoom, w, h);
    return geoPath(moved.translate([w / 2, h / 2 - stance.lift])).digits(1)(coast);
  }
  // As GlobeStage frames it: lifted 24px on a desktop, so the toolbar has room.
  const framed = zoom === undefined && !phone;
  const opening = framed ? openingZoom(w, h) : 2.05;
  const proj = mapLibreGlobe(center, zoom === undefined ? opening : fittedZoom(zoom, w, h), w, h);
  if (framed) proj.translate([w / 2, h / 2 - 24]);
  return geoPath(proj).digits(1)(coast);
});
</script>

<svelte:head>
  <link rel="preload" href={coastUrl} as="fetch" crossorigin="anonymous" />
</svelte:head>

<div class="first-land" bind:clientWidth={w} bind:clientHeight={h} aria-hidden="true">
  {#if land}<svg width={w} height={h}><path d={land} /></svg>{/if}
</div>

<style>
  .first-land {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  svg {
    display: block;
  }
  path {
    fill: #fff;
  }
</style>
