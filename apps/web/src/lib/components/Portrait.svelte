<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import { headImage } from "#lib/wikimedia-thumb.ts";

/** A face over a name. A small copy is asked for first; where none exists, the original. */
interface Props {
  name: string;
  about: string;
  href: string;
  /** Where there is none, a rule stands over the name instead. */
  picture: string | undefined;
  onclick?: (ev: MouseEvent) => void;
}

const { name, about, href, picture, onclick }: Props = $props();
let missed = $state(0);
let broad = $state(false);
const sources = $derived(picture ? [...new Set([headImage(picture).first ?? picture, picture])] : []);

/** A picture much wider than a face is shown whole: cropped to a face it would show a wall. */
function measure(node: HTMLElement) {
  const img = node.querySelector("img");
  const look = () => (broad = img !== null && img.naturalWidth > img.naturalHeight * 1.3);
  if (img?.complete) look();
  img?.addEventListener("load", look);
  return { destroy: () => img?.removeEventListener("load", look) };
}
</script>

<a {href} {onclick} class:bare={!picture}>
  {#if picture}
    <span class="face" class:broad>
      {#key missed}
        {#if sources[missed]}
          <span use:onBroken={() => (missed += 1)} use:measure><img src={sources[missed]} alt="" loading="lazy" decoding="async" /></span>
        {/if}
      {/key}
    </span>
  {/if}
  <b>{name}</b><small>{about}</small>
</a>

<style>
  a {
    color: inherit;
    text-decoration: none;
  }
  .bare {
    display: block;
    padding-top: 12px;
    border-top: 1px solid var(--ink);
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
  .broad {
    background: none;
  }
  .broad img {
    object-fit: contain;
    object-position: 50% 100%;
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
