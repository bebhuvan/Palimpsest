<script lang="ts">
import { type EntityRecordKind, formatYear, type Year, yearsBetween } from "@palimpsest/schema";
import { onMount } from "svelte";
import Band from "#lib/components/Band.svelte";
import Grid from "#lib/components/Grid.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import LongRun from "#lib/components/LongRun.svelte";
import Portrait from "#lib/components/Portrait.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import ShowAll from "#lib/components/ShowAll.svelte";
import Sift from "#lib/components/Sift.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { plainYear } from "#lib/dossier-view.ts";
import { byAge, type Place, readYear, sifter } from "#lib/sift.ts";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

const { data }: { data: PageData } = $props();
type Row = PageData["records"][number];

let words = $state("");
let place = $state<Place>("all");
let aliveIn = $state("");

onMount(() => {
  aliveIn = new URL(window.location.href).searchParams.get("alive") ?? "";
});

const year = $derived(readYear(aliveIn));
const narrowed = $derived(words.trim() !== "" || place !== "all" || year !== null);
const kept = $derived.by(() => {
  const keeps = sifter(words, place);
  return data.records.filter(
    (r) =>
      keeps(r.region, `${r.name} ${r.subtitle}`) &&
      (year === null || (r.from <= year && r.to >= year)),
  );
});
const people = $derived(kept.filter((r) => r.kind === "person"));
const total = $derived(data.records.filter((r) => r.kind === "person").length);
const ages = $derived(byAge(people, (r) => r.from as Year));

/** Each age opens on its first four rows. The rest are in the page, a press away, for search engines too. */
const FIRST = 20;
let opened = $state<string[]>([]);
const shows = (age: { name: string }, i: number) =>
  i < FIRST || narrowed || opened.includes(age.name);

const found = $derived.by(() => {
  if (aliveIn.trim() && year === null) return "Type a year from 3400 BCE to 2024.";
  if (!narrowed) return "";
  const count = people.length === 1 ? "1 person" : `${people.length} people`;
  return year === null ? `${count}.` : `${count} in these pages alive in ${formatYear(year)}.`;
});

function about(r: Row): string {
  if (year === null) return r.dates;
  if (!r.life) return r.subtitle;
  const aged = yearsBetween(r.from as Year, year);
  return `${r.dates.startsWith("c.") ? "about " : ""}${aged}, ${r.subtitle}`;
}

const OTHERS: readonly { kinds: readonly EntityRecordKind[]; name: string }[] = [
  { kinds: ["event"], name: "Events" },
  { kinds: ["work"], name: "Works" },
  { kinds: ["artifact"], name: "Objects" },
  { kinds: ["place", "polity"], name: "Places and states" },
];
const others = $derived(
  OTHERS.map(({ kinds, name }) => ({
    name,
    items: kept
      .filter((r) => kinds.includes(r.kind))
      .sort((a, b) => a.from - b.from)
      .map((r) => ({ name: r.name, href: `/entity/${r.slug}`, note: plainYear(r.from as Year) })),
  })).filter((o) => o.items.length > 0),
);

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "People and records", path: "/entity" },
    ]),
  ],
};
</script>

<SeoHead
  title="People of world history, by lifetime — Palimpsest"
  description={`${total} people from every region of the world in the order they were born, with the events, works and objects of their years. See who was alive in any year.`}
  canonicalPath="/entity"
  {jsonLd}
/>

<SiteHeader current="people" />
<main>
  <ListHead title={`${total} lives`}>
    In the order they were born, or began to rule. Type a year to see who was alive in it, and how old they were.
  </ListHead>

  <Sift what="a person" bind:words bind:place {found}>
    {#snippet field()}
      <label>
        <span class="visually-hidden">Alive in the year</span>
        <input type="text" bind:value={aliveIn} placeholder="Alive in" autocomplete="off" />
      </label>
    {/snippet}
  </Sift>
  {#if found}<p class="found">{found}</p>{/if}

  {#each ages as age (age.name)}
    <Band name={age.name}>
      <Grid across={5}>
        {#each age.items as r, i (r.slug)}
          <li hidden={!shows(age, i)}><Portrait name={r.name} about={about(r)} href={`/entity/${r.slug}`} picture={r.picture} /></li>
        {/each}
      </Grid>
      {#if !shows(age, age.items.length - 1)}
        <ShowAll onclick={() => (opened = [...opened, age.name])}>All {age.items.length} from “{age.name}”</ShowAll>
      {/if}
    </Band>
  {/each}

  {#each others as o (o.name)}
    <Band name={o.name}><LongRun items={o.items} all={o.name.toLowerCase()} whole={narrowed} /></Band>
  {/each}

  {#if kept.length === 0}
    <p class="found">No record here fits. That is a gap in these pages, not in history.</p>
  {/if}
</main>
<SiteFooter />

<style>
  .found {
    margin: 28px var(--page-x) 0;
    font-family: var(--serif);
    font-size: var(--fs-lead);
  }
</style>
