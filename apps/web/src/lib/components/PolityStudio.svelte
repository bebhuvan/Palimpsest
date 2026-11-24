<script lang="ts">
import { onBroken } from "#lib/image-fallback.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import { orderDeepLenses } from "#lib/lens-focus.ts";
import {
  type Coords,
  formatYear,
  formatYearSpan,
  type GroundDrillResponse,
  type MapLens,
  type OriginTrailSummary,
  type PolityBrief,
  REGION_LABELS,
  type Year,
} from "@atlas/schema";
import GroundDrillPanel from "./GroundDrillPanel.svelte";
import Icon from "./Icon.svelte";
import ModelNote from "./ModelNote.svelte";
import ProvenanceSeal from "./ProvenanceSeal.svelte";
import RabbitHoleStrip from "./RabbitHoleStrip.svelte";

interface Props {
  brief: PolityBrief | null;
  loading: boolean;
  year: Year;
  activeLens?: MapLens | undefined;
  ground: GroundDrillResponse | null;
  groundLoading: boolean;
  trails?: readonly OriginTrailSummary[] | undefined;
  onClose: () => void;
  onSelectPolity: (slugOrName: string, year?: Year) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onPeekEntity: (slug: string) => void;
  onJumpYear: (year: Year) => void;
  onDrillCoords: (coords: Coords) => void;
  onFlyTo: (coords: Coords, zoom?: number) => void;
  onSelectTrail?: ((slug: string) => void) | undefined;
}

const {
  brief,
  loading,
  year,
  activeLens = "peoples",
  ground,
  groundLoading,
  trails = [],
  onClose,
  onSelectPolity,
  onSelectDossier,
  onPeekEntity,
  onJumpYear,
  onDrillCoords,
  onFlyTo,
  onSelectTrail,
}: Props = $props();

type Tab = "overview" | "rulers" | "places" | "archives" | "ground";
let tab = $state<Tab>("overview");
let plateBroken = $state(false);

$effect(() => {
  brief?.slug;
  tab = "overview";
  plateBroken = false;
});

const depthLabel = $derived.by(() => {
  if (!brief) return "Atlas record";
  if (brief.depth === "dossier") return "Atlas dossier";
  if (brief.depth === "synthesized") return "Polity brief";
  return "Atlas record";
});

const tabs = $derived.by((): Array<[Tab, string]> => {
  const list: Array<[Tab, string]> = [["overview", "Overview"]];
  if (brief && brief.rulers.length > 0) list.push(["rulers", "Rulers & people"]);
  if (brief && (brief.cities.length > 0 || brief.languages.length > 0)) {
    list.push(["places", "Cities & tongues"]);
  }
  if (brief && (brief.archives.length > 0 || brief.relatedDossiers.length > 0)) {
    list.push(["archives", "Archives & stories"]);
  }
  if (ground !== null || groundLoading) list.push(["ground", "This ground"]);
  return list;
});

const sourceIndexMap = $derived.by(() => {
  const map = new Map<string, number>();
  if (!brief) return map;
  for (const [i, s] of brief.sources.entries()) map.set(s.id, i + 1);
  return map;
});

const outsideSpan = $derived(brief !== null && (year < brief.from || year > brief.to));
const scrubbedActive = $derived(outsideSpan ? ground?.activeStrata[0] : undefined);

const LENS_DOMAIN_LABELS: Record<"society" | "exchange" | "material" | "mind", string> = {
  society: "Society & coercion",
  exchange: "Trade & fiscal",
  material: "Material & archaeology",
  mind: "Thought & mind",
};

const orderedDeepLenses = $derived(orderDeepLenses(brief?.deepLenses, activeLens));

const successionGroups = $derived.by(() => {
  if (!brief) return [];
  return [
    { label: "Predecessors", items: brief.predecessors, jumpIdx: 1 as const },
    { label: "Successors", items: brief.successors, jumpIdx: 0 as const },
  ].filter((g) => g.items.length > 0);
});

function formatPop(pop: number): string {
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(2)}M`;
  if (pop >= 1_000) return `${Math.round(pop / 1_000).toLocaleString("en-US")}k`;
  return pop.toLocaleString("en-US");
}
</script>

{#if brief === null}
  <article class="gz-studio" aria-label="Loading polity brief">
    <div class="gz-head-actions">
      <button type="button" class="gz-medal" aria-label="Close polity brief" title="Close" onclick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
    <header class="gz-head">
      <p class="gz-kicker-row"><span class="gz-kicker-kind">Atlas record</span></p>
      <h1>{loading ? "Opening polity brief…" : "No brief recorded"}</h1>
      <p class="headline">
        {loading
          ? "Gathering territorial spine, rulers, urban centers, and primary citations."
          : "Select any ground coordinate or sovereign border on the globe."}
      </p>
    </header>
  </article>
{:else}
  <article
    class="gz-studio"
    aria-label={brief.name}
    style:--deep={REGION_TONE[brief.region].deep}
  >
    <div class="gz-head-actions">
      <button
        type="button"
        class="gz-medal"
        aria-label="Centre globe on polity"
        title="Centre on globe"
        onclick={() => onFlyTo(brief.coords, 4.2)}
      >
        <Icon name="globe" size={16} />
      </button>
      <button type="button" class="gz-medal" aria-label="Close polity brief" title="Close" onclick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>

    <header class="gz-head" class:with-plate={Boolean(brief.media) && !plateBroken}>
      {#if brief.media && !plateBroken}
        <figure class="gz-plate">
          <img
            decoding="async"
            src={brief.media.url}
            alt={brief.media.alt}
            use:onBroken={() => (plateBroken = true)}
          />
          {#if brief.media.credit}
            <figcaption>{brief.media.credit}</figcaption>
          {/if}
        </figure>
      {/if}
      <p class="gz-kicker-row">
        <span class="gz-kicker-kind">{depthLabel}</span>
        <span class="gz-kicker-era">{REGION_LABELS[brief.region]}, {formatYearSpan(brief.from, brief.to)}</span>
      </p>
      <h1>{brief.name}</h1>
      {#if brief.nativeLabel}
        <p class="native-name">{brief.nativeLabel}</p>
      {/if}
      <p class="headline">{brief.headline}</p>

      {#if brief.dossierSlug}
        {@const dSlug = brief.dossierSlug}
        <div class="primary-door">
          <button
            type="button"
            class="gz-action primary"
            onclick={() => onSelectDossier(dSlug, brief.peakYear)}
          >
            <span class="gz-medal"><Icon name="arrow" size={18} /></span>
            Open the full dossier
          </button>
        </div>
      {/if}

      {#if outsideSpan}
        <div class="time-notice" role="status">
          <span>Viewing {formatYear(year)} — outside {brief.name}’s span ({formatYearSpan(brief.from, brief.to)}).</span>
          {#if scrubbedActive?.slug && scrubbedActive.slug !== brief.slug}
            {@const nextSlug = scrubbedActive.slug}
            <button
              type="button"
              class="text-link inline-action"
              onclick={() => onSelectPolity(nextSlug, year)}
            >
              Switch to {scrubbedActive.name} →
            </button>
          {:else}
            <button
              type="button"
              class="text-link inline-action"
              onclick={() => onJumpYear(brief.peakYear)}
            >
              Return to {formatYear(brief.peakYear)}
            </button>
          {/if}
        </div>
      {/if}
    </header>

    <nav class="gz-tabs" aria-label="Polity sections">
      {#each tabs as [id, label] (id)}
        <button
          type="button"
          class="gz-tab"
          aria-pressed={tab === id}
          onclick={() => (tab = id)}
        >
          {label}
        </button>
      {/each}
    </nav>

    <div class="gz-studio-body">
      {#if tab === "overview"}
        <div class="provenance">
          <ProvenanceSeal
            drafted={Boolean(brief.synthesisMeta)}
            sources={brief.sources.length}
            href="#polity-sources"
            model={brief.synthesisMeta?.model}
            promptVersion={brief.synthesisMeta?.promptVersion}
            secondary={brief.deepLensesMeta
              ? {
                  label: "deep lenses",
                  model: brief.deepLensesMeta.model,
                  promptVersion: brief.deepLensesMeta.promptVersion,
                }
              : undefined}
          />
        </div>

        {#each brief.overview as para, idx (`ov-${idx}`)}
          <p class={idx === 0 ? "reading" : "reading-next"}>{para}</p>
        {/each}

        {#if brief.closerLook}
          <aside class="connected-world">
            <h2 class="gz-label">Closer look</h2>
            <p>{brief.closerLook}</p>
          </aside>
        {/if}

        {#if brief.connectedWorld}
          <aside class="connected-world">
            <h2 class="gz-label">Connected world</h2>
            <p>{brief.connectedWorld}</p>
          </aside>
        {/if}

        {#snippet citeRefs(cids: readonly string[])}
          <span class="cites tabular">
            {#each cids as cid (cid)}
              {@const num = sourceIndexMap.get(cid)}
              {#if num}
                <a href="#polity-sources" class="cite-ref">[{num}]</a>
              {/if}
            {/each}
          </span>
        {/snippet}

        {#if orderedDeepLenses.length > 0}
          <section class="sec" aria-label="Deep lenses">
            <h2 class="gz-label">Deep lenses</h2>
            {#if brief.deepLensesMeta}
              <ModelNote
                model={brief.deepLensesMeta.model}
                promptVersion={brief.deepLensesMeta.promptVersion}
              />
            {/if}
            <div class="lens-grid">
              {#each orderedDeepLenses as lens, idx (`lens-${lens.domain}`)}
                <article class="lens-card" class:lens-top={idx === 0}>
                  <div class="lens-head">
                    <span class="sub-kicker">{LENS_DOMAIN_LABELS[lens.domain]}</span>
                    {@render citeRefs(lens.citations)}
                  </div>
                  <h3 class="lens-title">{lens.title}</h3>
                  <p class="lens-summary">{lens.summary}</p>
                  {#if lens.detail}
                    <p class="lens-detail">{lens.detail}</p>
                  {/if}
                </article>
              {/each}
            </div>
          </section>
        {/if}

        {#if brief.turningPoints.length > 0}
          <section class="sec" aria-label="Turning points">
            <h2 class="gz-label">Turning points</h2>
            <ol class="turn-list">
              {#each brief.turningPoints as tp, idx (`tp-${idx}`)}
                {@const tpYear = tp.year}
                <li class="turn-row">
                  <div class="turn-head">
                    {#if tpYear !== undefined}
                      <button
                        type="button"
                        class="turn-date tabular"
                        onclick={() => onJumpYear(tpYear)}
                        title={`Scrub globe to ${tp.dateLabel}`}
                      >
                        {tp.dateLabel}
                      </button>
                    {:else}
                      <span class="turn-date-static tabular">{tp.dateLabel}</span>
                    {/if}
                    <strong class="turn-title">{tp.title}</strong>
                    {@render citeRefs(tp.citations)}
                  </div>
                  <p class="turn-detail">{tp.detail}</p>
                </li>
              {/each}
            </ol>
          </section>
        {/if}

        {#if brief.facts.length > 0}
          <section class="sec" aria-label="State ledger">
            <h2 class="gz-label">State ledger</h2>
            <dl class="ledger">
              {#each brief.facts as fact (`fact-${fact.label}`)}
                <div class="ledger-row">
                  <dt>{fact.label}</dt>
                  <dd class="tabular">{fact.value}</dd>
                </div>
              {/each}
            </dl>
          </section>
        {/if}

        {#if successionGroups.length > 0}
          <section class="sec" aria-label="Succession">
            <h2 class="gz-label">Lineage & succession</h2>
            <div class="succession-grid">
              {#each successionGroups as grp (grp.label)}
                <div>
                  <span class="sub-kicker">{grp.label}</span>
                  <ul class="link-list">
                    {#each grp.items as ref (`${grp.label}-${ref.name}`)}
                      <li>
                        {#if ref.slug}
                          {@const slug = ref.slug}
                          <button
                            type="button"
                            class="text-link inline-action"
                            onclick={() => onSelectPolity(slug, ref.yearSpan?.[grp.jumpIdx])}
                          >
                            {ref.name}
                          </button>
                        {:else}
                          <span>{ref.name}</span>
                        {/if}
                        {#if ref.yearSpan}
                          <span class="gz-aside tabular">{formatYearSpan(ref.yearSpan[0], ref.yearSpan[1])}</span>
                        {/if}
                      </li>
                    {/each}
                  </ul>
                </div>
              {/each}
            </div>
          </section>
        {/if}

        {#if brief.graphLinks && brief.graphLinks.length > 0}
          <section class="sec" aria-label="Cross-polity connections">
            <h2 class="gz-label">Cross-polity connections</h2>
            {#if brief.graphLinksMeta}
              <ModelNote
                model={brief.graphLinksMeta.model}
                promptVersion={brief.graphLinksMeta.promptVersion}
              />
            {/if}
            <ul class="turn-list">
              {#each brief.graphLinks as edge (`edge-${edge.targetSlug}`)}
                {@const targetSlug = edge.targetSlug}
                <li class="turn-row">
                  <div class="turn-head">
                    <span class="sub-kicker">{edge.relation}</span>
                    <button
                      type="button"
                      class="text-link inline-action turn-title"
                      onclick={() => onSelectPolity(targetSlug)}
                    >
                      {edge.targetName} →
                    </button>
                    <span class="gz-aside tabular">{edge.yearLabel}</span>
                    {@render citeRefs(edge.citations)}
                  </div>
                  <p class="turn-detail">{edge.summary}</p>
                </li>
              {/each}
            </ul>
          </section>
        {/if}

        <RabbitHoleStrip
          wikiLinks={brief.wikiLinks}
          backlinks={brief.backlinks}
          onSelectDossier={(slug) => onSelectDossier(slug)}
          onSelectPolity={(slug) => onSelectPolity(slug)}
          {onPeekEntity}
        />

        <section id="polity-sources" class="sec sources-sec" aria-label="Cited sources">
          <h2 class="gz-label">Sources & provenance</h2>
          <ol class="sources-list">
            {#each brief.sources as src, idx (src.id)}
              <li>
                <span class="src-num tabular">{idx + 1}.</span>
                <div class="src-meta">
                  <a href={src.url} target="_blank" rel="noreferrer" class="text-link">{src.title}</a>
                  <span class="gz-meta">{src.source} · {src.license}</span>
                </div>
              </li>
            {/each}
          </ol>
        </section>
      {:else if tab === "rulers"}
        <p class="tab-intro">Recorded sovereigns, officeholders, and key figures pinned to this polity.</p>
        <ul class="detail-list">
          {#each brief.rulers as r (`ruler-${r.name}-${r.qid ?? ""}`)}
            <li class="detail-row">
              <div class="detail-main">
                <strong>{r.name}</strong>
                {#if r.dateLabel}
                  <span class="gz-aside tabular">{r.dateLabel}</span>
                {/if}
                {#if r.role}
                  <p class="detail-sub">{r.role}</p>
                {/if}
              </div>
              <div class="detail-act">
                {#if r.entitySlug}
                  {@const eSlug = r.entitySlug}
                  <button type="button" class="text-link inline-action" onclick={() => onPeekEntity(eSlug)}>
                    Open record →
                  </button>
                {:else if r.qid}
                  <a href={`https://www.wikidata.org/wiki/${r.qid}`} target="_blank" rel="noreferrer" class="gz-meta">
                    {r.qid} ↗
                  </a>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      {:else if tab === "places"}
        {#if brief.cities.length > 0}
          <section class="sec" aria-label="Urban centers">
            <h2 class="gz-label">Mapped cities & trade towns</h2>
            <ul class="detail-list">
              {#each brief.cities as city (`city-${city.name}-${city.country}`)}
                <li class="detail-row">
                  <div class="detail-main">
                    <strong>{city.name}</strong>
                    <span class="gz-aside">{city.country}</span>
                    <p class="detail-sub tabular">
                      {#if city.populationAtYear !== undefined}
                        Est. pop. around peak: {formatPop(city.populationAtYear)} ·
                      {/if}
                      Peak {formatPop(city.peakPopulation)} in {formatYear(city.peakYear)}
                    </p>
                  </div>
                  <div class="detail-act">
                    <button type="button" class="text-link inline-action" onclick={() => onFlyTo(city.coords, 5.2)}>
                      Centre globe →
                    </button>
                  </div>
                </li>
              {/each}
            </ul>
          </section>
        {/if}

        {#if brief.languages.length > 0}
          <section class="sec" aria-label="Languages">
            <h2 class="gz-label">Languages across the footprint</h2>
            <ul class="detail-list">
              {#each brief.languages as lang (lang.id)}
                <li class="detail-row">
                  <div class="detail-main">
                    <strong>{lang.name}</strong>
                    <span class="gz-aside">{lang.family}</span>
                    <p class="detail-sub">
                      {lang.isFamilyHomeland ? "Family homeland" : "Glottolog 5.3 horizon"} · {lang.macroarea}
                    </p>
                  </div>
                  <div class="detail-act">
                    <button type="button" class="text-link inline-action" onclick={() => onFlyTo(lang.coords, 4.8)}>
                      Locate →
                    </button>
                  </div>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      {:else if tab === "archives"}
        {#if brief.relatedDossiers.length > 0}
          <section class="sec" aria-label="Related dossiers">
            <h2 class="gz-label">Deep dossiers across this ground</h2>
            <ul class="detail-list">
              {#each brief.relatedDossiers as dos (dos.slug)}
                <li class="detail-row">
                  <div class="detail-main">
                    <strong>{dos.title}</strong>
                    <span class="gz-aside tabular">{REGION_LABELS[dos.region]}, {formatYear(dos.focalYear)}</span>
                    <p class="detail-sub">{dos.subtitle}</p>
                  </div>
                  <div class="detail-act">
                    <button
                      type="button"
                      class="text-link inline-action"
                      onclick={() => onSelectDossier(dos.slug, dos.focalYear)}
                    >
                      Open dossier →
                    </button>
                  </div>
                </li>
              {/each}
            </ul>
          </section>
        {/if}

        {#if brief.archives.length > 0}
          <section class="sec" aria-label="Primary archive holdings">
            <h2 class="gz-label">Primary archives & objects</h2>
            <ul class="detail-list">
              {#each brief.archives as item (item.id)}
                <li class="detail-row">
                  <div class="detail-main">
                    <strong>{item.title}</strong>
                    <span class="gz-aside tabular">{formatYear(item.year)}</span>
                    <p class="detail-sub">{item.subtitle}</p>
                  </div>
                  <div class="detail-act">
                    {#if item.dossierSlug}
                      {@const dSlug = item.dossierSlug}
                      <button
                        type="button"
                        class="text-link inline-action"
                        onclick={() => onSelectDossier(dSlug, item.year)}
                      >
                        Open dossier →
                      </button>
                    {:else if item.entitySlug}
                      {@const eSlug = item.entitySlug}
                      <button type="button" class="text-link inline-action" onclick={() => onPeekEntity(eSlug)}>
                        Open record →
                      </button>
                    {:else}
                      <button type="button" class="text-link inline-action" onclick={() => onFlyTo(item.coords, 4.8)}>
                        Locate →
                      </button>
                    {/if}
                  </div>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      {:else if tab === "ground"}
        <GroundDrillPanel
          {ground}
          loading={groundLoading}
          {year}
          {trails}
          embedded={true}
          {onClose}
          onSelectYear={onJumpYear}
          {onDrillCoords}
          {onFlyTo}
          {onSelectDossier}
          {onPeekEntity}
          onSelectPolity={(slug, peak) => onSelectPolity(slug, peak)}
          {onSelectTrail}
        />
      {/if}
    </div>
  </article>
{/if}

<style>
  .native-name {
    margin: 0 0 10px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    color: var(--muted);
  }
  .headline {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    line-height: 1.45;
    color: var(--ink-2);
  }
  .primary-door {
    margin-top: 18px;
  }
  .time-notice {
    margin-top: 18px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px 12px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14.5px;
    color: var(--ink-2);
  }
  .provenance {
    margin: 0 0 24px;
  }
  .reading,
  .reading-next {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-size: 17px;
    line-height: 1.68;
    color: var(--reading);
    font-variant-numeric: oldstyle-nums proportional-nums;
  }
  .reading::first-letter {
    float: left;
    margin: 0.07em 0.1em 0 0;
    font-size: 4.1em;
    line-height: 0.78;
    font-weight: 400;
    color: var(--rubric);
  }
  .connected-world {
    margin: 26px 0 0;
    padding: 16px 0 0;
    border-top: 1px solid var(--line);
  }
  .connected-world p {
    margin: 8px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 16px;
    line-height: 1.55;
    color: var(--ink-2);
  }
  .sec {
    margin: 28px 0 0;
    padding-top: 16px;
    border-top: 1px solid var(--ink);
  }
  .sec h2 {
    margin: 0 0 14px;
  }
  .turn-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .turn-row {
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .turn-row:last-child {
    border-bottom: none;
  }
  .turn-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .turn-date,
  .turn-date-static {
    font-family: var(--sans);
    font-size: 12px;
    font-weight: 600;
    color: var(--rubric);
  }
  .turn-date {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }
  .turn-title {
    font-family: var(--serif);
    font-size: 16.5px;
    font-weight: 500;
    color: var(--ink);
  }
  .turn-detail {
    margin: 5px 0 0;
    font-family: var(--serif);
    font-size: 15px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .lens-grid {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .lens-card {
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .lens-card.lens-top {
    padding-left: 14px;
    border-left: 2px solid var(--deep);
  }
  .lens-card:last-child {
    border-bottom: none;
  }
  .lens-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .lens-head .sub-kicker {
    margin-bottom: 4px;
  }
  .lens-title {
    margin: 0 0 6px;
    font-family: var(--serif);
    font-size: 16.5px;
    font-weight: 500;
    color: var(--ink);
  }
  .lens-summary {
    margin: 0;
    font-family: var(--serif);
    font-size: 15.5px;
    line-height: 1.56;
    color: var(--ink);
  }
  .lens-detail {
    margin: 7px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 14.5px;
    line-height: 1.48;
    color: var(--ink-2);
  }
  .cites {
    font-size: 12px;
    color: var(--muted);
  }
  .cite-ref {
    color: var(--rubric);
    text-decoration: none;
    margin-left: 2px;
  }
  .ledger {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 24px;
  }
  .ledger-row {
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .ledger-row dt {
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .ledger-row dd {
    margin: 3px 0 0;
    font-family: var(--serif);
    font-size: 15.5px;
    color: var(--ink);
  }
  .succession-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px 24px;
  }
  .sub-kicker {
    display: block;
    margin-bottom: 6px;
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .link-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .link-list li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
    font-family: var(--serif);
    font-size: 15.5px;
  }
  .inline-action {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    font: inherit;
    color: var(--ink);
    text-align: left;
  }
  .inline-action:hover {
    color: var(--rubric);
  }
  .tab-intro {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-style: italic;
    font-size: 15.5px;
    color: var(--ink-2);
  }
  .detail-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .detail-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .detail-row:last-child {
    border-bottom: none;
  }
  .detail-main {
    min-width: 0;
  }
  .detail-main strong {
    font-family: var(--serif);
    font-size: 16.5px;
    font-weight: 500;
  }
  .detail-main .gz-aside {
    margin-left: 8px;
  }
  .detail-sub {
    margin: 3px 0 0;
    font-family: var(--serif);
    font-size: 14.5px;
    color: var(--ink-2);
  }
  .detail-act {
    flex-shrink: 0;
    font-family: var(--sans);
    font-size: 13px;
  }
  .sources-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .sources-list li {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .src-num {
    font-size: 12.5px;
    color: var(--muted);
    flex-shrink: 0;
  }
  .src-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
</style>
