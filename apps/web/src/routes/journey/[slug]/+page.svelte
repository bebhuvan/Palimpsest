<script lang="ts">
import JourneyPassed from "#lib/components/JourneyPassed.svelte";
import JourneyStage from "#lib/components/JourneyStage.svelte";
import JourneyToll from "#lib/components/JourneyToll.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import SourceList from "#lib/components/SourceList.svelte";
import WhereNext from "#lib/components/WhereNext.svelte";
import { SITE_URL } from "#lib/api.ts";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const journey = $derived(data.journey);
const path = $derived(`/journey/${journey.slug}`);
const cite = (ids: readonly string[]) =>
  ids.map((id) => journey.sources.findIndex((s) => s.id === id) + 1).sort((a, b) => a - b);

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    articleLd({
      headline: journey.title,
      description: journey.description,
      path,
      from: journey.yearSpan[0],
      to: journey.yearSpan[1],
      sources: journey.sources,
      // No card of its own is drawn yet, so it shares the site's.
      extra: { image: `${SITE_URL}/og/site.png` },
    }),
    breadcrumbLd([
      { name: "Palimpsest", path: "/" },
      { name: journey.title, path },
    ]),
  ],
});
</script>

<SeoHead
  title={`${journey.title}: Krakatoa, 1883 — Palimpsest`}
  description={journey.description}
  canonicalPath={path}
  ogType="article"
  {jsonLd}
/>

<SiteHeader />
<main>
  <JourneyStage
    scenes={journey.before}
    origin={journey.origin.at}
    {cite}
    opening={{ title: journey.title, dek: journey.dek }}
  />
  <JourneyToll toll={journey.toll} {cite} />
  <JourneyStage scenes={journey.after} origin={journey.origin.at} {cite} />
  <JourneyPassed origin={journey.origin} reports={journey.reports} />
  <section id="sources" class="sources">
    <h2>Sources</h2>
    <SourceList sources={journey.sources} />
  </section>
</main>
<WhereNext items={journey.doors} />
<SiteFooter />

<style>
  .sources {
    max-width: 1440px;
    margin: 0 auto;
    padding: var(--s-11) var(--page-x) 0;
  }
  .sources h2 {
    margin: 0;
    font: var(--type-title);
  }
  .sources :global(ol) {
    max-width: 760px;
  }
</style>
