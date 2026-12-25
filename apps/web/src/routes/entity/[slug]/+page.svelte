<script lang="ts">
import { type EntityRecordKind, isoYear, ownName, REGION_LABELS } from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import EntityPage from "#lib/components/EntityPage.svelte";
import RecordPage from "#lib/components/RecordPage.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import { articleLd, breadcrumbLd, wikipediaArticleUrl } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const entity = $derived(data.entity);

const SCHEMA_TYPE: Record<EntityRecordKind, string> = {
  person: "Person",
  event: "Event",
  work: "CreativeWork",
  artifact: "CreativeWork",
  place: "Place",
  polity: "Country",
};

const sameAsUrls = $derived.by(() => {
  const out: string[] = [];
  if (data.entity.qid) out.push(`https://www.wikidata.org/wiki/${data.entity.qid}`);
  if (data.entity.wikipediaUrl) out.push(wikipediaArticleUrl(data.entity.wikipediaUrl));
  return out;
});

const jsonLd = $derived.by(() => {
  const e = data.entity;
  const own = ownName(e);
  const path = `/entity/${e.slug}`;
  const thingId = `${SITE_URL}${path}#subject`;
  const place = e.coords
    ? {
        "@type": "Place",
        name: REGION_LABELS[e.region],
        geo: { "@type": "GeoCoordinates", longitude: e.coords[0], latitude: e.coords[1] },
      }
    : undefined;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": SCHEMA_TYPE[e.kind],
        "@id": thingId,
        name: e.name,
        ...(own ? { alternateName: own } : {}),
        description: e.shortBlurb,
        url: `${SITE_URL}${path}`,
        ...(e.media ? { image: e.media.url } : {}),
        ...(e.kind === "event" ? { startDate: isoYear(e.focalYear), ...(place ? { location: place } : {}) } : {}),
        ...(sameAsUrls.length > 0 ? { sameAs: sameAsUrls } : {}),
      },
      articleLd({
        headline: e.name,
        description: e.shortBlurb,
        path,
        from: e.focalYear,
        to: e.focalYear,
        sources: e.sources,
        media: e.media,
        extra: { about: { "@id": thingId }, ...(place ? { spatialCoverage: place } : {}) },
      }),
      breadcrumbLd([
        { name: "Palimpsest", path: "/" },
        { name: "Explore", path: "/explore" },
        { name: e.name, path },
      ]),
    ],
  };
});
</script>

<SeoHead
  title={`${entity.name} — Palimpsest`}
  description={entity.shortBlurb}
  canonicalPath={`/entity/${entity.slug}`}
  ogType="article"
  ogCard={`entity/${entity.slug}`}
  {jsonLd}
/>

<RecordPage current="people" water={data.water}>
  {#snippet children(onPeekEntity)}
    <EntityPage {entity} years={data.years} realm={data.realm} point={data.point} {onPeekEntity} />
  {/snippet}
</RecordPage>
