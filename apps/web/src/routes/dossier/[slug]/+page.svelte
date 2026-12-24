<script lang="ts">
import { REGION_LABELS } from "@palimpsest/schema";
import DossierPage from "#lib/components/DossierPage.svelte";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import RelatedShortHistories from "#lib/components/RelatedShortHistories.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

let peekSlug = $state<string | null>(null);

const peekSummary = $derived(
  peekSlug ? data.dossier.peekDoors?.find((e) => e.slug === peekSlug) : undefined,
);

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

<div class="cover-root">
  <SiteHeader current="dossiers" over={data.temper === "night" ? "dark" : "bright"} />
  <main>
    <DossierPage
      dossier={data.dossier}
      cover={data.cover}
      temper={data.temper}
      plateTiles={data.plateTiles}
      realm={data.realm}
      onPeekEntity={(slug) => (peekSlug = slug)}
    />
  </main>
</div>
<RelatedShortHistories stories={data.relatedStories} />
<SiteFooter />

{#if peekSlug !== null}
  <PeekCardPopover
    slug={peekSlug}
    initialSummary={peekSummary}
    standalone={true}
    onClose={() => (peekSlug = null)}
    onSelectEntity={(next) => (peekSlug = next)}
  />
{/if}
