<script lang="ts">
import {
  type EntitySummary,
  formatYear,
  formatYearSpan,
  type HistoricalConflict,
  type PolityBrief,
  REGION_LABELS,
  type Year,
} from "@palimpsest/schema";
import { formatCompactPop, observeSectionToc, roman } from "#lib/dossier-view.ts";
import { REGION_TONE } from "#lib/glaze.ts";
import CitySpark from "./CitySpark.svelte";
import FromTheSourceShelf from "./FromTheSourceShelf.svelte";
import LiteratureShelf from "./LiteratureShelf.svelte";
import CoverColophon from "./CoverColophon.svelte";
import MiniGlobe from "./MiniGlobe.svelte";
import Ornament from "./Ornament.svelte";
import RealmAlmanac from "./RealmAlmanac.svelte";
import SourceList from "./SourceList.svelte";
import { polityHref } from "#lib/polity-href.ts";

interface Props {
  brief: PolityBrief;
  conflicts?: readonly HistoricalConflict[] | undefined;
  entities?: readonly EntitySummary[] | undefined;
  onPeekEntity: (slug: string) => void;
  onSelectPolity: (slugOrName: string, year?: Year) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onJumpYear: (year: Year) => void;
}

const {
  brief,
  conflicts = [],
  entities = [],
  onPeekEntity,
  onSelectPolity,
  onSelectDossier,
  onJumpYear,
}: Props = $props();

let copied = $state<"cite" | "share" | null>(null);
let readingId = $state<string | null>(null);

const tone = $derived(REGION_TONE[brief.region]);
const globeHref = $derived(`/?polity=${brief.slug}&year=${brief.peakYear}`);

const globePins = $derived([
  { name: brief.name, coords: brief.coords },
  ...brief.cities.slice(0, 7).map((c) => ({ name: c.name, coords: c.coords })),
]);

const counts = $derived.by(() => {
  const rulerTotal = brief.almanac?.rulerProfiles.length || brief.rulers.length;
  const warTotal = brief.almanac?.warsAndShocks.length || brief.turningPoints.length;
  return [
    [brief.sources.length, brief.sources.length === 1 ? "cited source" : "cited sources"],
    [rulerTotal, rulerTotal === 1 ? "ruler" : "rulers"],
    [warTotal, warTotal === 1 ? "turning point" : "turning points"],
    [brief.cities.length, brief.cities.length === 1 ? "city" : "cities"],
  ].filter(([n]) => (n as number) > 0) as [number, string][];
});

const toc = $derived(
  [
    { id: "overview", label: "Overview & timeline", show: true },
    {
      id: "rulers",
      label: "Rulers & characters",
      show: (brief.almanac?.rulerProfiles.length ?? 0) > 0 || brief.rulers.length > 0,
    },
    {
      id: "wars",
      label: "Wars & turning points",
      show: (brief.almanac?.warsAndShocks.length ?? 0) > 0 || brief.turningPoints.length > 0,
    },
    {
      id: "balance",
      label: "Achievements & reckoning",
      show:
        (brief.almanac?.achievements.length ?? 0) > 0 ||
        (brief.almanac?.disachievements.length ?? 0) > 0,
    },
    {
      id: "cuts",
      label: "Deeper cuts",
      show:
        (brief.almanac?.culturalCuts.length ?? 0) > 0 ||
        (brief.deepLenses?.length ?? 0) > 0,
    },
    {
      id: "truths",
      label: "Strange truths",
      show: (brief.almanac?.strangeTruths.length ?? 0) > 0 || Boolean(brief.closerLook),
    },
    { id: "ledger", label: "State ledger", show: brief.facts.length > 0 },
    {
      id: "lineage",
      label: "Lineage & succession",
      show: brief.predecessors.length > 0 || brief.successors.length > 0,
    },
    {
      id: "connected",
      label: "Connected world",
      show:
        Boolean(brief.connectedWorld) ||
        (brief.graphLinks?.length ?? 0) > 0 ||
        Boolean(brief.noDocumentedLinksReason),
    },
    {
      id: "places",
      label: "Cities & tongues",
      show: brief.cities.length > 0 || brief.languages.length > 0,
    },
    {
      id: "archives",
      label: "Archives & dossiers",
      show: brief.archives.length > 0 || brief.relatedDossiers.length > 0,
    },
    { id: "culture", label: "Culture & letters", show: true },
    { id: "polity-sources", label: "Sources", show: true },
  ].filter((t) => t.show),
);

const numeral = (id: string) => roman(toc.findIndex((t) => t.id === id) + 1);

$effect(() => {
  brief.slug;
  return observeSectionToc(
    toc.map((t) => t.id),
    (id) => (readingId = id),
  );
});

function cityGlobeHref(coords: readonly [number, number], targetYear: Year): string {
  const lat = Math.round(coords[1] * 1000) / 1000;
  const lon = Math.round(coords[0] * 1000) / 1000;
  return `/?ground=${lat},${lon}&year=${targetYear}`;
}

async function copyCitation(kind: "cite" | "share") {
  const url = `${window.location.origin}${polityHref(brief.slug)}`;
  if (kind === "share" && navigator.share) {
    await navigator.share({ title: brief.name, url }).catch(() => undefined);
    return;
  }
  const text =
    kind === "cite"
      ? `"${brief.name}." Palimpsest. ${url} (accessed ${new Date().toISOString().slice(0, 10)}).`
      : url;
  await navigator.clipboard.writeText(text);
  copied = kind;
  setTimeout(() => (copied = null), 1800);
}
</script>

<div class="realm-page" style:--wash={tone.wash} style:--deep={tone.deep}>
  <div class="cover">
  <header class="realm-hero cover-grid">
    <div class="realm-hero-copy">
      <p class="realm-kicker">
        <span class="rk-kind">Realm</span>
        <span class="rk-region">{REGION_LABELS[brief.region]}</span>
        <span class="rk-era tabular">{formatYearSpan(brief.from, brief.to)}</span>
      </p>
      <h1>{brief.name}</h1>
      {#if brief.nativeLabel}
        <p class="realm-native">{brief.nativeLabel}</p>
      {/if}
      <p class="realm-sub">{brief.headline}</p>
    </div>

    <figure class="realm-globe">
      <MiniGlobe
        center={brief.coords}
        fit={globePins.length > 1}
        pins={globePins}
        label={`Globe centred on ${brief.name}`}
      />
      <figcaption class="tabular">
        {formatYearSpan(brief.from, brief.to)} · peak {formatYear(brief.peakYear)}
      </figcaption>
    </figure>
  </header>
  </div>

  <CoverColophon
    {globeHref}
    extra={brief.dossierSlug ? { href: `/dossier/${brief.dossierSlug}`, label: "Read the dossier" } : null}
    {counts}
    {copied}
    onCopy={copyCitation}
  />

  {#snippet tocEntries(trackActive: boolean)}
    <ol>
      {#each toc as t (t.id)}
        <li>
          <a href={`#${t.id}`} aria-current={trackActive && readingId === t.id ? "location" : undefined}>
            <span class="toc-roman">{numeral(t.id)}</span><span>{t.label}</span>
          </a>
        </li>
      {/each}
    </ol>
  {/snippet}

  <nav class="realm-toc-mobile" aria-label="On this page">
    {@render tocEntries(false)}
  </nav>

  <div class="realm-layout">
    <nav class="realm-toc" aria-label="On this page">
      <div class="gz-label">On this page</div>
      {@render tocEntries(true)}
    </nav>

    <article class="realm-body">
      <RealmAlmanac
        {brief}
        {conflicts}
        {entities}
        focalYear={brief.peakYear}
        mode="polity-tab"
        compact={false}
        showSources={false}
        {onPeekEntity}
        {onSelectPolity}
        {onSelectDossier}
        {onJumpYear}
      />

      {#if brief.cities.length > 0 || brief.languages.length > 0}
        <section id="places" class="broad-sec">
          <h2><span class="broad-n">{numeral("places")}</span>Cities &amp; tongues</h2>
          {#if brief.cities.length > 0}
            <h3 class="sub-head">Mapped cities &amp; trade towns</h3>
            <div class="broad-scroll">
              <table class="broad-table">
                <thead>
                  <tr>
                    <th scope="col">City</th>
                    <th scope="col">Country</th>
                    <th scope="col">Near peak</th>
                    <th scope="col">Peak pop.</th>
                    <th scope="col">Growth</th>
                    <th scope="col">Globe</th>
                  </tr>
                </thead>
                <tbody>
                  {#each brief.cities as city (`${city.name}-${city.country}`)}
                    <tr>
                      <td>{city.name}</td>
                      <td>{city.country}</td>
                      <td class="tabular">{city.populationAtYear ? formatCompactPop(city.populationAtYear) : "—"}</td>
                      <td class="tabular">{formatCompactPop(city.peakPopulation)} ({formatYear(city.peakYear)})</td>
                      <td>
                        {#if city.samples.length > 2}
                          <CitySpark {city} />
                        {/if}
                      </td>
                      <td>
                        <span class="city-doors">
                          {#if city.dossierSlug}
                            <a href={`/dossier/${city.dossierSlug}`} class="text-link">Dossier →</a>
                          {/if}
                          {#if city.entitySlug}
                            {@const eSlug = city.entitySlug}
                            <button type="button" class="text-link" onclick={() => onPeekEntity(eSlug)}>
                              Record →
                            </button>
                          {/if}
                          <a href={cityGlobeHref(city.coords, city.peakYear)} class="text-link">Locate →</a>
                        </span>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}

          {#if brief.languages.length > 0}
            <h3 class="sub-head">Languages across the footprint</h3>
            <div class="broad-scroll">
              <table class="broad-table">
                <thead>
                  <tr>
                    <th scope="col">Language</th>
                    <th scope="col">Family</th>
                    <th scope="col">Macroarea</th>
                    <th scope="col">Horizon</th>
                  </tr>
                </thead>
                <tbody>
                  {#each brief.languages as lang (lang.id)}
                    <tr>
                      <td>{lang.name}</td>
                      <td>{lang.family}</td>
                      <td>{lang.macroarea}</td>
                      <td>{lang.isFamilyHomeland ? "Family homeland" : "Glottolog 5.3"}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}
        </section>
      {/if}

      {#if brief.relatedDossiers.length > 0 || brief.archives.length > 0}
        <section id="archives" class="broad-sec">
          <h2><span class="broad-n">{numeral("archives")}</span>Archives &amp; dossiers</h2>
          {#if brief.relatedDossiers.length > 0}
            <h3 class="sub-head">Dossiers across this ground</h3>
            <ul class="archive-list">
              {#each brief.relatedDossiers as dos (dos.slug)}
                <li class="archive-row">
                  <div>
                    <a href={`/dossier/${dos.slug}`} class="archive-title">{dos.title}</a>
                    <span class="gz-aside tabular"> · {REGION_LABELS[dos.region]}, {formatYear(dos.focalYear)}</span>
                    <p class="archive-sub">{dos.subtitle}</p>
                  </div>
                  <a href={`/dossier/${dos.slug}`} class="text-link">Open dossier →</a>
                </li>
              {/each}
            </ul>
          {/if}

          {#if brief.archives.length > 0}
            <h3 class="sub-head">Primary archive holdings</h3>
            <ul class="archive-list">
              {#each brief.archives as item (item.id)}
                <li class="archive-row">
                  <div>
                    <strong class="archive-title">{item.title}</strong>
                    <span class="gz-aside tabular"> · {formatYear(item.year)}</span>
                    <p class="archive-sub">{item.subtitle}</p>
                  </div>
                  <div>
                    {#if item.dossierSlug}
                      <a href={`/dossier/${item.dossierSlug}`} class="text-link">Open dossier →</a>
                    {:else if item.entitySlug}
                      {@const eSlug = item.entitySlug}
                      <button type="button" class="text-link" onclick={() => onPeekEntity(eSlug)}>
                        Open record →
                      </button>
                    {:else}
                      <a href={cityGlobeHref(item.coords, item.year)} class="text-link">Locate →</a>
                    {/if}
                  </div>
                </li>
              {/each}
            </ul>
          {/if}
        </section>
      {/if}

      <section id="culture" class="broad-sec">
        <h2><span class="broad-n">{numeral("culture")}</span>Culture &amp; letters</h2>
        {#if brief.fromTheSource && brief.fromTheSource.length > 0}
          <FromTheSourceShelf
            notes={brief.fromTheSource}
            focalYear={brief.peakYear}
            sources={brief.sources}
            sourcesHref="#polity-sources"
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
      </section>

      <div class="broad-ornament"><Ornament /></div>
      <section id="polity-sources" class="broad-sec">
        <h2><span class="broad-n">{numeral("polity-sources")}</span>Sources &amp; provenance</h2>
        <SourceList sources={brief.sources} />
      </section>
    </article>
  </div>
</div>

<style>
  .realm-page {
    background: var(--paper);
  }
  .realm-hero-copy {
    padding-bottom: 52px;
  }
  .realm-kicker {
    font: var(--type-label);
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 16px;
    margin: 0;
    letter-spacing: 0.085em;
    text-transform: uppercase;
  }
  .rk-kind {
    color: rgba(255, 255, 255, 0.72);
  }
  .rk-region {
    color: var(--cover-label, var(--deep));
  }
  .rk-era {
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--fs-text);
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    font-variant-numeric: oldstyle-nums;
    color: var(--ink-2);
  }
  h1 {
    font: var(--type-display);
    margin: 14px 0 10px;
    line-height: 1;
    letter-spacing: -0.012em;
  }
  .realm-native {
    font: var(--type-dek);
    margin: 0 0 14px;
    color: rgba(255, 255, 255, 0.7);
  }
  .realm-sub {
    font: var(--type-dek);
    margin: 12px 0 0;
    max-width: 32em;
    color: rgba(255, 255, 255, 0.86);
  }
  /* The locator globe at the cover's right, cut by its foot like a planet on the horizon. */
  .realm-globe {
    position: relative;
    margin: 0 0 -64px;
    width: 100%;
    max-width: 480px;
    justify-self: end;
  }
  .realm-globe figcaption {
    position: absolute;
    top: 8px;
    right: 0;
    font-family: var(--sans);
    font-size: var(--fs-data);
    color: rgba(255, 255, 255, 0.72);
  }
  .realm-toc-mobile {
    display: none;
  }
  .realm-layout {
    max-width: var(--frame);
    margin: 0 auto;
    padding: 24px var(--page-x) 80px;
    display: flex;
    align-items: flex-start;
    gap: 64px;
  }
  .realm-toc {
    flex: 0 0 190px;
    position: sticky;
    top: 24px;
    padding-top: 24px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.4;
  }
  .realm-toc ol {
    list-style: none;
    margin: 14px 0 0;
    padding: 0;
    border-left: 1px solid var(--line-strong);
  }
  .realm-toc a {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: baseline;
    padding: 5px 0;
    color: var(--ink-2);
    border-left: 2px solid transparent;
    margin-left: -1.5px;
  }
  .realm-toc a:hover {
    color: var(--ink);
  }
  .realm-toc a[aria-current="location"] {
    color: var(--ink);
    font-style: italic;
    border-left-color: var(--rubric);
  }
  .toc-roman {
    justify-self: center;
    font-size: var(--fs-data);
    font-style: normal;
    color: var(--rubric-ink);
  }
  .realm-body {
    flex: 1 1 580px;
    min-width: 0;
    max-width: 680px;
    padding-top: 20px;
  }
  .broad-sec {
    margin-top: 56px;
  }
  .broad-sec h2 {
    font: var(--type-title);
    position: relative;
    margin: 0 0 18px;
  }
  .broad-n {
    position: absolute;
    right: calc(100% + 18px);
    top: 0.45em;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--rubric-ink);
  }
  .sub-head {
    font: var(--type-label);
    margin: 24px 0 10px;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .broad-scroll {
    overflow-x: auto;
    border-top: 2px solid var(--ink);
  }
  .broad-table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--serif);
    font-size: var(--fs-text);
  }
  .broad-table th {
    font: var(--type-label);
    padding: 10px 14px 8px 0;
    text-align: left;
    letter-spacing: 0.085em;
    text-transform: uppercase;
    border-bottom: 1px solid var(--ink);
  }
  .broad-table td {
    padding: 10px 14px 10px 0;
    border-top: 1px solid var(--line);
    color: var(--ink-2);
  }
  .broad-table td:first-child {
    color: var(--ink);
    font-weight: 500;
  }
  .city-doors {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .archive-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--ink);
  }
  .archive-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .archive-title {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 500;
    color: var(--ink);
  }
  a.archive-title:hover {
    color: var(--rubric-ink);
  }
  .archive-sub {
    margin: 4px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    color: var(--ink-2);
  }
  .broad-ornament {
    margin-top: 72px;
  }
  @media (max-width: 900px) {
    .realm-hero {
      grid-template-columns: 1fr;
      padding: 186px 20px 0;
      gap: 0;
    }
    .realm-hero-copy {
      position: relative;
      z-index: 2;
      padding-bottom: 26px;
    }
    .realm-globe {
      position: absolute;
      top: -6px;
      right: -52px;
      width: 200px;
      margin: 0;
    }
    .realm-globe figcaption,
    .realm-globe :global(.place) {
      display: none;
    }
    .realm-toc {
      display: none;
    }
    .realm-toc-mobile {
      display: block;
      margin: 0 20px;
      padding: 14px 0 8px;
      border-top: 1px solid var(--line);
    }
    .realm-toc-mobile ol {
      list-style: none;
      margin: 0;
      padding: 0;
      columns: 2;
      column-gap: 18px;
    }
    .realm-toc-mobile a {
      display: grid;
      grid-template-columns: 28px minmax(0, 1fr);
      padding: 5px 0;
      break-inside: avoid;
      font-family: var(--serif);
      font-size: var(--fs-small);
      color: var(--ink-2);
    }
    .realm-layout {
      padding: 0 20px 56px;
      border-top: 0;
    }
    .broad-n {
      position: static;
      margin-right: 10px;
    }
  }
</style>
