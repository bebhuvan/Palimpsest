<script lang="ts">
import {
  type EntityRecord,
  type EntityRecordKind,
  type EntitySummary,
  formatYear,
  isoYear,
  REGION_LABELS,
  segmentTextWithDoors,
} from "@palimpsest/schema";
import { SITE_URL } from "#lib/api.ts";
import { articleLd, breadcrumbLd, wikipediaArticleUrl } from "#lib/structured-data.ts";
import EntityQuote from "#lib/components/EntityQuote.svelte";
import LookClosely from "#lib/components/LookClosely.svelte";
import MiniGlobe from "#lib/components/MiniGlobe.svelte";
import { headImage, responsiveImage } from "#lib/wikimedia-thumb.ts";
import SameYears from "#lib/components/SameYears.svelte";
import RelationName from "#lib/components/RelationName.svelte";
import KeepButton from "#lib/components/KeepButton.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import WhereNext from "#lib/components/WhereNext.svelte";
import SeaHead from "#lib/components/SeaHead.svelte";
import SourceList from "#lib/components/SourceList.svelte";
import { roman, sentenceCase } from "#lib/dossier-view.ts";
import ModelNote from "#lib/components/ModelNote.svelte";
import RabbitHoleStrip from "#lib/components/RabbitHoleStrip.svelte";
import { REGION_TEMPER, TEMPER_SEA } from "@palimpsest/schema";
import { keptSources } from "#lib/notebook.ts";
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

const KIND_META: Record<EntityRecordKind, { label: string; plural: string }> = {
  person: { label: "Person", plural: "People" },
  event: { label: "Event", plural: "Events" },
  work: { label: "Work", plural: "Works" },
  artifact: { label: "Object", plural: "Objects" },
  place: { label: "Place", plural: "Places" },
  polity: { label: "Polity", plural: "Polities" },
};
const NUMBER_WORD = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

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
    return segmentTextWithDoors(text, fallbackDoors, used, data.entity.wikiLinks ?? []);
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

/** "Birth and early life (1577–1594)" reads as name + span. */
function splitHeading(heading: string): { name: string; span: string } {
  const m = heading.match(/^(.*?)\s*\(([^)]*\d[^)]*)\)\s*$/);
  return m ? { name: (m[1] ?? heading).trim(), span: (m[2] ?? "").trim() } : { name: heading, span: "" };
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
    title: "Palimpsest",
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
  const wikis = data.entity.wikiLinks ?? [];
  // The standfirst above already says the short line; a paragraph that only repeats it is dropped.
  const paragraphs = data.entity.paragraphs.filter((p) => p !== data.entity.shortBlurb);
  return paragraphs.map((para) =>
    segmentTextWithDoors(para, relatedAsDoors, used, wikis),
  );
});

const richSections = $derived.by(() => {
  const sections = data.entity.sections ?? [];
  return sections.map((sec, idx) => {
    const used = new Set<string>();
    return {
      ...sec,
      ...splitHeading(sec.heading),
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
  if (data.entity.wikipediaUrl) out.push(wikipediaArticleUrl(data.entity.wikipediaUrl));
  return out;
});

const jsonLd = $derived.by(() => {
  const e = data.entity;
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
        ...(e.nativeLabel ? { alternateName: e.nativeLabel } : {}),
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

const entity = $derived(data.entity);
const temper = $derived(REGION_TEMPER[entity.region]);
const chapterWord = $derived(
  entity.kind === "person" ? "A life in" : entity.kind === "polity" ? "A history in" : "In",
);
const chapterCount = $derived(richSections.length);
const marks = $derived(
  [
    chapterCount > 1 ? "chapters" : null,
    entity.gallery?.length ? "pictures" : null,
    entity.multilingual.length ? "languages" : null,
    entity.relations?.length ? "relations" : null,
  ].filter((m): m is string => m !== null),
);
const mark = (id: string) => roman(marks.indexOf(id) + 1);
/** A polity's own record opens on our engraved globe; its borrowed picture becomes a plate beside the text. */
const mapFirst = $derived(entity.kind === "polity" && entity.coords !== undefined);
const wikiSource = $derived(entity.sources.find((s) => s.source === "wikipedia"));
/** A citation of Wikidata as a whole is no use to a reader; with an identifier it names the item. */
const otherSources = $derived(
  entity.sources
    .filter((s) => s !== wikiSource)
    .map((s) =>
      s.source === "wikidata" && entity.qid && s.url && new URL(s.url).pathname === "/"
        ? { ...s, title: `Wikidata: ${entity.name}`, url: `https://www.wikidata.org/wiki/${entity.qid}` }
        : s,
    ),
);
/** Records already offered under "Where next" are not listed a second time beside the text. */
const elsewhere = $derived.by(() => {
  const offered = new Set(entity.relatedEntities.map((r) => r.slug));
  return entity.backlinks?.filter((b) => b.kind !== "entity" || !offered.has(b.slug));
});
</script>

{#snippet placed(coords: [number, number])}
  <MiniGlobe
    center={coords}
    pins={[{ name: entity.name.replace(/\s*\(.*\)$/, ""), coords }]}
    label={`Globe marking where ${entity.name} is placed`}
  />
{/snippet}

{#snippet rich(segs: RichSegment[])}
  {#each segs as seg, j (j)}
    {#if seg.kind === "door"}
      <a href={`/entity/${seg.slug}`} class="inline-door">{seg.text}</a>
    {:else if seg.kind === "wiki"}
      <a href={seg.url} class="inline-door" target="_blank" rel="noopener noreferrer">{seg.text}</a>
    {:else}
      {seg.text}
    {/if}
  {/each}
{/snippet}

<SeoHead
  title={`${entity.name} — Palimpsest`}
  description={entity.shortBlurb}
  canonicalPath={`/entity/${entity.slug}`}
  ogType="article"
  ogCard={`entity/${entity.slug}`}
  {jsonLd}
/>

<SeaHead
  {temper}
  title={entity.name}
  line={`${KIND_META[entity.kind].label}, ${REGION_LABELS[entity.region]}, ${entity.dateLabel}`}
  {...entity.media && !mapFirst
    ? { picture: { ...headImage(entity.media.url), alt: entity.media.alt } }
    : { map: entity.coords ? [{ name: "", coords: entity.coords }] : "world" }}
>
  <p>{entity.subtitle}</p>
</SeaHead>

<main class="record" style:--page-sea={TEMPER_SEA[temper]}>
  <section class="hero">
    <div>
      <p class="blurb">{entity.shortBlurb}</p>
      <div class="actions">
        <a href={`/atlas?dossier=${primaryDossier.slug}&year=${entity.focalYear}`} class="act primary">See this world in {formatYear(entity.focalYear)}</a>
        <a href={`/dossier/${primaryDossier.slug}`} class="act">Read the dossier</a>
        <KeepButton page={{ path: `/entity/${entity.slug}`, kind: KIND_META[entity.kind].label, title: entity.name, year: entity.focalYear, sources: keptSources([...(wikiSource ? [wikiSource] : []), ...otherSources]) }} />
      </div>
      {#if entity.media && !mapFirst}
        <p class="credit">
          Picture: {entity.media.credit}, {entity.media.license}
          <LookClosely points={entity.media.lookClosely} />
        </p>
      {/if}
    </div>
      {#if entity.facts.length > 0 || entity.qid}
        <!-- A museum entry: each fact on its own ruled line, its label beside it. -->
        <dl class="register">
          {#each entity.facts as f (f.label)}
            <div class="reg"><dt>{sentenceCase(f.label)}</dt><dd>{f.value}</dd></div>
          {/each}
          {#if entity.qid}
            <div class="reg">
              <dt>Catalogue</dt>
              <dd><a href={`https://www.wikidata.org/wiki/${entity.qid}`} target="_blank" rel="noopener noreferrer">Wikidata {entity.qid}</a></dd>
            </div>
          {/if}
        </dl>
      {/if}
  </section>

  <div class="layout">
    <article class="body">
      <div class="reading lead">
        {#each leadSegmented as segs, i (i)}<p>{@render rich(segs)}</p>{/each}
      </div>

      {#if entity.weirdFact}
        <p class="weird-callout gz-quote">
          <span class="gz-label">Strange truth</span>
          <span>{entity.weirdFact}</span>
        </p>
      {/if}

      {#if entity.modelMeta}
        <ModelNote model={entity.modelMeta.model} promptVersion={entity.modelMeta.promptVersion} />
      {/if}

      {#if entity.primaryQuote}
        <EntityQuote quote={entity.primaryQuote} />
      {/if}

      {#if chapterCount > 1}
        <nav class="chapters" aria-label="Chapters">
          <span class="gz-numeral">{mark("chapters")}<span>Chapters</span></span>
          <h2>{chapterWord} {NUMBER_WORD[chapterCount] ?? chapterCount} {chapterWord === "In" ? "parts" : "chapters"}</h2>
          <ol>
            {#each richSections as sec, i (sec.anchorId)}
              <li>
                <a href={`#${sec.anchorId}`}>
                  <span class="ch-span"><span class="gz-n">{roman(i + 1)}</span>{sec.span ? ` · ${sec.span}` : ""}</span>
                  <span class="ch-name">{sec.name}</span>
                </a>
              </li>
            {/each}
          </ol>
        </nav>
      {/if}

      {#each richSections as sec (sec.anchorId)}
        <section id={sec.anchorId} class="chapter">
          <h2>{sec.name}{sec.span ? `, ${sec.span}` : ""}</h2>
          <div class="reading">
            {#each sec.richParagraphs as segs, i (i)}<p>{@render rich(segs)}</p>{/each}
          </div>
        </section>
      {/each}

      {#if wikiSource}
        <p class="licence-line">
          Text adapted and shortened from the English Wikipedia article
          {#if entity.wikipediaUrl}<a href={entity.wikipediaUrl} target="_blank" rel="noopener noreferrer" class="gz-quiet-link">“{entity.name}”</a>{:else}“{entity.name}”{/if},
          {wikiSource.license}. This adaptation is shared under the same licence.
        </p>
      {/if}

      {#if entity.gallery && entity.gallery.length > 0}
        <section class="block">
          <span class="gz-numeral">{mark("pictures")}<span>Pictures</span></span>
          <h2>Pictures</h2>
          <div class="gallery">
            {#each entity.gallery as g (g.url)}
              <figure>
                <img class="gz-pic" decoding="async" src={responsiveImage(g.url).src} srcset={responsiveImage(g.url).srcset} sizes="(max-width: 700px) 92vw, 270px" alt={g.alt} loading="lazy" />
                <figcaption>{g.credit} · {g.license}</figcaption>
              </figure>
            {/each}
          </div>
        </section>
      {/if}

      {#if entity.multilingual.length > 0}
        <section class="block">
          <span class="gz-numeral">{mark("languages")}<span>Other languages</span></span>
          <h2>How others write the name</h2>
          <p class="intro">The same subject, told in other Wikipedias.</p>
          <div class="langs">
            {#each entity.multilingual as m (m.lang)}
              <div class="lang" dir="auto">
                <div class="gz-meta">{m.langLabel}</div>
                <div class="lang-title" lang={m.lang}>{m.nativeTitle}</div>
                <p class="lang-summary" lang={m.lang}>{m.summary}</p>
                {#if m.englishContrast}<p class="contrast">{m.englishContrast}</p><ModelNote />{/if}
                {#if m.url}<a href={m.url} target="_blank" rel="noopener noreferrer" class="gz-quiet-link gz-meta">{m.langLabel} Wikipedia</a>{/if}
              </div>
            {/each}
          </div>
        </section>
      {/if}

      {#if entity.relations && entity.relations.length > 0}
        <section class="block">
          <span class="gz-numeral">{mark("relations")}<span>Relations</span></span>
          <h2>Connections in the record</h2>
          <dl class="relations">
            {#each entity.relations as group (group.label)}
              <div>
                <dt>{sentenceCase(group.label)}</dt>
                <dd>
                  {#each group.items as item, i (item.name)}<RelationName {item} />{i < group.items.length - 1 ? ", " : ""}{/each}
                </dd>
              </div>
            {/each}
          </dl>
        </section>
      {/if}

      <SameYears name={entity.name} years={data.years} />

      <RabbitHoleStrip wikiLinks={entity.wikiLinks} backlinks={elsewhere} />

      <section class="block sources">
        <h2>Sources</h2>
        <SourceList sources={[...(wikiSource ? [wikiSource] : []), ...otherSources]} />
      </section>
    </article>

    <aside class="side">
      {#if mapFirst && entity.media}
        <figure class="locator plate">
          <img class="gz-pic" decoding="async" src={responsiveImage(entity.media.url).src} srcset={responsiveImage(entity.media.url).srcset} sizes="(max-width: 700px) 92vw, 320px" alt={entity.media.alt} loading="lazy" />
          <figcaption>
            <span class="plate-n">Plate I</span>
            <span class="gz-meta">{entity.media.credit}, {entity.media.license}</span>
          </figcaption>
        </figure>
      {:else if entity.coords && !mapFirst}
        <figure class="locator">{@render placed(entity.coords)}<figcaption class="gz-meta">{REGION_LABELS[entity.region]}</figcaption></figure>
      {/if}
      {#each entity.dossierLinks as d (d.slug)}
        <a href={`/dossier/${d.slug}`} class="appears">
          <span class="gz-kicker">Appears in</span>
          <span class="gz-aside appears-era">{d.eraLabel}</span>
          <span class="appears-title">{d.title}</span>
          {#if d.roleInStory !== entity.shortBlurb}<span class="appears-role">{d.roleInStory}</span>{/if}
        </a>
      {/each}
    </aside>
  </div>
</main>

{#if entity.relatedEntities.length > 0}
  <WhereNext
    {temper}
    items={entity.relatedEntities.map((r) => ({
      href: `/entity/${r.slug}`,
      kicker: KIND_META[r.kind].label,
      title: r.name,
      meta: r.subtitle,
    }))}
  />
{/if}
<SiteFooter />

<style>
  .record {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 24px var(--page-x) 72px;
  }
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: var(--s-7) var(--s-11);
    padding: 40px 0 72px;
  }
  .blurb {
    margin: 0 0 var(--s-5);
    max-width: 24em;
    font: var(--type-title);
    line-height: 1.16;
    letter-spacing: -0.015em;
    text-wrap: pretty;
  }
  .credit {
    margin: var(--s-4) 0 0;
    max-width: 44em;
    font-size: var(--fs-data);
    line-height: 1.5;
    color: var(--muted);
  }
  .register {
    margin: 0 0 20px;
    border-top: 1px solid var(--ink);
  }
  .reg {
    display: grid;
    grid-template-columns: 150px minmax(0, 1fr);
    gap: 4px 16px;
    align-items: baseline;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .reg dt {
    font: var(--type-label);
    color: var(--muted);
  }
  .reg dd {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.45;
  }
  .plate img {
    display: block;
    width: 100%;
    height: auto;
  }
  .plate figcaption {
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: left;
  }
  .plate-n {
    font: var(--type-label);
    color: var(--muted);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 28px;
  }
  .layout {
    display: flex;
    align-items: flex-start;
    gap: 64px;
    margin-top: 8px;
    padding-top: 40px;
    border-top: 1px solid var(--line);
  }
  .body {
    flex: 999 1 560px;
    min-width: 0;
    max-width: 720px;
  }
  .reading p {
    margin: 0 0 1.1em;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.62;
    font-variant-numeric: oldstyle-nums proportional-nums;
    color: var(--reading);
    text-wrap: pretty;
  }
  .weird-callout {
    margin: 22px 0 18px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.58;
    color: var(--ink);
  }
  .weird-callout .gz-label {
    display: block;
    margin-bottom: 4px;
  }
  .chapters {
    margin: 48px 0 8px;
  }
  .chapters h2 {
    font: var(--type-title);
    margin: 0 0 18px;
  }
  .chapters ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    border-top: 1px solid var(--ink);
  }
  .chapters a {
    display: flex;
    flex-direction: column;
    padding: 12px 16px 0 0;
    color: var(--ink);
  }
  .chapters a:hover .ch-name {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .ch-span {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    font-variant-numeric: oldstyle-nums;
    color: var(--muted);
  }
  .ch-name {
    margin-top: 6px;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.35;
  }
  .chapter {
    margin-top: 44px;
    scroll-margin-top: 24px;
  }
  .chapter h2 {
    font: var(--type-title);
    margin: 0 0 16px;
    line-height: 1.15;
  }
  .licence-line {
    margin: 32px 0 0;
    padding-top: 16px;
    border-top: 1px solid var(--line);
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.55;
    color: var(--muted);
  }
  .block {
    margin-top: 64px;
    padding-top: 14px;
    border-top: 1px solid var(--ink);
  }
  .block h2 {
    font: var(--type-title);
    margin: 0 0 10px;
    line-height: 1.12;
  }
  .intro {
    font: var(--type-dek);
    margin: 0 0 24px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 18px;
    margin-top: 18px;
  }
  .gallery figure {
    margin: 0;
  }
  .gallery img {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    background: var(--field);
  }
  .gallery figcaption {
    margin-top: 6px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .langs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 28px;
  }
  .lang {
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .lang-title {
    font: var(--type-heading);
    margin: 8px 0 6px;
  }
  .lang-summary {
    margin: 0 0 8px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .contrast {
    margin: 0 0 8px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .relations {
    display: grid;
    gap: 14px;
    margin: 16px 0 0;
  }
  .relations dt {
    font: var(--type-label);
    color: var(--ink);
  }
  .relations dd {
    margin: 4px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.6;
  }
  .side {
    flex: 0 1 340px;
    position: sticky;
    top: 24px;
    display: grid;
    gap: 20px;
  }
  .locator {
    margin: 0;
  }
  .locator figcaption {
    margin-top: 8px;
    text-align: center;
  }
  .appears {
    display: flex;
    flex-direction: column;
    color: var(--ink);
    padding: 14px 0 0;
    border-top: 1px solid var(--line-strong);
  }
  .appears:hover {
    color: var(--ink);
  }
  .appears:hover .appears-title {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .appears-era {
    margin-top: 4px;
    font-size: var(--fs-small);
  }
  .appears-title {
    font: var(--type-heading);
    margin: 8px 0 6px;
    line-height: 1.3;
    transition: color 180ms ease;
  }
  .appears-role {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink-2);
  }
  @media (max-width: 900px) {
    .record {
      padding: 16px 20px 56px;
    }
    .hero {
      grid-template-columns: minmax(0, 1fr);
      gap: 22px;
      padding-top: 12px;
    }
    .reg {
      grid-template-columns: minmax(0, 1fr);
      gap: 2px;
    }
    .layout {
      flex-direction: column;
      gap: 40px;
      margin-top: 36px;
      padding-top: 28px;
    }
    .side {
      position: static;
      width: 100%;
    }
    .locator {
      max-width: 280px;
      margin: 0 auto;
    }
    .reading p {
      font-size: var(--fs-text);
    font-weight: 400;
    }
    .chapter h2,
    .block h2 {
      font: var(--type-title);
    }
  }
</style>
