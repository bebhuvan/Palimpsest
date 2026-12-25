<script lang="ts">
import { REGION_LABELS } from "@palimpsest/schema";
import DossierPage from "#lib/components/DossierPage.svelte";
import RecordPage from "#lib/components/RecordPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const heroMedia = $derived(data.dossier.entities.find((e) => e.media !== undefined)?.media);
const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    articleLd({
      headline: data.dossier.title,
      description: data.dossier.subtitle,
      path: `/dossier/${data.dossier.slug}`,
      from: data.dossier.yearSpan[0],
      to: data.dossier.yearSpan[1],
      sources: data.dossier.sources,
      media: heroMedia,
      extra: {
        spatialCoverage: {
          "@type": "Place",
          name: REGION_LABELS[data.dossier.region],
          geo: {
            "@type": "GeoCoordinates",
            longitude: data.dossier.coords[0],
            latitude: data.dossier.coords[1],
          },
        },
      },
    }),
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: "Explore", path: "/explore" },
      { name: data.dossier.title, path: `/dossier/${data.dossier.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${data.dossier.title} — Palimpsest`}
  description={data.dossier.subtitle}
  canonicalPath={`/dossier/${data.dossier.slug}`}
  ogType="article"
  ogCard={`dossier/${data.dossier.slug}`}
  {jsonLd}
/>

<RecordPage current="dossiers" water={data.water} night={data.night} known={data.dossier.peekDoors}>
  {#snippet children(onPeekEntity)}
    <DossierPage
      dossier={data.dossier}
      sheets={data.sheets}
      beside={data.beside}
      realm={data.realm}
      shortHistories={data.relatedStories}
      {onPeekEntity}
    />
  {/snippet}
</RecordPage>
