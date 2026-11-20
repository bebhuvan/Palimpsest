<script lang="ts">
import { REGION_LABELS } from "@atlas/schema";
import { breadcrumbLd, SITE_URL } from "#lib/api.ts";
import DossierStudio from "#lib/components/DossierStudio.svelte";
import MiniNav from "#lib/components/MiniNav.svelte";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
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
    {
      "@type": "Article",
      headline: data.dossier.title,
      description: data.dossier.subtitle,
      url: `${SITE_URL}/dossier/${data.dossier.slug}`,
      temporalCoverage: `${data.dossier.yearSpan[0]}/${data.dossier.yearSpan[1]}`,
      spatialCoverage: {
        "@type": "Place",
        name: REGION_LABELS[data.dossier.region],
        geo: {
          "@type": "GeoCoordinates",
          longitude: data.dossier.coords[0],
          latitude: data.dossier.coords[1],
        },
      },
      citation: data.dossier.sources.map((s) => s.title),
    },
    breadcrumbLd([
      { name: "Atlas of When", path: "/" },
      { name: "Directory", path: "/explore" },
      { name: data.dossier.title, path: `/dossier/${data.dossier.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${data.dossier.title} — Atlas of When`}
  description={data.dossier.subtitle}
  canonicalPath={`/dossier/${data.dossier.slug}`}
  ogType="article"
  imageUrl={heroMedia?.url}
  imageAlt={heroMedia?.alt}
  {jsonLd}
/>

<div class="broadsheet-shell">
  <MiniNav
    globeHref={`/?dossier=${data.dossier.slug}&year=${data.dossier.focalYear}`}
    rightText={`${REGION_LABELS[data.dossier.region]} · ${data.dossier.eraLabel}`}
  />

  <DossierStudio
    dossier={data.dossier}
    mode="broadsheet"
    standalone={true}
    onPeekEntity={(slug) => (peekSlug = slug)}
  />

  {#if peekSlug !== null}
    <PeekCardPopover
      slug={peekSlug}
      initialSummary={peekSummary}
      standalone={true}
      onClose={() => (peekSlug = null)}
      onSelectEntity={(next) => (peekSlug = next)}
    />
  {/if}
</div>

<style>
  .broadsheet-shell {
    min-height: 100dvh;
    background: var(--bg-canvas);
  }
</style>
