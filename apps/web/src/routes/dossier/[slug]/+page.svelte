<script lang="ts">
import { REGION_LABELS } from "@palimpsest/schema";
import DossierPage from "#lib/components/DossierPage.svelte";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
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

<div class="page" class:night={data.night} style:--sea-of-year={data.water.sea} style:--deep-of-year={data.water.deep}>
  <SiteHeader current="dossiers" />
  <main>
    <DossierPage
      dossier={data.dossier}
      sheets={data.sheets}
      beside={data.beside}
      realm={data.realm}
      shortHistories={data.relatedStories}
      onPeekEntity={(slug) => (peekSlug = slug)}
    />
  </main>
  <SiteFooter />
</div>

{#if peekSlug !== null}
  <PeekCardPopover
    slug={peekSlug}
    initialSummary={peekSummary}
    standalone={true}
    onClose={() => (peekSlug = null)}
    onSelectEntity={(next) => (peekSlug = next)}
  />
{/if}

<style>
  /* A story takes the water of its year. The few that should not be coloured in are told at night. */
  .page {
    --sea: var(--sea-of-year);
    --deep: var(--deep-of-year);
    --door: var(--sea);
    --on-map: #121417;
    --map-ground: #fff;
    overflow-x: clip;
    background: var(--paper);
    color: var(--ink);
  }
  .night {
    --sea: #111215;
    --deep: #a3a9b2;
    --door: #4a4e56;
    --on-map: #f1f1ee;
    --map-ground: #111215;
    color-scheme: dark;
  }
</style>
