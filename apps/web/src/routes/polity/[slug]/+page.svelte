<script lang="ts">
import { formatYearSpan, ownName, REGION_LABELS } from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import RealmPage from "#lib/components/RealmPage.svelte";
import RecordPage from "#lib/components/RecordPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import { polityHref } from "#lib/polity-href.ts";
import { articleLd, breadcrumbLd, wikipediaArticleUrl } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const brief = $derived(data.brief);

const path = $derived(polityHref(brief.slug));
const own = $derived(ownName(brief));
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
        ...(own ? { alternateName: own } : {}),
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

<RecordPage current="realms" water={data.water} known={data.notes.doors}>
  {#snippet children(onPeekEntity)}
    <RealmPage {brief} notes={data.notes} shortHistories={data.relatedStories} {onPeekEntity} />
  {/snippet}
</RecordPage>
