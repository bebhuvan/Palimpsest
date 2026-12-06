<script lang="ts">
import { REGION_LABELS } from "@palimpsest/schema";
import { onMount } from "svelte";
import { COVER_TONE } from "#lib/glaze.ts";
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

/**
 * The cover colour is still the owner's choice between A (jewel ground), B (white plate) and C
 * (night). A is the default; on the dev server `?cover=b` or `?cover=c` flips it for comparison.
 */
let cover = $state<"a" | "b" | "c">("a");
onMount(() => {
  if (!import.meta.env.DEV) return;
  const asked = new URLSearchParams(window.location.search).get("cover");
  if (asked === "b" || asked === "c") cover = asked;
});
const coverTone = $derived(COVER_TONE[data.dossier.region]);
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

<div
  class="cover-root"
  data-cover={cover}
  style:--rg={coverTone.ground}
  style:--rg-label={coverTone.label}
  style:--rg-ink={coverTone.ink}
  style:--rg-sea={coverTone.sea}
  style:--rg-land={coverTone.land}
  style:--rg-bright={coverTone.bright}
  style:--rg-pale={coverTone.pale}
>
  <SiteHeader current="dossiers" />
  <main>
    <DossierPage
      dossier={data.dossier}
      plateTiles={data.plateTiles}
      realm={data.realm}
      {cover}
      onPeekEntity={(slug) => (peekSlug = slug)}
    />
  </main>
</div>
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
