<script lang="ts">
import RecordPage from "#lib/components/RecordPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import ShortPage from "#lib/components/ShortPage.svelte";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const story = $derived(data.story);

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    articleLd({
      headline: story.title,
      description: story.dek,
      path: `/story/${story.slug}`,
      from: story.yearSpan[0],
      to: story.yearSpan[1],
      sources: story.sources,
      media: story.plate,
      extra: {
        spatialCoverage: {
          "@type": "Place",
          name: story.placeLabel,
          geo: {
            "@type": "GeoCoordinates",
            longitude: story.coords[0],
            latitude: story.coords[1],
          },
        },
      },
    }),
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Short histories", path: "/stories" },
      { name: story.title, path: `/story/${story.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${story.title} — Palimpsest`}
  description={story.dek}
  canonicalPath={`/story/${story.slug}`}
  ogType="article"
  ogCard={`story/${story.slug}`}
  {jsonLd}
/>

<RecordPage current="explore" water={data.water}>
  {#snippet children()}
    <ShortPage {story} sheets={data.sheets} titles={data.titles} others={data.others} />
  {/snippet}
</RecordPage>
