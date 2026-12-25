<script lang="ts">
import type { ComponentProps, Snippet } from "svelte";
import { TEMPER_SEA, type Temper } from "@palimpsest/schema";
import type { HeadImage } from "#lib/wikimedia-thumb.ts";
import SeaMap, { type SeaPlace } from "./SeaMap.svelte";
import SiteHeader from "./SiteHeader.svelte";

/**
 * The top of every page that is not a story: the page's name, and the map or the picture it is
 * about. Colour belongs to maps, so a page with neither opens on white (BUILD_PLAN §16).
 */
interface Props {
  current?: ComponentProps<typeof SiteHeader>["current"];
  temper: Exclude<Temper, "night">;
  title: string;
  /** A year stands where the name would, at the size a story's cover gives it. */
  year?: number;
  /** One plain line above the name: what this is, where, when. */
  line?: string;
  /** "world" for the whole map, or the places the page is about. */
  map?: "world" | readonly SeaPlace[];
  route?: boolean;
  /** Whether the first place is where the page stands; see SeaMap. */
  here?: boolean;
  /** `first` is a small copy that stands in until the picture is here; `original` is what to show
   * when the smaller copies do not exist. */
  picture?: HeadImage & { alt: string };
  children?: Snippet;
}

const { current, temper, title, year, line, map, route = false, here = true, picture, children }: Props = $props();
const size = $derived(title.length > 44 ? "small" : title.length > 20 ? "middle" : "");

let head = $state<HTMLElement>();
let words = $state.raw<{ left: number; right: number; top: number; bottom: number }[]>([]);

/** Where each line of the head really stands, so that the map's names can keep off it. */
function measureWords(el: HTMLElement) {
  const measure = () => {
    if (!head) return;
    const from = head.getBoundingClientRect();
    words = [...el.children].map((child) => {
      const range = document.createRange();
      range.selectNodeContents(child);
      const r = range.getBoundingClientRect();
      return {
        left: r.left - from.left,
        right: r.right - from.left,
        top: r.top - from.top,
        bottom: r.bottom - from.top,
      };
    });
  };
  const observer = new ResizeObserver(measure);
  for (const child of [el, ...el.children]) observer.observe(child);
  return () => observer.disconnect();
}

/** Also catches a picture that failed before the page woke up. */
function orOriginal(img: HTMLImageElement) {
  const swap = () => {
    if (!picture?.original || img.src === picture.original) return;
    img.removeAttribute("srcset");
    img.src = picture.original;
  };
  img.addEventListener("error", swap);
  if (img.complete && img.naturalWidth === 0) swap();
  return () => img.removeEventListener("error", swap);
}
</script>

<SiteHeader {current} />
<header bind:this={head} class="sea-head {size}" class:tall={map !== undefined || picture} class:pictured={picture} class:plain={!map && !picture} style:--sea={TEMPER_SEA[temper]}>
  {#if map}<SeaMap places={map === "world" ? [] : map} {route} {here} {words} />{/if}
  {#if picture}
    <img {@attach orOriginal} decoding="async" fetchpriority="high" src={picture.image.src}
      srcset={picture.image.srcset}
      sizes="(max-width: 760px) 80vw, 34vw"
      style:background-image={picture.first ? `url(${JSON.stringify(picture.first)})` : undefined}
      alt={picture.alt}
    />
  {/if}
  <div class="words" {@attach measureWords}>
    {#if line}<p class="line">{line}</p>{/if}
    {#if year === undefined}
      <h1>{title}</h1>
    {:else}
      <h1 class="year"><span class="visually-hidden">{title}</span><span aria-hidden="true">{Math.abs(year)}{#if year < 0}<small>BCE</small>{/if}</span></h1>
    {/if}
    {#if children}<div class="more">{@render children()}</div>{/if}
  </div>
</header>

<style>
  .sea-head {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: min(56vh, 520px);
    overflow: hidden;
    background: var(--sea);
    color: var(--ink);
    color-scheme: light;
  }
  .tall {
    min-height: max(520px, 86vh - var(--header-h));
  }
  .words {
    position: relative;
    padding: 72px var(--page-x) calc(var(--page-x) * 0.72);
    pointer-events: none;
  }
  .words :global(:is(a, button)) {
    pointer-events: auto;
  }
  .pictured .words {
    width: 56%;
  }
  .line {
    margin: 0 0 var(--s-4);
    font-size: var(--fs-ui);
    font-weight: 450;
  }
  h1 {
    max-width: 11em;
    margin: 0 0 0 -0.04em;
    font-family: var(--serif);
    font-size: var(--fs-seaname);
    font-weight: 320;
    line-height: 0.94;
    letter-spacing: -0.045em;
    text-wrap: balance;
  }
  .middle h1 {
    font-size: var(--fs-seanamemiddle);
    line-height: 0.98;
    letter-spacing: -0.04em;
  }
  .small h1 {
    max-width: 15em;
    font-size: var(--fs-seanamesmall);
    line-height: 1;
    letter-spacing: -0.035em;
  }
  h1.year {
    max-width: none;
    margin-left: -0.035em;
    font-size: var(--fs-coveryear);
    font-variant-numeric: lining-nums;
    font-weight: 260;
    line-height: 0.74;
    letter-spacing: -0.065em;
  }
  small {
    margin-left: 1.4em;
    vertical-align: 11em;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 450;
    letter-spacing: 0;
  }
  .line + .year {
    margin-top: 0.17em;
  }
  .more {
    max-width: 34em;
    margin-top: var(--s-6);
    font-family: var(--serif);
    font-size: var(--fs-lead);
    line-height: 1.36;
    text-wrap: pretty;
  }
  .more :global(p) {
    margin: 0;
  }
  img {
    position: absolute;
    right: var(--page-x);
    bottom: 0;
    width: 36vw;
    height: calc(100% - 24px);
    background: right bottom / contain no-repeat;
    object-fit: contain;
    object-position: right bottom;
  }
  .plain {
    min-height: 0;
    background: none;
    color-scheme: inherit;
  }
  .plain .words {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    align-items: end;
    padding: clamp(56px, 7.4vw, 120px) var(--page-x) clamp(20px, 2.4vw, 40px);
  }
  .plain .words > * {
    grid-column: 1 / 9;
  }
  .plain h1:not(.year) {
    max-width: none;
    font-size: var(--fs-head);
    font-weight: 330;
    line-height: 0.98;
    letter-spacing: -0.036em;
  }
  .plain .words > .more {
    grid-column: 9 / 13;
    grid-row: 1 / span 2;
    padding-bottom: 0.3em;
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .plain .words {
      display: block;
      padding-bottom: 12px;
    }
  }
  @media (max-width: 760px) {
    .tall {
      min-height: calc(88svh - var(--header-h));
    }
    .words {
      padding-bottom: 28px;
    }
    .pictured {
      min-height: 0;
    }
    .pictured .words {
      width: auto;
      padding-top: 28px;
    }
    img {
      position: static;
      width: calc(100% - 2 * var(--page-x));
      height: auto;
      aspect-ratio: auto 4 / 5;
      max-height: 58svh;
      margin: 12px auto 0;
      background-position: center bottom;
      object-position: center bottom;
    }
  }
</style>
