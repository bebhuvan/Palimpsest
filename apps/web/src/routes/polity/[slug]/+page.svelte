<script lang="ts">
import {
  EntitySummariesSchema,
  type EntitySummary,
  formatYearSpan,
  type HistoricalConflict,
  REGION_LABELS,
  type Year,
} from "@palimpsest/schema";
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import PolityPage from "#lib/components/PolityPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import RelatedShortHistories from "#lib/components/RelatedShortHistories.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import { polityHref } from "#lib/polity-href.ts";
import { findPolityEntry, loadAllConflicts } from "#lib/runtime-client.ts";
import { articleLd, breadcrumbLd, wikipediaArticleUrl } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const brief = $derived(data.brief);

let conflicts = $state<HistoricalConflict[]>([]);
let entities = $state<EntitySummary[]>([]);
let peekSlug = $state<string | null>(null);

const peekSummary = $derived(
  peekSlug ? entities.find((e) => e.slug === peekSlug) : undefined,
);

// Wars and portraits span every realm, so they load once in the browser rather than being baked
// into each of the ~1,500 prerendered pages.
onMount(() => {
  void loadAllConflicts().then((parsed) => {
    if (parsed) conflicts = parsed;
  });
  void fetch(dataUrl("/api/v1/entities-index.json"))
    .then(async (res) => {
      if (res.ok) entities = EntitySummariesSchema.parse(await res.json());
    })
    .catch(() => undefined);
});

async function handleSelectPolity(slugOrName: string): Promise<void> {
  const clean = slugOrName.trim();
  if (!clean) return;
  const entry = await findPolityEntry(clean);
  const targetSlug = entry?.slug ?? (/^[a-z0-9-]+$/.test(clean) ? clean : "");
  await goto(targetSlug ? polityHref(targetSlug) : `/atlas?polity=${encodeURIComponent(clean)}`);
}

function handleSelectDossier(dSlug: string, y?: Year): void {
  void goto(`/dossier/${dSlug}${y !== undefined ? `?year=${y}` : ""}`);
}

function handleJumpYear(y: Year): void {
  void goto(`/atlas?polity=${encodeURIComponent(brief.slug)}&year=${y}`);
}

const path = $derived(polityHref(brief.slug));
const span = $derived(formatYearSpan(brief.from, brief.to));

const jsonLd = $derived.by(() => {
  const realmId = `${SITE_URL}${path}#realm`;
  const place = {
    "@type": "Place",
    name: REGION_LABELS[brief.region],
    geo: { "@type": "GeoCoordinates", longitude: brief.coords[0], latitude: brief.coords[1] },
  };
  const sameAs = [
    ...(brief.qid ? [`https://www.wikidata.org/wiki/${brief.qid}`] : []),
    ...(brief.wikipediaUrl ? [wikipediaArticleUrl(brief.wikipediaUrl)] : []),
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Country",
        "@id": realmId,
        name: brief.name,
        ...(brief.nativeLabel ? { alternateName: brief.nativeLabel } : {}),
        description: brief.headline,
        url: `${SITE_URL}${path}`,
        geo: place.geo,
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
      articleLd({
        headline: `${brief.name}, ${span}`,
        description: brief.headline,
        path,
        from: brief.from,
        to: brief.to,
        sources: brief.sources,
        media: brief.media,
        extra: { about: { "@id": realmId }, spatialCoverage: place },
      }),
      breadcrumbLd([
        { name: "Palimpsest", path: "/" },
        { name: "Realms", path: "/polity" },
        { name: brief.name, path },
      ]),
    ],
  };
});
</script>

<SeoHead
  title={`${brief.name}, ${span} — Palimpsest`}
  description={brief.headline}
  canonicalPath={path}
  ogType="article"
  ogCard={`polity/${brief.slug}`}
  {jsonLd}
/>

<div class="cover-root">
<SiteHeader current="realms" />

<main>
  <PolityPage
    {brief}
    {conflicts}
    {entities}
    onPeekEntity={(s) => (peekSlug = s)}
    onSelectPolity={(s) => void handleSelectPolity(s)}
    onSelectDossier={handleSelectDossier}
    onJumpYear={handleJumpYear}
  />
</main>
</div>

{#if peekSlug !== null}
  <PeekCardPopover
    slug={peekSlug}
    initialSummary={peekSummary}
    standalone={true}
    onClose={() => (peekSlug = null)}
    onSelectEntity={(next) => (peekSlug = next)}
    onSelectDossier={(dSlug, y) => handleSelectDossier(dSlug, y)}
    onFlyTo={(coords) => {
      const lat = Math.round(coords[1] * 1000) / 1000;
      const lon = Math.round(coords[0] * 1000) / 1000;
      void goto(`/atlas?ground=${lat},${lon}&year=${brief.peakYear}`);
    }}
  />
{/if}
<RelatedShortHistories stories={data.relatedStories} />
<SiteFooter />
