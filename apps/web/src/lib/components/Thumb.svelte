<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import { headImage } from "#lib/wikimedia-thumb.ts";

/** A small picture beside a name. A small copy is asked for first; where none exists, the original. */
const { src }: { src: string } = $props();
let missed = $state(false);
</script>

<span use:onBroken={() => (missed = true)}><img src={missed ? src : (headImage(src).first ?? src)} alt="" loading="lazy" decoding="async" /></span>

<style>
  span {
    display: contents;
  }
  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 20%;
    background: var(--field);
  }
</style>
