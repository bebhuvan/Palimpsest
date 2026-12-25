<script lang="ts">
import { formatYear, worldYearSlug } from "@palimpsest/schema";
import RecordPage from "#lib/components/RecordPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import YearPage from "#lib/components/YearPage.svelte";
import { breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const world = $derived(data.world);
const name = $derived(formatYear(world.year));
const path = $derived(`/world/${worldYearSlug(world.year)}`);

const pageTitle = $derived(`The world in ${name}: every region side by side — Palimpsest`);
const agesText = $derived(
  world.ages.map((a) => `${a.name} was ${a.circa ? "about " : ""}${a.age}`).join(", "),
);
const description = $derived(
  `Who ruled, who was alive, what happened and what was made in ${name}, across eight regions of the world.${agesText ? ` ${agesText}.` : ""}`,
);
const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Years side by side", path: "/world" },
      { name: `The world in ${name}`, path: path },
    ]),
  ],
});

</script>

<SeoHead title={pageTitle} {description} canonicalPath={path} {jsonLd} />

<RecordPage current="world" water={data.water}>
  {#snippet children()}<YearPage {world} sheet={data.sheet} />{/snippet}
</RecordPage>
