<script lang="ts">
import { dataUrl } from "#lib/api.ts";
import { onBroken } from "#lib/image-fallback.ts";

/** A modal dialog takes focus when it opens, so screen readers announce it. */
function focusOnOpen(node: HTMLElement) {
  node.focus();
}
import EntityQuote from "./EntityQuote.svelte";
import ModelNote from "./ModelNote.svelte";
import RelationName from "./RelationName.svelte";
import {
  type Coords,
  type EntityRecord,
  EntityRecordSchema,
  type EntitySummary,
  NEAREST_STORY_ROLE,
  REGION_LABELS,
  type Year,
} from "@palimpsest/schema";
import { untrack } from "svelte";

interface Props {
  slug: string;
  initialSummary?: EntitySummary | undefined;
  standalone?: boolean;
  onClose: () => void;
  onSelectEntity: (slug: string) => void;
  onSelectDossier?: ((slug: string, year?: Year) => void) | undefined;
  onFlyTo?: ((coords: Coords, zoom?: number) => void) | undefined;
}

interface TrailEntry {
  slug: string;
  label: string;
}

const {
  slug,
  initialSummary,
  standalone = false,
  onClose,
  onSelectEntity,
  onSelectDossier,
  onFlyTo,
}: Props = $props();

const entityCache = new Map<string, EntityRecord>();
let record = $state<EntityRecord | null>(null);
let loading = $state(false);
let history = $state<TrailEntry[]>([]);
let failedThumbs = $state<Record<string, boolean>>({});
let loadSeq = 0;

function recordBreadcrumb(targetSlug: string, label: string) {
  const existingIdx = history.findIndex((h) => h.slug === targetSlug);
  if (existingIdx >= 0) {
    history = history.slice(0, existingIdx + 1).map((item, idx) =>
      idx === existingIdx && label !== targetSlug ? { ...item, label } : item,
    );
    return;
  }
  history = [...history, { slug: targetSlug, label }];
}

function updateBreadcrumbLabel(targetSlug: string, name: string) {
  history = history.map((item) => (item.slug === targetSlug ? { ...item, label: name } : item));
}

$effect(() => {
  const targetSlug = slug;
  const seq = ++loadSeq;
  const cached = entityCache.get(targetSlug);
  if (cached) {
    record = cached;
    loading = false;
    untrack(() => recordBreadcrumb(targetSlug, cached.name));
    return;
  }
  untrack(() => recordBreadcrumb(targetSlug, initialSummary?.name ?? targetSlug));
  record = null;
  loading = true;
  void fetch(dataUrl(`/api/v1/entities/${targetSlug}.json`))
    .then(async (res) => {
      if (!res.ok) return null;
      return EntityRecordSchema.parse(await res.json());
    })
    .then((parsed) => {
      if (seq !== loadSeq) return;
      if (parsed) {
        entityCache.set(targetSlug, parsed);
        record = parsed;
        updateBreadcrumbLabel(targetSlug, parsed.name);
      }
      loading = false;
    })
    .catch(() => {
      if (seq === loadSeq) loading = false;
    });
});

function handleKeydown(ev: KeyboardEvent) {
  if (ev.key === "Escape") onClose();
}

function goBack() {
  if (history.length < 2) return;
  const prev = history[history.length - 2];
  if (!prev) return;
  history = history.slice(0, -1);
  onSelectEntity(prev.slug);
}

function jumpHistory(idx: number) {
  const target = history[idx];
  if (!target || idx === history.length - 1) return;
  history = history.slice(0, idx + 1);
  onSelectEntity(target.slug);
}

function handleChainLink(ev: MouseEvent, nextSlug: string) {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
  ev.preventDefault();
  onSelectEntity(nextSlug);
}

function handleDossierNav(ev: MouseEvent, dossierSlug: string, focalYear: Year) {
  if (standalone || !onSelectDossier || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
    return;
  }
  ev.preventDefault();
  onClose();
  onSelectDossier(dossierSlug, focalYear);
}

const activeTitle = $derived(record?.name ?? initialSummary?.name ?? slug);
const activeKind = $derived(record?.kind ?? initialSummary?.kind ?? "person");
const activeRegion = $derived(record?.region ?? initialSummary?.region);
const activeDate = $derived(record?.dateLabel ?? initialSummary?.dateLabel ?? "");
const activeSub = $derived(record?.subtitle ?? initialSummary?.subtitle ?? "");
const activeCoords = $derived(record?.coords ?? initialSummary?.coords);
const activeFocalYear = $derived(record?.focalYear ?? initialSummary?.focalYear ?? 1543);
const primaryDossier = $derived(
  record?.dossierLinks[0] ?? {
    slug: initialSummary?.primaryDossierSlug ?? "year-1543",
    title: "Explore linked dossier",
    eraLabel: activeDate,
    roleInStory: "",
  },
);

/** Some people have only the nearest story in time, which is not theirs to offer. */
const ownStory = $derived(record && primaryDossier.roleInStory !== NEAREST_STORY_ROLE);

const topRelations = $derived.by(() => {
  const groups = record?.relations ?? [];
  const flat: {
    key: string;
    groupLabel: string;
    name: string;
    slug?: string;
    wikipediaUrl?: string;
  }[] = [];
  for (const group of groups.slice(0, 3)) {
    for (const item of group.items.slice(0, 3)) {
      flat.push({
        key: `${group.label}:${item.name}`,
        groupLabel: group.label,
        name: item.name,
        ...(item.slug ? { slug: item.slug } : {}),
        ...(item.wikipediaUrl ? { wikipediaUrl: item.wikipediaUrl } : {}),
      });
      if (flat.length >= 6) return flat;
    }
  }
  return flat;
});


const KIND_LABEL: Record<string, string> = {
  person: "Person",
  event: "Event",
  work: "Work",
  artifact: "Object",
  place: "Place",
  polity: "Realm",
};
const thumb = $derived.by(() => {
  if (record?.media && !failedThumbs[record.media.url]) return { url: record.media.url, alt: record.media.alt };
  const t = initialSummary?.thumbUrl;
  return t && !failedThumbs[t] ? { url: t, alt: activeTitle } : null;
});
const relationGroups = $derived.by(() => {
  const groups = new Map<string, typeof topRelations>();
  for (const item of topRelations) groups.set(item.groupLabel, [...(groups.get(item.groupLabel) ?? []), item]);
  return [...groups.entries()];
});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="peek-layer">
  <button type="button" class="peek-scrim" aria-label="Close" onclick={onClose}></button>

  <div class="peek-card" role="dialog" aria-modal="true" aria-label={activeTitle}>
    <header class="head">
      <p class="meta">{[KIND_LABEL[activeKind] ?? activeKind, activeRegion ? REGION_LABELS[activeRegion] : "", activeDate].filter(Boolean).join(", ")}</p>
      <button type="button" class="word" onclick={onClose} use:focusOnOpen>Close</button>
    </header>

    {#if history.length > 1}
      <nav class="trail" aria-label="Records you opened">
        <button type="button" class="link" onclick={goBack}>Back</button>
        {#each history as entry, idx (entry.slug)}
          {#if idx > 0}<span class="sep" aria-hidden="true">/</span>{/if}
          {#if idx === history.length - 1}
            <span class="current">{entry.label}</span>
          {:else}
            <button type="button" class="link" onclick={() => jumpHistory(idx)}>{entry.label}</button>
          {/if}
        {/each}
      </nav>
    {/if}

    <div class="body">
      <div class="hero" class:with-thumb={thumb !== null}>
        {#if thumb}
          {@const url = thumb.url}
          <img
            decoding="async"
            src={url}
            alt={thumb.alt}
            class="thumb"
            use:onBroken={() => {
              failedThumbs = { ...failedThumbs, [url]: true };
            }}
          />
        {/if}
        <div>
          <h2>{activeTitle}</h2>
          {#if activeSub}<p class="sub">{activeSub}</p>{/if}
        </div>
      </div>

      <p class="lead">
        {record?.paragraphs[0] ?? initialSummary?.shortBlurb ?? ""}
        {#if loading && !record}<span class="gz-meta">Loading the record…</span>{/if}
      </p>

      {#if record?.weirdFact}
        <p class="weird-fact"><span class="label">Strange but true</span>{record.weirdFact}</p>
      {/if}

      {#if record?.modelMeta}
        <div class="peek-model">
          <ModelNote model={record.modelMeta.model} promptVersion={record.modelMeta.promptVersion} />
        </div>
      {/if}

      {#if record?.primaryQuote}
        <EntityQuote quote={record.primaryQuote} compact />
      {/if}

      {#if record && record.facts.length > 0}
        <dl class="facts">
          {#each record.facts.slice(0, 6) as f (f.label)}
            <div><dt>{f.label}</dt><dd>{f.value}</dd></div>
          {/each}
        </dl>
      {/if}

      {#if relationGroups.length > 0}
        <dl class="relations">
          {#each relationGroups as [label, items] (label)}
            <div>
              <dt>{label}</dt>
              <dd>
                {#each items as item, i (item.key)}<RelationName {item} onOpen={handleChainLink} />{i < items.length - 1 ? ", " : ""}{/each}
              </dd>
            </div>
          {/each}
        </dl>
      {/if}

      {#if record && (record.wikipediaUrl || (record.wikiLinks && record.wikiLinks.length > 0))}
        <section class="wiki-holes">
          <h3>Read elsewhere</h3>
          <div class="links">
            {#if record.wikipediaUrl}
              <a class="word" href={record.wikipediaUrl} target="_blank" rel="noopener noreferrer">
                Wikipedia
              </a>
            {/if}
            {#each (record.wikiLinks ?? []).slice(0, 3) as link (link.url)}
              <a class="word" href={link.url} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            {/each}
          </div>
        </section>
      {/if}

      {#if record && record.relatedEntities.length > 0}
        <section class="related">
          <h3>Connected</h3>
          <ul>
            {#each record.relatedEntities.slice(0, 6) as rel (rel.slug)}
              <li>
                <a href={`/entity/${rel.slug}`} onclick={(ev) => handleChainLink(ev, rel.slug)}>
                  <span class="rel-name">{rel.name}</span>
                  <span class="rel-kind">{KIND_LABEL[rel.kind] ?? rel.kind}</span>
                </a>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>

    <footer class="foot">
      {#if ownStory}
        <a
          href={`/dossier/${primaryDossier.slug}`}
          class="word main"
          onclick={(ev) => handleDossierNav(ev, primaryDossier.slug, activeFocalYear)}
        >
          Read its story
        </a>
      {/if}
      {#if !standalone && activeCoords && onFlyTo}
        {@const coords = activeCoords}
        <button
          type="button"
          class="word"
          onclick={() => {
            onFlyTo(coords, 4.6);
            onClose();
          }}
        >
          Show on the map
        </button>
      {/if}
      <a href={`/entity/${slug}`} class="word">Everything about it</a>
    </footer>
  </div>
</div>

<style>
  .peek-layer {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
  }
  .peek-scrim {
    position: absolute;
    inset: 0;
    border: 0;
    background: color-mix(in srgb, var(--ink) 18%, transparent);
  }
  .peek-card {
    position: relative;
    width: min(520px, 100%);
    max-height: min(86dvh, 760px);
    display: flex;
    flex-direction: column;
    background: var(--paper);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-pop);
    overflow: hidden;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 24px 28px 0;
  }
  .meta {
    margin: 0;
    font-size: var(--fs-label);
    line-height: 1.4;
    color: var(--muted);
  }
  .word {
    flex: none;
    padding: 0;
    border: 0;
    background: none;
    font: var(--type-word);
    color: var(--ink);
    cursor: pointer;
  }
  .word:hover,
  .word.main,
  .link:hover {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.32em;
  }
  .trail {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
    padding: 6px 28px 0;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .current {
    color: var(--ink);
  }
  .link {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font-size: var(--fs-small);
    font-weight: 500;
  }
  .trail .link {
    font-size: var(--fs-data);
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 16px 28px 28px;
  }
  .hero {
    display: grid;
    gap: 16px;
    align-items: center;
  }
  .hero.with-thumb {
    grid-template-columns: 112px minmax(0, 1fr);
  }
  .thumb {
    width: 112px;
    height: 140px;
    object-fit: cover;
    background: var(--field);
  }
  h2 {
    margin: 0;
    font: var(--type-side);
    text-wrap: balance;
  }
  .sub {
    margin: 4px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    color: var(--reading);
  }
  .lead {
    margin: 16px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.55;
    color: var(--reading);
  }
  .weird-fact {
    margin: 24px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .label {
    display: block;
    margin-bottom: 2px;
    font: var(--type-label);
    color: var(--muted);
  }
  .peek-model {
    margin-top: 10px;
  }
  .peek-model :global(.model-note) {
    margin: 0;
  }
  .wiki-holes,
  .related {
    margin-top: 28px;
  }
  h3 {
    margin: 0 0 8px;
    font: var(--type-heading);
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 22px;
  }
  .facts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px 20px;
    margin: 28px 0 0;
  }
  .facts dt,
  .relations dt {
    font: var(--type-label);
    color: var(--muted);
  }
  .facts dd,
  .relations dd {
    margin: 2px 0 0;
    font-size: var(--fs-small);
    line-height: 1.5;
  }
  .relations {
    display: grid;
    gap: 12px;
    margin: 20px 0 0;
  }
  .related ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .related a {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }
  .related a:hover .rel-name {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }
  .rel-name {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
  }
  .rel-kind {
    flex: none;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 26px;
    padding: 18px 28px 20px;
    border-top: 1px solid var(--line);
  }
  @media (max-width: 860px) {
    .peek-layer {
      align-items: flex-end;
      padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
    }
    .foot {
      padding-bottom: calc(20px + env(safe-area-inset-bottom));
    }
    .peek-card {
      width: 100%;
      max-height: 88dvh;
      border-width: 1px 0 0;
    }
  }
</style>
