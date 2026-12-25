<script lang="ts">
import { SITE_URL } from "#lib/api.ts";
import Band from "#lib/components/Band.svelte";
import Framed from "#lib/components/Framed.svelte";
import Grid from "#lib/components/Grid.svelte";
import ListHead from "#lib/components/ListHead.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import Sift from "#lib/components/Sift.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import YearTick from "#lib/components/YearTick.svelte";
import { byAge, type Place, sifter } from "#lib/sift.ts";
import type { PageData } from "./$types";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Stories — Palimpsest",
  url: `${SITE_URL}/dossier`,
};

const { data }: { data: PageData } = $props();

let words = $state("");
let place = $state<Place>("all");

const kept = $derived.by(() => {
  const keeps = sifter(words, place);
  return data.stories.filter((s) => keeps(s.region, `${s.title} ${s.subtitle}`));
});
const ages = $derived(byAge(kept, (s) => s.year));
const found = $derived(kept.length === data.stories.length ? "" : `${kept.length} stories`);
</script>

<SeoHead
  title="Stories of places and years — Palimpsest"
  description={`${data.stories.length} stories from every part of the world, each about one place in one year: who was there, what it was joined to, and how it is known.`}
  canonicalPath="/dossier"
  {jsonLd}
/>

<SiteHeader current="dossiers" />
<main>
  <ListHead title={`${data.stories.length} stories`}>
    Each is about one place in one year: who was there, what it was joined to, and how anyone knows. One is told as a journey, <a href="/journey/krakatoa-1883">Krakatoa in 1883</a>, and the shorter ones are in <a href="/stories">Short histories</a>.
  </ListHead>
  <Sift what="a story" empty={ages.length === 0 && "No story here fits. Try another word or part of the world."} bind:words bind:place {found} />
  {#each ages as age (age.name)}
    <Band name={age.name}>
      <Grid across={3}>
        {#each age.items as s (s.slug)}
          <li>
            <a href={`/dossier/${s.slug}`}>
              <Framed picture={s.picture} map={s.map} />
              <YearTick year={s.year} />
              <b>{s.title}</b>
            </a>
          </li>
        {/each}
      </Grid>
    </Band>
  {/each}
</main>
<SiteFooter />

<style>
  b {
    display: block;
    margin-top: 6px;
    font-family: var(--serif);
    font-size: var(--fs-item);
    font-weight: 420;
    line-height: 1.22;
    letter-spacing: -0.01em;
    text-wrap: pretty;
  }
</style>
