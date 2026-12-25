<script lang="ts">
import type { Coords } from "@palimpsest/schema";
import { geoPath } from "d3-geo";
import { onMount } from "svelte";
import coastUrl from "#lib/assets/coast.json?url";
import { type Coast, loadCoast } from "#lib/coast.ts";
import { globeRadius, mapLibreGlobe, openingZoom, type Stance } from "#lib/map-view.ts";

/**
 * The land the atlas shows until its own has arrived: the committed coastline, drawn exactly where
 * the map will draw it, so the first tints fall into place on it.
 */
interface Props {
  center: Coords;
  /** Left out for the opening globe, which is framed to the pane. */
  zoom?: number | undefined;
  /** Where the map stands now, once it has moved. */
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

const view = $derived.by(() => {
  if (w === 0) return null;
  const at = stance?.center ?? center;
  const near = stance?.zoom ?? zoom ?? openingZoom(w, h, center[1], phone);
  const proj = mapLibreGlobe(at, near, w, h);
  return { land: coast && geoPath(proj).digits(1)(coast), radius: globeRadius(near, at[1], h) };
});
</script>

<svelte:head>
  <link rel="preload" href={coastUrl} as="fetch" crossorigin="anonymous" />
</svelte:head>

<div class="first-land" bind:clientWidth={w} bind:clientHeight={h} aria-hidden="true">
  {#if view}<svg width={w} height={h}><circle cx={w / 2} cy={h / 2} r={view.radius} />{#if view.land}<path d={view.land} />{/if}</svg>{/if}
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
  circle {
    fill: var(--atlas-sea);
  }
  path {
    fill: #fcfcfc;
  }
</style>
