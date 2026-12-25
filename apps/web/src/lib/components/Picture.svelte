<script lang="ts">
import type { MediaAsset } from "@palimpsest/schema";
import { onBroken } from "#lib/image-fallback.ts";
import { headImage } from "#lib/wikimedia-thumb.ts";
import LookClosely from "./LookClosely.svelte";

/** A picture shown whole, with who made or keeps it said beneath. */
interface Props {
  media: MediaAsset;
  sizes: string;
  /** The first thing on its page, so it should not wait. */
  first?: boolean;
}

const { media, sizes, first = false }: Props = $props();
let missed = $state(false);
const { image, original } = $derived(headImage(media.url));
const shown = $derived(missed ? { src: original ?? media.url } : image);
</script>

<figure use:onBroken={() => (missed = true)}>
  <img src={shown.src} srcset={shown.srcset} {sizes} alt={media.alt.replace(/ historical portrait or site$/, "")} loading={first ? "eager" : "lazy"} fetchpriority={first ? "high" : "auto"} decoding="async" />
  <figcaption>{media.credit}, {media.license}<LookClosely points={media.lookClosely} /></figcaption>
</figure>

<style>
  figure {
    margin: 0;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    max-height: var(--picture-high, none);
    object-fit: contain;
    object-position: var(--picture-at, 0 0);
  }
  figcaption {
    margin-top: 10px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.5;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
</style>
