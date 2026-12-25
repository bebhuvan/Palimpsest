<script lang="ts">
import { formatYear } from "@palimpsest/schema";
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import SeaGlobe from "#lib/components/SeaGlobe.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import YearRule from "#lib/components/YearRule.svelte";
import { atlasAddress } from "#lib/home.ts";
import { TEMPER_SEA } from "@palimpsest/schema";
import type { PageData, Snapshot } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

/** The story the page opens on, and one of each temper to end it. */
const FIRST = "muziris-red-sea-60";
const BANDS: readonly (readonly [slug: string, name: string])[] = [
  [FIRST, "Muziris"],
  ["baghdad-house-of-wisdom-830", "Baghdad"],
  ["polynesia-wayfinding-900", "Polynesia"],
  ["angkor-khmer-1190", "Angkor"],
  ["black-death-1348", "The Black Death"],
  ["zong-abolition-reckoning-1783", "The Zong"],
  ["haiti-atlantic-1791", "Haiti"],
];

// svelte-ignore state_referenced_locally
let at = $state(Math.max(0, data.stories.findIndex((s) => s.slug === FIRST)));
let globe: SeaGlobe;
let flood: HTMLElement;

const story = $derived(data.stories[at]);
const night = $derived(story?.temper === "night");
const year = $derived(String(Math.abs(story?.year ?? 0)));
const bands = $derived(BANDS.flatMap(([slug, name]) => data.stories.filter((s) => s.slug === slug).map((s) => ({ ...s, name }))));
const ways = $derived([
  { label: "Atlas", href: "/atlas", note: "Any year, on the whole map" },
  { label: "Stories", href: "/explore#dossiers", note: data.stories.length },
  { label: "Realms", href: "/polity", note: data.counts.realms },
  { label: "Trails", href: "/explore#trails", note: data.counts.trails },
  { label: "Culture", href: "/culture", note: `${data.counts.works.toLocaleString("en")} works` },
]);

/** Coming back from a story finds the globe where it was left. */
export const snapshot: Snapshot<number> = {
  capture: () => at,
  restore: (kept) => show(kept),
};

// Map links made before the map had its own page still lead to it.
onMount(() => {
  const address = atlasAddress(window.location.search);
  if (address) void goto(address, { replaceState: true });
});

function show(index: number) {
  at = Math.max(0, Math.min(data.stories.length - 1, index));
}

function chance() {
  const other = Math.floor(Math.random() * (data.stories.length - 1));
  show(other >= at ? other + 1 : other);
}

/** A story opens out of its own point: its sea rises over the page, and the cover is there. */
async function open(ev: MouseEvent) {
  if (!story || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  ev.preventDefault();
  const [x, y] = globe.pointOf();
  const from = `circle(0 at ${x}px ${y}px)`;
  const to = `circle(150vmax at ${x}px ${y}px)`;
  flood.style.background = TEMPER_SEA[story.temper];
  flood.hidden = false;
  await flood.animate([{ clipPath: from }, { clipPath: to }], {
    duration: 700,
    easing: "cubic-bezier(.6,0,.3,1)",
    fill: "forwards",
  }).finished;
  await goto(`/dossier/${story.slug}`);
}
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

<main>
  <SiteHeader onSurprise={chance} />
  <section class="globe" class:night aria-label="The world in a year">
    <h1 class="visually-hidden">Palimpsest, an atlas of world history</h1>
    <SeaGlobe bind:this={globe} stories={data.stories} {at} eras={data.eras} onPick={show} />
    {#if story}
      <p class="sea-year" class:short={year.length < 4} aria-hidden="true">
        {year}<span class="sea-era">{story.year < 0 ? "BCE" : "CE"}</span>
      </p>
      <div class="name">
        <h2><span class="visually-hidden">{formatYear(story.year)}: </span>{story.title}</h2>
        <div class="go">
          <a href={`/dossier/${story.slug}`} onclick={open}>Read</a>
          <a href={`/atlas?dossier=${story.slug}&year=${story.year}`}>Map</a>
          <button type="button" disabled={at === 0} onclick={() => show(at - 1)}>Earlier</button>
          <button type="button" disabled={at === data.stories.length - 1} onclick={() => show(at + 1)}>Later</button>
          <button type="button" onclick={chance}>By chance</button>
        </div>
      </div>
    {/if}
    <div class="time"><YearRule stories={data.stories} {at} onMove={show} /></div>
  </section>

  <section class="ways" aria-label="Ways in">
    <p>Five thousand years of the world, and every place in it written over.</p>
    <ul>
      {#each ways as way (way.href)}
        <li>
          <a href={way.href}>
            {way.label}
            <span>{typeof way.note === "number" ? way.note.toLocaleString("en") : way.note}</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <nav aria-label="Seven stories">
    {#each bands as s (s.slug)}
      <a class="band" class:dark={s.temper === "night"} href={`/dossier/${s.slug}`} style:background={TEMPER_SEA[s.temper]}>
        <b>{Math.abs(s.year)}</b>
        <span>{s.name}</span>
      </a>
    {/each}
  </nav>
</main>
<SiteFooter />
<div bind:this={flood} class="flood" hidden></div>

<style>
  .globe {
    position: relative;
    height: calc(100svh - var(--header-h));
    min-height: 540px;
    overflow: hidden;
    background: var(--paper);
    color: var(--ink);
    color-scheme: light;
    transition:
      background-color 0.9s ease,
      color 0.6s ease;
  }
  .globe.night {
    background: #15181c;
    color-scheme: dark;
  }
  .globe :global(.sea-year) {
    bottom: calc(var(--page-x) * 0.6 + 92px);
  }
  .name {
    position: absolute;
    right: var(--page-x);
    bottom: calc(var(--page-x) * 0.6 + 96px);
    width: min(27vw, 430px);
  }
  h2 {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-covernamelong);
    font-weight: 400;
    line-height: 1.06;
    letter-spacing: -0.026em;
    text-wrap: balance;
  }
  .go {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
    margin-top: 12px;
  }
  .go :is(a, button) {
    display: inline-flex;
    align-items: center;
    min-height: var(--touch);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 450;
  }
  .go a {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 6px;
  }
  .go :is(a, button):hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .go button:disabled {
    visibility: hidden;
  }
  .time {
    position: absolute;
    left: var(--page-x);
    right: var(--page-x);
    bottom: calc(var(--page-x) * 0.35);
  }

  .ways {
    padding: clamp(72px, 11vw, 176px) var(--page-x);
    font-family: var(--serif);
  }
  .ways p {
    max-width: 21em;
    margin: 0 0 clamp(48px, 7vw, 112px);
    font-size: var(--fs-statement);
    line-height: 1.06;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
  .ways ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ways li {
    border-top: 1px solid var(--ink);
  }
  .ways li:last-child {
    border-bottom: 1px solid var(--ink);
  }
  .ways a {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 24px;
    padding: 0.16em 0 0.2em;
    color: var(--ink);
    font-size: var(--fs-way);
    font-weight: 320;
    line-height: 1.06;
    letter-spacing: -0.045em;
  }
  .ways a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .ways a span {
    font-size: var(--fs-dek);
    font-weight: 400;
    font-variant-numeric: lining-nums;
    letter-spacing: 0;
    text-align: right;
  }

  .band {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    height: clamp(128px, 17vw, 260px);
    padding: 0 var(--page-x) 0.1em;
    overflow: hidden;
    color: var(--ink);
    color-scheme: light;
    font-family: var(--serif);
  }
  .band.dark {
    color-scheme: dark;
  }
  .band b {
    margin-left: -0.03em;
    font-size: var(--fs-bandyear);
    font-variant-numeric: lining-nums;
    font-weight: 260;
    line-height: 0.7;
    letter-spacing: -0.06em;
  }
  .band span {
    padding-bottom: clamp(14px, 1.7vw, 26px);
    font-size: var(--fs-covernamelong);
    line-height: 1.05;
    letter-spacing: -0.02em;
    text-align: right;
    text-wrap: balance;
  }
  .band:hover span {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }
  .flood {
    position: fixed;
    inset: 0;
    z-index: 40;
    clip-path: circle(0);
  }

  @media (max-width: 760px) {
    .globe :global(.sea-year) {
      bottom: 290px;
    }
    .name {
      left: var(--page-x);
      right: var(--page-x);
      bottom: 114px;
      width: auto;
      height: 158px;
    }
    .go {
      gap: 0 18px;
    }
    .time {
      bottom: 22px;
    }
    .ways a {
      padding: 0.24em 0 0.28em;
    }
  }
</style>
