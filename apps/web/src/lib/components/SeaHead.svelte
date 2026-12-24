<script lang="ts">
import type { ComponentProps, Snippet } from "svelte";
import { TEMPER_SEA, type Temper } from "@palimpsest/schema";
import type { HeadImage } from "#lib/wikimedia-thumb.ts";
import SeaMap, { type SeaPlace } from "./SeaMap.svelte";
import SiteHeader from "./SiteHeader.svelte";

/**
 * The top of every page that is not a story: one flat sea from edge to edge, the page's name as
 * large as it will go, and the land it is about, or its picture (BUILD_PLAN §13.10).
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

<header bind:this={head} class="sea-head {size}" class:tall={map !== undefined || picture} class:pictured={picture} style:--sea={TEMPER_SEA[temper]}>
  {#if map}<SeaMap places={map === "world" ? [] : map} {route} {here} {words} />{/if}
  <SiteHeader {current} over="bright" />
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
    min-height: max(600px, 86vh);
  }
  .words {
    position: relative;
    padding: calc(var(--header-h) + 72px) var(--page-x) calc(var(--page-x) * 0.72);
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
    font-weight: 300;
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
    font-weight: 200;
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
    height: calc(100% - var(--header-h) - 24px);
    background: right bottom / contain no-repeat;
    object-fit: contain;
    object-position: right bottom;
  }
  @media (max-width: 760px) {
    .tall {
      min-height: 88svh;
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
      margin: calc(var(--header-h) + 12px) auto 0;
      background-position: center bottom;
      object-position: center bottom;
    }
  }
</style>
