<script lang="ts">
import { globeSeaOf, seaOf } from "@palimpsest/schema";
import { onMount, tick } from "svelte";
import { goto } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import HomeGlobe from "#lib/components/HomeGlobe.svelte";
import Portrait from "#lib/components/Portrait.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import StoryAxis from "#lib/components/StoryAxis.svelte";
import { aliveIn, atlasAddress, OPENING, type OpeningExtras, openingOf } from "#lib/home.ts";
import { yearLabel } from "#lib/time-bar.ts";
import type { PageData, Snapshot } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const indexOf = (slug: string | undefined) => Math.max(0, data.stories.findIndex((s) => s.slug === slug));

let at = $state(indexOf(OPENING[0]?.[0]));
/** The page is written once and the story changes daily, so it shows itself when it knows the day. */
let ready = $state(false);
let extras = $state.raw<OpeningExtras | null>(null);
let words = $state<HTMLElement>();
let ground = $state<HTMLElement>();

const story = $derived(data.stories[at]);
const [figure, era] = $derived.by(() => {
  const y = story?.year ?? 1;
  return y > 0 && y < 1000 ? [String(y), "CE"] : yearLabel(y).split(" ");
});
const alive = $derived(story && extras ? aliveIn(extras.lives, story.year) : []);

/** Coming back from a story finds the globe where it was left. */
export const snapshot: Snapshot<number> = {
  capture: () => at,
  restore: (kept) => show(kept),
};

onMount(() => {
  // Map links made before the map had its own page still lead to it.
  const address = atlasAddress(window.location.search);
  if (address) {
    void goto(address, { replaceState: true });
    return;
  }
  at = indexOf(openingOf(new Date()));
  ready = true;
  const watch = new ResizeObserver(() => settle());
  if (ground) watch.observe(ground);
  void document.fonts.ready.then(settle);
  void fetch("/opening.json")
    .then((res) => (res.ok ? (res.json() as Promise<OpeningExtras>) : Promise.reject(new Error(`opening.json ${res.status}`))))
    .then((got) => (extras = got))
    .catch((err: unknown) => console.error("The realms and lives of the home page are unavailable", err));
  return () => watch.disconnect();
});

function show(index: number) {
  at = Math.max(0, Math.min(data.stories.length - 1, index));
}

function chance() {
  const other = Math.floor(Math.random() * (data.stories.length - 1));
  show(other >= at ? other + 1 : other);
}

/** A long name is set smaller until the words stand clear of the globe and the top line. */
function settle() {
  const name = words?.querySelector("h2");
  if (!name || !words || !ground) return;
  const phone = matchMedia("(max-width: 860px)").matches;
  const top = ground.getBoundingClientRect().top + (phone ? (ground.querySelector(".globe")?.clientHeight ?? 0) - 6 : 24);
  let widest = 0;
  for (let fit = 1; fit > 0.34; fit -= 0.04) {
    words.style.setProperty("--fit", fit.toFixed(2));
    if (name.scrollWidth > name.clientWidth + 2) continue;
    widest ||= fit;
    if (words.getBoundingClientRect().top >= top) return;
  }
  // No size clears a very short screen, so a tiny name would gain nothing.
  words.style.setProperty("--fit", Math.min(widest || 0.34, 0.7).toFixed(2));
}
$effect(() => {
  void story;
  void tick().then(settle);
});
</script>

<SeoHead
  title="Palimpsest — An Atlas of When: Connected World History on a Globe"
  description="Turn a globe through 5,000 years of world history: stories, realms, origin trails and the books, art and letters people left, every claim with its source."
  canonicalPath="/"
  jsonLd={{
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Palimpsest",
    url: `${SITE_URL}/`,
    description: "A historical globe, atlas of connections and digitized primary archive.",
    license: `${SITE_URL}/credits`,
    publisher: { "@type": "Organization", name: "Palimpsest", url: `${SITE_URL}/` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/explore?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  }}
/>

{#if story}
  <div
    class={["first", story.night ? "night own-night" : "own-day"]}
    class:ready
    style:--sea={seaOf(story.year).sea}
    style:--deep={seaOf(story.year).deep}
    style:--globe-sea={globeSeaOf(story.year)}
  >
    <SiteHeader onSurprise={chance} />
    <main bind:this={ground}>
      <h1 class="visually-hidden">Palimpsest, an atlas of world history</h1>
      <HomeGlobe stories={data.stories} at={ready ? at : null} pictures={data.pictures} realms={extras?.realms ?? null} onPick={show} />
      <section class="words" bind:this={words} aria-label="A place in a year">
        <p class="year">{figure}{#if era}<small>{era}</small>{/if}</p>
        <h2><a href={`/dossier/${story.slug}`}>{story.place}</a></h2>
        <p class="dek">{story.headline}</p>
        <p class="go"><a href={`/dossier/${story.slug}`}>Read the story</a><a href={`/atlas?dossier=${story.slug}&year=${story.year}`}>Open the map</a></p>
      </section>
      <StoryAxis stories={data.stories} {at} onMove={show} />
    </main>
  </div>

  <p class="promise">
    Palimpsest is five thousand years of world history, told one place and one year at a time.
    <a href="/dossier">{data.stories.length} stories</a>, every claim with its source.
  </p>

  {#if alive.length > 0}
    <section class="alive" aria-labelledby="alive">
      <header>
        <h2 id="alive">Alive in {yearLabel(story.year)}</h2>
        <p>These people breathed the same air. Most never heard of each other.</p>
      </header>
      <ul>
        {#each alive as p (p.slug)}<li><Portrait name={p.name} about={p.about} href={`/entity/${p.slug}`} picture={p.picture} /></li>{/each}
      </ul>
    </section>
  {/if}
{/if}
<SiteFooter />

<style>
  .first {
    --ground: var(--sea);
    --top-ground: transparent;
    --foot: 124px;

    display: flex;
    flex-direction: column;
    height: 100svh;
    min-height: 640px;
    max-height: 1180px;
    background: var(--ground);
    color: var(--ink);
    color-scheme: light;
    transition: background-color 0.5s;
  }
  .night {
    --ground: #111215;

    color-scheme: dark;
  }
  /* Until the day's story is known the page stays white; without a script this one comes after all. */
  .first:not(.ready) {
    animation: colour 0.4s 1.2s both;
  }
  .first:not(.ready) main {
    animation: arrive 0.4s 1.2s both;
  }
  @keyframes colour {
    from {
      background: var(--paper);
    }
  }
  @keyframes arrive {
    from {
      opacity: 0;
    }
  }
  main {
    position: relative;
    flex: 1;
    min-height: 0;
  }
  .words {
    position: absolute;
    left: var(--page-x);
    bottom: calc(var(--foot) + 46px);
    width: 40vw;
    pointer-events: none;
  }
  .words a {
    pointer-events: auto;
  }
  .year {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-landingyear);
    font-variant-numeric: lining-nums;
    font-weight: 340;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .year small {
    margin-left: 0.3em;
    font-family: var(--sans);
    font-size: var(--fs-landingera);
    font-weight: 500;
    letter-spacing: 0;
  }
  .words h2 {
    --fs-fitted: calc(var(--fs-landing) * var(--fit, 1));

    margin: 14px 0 0 -0.03em;
    font-family: var(--serif);
    font-size: var(--fs-fitted);
    font-weight: 300;
    line-height: 0.92;
    letter-spacing: -0.042em;
    text-wrap: balance;
  }
  .words h2 a {
    color: inherit;
    text-decoration: none;
  }
  .dek {
    max-width: 24em;
    margin: 32px 0 18px;
    font-family: var(--serif);
    font-size: var(--fs-dek);
    line-height: 1.38;
    letter-spacing: -0.008em;
    text-wrap: balance;
  }
  .go {
    display: flex;
    gap: 28px;
    margin: 0;
  }
  .go a {
    padding: 8px 0;
    font: var(--type-word);
    color: inherit;
    white-space: nowrap;
    text-decoration: underline 1px color-mix(in srgb, currentColor 45%, transparent);
    text-underline-offset: 6px;
  }
  .go a:hover {
    text-decoration-color: currentColor;
  }

  .promise {
    max-width: 21em;
    margin: clamp(72px, 8vw, 128px) var(--page-x) 0;
    font-family: var(--serif);
    font-size: var(--fs-promise);
    font-weight: 340;
    line-height: 1.18;
    letter-spacing: -0.024em;
    text-wrap: balance;
  }
  .promise a {
    color: inherit;
    text-decoration: underline 1px;
    text-underline-offset: 0.16em;
  }
  .alive {
    margin: var(--space) var(--page-x) 0;
  }
  .alive header {
    margin-bottom: clamp(32px, 4vw, 60px);
  }
  .alive h2 {
    margin: 0;
    font: var(--type-title);
    letter-spacing: -0.028em;
  }
  .alive header p {
    margin: 12px 0 0;
    font: var(--type-dek);
    color: var(--muted);
  }
  .alive ul {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 56px var(--gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (max-width: 860px) {
    .first {
      --foot: 130px;
      --fs-landing: 17.5vw;

      min-height: 600px;
    }
    .words {
      right: var(--page-x);
      bottom: calc(var(--foot) + 38px);
      width: auto;
    }
    .dek {
      margin: 20px 0 8px;
    }
    .alive ul {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 36px 16px;
    }
  }
  @media (max-width: 860px) and (max-height: 740px) {
    .first {
      --foot: 132px;
    }
    .dek {
      margin: 12px 0 2px;
      font-size: var(--fs-small);
    }
  }
</style>
