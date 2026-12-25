<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import { headImage } from "#lib/wikimedia-thumb.ts";

/** A face over a name. A small copy is asked for first; where none exists, the original. */
interface Props {
  name: string;
  about: string;
  href: string;
  picture: string;
  onclick?: (ev: MouseEvent) => void;
}

const { name, about, href, picture, onclick }: Props = $props();
let missed = $state(0);
const sources = $derived([...new Set([headImage(picture).first ?? picture, picture])]);
</script>

<a {href} {onclick}>
  <span class="face">
    {#key missed}
      {#if sources[missed]}
        <span use:onBroken={() => (missed += 1)}><img src={sources[missed]} alt="" loading="lazy" decoding="async" /></span>
      {/if}
    {/key}
  </span>
  <b>{name}</b><small>{about}</small>
</a>

<style>
  a {
    color: inherit;
    text-decoration: none;
  }
  .face {
    display: block;
    aspect-ratio: 4 / 5;
    margin-bottom: 14px;
    overflow: hidden;
    background: var(--field);
  }
  .face span {
    display: contents;
  }
  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 18%;
  }
  b,
  small {
    display: block;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 420;
    line-height: 1.22;
    letter-spacing: -0.008em;
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  small {
    margin-top: 4px;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
</style>
