<script lang="ts">
import { type EntityRecordKind, REGION_LABELS } from "@atlas/schema";
import { breadcrumbLd, SITE_URL } from "#lib/api.ts";
import MiniNav from "#lib/components/MiniNav.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SourcesFooter from "#lib/components/SourcesFooter.svelte";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

const SCHEMA_TYPE: Record<EntityRecordKind, string> = {
  person: "Person",
  event: "Event",
  work: "CreativeWork",
  artifact: "CreativeWork",
  place: "Place",
  polity: "Country",
};

const primaryDossier = $derived(
  data.entity.dossierLinks[0] ?? {
    slug: "year-1543",
    title: "Atlas of When",
    eraLabel: data.entity.dateLabel,
    roleInStory: "",
  },
);

const sameAsUrls = $derived.by(() => {
  const out: string[] = [];
  if (data.entity.qid) out.push(`https://www.wikidata.org/wiki/${data.entity.qid}`);
  if (data.entity.wikipediaUrl) out.push(data.entity.wikipediaUrl);
  return out;
});

const jsonLd = $derived({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": SCHEMA_TYPE[data.entity.kind],
      name: data.entity.name,
      description: data.entity.shortBlurb,
      url: `${SITE_URL}/entity/${data.entity.slug}`,
      ...(sameAsUrls.length > 0 ? { sameAs: sameAsUrls } : {}),
    },
    breadcrumbLd([
      { name: "Atlas of When", path: "/" },
      { name: "Directory", path: "/explore" },
      { name: data.entity.name, path: `/entity/${data.entity.slug}` },
    ]),
  ],
});
</script>

<SeoHead
  title={`${data.entity.name} — Atlas of When`}
  description={data.entity.shortBlurb}
  canonicalPath={`/entity/${data.entity.slug}`}
  ogType="article"
  imageUrl={data.entity.media?.url}
  imageAlt={data.entity.media?.alt}
  {jsonLd}
/>

<div class="record-shell">
  <MiniNav
    globeHref={`/?dossier=${primaryDossier.slug}&year=${data.entity.focalYear}`}
    rightText={`${REGION_LABELS[data.entity.region]} · ${data.entity.dateLabel}`}
  />

  <main class="record-main">
    <header class="record-hero">
      <div class="hero-copy">
        <div class="pill-strip">
          <span class="pill-kind">{data.entity.kind}</span>
          {#if data.entity.qid}
            <span class="pill-qid">{data.entity.qid}</span>
          {/if}
          {#if data.entity.nativeLabel}
            <span class="pill-native">{data.entity.nativeLabel}</span>
          {/if}
        </div>
        <h1 class="serif record-title">{data.entity.name}</h1>
        <p class="record-sub">{data.entity.subtitle}</p>
        <p class="record-dates tabular">{data.entity.dateLabel}</p>
      </div>

      {#if data.entity.media}
        <figure class="record-portrait">
          <img
            src={data.entity.media.url}
            alt={data.entity.media.alt}
            width={data.entity.media.width}
            height={data.entity.media.height}
            class:round={data.entity.kind === "person"}
          />
          <figcaption>{data.entity.media.credit} ({data.entity.media.license})</figcaption>
        </figure>
      {/if}
    </header>

    {#if data.entity.facts.length > 0}
      <dl class="fact-dl">
        {#each data.entity.facts as fact (fact.label)}
          <div class="fact-item">
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        {/each}
      </dl>
    {/if}

    <section class="prose-block">
      <h2 class="serif sec-h2">Historical Context</h2>
      {#each data.entity.paragraphs as para, i (i)}
        <p>{para}</p>
      {/each}
      {#if data.entity.wikipediaUrl}
        <p class="ext-link">
          <a href={data.entity.wikipediaUrl} rel="noopener noreferrer" target="_blank">
            Read revision-pinned English Wikipedia reference ↗
          </a>
        </p>
      {/if}
    </section>

    {#if data.entity.multilingual.length > 0}
      <section class="bio-section">
        <h2 class="serif sec-h2">Global Wikipedia Editions</h2>
        <div class="bio-grid">
          {#each data.entity.multilingual as ed (ed.lang)}
            <article class="bio-card">
              <div class="bio-meta">{ed.langLabel}</div>
              <h3 class="serif bio-card-title">
                {#if ed.url}
                  <a href={ed.url} rel="noopener noreferrer" target="_blank">{ed.nativeTitle}</a>
                {:else}
                  {ed.nativeTitle}
                {/if}
              </h3>
              <p>{ed.summary}</p>
            </article>
          {/each}
        </div>
      </section>
    {/if}

    <section class="bio-section">
      <h2 class="serif sec-h2">Appears in Flagship Dossiers</h2>
      <div class="bio-grid">
        {#each data.entity.dossierLinks as link (link.slug)}
          <div class="bio-card">
            <div class="bio-meta">{link.eraLabel}</div>
            <h3 class="serif bio-card-title">
              <a href={`/dossier/${link.slug}`}>{link.title}</a>
            </h3>
            <p>{link.roleInStory}</p>
            <div class="bio-links">
              <a href={`/dossier/${link.slug}`}>Read Broadsheet →</a>
              <a href={`/?dossier=${link.slug}&year=${data.entity.focalYear}`}>Open 3D Globe ↗</a>
            </div>
          </div>
        {/each}
      </div>
    </section>

    {#if data.entity.relatedEntities.length > 0}
      <section class="bio-section">
        <h2 class="serif sec-h2">Connected Figures, Polities & Works</h2>
        <div class="bio-grid">
          {#each data.entity.relatedEntities as rel (rel.slug)}
            <a href={`/entity/${rel.slug}`} class="bio-card rel-link">
              <div class="bio-meta">{rel.kind}</div>
              <div class="serif bio-card-title">{rel.name}</div>
              <p>{rel.subtitle}</p>
            </a>
          {/each}
        </div>
      </section>
    {/if}

    <SourcesFooter sources={data.entity.sources} />
  </main>
</div>

<style>
  .record-shell {
    min-height: 100dvh;
    background: var(--bg-canvas);
  }
  .record-main {
    max-width: 960px;
    margin: 0 auto;
    padding: 26px 22px 52px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .record-hero {
    display: flex;
    justify-content: space-between;
    gap: 20px;
    align-items: center;
    flex-wrap: wrap;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 22px 24px;
  }
  .hero-copy {
    flex: 1 1 320px;
  }
  .pill-strip {
    display: flex;
    gap: 7px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }
  .pill-kind,
  .pill-qid,
  .pill-native {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .pill-kind {
    background: #fdf2f0;
    color: var(--accent-shocks);
    text-transform: uppercase;
  }
  .pill-qid {
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .pill-native {
    background: #eef4fa;
    color: var(--accent-peoples);
  }
  .record-title {
    margin: 0 0 6px;
    font-size: clamp(28px, 3vw, 40px);
    line-height: 1.12;
  }
  .record-sub {
    margin: 0 0 4px;
    font-size: 16px;
    color: var(--ink-secondary);
  }
  .record-dates {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--accent-shocks);
  }
  .record-portrait {
    margin: 0;
    max-width: 170px;
    text-align: center;
  }
  .record-portrait img {
    width: 148px;
    height: 148px;
    object-fit: cover;
    border-radius: 12px;
    border: 1px solid var(--border);
  }
  .record-portrait img.round {
    border-radius: 50%;
  }
  .record-portrait figcaption {
    margin-top: 6px;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .fact-dl {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 10px;
  }
  .fact-item {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 10px 13px;
  }
  .fact-item dt {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--ink-muted);
  }
  .fact-item dd {
    margin: 3px 0 0;
    font-size: 13.5px;
    font-weight: 600;
  }
  .prose-block {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 18px 22px;
  }
  .sec-h2 {
    margin: 0 0 10px;
    font-size: 21px;
  }
  .prose-block p {
    margin: 0 0 12px;
    font-size: 15px;
    line-height: 1.65;
    color: var(--ink);
  }
  .ext-link {
    margin-bottom: 0;
    font-size: 13px;
    font-weight: 600;
  }
  .bio-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }
  .bio-card {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 14px 16px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    color: var(--ink);
    text-decoration: none;
  }
  .rel-link:hover {
    border-color: var(--accent-peoples);
    background: #ffffff;
  }
  .bio-meta {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--ink-muted);
  }
  .bio-card-title {
    margin: 0;
    font-size: 17px;
    line-height: 1.25;
  }
  .bio-card p {
    margin: 0;
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .bio-links {
    margin-top: auto;
    padding-top: 6px;
    display: flex;
    gap: 12px;
    font-size: 12px;
    font-weight: 600;
  }
</style>
