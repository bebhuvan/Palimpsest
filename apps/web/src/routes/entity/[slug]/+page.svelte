<script lang="ts">
import {
  type DossierFacet,
  type EntityRecord,
  type EntityRecordKind,
  type EntitySummary,
  FACET_LABELS,
  REGION_LABELS,
  segmentTextWithDoors,
} from "@atlas/schema";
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

const QUOTE_ARCHIVE_LABELS: Record<
  NonNullable<EntityRecord["primaryQuote"]>["archive"],
  string
> = {
  wikisource: "Primary Verbatim · Wikisource",
  wikiquote: "Attributed Quote · Wikiquote",
  "paper-lanterns": "Primary Verbatim · Paper Lanterns",
  akshara: "Digitized Archive · Project Akshara",
};

const FACET_COLORS: Record<DossierFacet, string> = {
  rulers: "var(--accent-peoples)",
  "daily-life": "var(--accent-routes)",
  exchange: "var(--accent-routes)",
  beliefs: "var(--accent-beliefs)",
  conflict: "var(--accent-shocks)",
  earth: "var(--accent-shocks)",
  craft: "var(--accent-craft)",
  voices: "var(--accent-voices)",
};

type SectionLink = NonNullable<
  NonNullable<EntityRecord["sections"]>[number]["links"]
>[number];

type RichSegment =
  | { kind: "text"; text: string }
  | { kind: "door"; text: string; slug: string }
  | { kind: "wiki"; text: string; url: string };

const WORD_CHAR = /[\p{L}\p{N}]/u;

function isBoundary(text: string, idx: number): boolean {
  const ch = text[idx];
  return ch === undefined || !WORD_CHAR.test(ch);
}

function findLinkMatch(
  text: string,
  links: readonly SectionLink[],
  used: Set<string>,
  fromIdx: number,
): { start: number; end: number; link: SectionLink; key: string } | undefined {
  let best: { start: number; end: number; link: SectionLink; key: string } | undefined;
  for (const link of links) {
    const key = link.targetSlug ?? link.wikipediaUrl ?? link.text;
    if (used.has(key) || link.text.length < 3) continue;
    const idx = text.indexOf(link.text, fromIdx);
    if (idx < 0) continue;
    const end = idx + link.text.length;
    if (!isBoundary(text, idx - 1) || !isBoundary(text, end)) continue;
    if (!best || idx < best.start || (idx === best.start && link.text.length > best.end - best.start)) {
      best = { start: idx, end, link, key };
    }
  }
  return best;
}

function segmentParagraph(
  text: string,
  links: readonly SectionLink[] | undefined,
  fallbackDoors: readonly EntitySummary[],
  used: Set<string>,
): RichSegment[] {
  if (!links || links.length === 0) {
    return segmentTextWithDoors(text, fallbackDoors, used);
  }
  const out: RichSegment[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const hit = findLinkMatch(text, links, used, cursor);
    if (!hit) break;
    if (hit.start > cursor) out.push({ kind: "text", text: text.slice(cursor, hit.start) });
    used.add(hit.key);
    const slice = text.slice(hit.start, hit.end);
    if (hit.link.targetSlug) {
      out.push({ kind: "door", text: slice, slug: hit.link.targetSlug });
    } else if (hit.link.wikipediaUrl) {
      out.push({ kind: "wiki", text: slice, url: hit.link.wikipediaUrl });
    } else {
      out.push({ kind: "text", text: slice });
    }
    cursor = hit.end;
  }
  if (cursor < text.length) out.push({ kind: "text", text: text.slice(cursor) });
  return out.length > 0 ? out : [{ kind: "text", text }];
}

function sectionAnchorId(heading: string, idx: number): string {
  const slug = heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `sec-${slug || idx}`;
}

const primaryDossier = $derived(
  data.entity.dossierLinks[0] ?? {
    slug: "year-1543",
    title: "Atlas of When",
    eraLabel: data.entity.dateLabel,
    roleInStory: "",
  },
);

const relatedAsDoors = $derived<EntitySummary[]>(
  data.entity.relatedEntities.map((rel) => ({
    slug: rel.slug,
    name: rel.name,
    kind: rel.kind,
    region: data.entity.region,
    focalYear: data.entity.focalYear,
    dateLabel: data.entity.dateLabel,
    subtitle: rel.subtitle,
    shortBlurb: rel.subtitle,
    primaryDossierSlug: primaryDossier.slug,
  })),
);

const leadSegmented = $derived.by(() => {
  const used = new Set<string>();
  return data.entity.paragraphs.map((para) => segmentTextWithDoors(para, relatedAsDoors, used));
});

const richSections = $derived.by(() => {
  const sections = data.entity.sections ?? [];
  return sections.map((sec, idx) => {
    const used = new Set<string>();
    return {
      ...sec,
      anchorId: sectionAnchorId(sec.heading, idx),
      richParagraphs: sec.paragraphs.map((p) =>
        segmentParagraph(p, sec.links, relatedAsDoors, used),
      ),
    };
  });
});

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
          <span class="pill-region">{REGION_LABELS[data.entity.region]}</span>
          {#if data.entity.qid}
            <a
              href={`https://www.wikidata.org/wiki/${data.entity.qid}`}
              target="_blank"
              rel="noopener noreferrer"
              class="pill-qid tabular"
            >
              {data.entity.qid} ↗
            </a>
          {/if}
          {#if data.entity.nativeLabel}
            <span class="pill-native">{data.entity.nativeLabel}</span>
          {/if}
        </div>
        <h1 class="serif record-title">{data.entity.name}</h1>
        <p class="record-sub">{data.entity.subtitle}</p>
        <p class="record-dates tabular">{data.entity.dateLabel}</p>

        <div class="hero-actions">
          <a
            href={`/?dossier=${primaryDossier.slug}&year=${data.entity.focalYear}`}
            class="hero-btn primary"
          >
            Inspect on 3D Globe ↗
          </a>
          {#if data.entity.wikipediaUrl}
            <a
              href={data.entity.wikipediaUrl}
              rel="noopener noreferrer"
              target="_blank"
              class="hero-btn"
            >
              Read on Wikipedia ↗
            </a>
          {/if}
        </div>
      </div>

      {#if data.entity.media}
        <figure class="record-portrait">
          <div class="portrait-mat">
            <img
              src={data.entity.media.url}
              alt={data.entity.media.alt}
              width={data.entity.media.width}
              height={data.entity.media.height}
              class:round={data.entity.kind === "person"}
            />
          </div>
          <figcaption>{data.entity.media.credit} ({data.entity.media.license})</figcaption>
        </figure>
      {/if}
    </header>

    {#if richSections.length >= 2}
      <nav class="jump-strip" aria-label="Jump to section">
        <span class="jump-label">Sections:</span>
        {#each richSections as sec (sec.anchorId)}
          <a href={`#${sec.anchorId}`} class="jump-pill">{sec.heading}</a>
        {/each}
        {#if (data.entity.relations?.length ?? 0) > 0}
          <a href="#entity-relations" class="jump-pill">Knowledge Graph</a>
        {/if}
        {#if data.entity.primaryQuote}
          <a href="#entity-quote" class="jump-pill">Primary Quote</a>
        {/if}
        {#if (data.entity.gallery?.length ?? 0) > 0}
          <a href="#entity-gallery" class="jump-pill">Visual Gallery</a>
        {/if}
      </nav>
    {/if}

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

    {#if data.entity.primaryQuote}
      {@const pq = data.entity.primaryQuote}
      <section id="entity-quote" class="quote-plaque" aria-label="Primary source quotation">
        <div class="quote-head">
          <span class="quote-badge">{QUOTE_ARCHIVE_LABELS[pq.archive]}</span>
          <a
            href={pq.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="quote-src-link"
          >
            {pq.sourceTitle} ↗
          </a>
        </div>
        <blockquote class="serif quote-body">“{pq.text}”</blockquote>
      </section>
    {/if}

    <section class="prose-block">
      <div class="block-kicker">Archival Overview</div>
      <h2 class="serif sec-h2">Historical Context</h2>
      <div class="prose-measure">
        {#each leadSegmented as segments, i (i)}
          <p>
            {#each segments as seg, j (j)}
              {#if seg.kind === "door"}
                <a href={`/entity/${seg.slug}`} class="inline-door">{seg.text}</a>
              {:else}
                {seg.text}
              {/if}
            {/each}
          </p>
        {/each}
      </div>
    </section>

    {#if (data.entity.relations?.length ?? 0) > 0}
      <section id="entity-relations" class="bio-section">
        <div class="block-kicker">Structured Wikidata Knowledge Graph</div>
        <h2 class="serif sec-h2">Relationships & Lineage</h2>
        <div class="relations-grid">
          {#each data.entity.relations ?? [] as group (group.label)}
            <div class="relation-card">
              <div class="relation-label">{group.label}</div>
              <div class="relation-items">
                {#each group.items as item (`${group.label}:${item.name}`)}
                  {#if item.slug}
                    <a href={`/entity/${item.slug}`} class="rel-pill internal">
                      <span>{item.name}</span>
                      <span class="door-glyph" aria-hidden="true">✦</span>
                    </a>
                  {:else if item.wikipediaUrl}
                    <a
                      href={item.wikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rel-pill external"
                    >
                      <span>{item.name}</span>
                      <span class="ext-glyph" aria-hidden="true">↗</span>
                    </a>
                  {:else}
                    <span class="rel-pill">{item.name}</span>
                  {/if}
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if richSections.length > 0}
      <div class="thematic-stack">
        {#each richSections as sec (sec.anchorId)}
          <section
            id={sec.anchorId}
            class="thematic-card"
            style:--sec-accent={sec.facet ? FACET_COLORS[sec.facet] : "var(--accent-peoples)"}
          >
            <div class="thematic-head">
              {#if sec.facet}
                <span class="thematic-facet">{FACET_LABELS[sec.facet]}</span>
              {/if}
              <h2 class="serif thematic-title">{sec.heading}</h2>
            </div>
            <div class="prose-measure">
              {#each sec.richParagraphs as segments, pIdx (pIdx)}
                <p>
                  {#each segments as seg, sIdx (sIdx)}
                    {#if seg.kind === "door"}
                      <a href={`/entity/${seg.slug}`} class="inline-door">{seg.text}</a>
                    {:else if seg.kind === "wiki"}
                      <a
                        href={seg.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-wiki"
                      >
                        {seg.text}<span class="wiki-arrow" aria-hidden="true">↗</span>
                      </a>
                    {:else}
                      {seg.text}
                    {/if}
                  {/each}
                </p>
              {/each}
            </div>
          </section>
        {/each}
      </div>
    {/if}

    {#if (data.entity.gallery?.length ?? 0) > 0}
      <section id="entity-gallery" class="bio-section">
        <div class="block-kicker">Open-License Visual Plates</div>
        <h2 class="serif sec-h2">Archival Gallery</h2>
        <div class="gallery-grid">
          {#each data.entity.gallery ?? [] as asset, idx (`${asset.url}-${idx}`)}
            <figure class="gallery-plate">
              <div class="gallery-frame">
                <img
                  src={asset.url}
                  alt={asset.alt}
                  width={asset.width}
                  height={asset.height}
                  loading="lazy"
                />
              </div>
              <figcaption>
                <div class="plate-alt">{asset.alt}</div>
                <div class="plate-credit">{asset.credit} · {asset.license}</div>
              </figcaption>
            </figure>
          {/each}
        </div>
      </section>
    {/if}

    {#if data.entity.multilingual.length > 0}
      <section class="bio-section">
        <div class="block-kicker">Cross-Cultural Editions</div>
        <h2 class="serif sec-h2">Global Wikipedia Perspectives</h2>
        <div class="bio-grid">
          {#each data.entity.multilingual as ed (ed.lang)}
            <article class="bio-card">
              <div class="bio-meta">{ed.langLabel} ({ed.lang})</div>
              <h3 class="serif bio-card-title">{ed.nativeTitle}</h3>
              {#if ed.englishContrast}
                <p class="contrast-box">{ed.englishContrast}</p>
                <details class="native-details">
                  <summary>Original {ed.langLabel} excerpt</summary>
                  <p>{ed.summary}</p>
                </details>
              {:else}
                <p>{ed.summary}</p>
              {/if}
              {#if ed.url}
                <div class="bio-links">
                  <a href={ed.url} rel="noopener noreferrer" target="_blank">
                    Read on Wikipedia ({ed.lang}) ↗
                  </a>
                </div>
              {/if}
            </article>
          {/each}
        </div>
      </section>
    {/if}

    <section class="bio-section">
      <div class="block-kicker">Curated Context</div>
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
        <div class="block-kicker">Continue the Thread</div>
        <h2 class="serif sec-h2">Connected Figures, Polities & Works</h2>
        <div class="bio-grid">
          {#each data.entity.relatedEntities as rel (rel.slug)}
            <a href={`/entity/${rel.slug}`} class="bio-card rel-link">
              <div class="bio-meta">{rel.kind}</div>
              <div class="serif bio-card-title">{rel.name} ✦</div>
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
    padding: 28px 22px 60px;
    display: flex;
    flex-direction: column;
    gap: 26px;
  }
  .record-hero {
    display: flex;
    justify-content: space-between;
    gap: 24px;
    align-items: center;
    flex-wrap: wrap;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 26px 28px;
    box-shadow: var(--shadow-sm);
  }
  .hero-copy {
    flex: 1 1 340px;
  }
  .pill-strip {
    display: flex;
    gap: 7px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .pill-kind,
  .pill-region,
  .pill-qid,
  .pill-native {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 9px;
    border-radius: 999px;
  }
  .pill-kind {
    background: var(--wash-shocks);
    color: var(--accent-shocks);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .pill-region {
    background: var(--wash-routes);
    color: var(--accent-routes);
  }
  .pill-qid {
    font-family: var(--font-mono);
    background: var(--bg-subtle);
    color: var(--ink-secondary);
  }
  .pill-native {
    background: var(--wash-peoples);
    color: var(--accent-peoples);
  }
  .record-title {
    margin: 0 0 6px;
    font-size: clamp(30px, 3.4vw, 44px);
    line-height: 1.1;
    font-weight: 600;
  }
  .record-sub {
    margin: 0 0 6px;
    font-size: 16.5px;
    color: var(--ink-secondary);
    max-width: 60ch;
  }
  .record-dates {
    margin: 0 0 16px;
    font-family: var(--font-mono);
    font-size: 12.5px;
    font-weight: 600;
    color: var(--accent-shocks);
  }
  .hero-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  .hero-btn {
    display: inline-flex;
    align-items: center;
    padding: 7px 14px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--bg-canvas);
    color: var(--ink);
    font-size: 13px;
    font-weight: 600;
    text-decoration: none;
  }
  .hero-btn:hover {
    border-color: var(--ink);
    text-decoration: none;
  }
  .hero-btn.primary {
    background: var(--ink);
    border-color: var(--ink);
    color: #faf8f4;
  }
  .hero-btn.primary:hover {
    background: var(--accent-peoples);
    border-color: var(--accent-peoples);
  }
  .record-portrait {
    margin: 0;
    max-width: 196px;
    text-align: center;
  }
  .portrait-mat {
    padding: 8px;
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 14px;
    display: inline-block;
  }
  .record-portrait img {
    width: 156px;
    height: 156px;
    object-fit: cover;
    border-radius: 9px;
    display: block;
    background: var(--bg-canvas);
  }
  .record-portrait img.round {
    border-radius: 50%;
  }
  .record-portrait figcaption {
    margin-top: 7px;
    font-size: 11px;
    line-height: 1.4;
    color: var(--ink-muted);
  }
  .jump-strip {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
    padding: 10px 14px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 10px;
  }
  .jump-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
    margin-right: 4px;
  }
  .jump-pill {
    font-size: 12px;
    font-weight: 500;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    color: var(--ink-secondary);
  }
  .jump-pill:hover {
    border-color: var(--accent-peoples);
    color: var(--accent-peoples);
    text-decoration: none;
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
    border-radius: 10px;
    padding: 11px 14px;
  }
  .fact-item dt {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--ink-muted);
  }
  .fact-item dd {
    margin: 4px 0 0;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink);
  }
  /* Primary Quote Plaque */
  .quote-plaque {
    background: var(--wash-voices);
    border: 1px solid var(--border);
    border-left: 4px solid var(--accent-voices);
    border-radius: 12px;
    padding: 18px 22px;
    box-shadow: var(--shadow-sm);
  }
  .quote-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .quote-badge {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--accent-voices);
    background: #ece5fb;
    padding: 2px 10px;
    border-radius: 999px;
  }
  .quote-src-link {
    font-size: 12px;
    font-weight: 600;
    color: var(--accent-peoples);
  }
  .quote-body {
    margin: 0;
    font-size: 18.5px;
    font-style: italic;
    line-height: 1.56;
    color: var(--ink);
    max-width: 65ch;
  }
  .block-kicker {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--ink-muted);
    margin-bottom: 4px;
  }
  .prose-block {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 22px 26px;
    box-shadow: var(--shadow-sm);
  }
  .sec-h2 {
    margin: 0 0 12px;
    font-size: 23px;
    line-height: 1.2;
  }
  .prose-block p,
  .thematic-card p {
    margin: 0 0 13px;
    font-size: 15.5px;
    line-height: 1.68;
    color: var(--ink-secondary);
  }
  .prose-block p:last-child,
  .thematic-card p:last-child {
    margin-bottom: 0;
  }
  /* Knowledge Graph Relations */
  .relations-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }
  .relation-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 13px 15px;
  }
  .relation-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--ink-muted);
    margin-bottom: 8px;
  }
  .relation-items {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .rel-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 500;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    color: var(--ink);
    text-decoration: none;
  }
  .rel-pill.internal {
    border-color: rgba(30, 75, 122, 0.35);
    background: var(--wash-peoples);
    color: var(--accent-peoples);
    font-weight: 600;
  }
  .rel-pill.internal:hover {
    border-color: var(--accent-peoples);
    background: var(--bg-surface);
    text-decoration: none;
  }
  .rel-pill.external:hover {
    border-color: var(--border-strong);
    background: var(--bg-surface);
    text-decoration: none;
  }
  .door-glyph {
    font-size: 10px;
  }
  .ext-glyph {
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  /* Deep Thematic Sections */
  .thematic-stack {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .thematic-card {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-left: 3.5px solid var(--sec-accent);
    border-radius: 12px;
    padding: 20px 24px;
    box-shadow: var(--shadow-sm);
    scroll-margin-top: 24px;
  }
  .thematic-head {
    margin-bottom: 10px;
  }
  .thematic-facet {
    display: inline-block;
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--sec-accent);
    margin-bottom: 3px;
  }
  .thematic-title {
    margin: 0;
    font-size: 21px;
    line-height: 1.24;
  }
  .inline-wiki {
    color: var(--accent-peoples);
    text-decoration: underline solid rgba(30, 75, 122, 0.3);
    text-underline-offset: 3px;
  }
  .inline-wiki:hover {
    text-decoration-color: var(--accent-peoples);
  }
  .wiki-arrow {
    font-size: 10px;
    margin-left: 1px;
    opacity: 0.7;
  }
  /* Visual Gallery */
  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 14px;
  }
  .gallery-plate {
    margin: 0;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }
  .gallery-frame {
    aspect-ratio: 4 / 3;
    background: var(--bg-subtle);
    padding: 8px;
    border-bottom: 1px solid var(--border);
  }
  .gallery-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 5px;
    display: block;
  }
  .gallery-plate figcaption {
    padding: 10px 12px;
  }
  .plate-alt {
    font-size: 12.5px;
    font-weight: 500;
    color: var(--ink);
    line-height: 1.4;
  }
  .plate-credit {
    margin-top: 4px;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .bio-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
    gap: 13px;
  }
  .bio-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 15px 17px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 11px;
    color: var(--ink);
    text-decoration: none;
    box-shadow: var(--shadow-sm);
  }
  .rel-link:hover {
    border-color: var(--accent-peoples);
    text-decoration: none;
  }
  .bio-meta {
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--ink-muted);
  }
  .bio-card-title {
    margin: 0;
    font-size: 17.5px;
    line-height: 1.25;
  }
  .bio-card-title a {
    color: var(--ink);
  }
  .bio-card p {
    margin: 0;
    font-size: 13px;
    line-height: 1.52;
    color: var(--ink-secondary);
  }
  .contrast-box {
    padding: 8px 10px;
    border-radius: 7px;
    background: var(--bg-canvas);
    border: 1px solid var(--border);
    color: var(--ink) !important;
  }
  .native-details {
    font-size: 12px;
    color: var(--ink-muted);
  }
  .native-details summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--ink-secondary);
    padding: 2px 0;
  }
  .native-details p {
    margin-top: 5px;
  }
  .bio-links {
    margin-top: auto;
    padding-top: 7px;
    display: flex;
    gap: 14px;
    font-size: 12px;
    font-weight: 600;
  }
</style>
