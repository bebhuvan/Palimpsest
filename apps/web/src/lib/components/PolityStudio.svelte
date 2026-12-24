<script lang="ts">
import { formatCompactPop } from "#lib/dossier-view.ts";
import { onBroken } from "#lib/image-fallback.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import {
  type Coords,
  type EntitySummary,
  formatYear,
  formatYearSpan,
  type GroundDrillResponse,
  type HistoricalConflict,
  type MapLens,
  type OriginTrailSummary,
  type PolityBrief,
  REGION_LABELS,
  type Year,
} from "@palimpsest/schema";
import CitySpark from "./CitySpark.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import GroundDrillPanel from "./GroundDrillPanel.svelte";
import Icon from "./Icon.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import RealmAlmanac from "./RealmAlmanac.svelte";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  brief: PolityBrief | null;
  loading: boolean;
  year: Year;
  activeLens?: MapLens | undefined;
  ground: GroundDrillResponse | null;
  groundLoading: boolean;
  trails?: readonly OriginTrailSummary[] | undefined;
  conflicts?: readonly HistoricalConflict[] | undefined;
  entities?: readonly EntitySummary[] | undefined;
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
  conflicts = [],
  entities = [],
  onClose,
  onSelectPolity,
  onSelectDossier,
  onPeekEntity,
  onJumpYear,
  onDrillCoords,
  onFlyTo,
  onSelectTrail,
}: Props = $props();

type Tab = "overview" | "rulers" | "places" | "culture" | "archives" | "ground";
let tab = $state<Tab>("overview");
let plateBroken = $state(false);

$effect(() => {
  brief?.slug;
  tab = "overview";
  plateBroken = false;
});

const tabs = $derived.by((): Array<[Tab, string]> => {
  const list: Array<[Tab, string]> = [["overview", "Overview"]];
  if (brief && brief.rulers.length > 0) list.push(["rulers", "Rulers"]);
  if (brief && (brief.cities.length > 0 || brief.languages.length > 0)) {
    list.push(["places", "Places"]);
  }
  if (brief) list.push(["culture", "Culture"]);
  if (brief && (brief.archives.length > 0 || brief.relatedDossiers.length > 0)) {
    list.push(["archives", "Stories"]);
  }
  if (ground !== null || groundLoading) list.push(["ground", "Ground"]);
  return list;
});

const outsideSpan = $derived(brief !== null && (year < brief.from || year > brief.to));
const scrubbedActive = $derived(outsideSpan ? ground?.activeStrata[0] : undefined);
</script>

{#if brief === null}
  <article class="gz-studio" aria-label="Loading polity brief">
    <div class="gz-head-actions">
      <button type="button" class="gz-medal" aria-label="Close polity brief" title="Close" onclick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
    <header class="gz-head">
      <p class="gz-kicker-row"><span class="gz-kicker-kind">Realm</span></p>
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
      <a href={polityHref(brief.slug)} class="gz-medal" aria-label="Open full realm broadsheet" title="Open the full page">
        <Icon name="expand" size={16} />
      </a>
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
          <img class="gz-pic"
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
        <span class="gz-kicker-kind">Realm</span>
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
              class="text-link"
              onclick={() => onSelectPolity(nextSlug, year)}
            >
              Switch to {scrubbedActive.name} →
            </button>
          {:else}
            <button
              type="button"
              class="text-link"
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
        <RealmAlmanac
          {brief}
          {conflicts}
          {entities}
          focalYear={year}
          {activeLens}
          mode="polity-tab"
          compact={true}
          {onPeekEntity}
          {onSelectPolity}
          {onSelectDossier}
          {onJumpYear}
        />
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
                  <button type="button" class="text-link" onclick={() => onPeekEntity(eSlug)}>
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
                      Peak {formatCompactPop(city.peakPopulation)} in {formatYear(city.peakYear)}
                    </p>
                    {#if city.samples.length > 2}
                      <CitySpark {city} />
                    {/if}
                  </div>
                  <div class="detail-act">
                    {#if city.dossierSlug}
                      {@const dSlug = city.dossierSlug}
                      <button type="button" class="text-link" onclick={() => onSelectDossier(dSlug, city.peakYear)}>
                        Open dossier →
                      </button>
                    {/if}
                    {#if city.entitySlug}
                      {@const eSlug = city.entitySlug}
                      <button type="button" class="text-link" onclick={() => onPeekEntity(eSlug)}>
                        Open record →
                      </button>
                    {/if}
                    <button type="button" class="text-link" onclick={() => onFlyTo(city.coords, 5.2)}>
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
                    <button type="button" class="text-link" onclick={() => onFlyTo(lang.coords, 4.8)}>
                      Locate →
                    </button>
                  </div>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      {:else if tab === "culture"}
        <p class="tab-intro">Primary books, treatises, poetry, and epistles from {REGION_LABELS[brief.region]} overlapping {brief.name}.</p>
        {#if brief.fromTheSource && brief.fromTheSource.length > 0}
          <FromTheSourceShelf
            notes={brief.fromTheSource}
            focalYear={brief.peakYear}
            sources={brief.sources}
            sourcesHref={`${polityHref(brief.slug)}#polity-sources`}
            compact
          />
        {/if}
        <LiteratureShelf
          politySlug={brief.slug}
          region={brief.region}
          from={brief.from}
          to={brief.to}
          quotes={brief.furtherReadingQuotes}
          limit={8}
        />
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
                      class="text-link"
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
                        class="text-link"
                        onclick={() => onSelectDossier(dSlug, item.year)}
                      >
                        Open dossier →
                      </button>
                    {:else if item.entitySlug}
                      {@const eSlug = item.entitySlug}
                      <button type="button" class="text-link" onclick={() => onPeekEntity(eSlug)}>
                        Open record →
                      </button>
                    {:else}
                      <button type="button" class="text-link" onclick={() => onFlyTo(item.coords, 4.8)}>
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
    font-size: var(--fs-text);
    color: var(--muted);
  }
  .headline {
    margin: 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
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
    font-size: var(--fs-small);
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
  .tab-intro {
    margin: 0 0 18px;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-small);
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
    font-size: var(--fs-text);
    font-weight: 500;
  }
  .detail-main .gz-aside {
    margin-left: 8px;
  }
  .detail-sub {
    margin: 3px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .detail-act {
    flex-shrink: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 4px 12px;
    font-family: var(--sans);
    font-size: var(--fs-data);
  }
</style>
