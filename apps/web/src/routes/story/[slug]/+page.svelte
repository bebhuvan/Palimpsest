<script lang="ts">
import {
  formatYear,
  nearestWorldYear,
  REGION_LABELS,
  STORY_DIMENSION_LABELS,
  segmentTextWithDoors,
  worldYearSlug,
} from "@palimpsest/schema";
import DoorText from "#lib/components/DoorText.svelte";
import KeepButton from "#lib/components/KeepButton.svelte";
import LookClosely from "#lib/components/LookClosely.svelte";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import ModelNote from "#lib/components/ModelNote.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import SiteHeader from "#lib/components/SiteHeader.svelte";
import SourceList from "#lib/components/SourceList.svelte";
import { articleLd, breadcrumbLd } from "#lib/structured-data.ts";
import { responsiveImage } from "#lib/wikimedia-thumb.ts";
import { keptSources } from "#lib/notebook.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();
const story = $derived(data.story);
const worldYear = $derived(nearestWorldYear(story.year));
const storyWikiPool = $derived.by(() => {
  const out = [...story.rabbitHoles.external];
  for (const src of story.sources) {
    if (src.url && src.source === "wikipedia") {
      const label = src.title.replace(/^Wikipedia(?:\s*\([^)]+\))?\s*—\s*/i, "").replace(/\s*\(rev \d+\)$/, "").trim();
      if (label.length >= 4 && !out.some((x) => x.url === src.url)) out.push({ label, url: src.url });
    }
  }
  return out;
});
const storySegmented = $derived.by(() => {
  const linked = new Set<string>();
  const lead = segmentTextWithDoors(story.lead, [], linked, storyWikiPool);
  const sections = story.sections.map((sec) => ({
    heading: sec.heading,
    paragraphs: sec.paragraphs.map((p) => segmentTextWithDoors(p, [], linked, storyWikiPool)),
  }));
  return { lead, sections };
});
const globeHref = $derived(
  story.rabbitHoles.dossiers[0]
    ? `/atlas?year=${story.year}&dossier=${story.rabbitHoles.dossiers[0]}`
    : `/atlas?year=${story.year}`,
);
const relatedOthers = $derived(
  [...data.others]
    .sort((a, b) => {
      const score = (item: (typeof data.others)[number]) =>
        (item.dimension === story.dimension ? 4 : 0) +
        (item.region === story.region ? 3 : 0) -
        Math.min(2, Math.abs(item.year - story.year) / 500);
      return score(b) - score(a);
    })
    .slice(0, 4),
);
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

<SiteHeader current="explore" />

<main class="story-page">
  <header class="cover">
    <div class="cover-text">
      <p class="meta">
        <span class="kicker">{story.kicker}</span>
        <span>· {STORY_DIMENSION_LABELS[story.dimension]}</span>
        <span>· {REGION_LABELS[story.region]}</span>
      </p>
      <p class="year tabular">{formatYear(story.year)}</p>
      <h1>{story.title}</h1>
      <p class="dek">{story.dek}</p>
      <p class="byline">
        {story.readingMinutes} min read · {story.sources.length} {story.sources.length === 1 ? "source" : "sources"} ·
        <a href={globeHref}>Open on the globe →</a>
      </p>
      <KeepButton page={{ path: `/story/${story.slug}`, kind: "Short history", title: story.title, year: story.year, sources: keptSources(story.sources) }} />
    </div>
    <figure class="cover-globe">
      <MiniGlobe
        center={story.coords}
        pins={[{ name: story.placeLabel, coords: story.coords }]}
        label={`Locator globe for ${story.placeLabel}`}
      />
      <figcaption class="gz-aside">{story.placeLabel}</figcaption>
    </figure>
  </header>

  <article class="story-body">
    <p class="lead"><DoorText segments={storySegmented.lead} /></p>

    {#if story.plate}
      <figure class="plate">
        <img class="gz-pic"
          decoding="async"
          {...responsiveImage(story.plate.url)}
          sizes="(max-width: 720px) 92vw, 680px"
          alt={story.plate.alt}
        />
        <figcaption class="gz-aside">
          {story.plate.credit}, {story.plate.license}
          <LookClosely points={story.plate.lookClosely} />
        </figcaption>
      </figure>
    {/if}

    {#each storySegmented.sections as sec (sec.heading)}
      <section class="beat">
        <h2>{sec.heading}</h2>
        {#each sec.paragraphs as segs, i (i)}
          <p><DoorText segments={segs} /></p>
        {/each}
      </section>
    {/each}

    {#if story.timeline.length > 0}
      <section class="micro-timeline" aria-label="Key moments">
        <p class="gz-label">How it unfolded</p>
        <ol>
          {#each story.timeline as item (item.label)}
            <li>
              <span class="tl-year tabular">{formatYear(item.year)}</span>
              <span class="tl-label">{item.label}</span>
            </li>
          {/each}
        </ol>
      </section>
    {/if}

    <section class="rabbit-holes" aria-label="Follow the thread">
      <p class="gz-label">Follow the thread</p>
      <div class="doors">
        {#each story.rabbitHoles.dossiers as slug (slug)}
          <a class="door" href={`/dossier/${slug}`}>Dossier: {data.titles[slug] ?? slug.replaceAll("-", " ")} →</a>
        {/each}
        {#each story.rabbitHoles.polities as slug (slug)}
          <a class="door" href={`/polity/${slug}`}>Realm: {data.titles[slug] ?? slug.replaceAll("-", " ")} →</a>
        {/each}
        {#each story.rabbitHoles.entities as slug (slug)}
          <a class="door" href={`/entity/${slug}`}>{data.titles[slug] ?? slug.replaceAll("-", " ")} →</a>
        {/each}
        <a class="door" href={`/world/${worldYearSlug(worldYear)}`}>Elsewhere: the world in {formatYear(worldYear)} →</a>
        {#each story.rabbitHoles.external as ext (ext.url)}
          <a class="door ext" href={ext.url} target="_blank" rel="noopener noreferrer">{ext.label} ↗</a>
        {/each}
      </div>
    </section>

    {#if story.modelMeta}
      <ModelNote model={story.modelMeta.model} promptVersion={story.modelMeta.promptVersion} />
    {/if}

    <section class="sources-block">
      <p class="gz-label">Sources</p>
      <SourceList sources={story.sources} />
    </section>
  </article>

  {#if data.others.length > 0}
    <aside class="more-stories">
      <p class="gz-label">More short histories</p>
      <ul>
        {#each relatedOthers as other (other.slug)}
          <li>
            <a href={`/story/${other.slug}`}>
              <span class="ms-yr tabular">{formatYear(other.year)}</span>
              <span class="ms-title">{other.title}</span>
            </a>
          </li>
        {/each}
      </ul>
      <p class="all-link"><a href="/stories">All short histories →</a></p>
    </aside>
  {/if}
</main>

<SiteFooter />

<style>
  .story-page {
    max-width: 960px;
    margin: 0 auto;
    padding: var(--s-8) var(--page-x) var(--s-11);
  }
  .cover {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 220px;
    gap: var(--s-7);
    align-items: start;
    padding-bottom: var(--s-7);
    border-bottom: 1px solid var(--ink);
  }
  .meta {
    margin: 0 0 var(--s-2);
    font-family: var(--sans);
    font-size: var(--fs-label);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    display: flex;
    flex-wrap: wrap;
    gap: 4px 6px;
  }
  .kicker {
    color: var(--rubric-ink);
  }
  .year {
    font: var(--type-year);
    margin: 0 0 var(--s-2);
    line-height: 0.95;
    color: var(--ink);
  }
  h1 {
    font: var(--type-display);
    margin: 0 0 var(--s-3);
    line-height: 1.06;
  }
  .dek {
    font: var(--type-dek);
    margin: 0 0 var(--s-4);
    color: var(--ink-2);
    line-height: 1.38;
  }
  .byline {
    margin: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .byline a {
    color: var(--rubric-ink);
    text-decoration: none;
  }
  .cover-globe {
    margin: 0;
    text-align: center;
  }
  .story-body {
    max-width: var(--measure);
    margin: var(--s-8) auto 0;
  }
  .lead {
    font: var(--type-lead);
    line-height: 1.55;
    color: var(--ink);
    margin: 0 0 var(--s-6);
  }
  .plate {
    margin: var(--s-6) 0 var(--s-7);
  }
  .plate img {
    display: block;
    width: 100%;
    height: auto;
    border: 1px solid var(--line);
  }
  .beat {
    margin-top: var(--s-7);
  }
  .beat h2 {
    font: var(--type-heading);
    margin: 0 0 var(--s-3);
    color: var(--ink);
  }
  .beat p {
    font-family: var(--serif);
    font-size: var(--fs-page);
    line-height: 1.62;
    color: var(--reading);
    margin: 0 0 var(--s-4);
  }
  .micro-timeline,
  .rabbit-holes,
  .sources-block {
    margin-top: var(--s-8);
    padding-top: var(--s-5);
    border-top: 1px solid var(--ink);
  }
  .micro-timeline ol {
    list-style: none;
    margin: var(--s-4) 0 0;
    padding: 0;
  }
  .micro-timeline li {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr);
    gap: var(--s-3);
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
    align-items: baseline;
  }
  .tl-year {
    font-family: var(--sans);
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--rubric-ink);
  }
  .tl-label {
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--reading);
  }
  .doors {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    margin-top: var(--s-4);
  }
  .door {
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
    text-decoration: none;
    font-family: var(--serif);
    font-size: var(--fs-item);
  }
  .door:hover {
    color: var(--rubric-ink);
  }
  .door.ext {
    color: var(--ink-2);
    font-size: var(--fs-small);
  }
  .more-stories {
    margin-top: var(--s-9);
    padding-top: var(--s-6);
    border-top: 1px solid var(--line-strong);
  }
  .more-stories ul {
    list-style: none;
    margin: var(--s-4) 0;
    padding: 0;
  }
  .more-stories li {
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
  }
  .more-stories a {
    display: flex;
    gap: var(--s-4);
    text-decoration: none;
    color: var(--ink);
    align-items: baseline;
  }
  .more-stories a:hover .ms-title {
    color: var(--rubric-ink);
  }
  .ms-yr {
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: var(--muted);
    min-width: 72px;
  }
  .ms-title {
    font-family: var(--serif);
    font-size: var(--fs-item);
  }
  .all-link a {
    font-family: var(--sans);
    font-size: var(--fs-ui);
    color: var(--rubric-ink);
    text-decoration: none;
  }
  @media (max-width: 760px) {
    .cover {
      grid-template-columns: 1fr;
    }
    .cover-globe {
      max-width: 200px;
    }
  }
</style>
