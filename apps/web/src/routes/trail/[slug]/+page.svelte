<script lang="ts">
import { formatYear } from "@palimpsest/schema";
import RecordPage from "#lib/components/RecordPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import TrailPage from "#lib/components/TrailPage.svelte";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const trail = $derived(data.trail);

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    articleLd({
      headline: trail.title,
      description: trail.summary,
      path: `/trail/${trail.slug}`,
      from: trail.yearSpan[0],
      to: trail.yearSpan[1],
      sources: trail.sources,
    }),
    {
      "@type": "ItemList",
      name: trail.title,
      itemListElement: trail.stops.map((stop) => ({
        "@type": "ListItem",
        position: stop.step,
        name: `${stop.placeName} (${formatYear(stop.year)}) — ${stop.headline}`,
      })),
    },
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Explore", path: "/explore" },
      { name: trail.title, path: `/trail/${trail.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${trail.title} — Palimpsest`}
  description={trail.hook}
  canonicalPath={`/trail/${trail.slug}`}
  ogCard={`trail/${trail.slug}`}
  ogType="article"
  {jsonLd}
/>

<RecordPage current="trails" water={data.water}>
  {#snippet children(onPeekEntity)}
    <TrailPage {trail} sheets={data.sheets} next={data.next} {onPeekEntity} />
  {/snippet}
</RecordPage>
