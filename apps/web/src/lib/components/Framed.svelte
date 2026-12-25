<script lang="ts">
import type { PointMap } from "@palimpsest/schema";
import { onBroken } from "#lib/image-fallback.ts";
import { headImage } from "#lib/wikimedia-thumb.ts";
import PointPlate from "./PointPlate.svelte";

/** A picture cropped to the frame every item in its list shares, or a map where there is none. */
const { picture, map }: { picture?: string | undefined; map?: PointMap | undefined } = $props();
let missed = $state(false);
const head = $derived(picture ? headImage(picture) : null);
const shown = $derived.by(() => {
  if (missed || !head) return { src: head?.original ?? picture, srcset: undefined };
  const { src, srcset } = head.image;
  const small = head.original && head.first ? `${head.first} 330w, ` : "";
  return { src, srcset: srcset && small + srcset };
});
</script>

<span use:onBroken={() => (missed = true)}>
  {#if shown.src}
    <img src={shown.src} srcset={shown.srcset} sizes="(max-width: 860px) 92vw, 24vw" alt="" loading="lazy" decoding="async" />
  {:else if map}
    <PointPlate {map} label="" />
  {/if}
</span>

<style>
  span {
    display: block;
    aspect-ratio: 4 / 3;
    margin-bottom: 14px;
    overflow: hidden;
    background: var(--field);
  }
  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 26%;
  }
</style>
