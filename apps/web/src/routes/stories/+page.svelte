<script lang="ts">
import { REGION_LABELS, STORY_DIMENSION_LABELS, STORY_DIMENSIONS, type StoryDimension } from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import Band from "#lib/components/Band.svelte";
import Choices from "#lib/components/Choices.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import Sift from "#lib/components/Sift.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import YearTick from "#lib/components/YearTick.svelte";
import { byAge, type Place, sifter } from "#lib/sift.ts";
import type { PageData } from "./$types";

const { data }: { data: PageData } = $props();

let subject = $state<StoryDimension | "all">("all");
let place = $state<Place>("all");
let words = $state("");

const subjects = $derived([
  { id: "all" as const, label: "Every subject" },
  ...STORY_DIMENSIONS.filter((d) => data.stories.some((s) => s.dimension === d)).map((id) => ({
    id,
    label: STORY_DIMENSION_LABELS[id],
  })),
]);
const kept = $derived.by(() => {
  const keeps = sifter(words, place);
  return data.stories.filter(
    (s) =>
      (subject === "all" || s.dimension === subject) &&
      keeps(s.region, `${s.title} ${s.dek} ${s.placeLabel} ${s.kicker}`),
  );
});
const ages = $derived(byAge(kept, (s) => s.year));
const found = $derived(kept.length === data.stories.length ? "" : `${kept.length} short histories`);

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Short Histories — Palimpsest",
  url: `${SITE_URL}/stories`,
};
</script>

<SeoHead
  title="Short Histories — Palimpsest"
  description="Crisp, deeply sourced short histories across science, botany, astronomy, everyday objects, poetry, law, and lost archives."
  canonicalPath="/stories"
  ogCard="stories"
  {jsonLd}
/>

<SiteHeader />
<main>
  <ListHead title="Short histories">
    {data.stories.length} true things that take two to four minutes each: people, plants, instruments, laws and accidents.
  </ListHead>
  <Sift what="a history" empty={ages.length === 0 && "No short history here fits. Try another word, part of the world or subject."} bind:words bind:place {found}>
    {#snippet more()}<Choices label="Subject" options={subjects} bind:value={subject} />{/snippet}
  </Sift>
  {#each ages as age (age.name)}
    <Band name={age.name}>
      <ol>
        {#each age.items as s (s.slug)}
          <li>
            <a href={`/story/${s.slug}`}>
              <YearTick year={s.year} />
              <span class="what"><b>{s.title}</b><small>{s.dek}</small></span>
              <span class="where">{s.placeLabel}<br />{REGION_LABELS[s.region]}, {s.readingMinutes} min</span>
            </a>
          </li>
        {/each}
      </ol>
    </Band>
  {/each}
</main>
<SiteFooter />

<style>
  ol {
    margin: -14px 0 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: grid;
    grid-template-columns: 7.5em minmax(0, 1fr) 15em;
    column-gap: var(--gap);
    align-items: baseline;
    padding: 14px 0;
    color: inherit;
    text-decoration: none;
  }
  b,
  small {
    display: block;
    text-wrap: pretty;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-next);
    font-weight: 360;
    line-height: 1.16;
    letter-spacing: -0.02em;
  }
  a:hover b {
    text-decoration: underline 1px;
    text-underline-offset: 6px;
  }
  small {
    max-width: 40em;
    margin-top: 5px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.45;
    color: var(--muted);
  }
  .where {
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.5;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    a {
      display: block;
    }
    .what {
      display: block;
      margin: 3px 0 5px;
    }
    .where br {
      display: none;
    }
    .where {
      display: none;
    }
  }
</style>
