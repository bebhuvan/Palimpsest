<script lang="ts">
import { REGION_LABELS, SLIDER_MAX, washOf, type Year, yearToWarpedSlider } from "@palimpsest/schema";
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { SITE_URL } from "#lib/api.ts";
import Band from "#lib/components/Band.svelte";
import Choices from "#lib/components/Choices.svelte";
import Grid from "#lib/components/Grid.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import LongRun from "#lib/components/LongRun.svelte";
import RealmStrokes from "#lib/components/RealmStrokes.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import Sift from "#lib/components/Sift.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { plainYear } from "#lib/dossier-view.ts";
import { polityHref } from "#lib/polity-href.ts";
import { eraBounds, SEARCH_ERAS, type SearchEraId } from "#lib/runtime-client.ts";
import { type Place, sifter } from "#lib/sift.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

const { data }: { data: PageData } = $props();

let words = $state("");
let place = $state<Place>("all");
let era = $state<SearchEraId>("all");

const total = $derived(data.parts.reduce((n, p) => n + p.realms.length, 0));
const narrowed = $derived(words.trim() !== "" || place !== "all" || era !== "all");
const parts = $derived.by(() => {
  const keeps = sifter(words, place);
  const { yearFrom = Number.NEGATIVE_INFINITY, yearTo = Number.POSITIVE_INFINITY } = eraBounds(era);
  return data.parts
    .map(({ region, realms, shapes }) => {
      const kept = realms.filter(
        (r) => r.to >= yearFrom && r.from <= yearTo && keeps(region, `${r.name} ${r.own ?? ""}`),
      );
      return {
        region,
        drawn: kept.flatMap((r) => (shapes[r.slug] ? [{ ...r, shape: shapes[r.slug] }] : [])),
        named: kept.filter((r) => !shapes[r.slug]),
      };
    })
    .filter((p) => p.drawn.length + p.named.length > 0);
});
const count = $derived(parts.reduce((n, p) => n + p.drawn.length + p.named.length, 0));
const found = $derived(count === 1 ? "1 realm" : `${count.toLocaleString("en")} realms`);

const TICKS = [-3000, -1500, 1, 500, 1000, 1500, 1800, 2000] as Year[];
const eras = SEARCH_ERAS.map((e) => ({ id: e.id, label: e.id === "all" ? "Any time" : e.shortLabel }));

onMount(() => {
  // Old shared links used /polity?slug=…; the Worker 301s them, this covers client-side arrivals.
  const legacySlug = (new URL(window.location.href).searchParams.get("slug") ?? "").trim();
  if (legacySlug) void goto(`${polityHref(legacySlug)}${window.location.hash}`, { replaceState: true });
});

const pageTitle = "Realms: every kingdom and empire in world history — Palimpsest";
const pageDesc =
  "Over 1,500 kingdoms, empires, republics and confederacies from 3400 BCE to today, each with its rulers, wars, cities and cited sources.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Realms — Palimpsest",
      description: pageDesc,
      url: `${SITE_URL}/polity`,
    },
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Realms", path: "/polity" },
    ]),
  ],
};
</script>

<SeoHead
  title={pageTitle}
  description={pageDesc}
  canonicalPath="/polity"
  ogCard="polity"
  {jsonLd}
/>

<SiteHeader current="realms" />
<main>
  <ListHead title={`${total.toLocaleString("en")} realms`}>
    Each stroke is one kingdom, empire or republic, as long as it lasted. Some took a thousand years to end. Many took ten. A few are picked out in colour.
  </ListHead>

  <section class="lives" aria-label="Every realm by how long it lasted">
    {#each data.parts as p (p.region)}
      <h2>{REGION_LABELS[p.region]}</h2>
      <RealmStrokes realms={p.realms} picked={p.picked} />
    {/each}
    <p class="ticks" aria-hidden="true">
      {#each TICKS as year (year)}<span style:left={`${(yearToWarpedSlider(year) / SLIDER_MAX) * 100}%`}>{plainYear(year)}</span>{/each}
    </p>
  </section>

  <Sift what="a realm" empty={parts.length === 0 && "No realm here fits. Try another name, part of the world or time."} bind:words bind:place found={narrowed ? found : ""}>
    {#snippet more()}<Choices label="Time" options={eras} bind:value={era} />{/snippet}
  </Sift>

  {#each parts as p (p.region)}
    <Band name={REGION_LABELS[p.region]}>
      {#if p.drawn.length > 0}
        <Grid across={5}>
          {#each p.drawn as r (r.slug)}
            {@const wash = washOf(r.shape?.wash ?? 0)}
            <li>
              <a href={polityHref(r.slug)}>
                <svg viewBox="0 0 480 400" aria-hidden="true"><path d={r.shape?.d} fill={wash.rich} stroke={wash.strong} /></svg>
                <b>{r.name}</b>
                <span>{plainYear(r.from)} to {plainYear(r.to)}</span>
              </a>
            </li>
          {/each}
        </Grid>
      {/if}
      <LongRun items={p.named.map((r) => ({ name: r.name, href: polityHref(r.slug), note: plainYear(r.from) }))} all={`more in ${REGION_LABELS[p.region]}`} whole={narrowed} />
    </Band>
  {/each}
</main>
<SiteFooter />

<style>
  .lives {
    margin: 0 var(--page-x);
  }
  h2 {
    margin: 30px 0 10px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    font-weight: 500;
    line-height: 1.4;
  }
  .ticks {
    position: relative;
    height: 22px;
    margin: 26px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-label);
    color: var(--muted);
  }
  .ticks span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .ticks span:last-child {
    transform: translateX(-85%);
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: hidden;
  }
  path {
    fill-rule: evenodd;
    stroke-width: 1px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
  b {
    display: block;
    margin-top: 12px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 420;
    line-height: 1.22;
  }
  li span {
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.4;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .ticks span:nth-child(2),
    .ticks span:nth-child(4),
    .ticks span:nth-child(7) {
      display: none;
    }
  }
</style>
