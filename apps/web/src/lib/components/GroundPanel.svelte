<script lang="ts">
import { bareTitle, type Coords, type GroundDrillResponse, type GroundNearbyArchive, interpolateCityPopulation, type NearbyWikiResponse, type OriginTrailSummary, type Year } from "@palimpsest/schema";
import { formatCompactPop, mapName } from "#lib/dossier-view.ts";
import { fetchNearbyWiki, formatCoords, normalizeLngLat } from "#lib/runtime-client.ts";
import { findNearestSeaBasin, isOnLand } from "#lib/seas.ts";
import { yearLabel } from "#lib/time-bar.ts";
import { loadLand } from "./MiniGlobe.svelte";
import SideHead from "./SideHead.svelte";
import SidePart from "./SidePart.svelte";
import SideRow from "./SideRow.svelte";

/** One spot on the map: everyone who has held it, and what stands, was spoken and was written near it. */
interface Props {
  ground: GroundDrillResponse | null;
  loading: boolean;
  year: Year;
  /** The map showed land where the reader pressed. */
  onLand: boolean;
  trails: readonly OriginTrailSummary[];
  back: string;
  onBack: () => void;
  /** Under an open realm the spot needs no head of its own. */
  under?: boolean;
  onSelectYear: (year: Year) => void;
  onGo: (coords: Coords) => void;
  onSelectDossier: (slug: string, year?: Year) => void;
  onPeekEntity: (slug: string) => void;
  onSelectPolity: (slug: string, year: Year) => void;
  onSelectTrail: (slug: string) => void;
}

const { ground, loading, year, onLand, trails, back, onBack, under = false, onSelectYear, onGo, onSelectDossier, onPeekEntity, onSelectPolity, onSelectTrail }: Props = $props();

const FEW = 5;
const held = $derived(ground?.strata.toSorted((a, b) => a.from - b.from || a.to - b.to) ?? []);
/** Long-settled ground has had dozens of holders; the years around the one being read come first. */
const SHOWN = 12;
let asked = $state(false);
const shown = $derived.by(() => {
  if (asked || held.length <= SHOWN + 3) return held;
  const now = held.findIndex((h) => h.to >= year);
  const first = Math.max(0, Math.min(held.length - SHOWN, (now < 0 ? held.length : now) - SHOWN / 2));
  return held.slice(first, first + SHOWN);
});
$effect(() => {
  ground?.coords;
  asked = false;
});

const cities = $derived(ground?.nearbyCities.slice(0, FEW) ?? []);
/** The supposed homeland of a whole family is a theory about a far older time, not a language spoken here. */
const languages = $derived(ground?.nearbyLanguages.filter((l) => !l.isFamilyHomeland).slice(0, FEW + 1) ?? []);
const kept = $derived(ground?.nearbyArchives.slice(0, FEW) ?? []);
const stories = $derived(ground?.nearbyDossiers.slice(0, FEW) ?? []);

/** The land outline, asked for only when no realm is on record: open water, or a gap in the record? */
let land = $state.raw<[number, number][][]>([]);
$effect(() => {
  if (ground?.isOcean && land.length === 0) void loadLand().then((rings) => (land = rings));
});
const sea = $derived(ground?.isOcean && !onLand && land.length > 0 && !isOnLand(ground.coords, land) ? findNearestSeaBasin(ground.coords) : null);
const crossings = $derived(sea?.trailSlugs.flatMap((slug) => trails.find((t) => t.slug === slug) ?? []) ?? []);

let landmarks = $state.raw<NearbyWikiResponse | null>(null);
$effect(() => {
  const at = ground?.coords;
  landmarks = null;
  if (!at) return;
  let current = true;
  void fetchNearbyWiki(at).then((found) => {
    if (current) landmarks = found;
  });
  return () => {
    current = false;
  };
});

const people = (city: (typeof cities)[number]) => {
  const count = interpolateCityPopulation({ samples: city.samples }, year);
  return count === null ? `Largest in ${yearLabel(city.peakYear)}` : `About ${formatCompactPop(count)} people in ${yearLabel(year)}`;
};
function openCity(city: (typeof cities)[number]) {
  if (city.dossierSlug) onSelectDossier(city.dossierSlug);
  else if (city.entitySlug) onPeekEntity(city.entitySlug);
  else onGo(city.coords);
}
const mapHref = ([lon, lat]: Coords) => `/atlas?year=${year}&ground=${lat.toFixed(3)},${lon.toFixed(3)}`;
function openKept(item: GroundNearbyArchive) {
  if (item.dossierSlug) onSelectDossier(item.dossierSlug, item.year);
  else if (item.entitySlug) onPeekEntity(item.entitySlug);
  else onSelectYear(item.year);
}
const keptHref = (item: GroundNearbyArchive) =>
  item.dossierSlug ? `/dossier/${item.dossierSlug}` : item.entitySlug ? `/entity/${item.entitySlug}` : mapHref(item.coords);

let whereabouts = $state<string | null>(null);
function standHere() {
  if (!("geolocation" in navigator)) {
    whereabouts = "This browser cannot say where you are.";
    return;
  }
  whereabouts = "Asking where you are.";
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      whereabouts = null;
      onGo(normalizeLngLat(coords.longitude, coords.latitude));
    },
    (err) => (whereabouts = err.code === err.PERMISSION_DENIED ? "You did not share where you are. Press the map instead." : "We could not tell where you are just now."),
    { timeout: 8000, maximumAge: 60_000 },
  );
}
</script>

<article aria-busy={loading}>
  {#if !under}
    <SideHead {back} {onBack} title={sea?.name ?? "This ground"} when={ground ? formatCoords(ground.coords) : undefined} />
  {/if}
  {#if !ground}
    {#if loading}<p class="lead">Looking beneath the map.</p>{/if}
  {:else if sea}
    <p class="lead">{sea.note}</p>
    {#if crossings.length > 0}
      <SidePart name="What crossed it">
        <ul>{#each crossings as t (t.slug)}<SideRow title={t.title} note={`${t.stopCount} stops`} href={`/trail/${t.slug}`} onOpen={() => onSelectTrail(t.slug)} />{/each}</ul>
      </SidePart>
    {/if}
  {:else if held.length > 0}
    {#if under}<h3>Who else has held this ground</h3>{/if}
    <p class="lead">{held.length === 1 ? "One realm on our maps has held it." : `${held.length} realms on our maps have held it, oldest first.`}</p>
    <ol>
      {#each shown as h (`${h.polityId}-${h.from}`)}
        {@const slug = h.slug}
        {@const inside = Math.min(h.to, Math.max(h.from, year)) as Year}
        <li class:now={year >= h.from && year <= h.to}>
          <button type="button" onclick={() => (slug ? onSelectPolity(slug, inside) : onSelectYear(inside))}>
            <b>{h.name}</b><small>{yearLabel(h.from)} to {yearLabel(h.to)}</small>
          </button>
        </li>
      {/each}
    </ol>
    {#if shown.length < held.length}<button type="button" class="more" onclick={() => (asked = true)}>All {held.length} of them</button>{/if}
  {:else}
    <p class="lead">No realm on our maps has held this ground. People lived in most such places all the same: the maps record states, not everyone.</p>
  {/if}

  {#if ground && !sea}
    {#if stories.length > 0}
      <SidePart name="Stories close by">
        <ul>{#each stories as s (s.slug)}<SideRow title={bareTitle(s.title)} note={`${yearLabel(s.focalYear)}, ${Math.round(s.distanceKm)} km away`} href={`/dossier/${s.slug}`} onOpen={() => onSelectDossier(s.slug, s.focalYear)} />{/each}</ul>
      </SidePart>
    {/if}
    {#if cities.length > 0}
      <SidePart name="Cities within 450 km">
        <ul>{#each cities as c (`${c.name}-${c.country}`)}<SideRow title={mapName(c.name)} note={`${people(c)}, ${Math.round(c.distanceKm)} km away`} href={c.dossierSlug ? `/dossier/${c.dossierSlug}` : c.entitySlug ? `/entity/${c.entitySlug}` : mapHref(c.coords)} onOpen={() => openCity(c)} />{/each}</ul>
      </SidePart>
    {/if}
    {#if languages.length > 0}
      <SidePart name="Languages spoken near it">
        <p class="names">{#each languages as l (l.id)}<span>{l.name}<small>{l.family}</small></span>{/each}</p>
      </SidePart>
    {/if}
    {#if kept.length > 0}
      <SidePart name="Letters, books and objects">
        <ul>{#each kept as k (k.id)}<SideRow title={k.title} note={`${yearLabel(k.year)}, ${k.subtitle}`} href={keptHref(k)} onOpen={() => openKept(k)} />{/each}</ul>
      </SidePart>
    {/if}
    {#if landmarks && landmarks.places.length > 0}
      <SidePart name="Around it today" note="Pages on Wikipedia.">
        <p class="names">{#each landmarks.places.slice(0, 8) as p (p.pageId)}<span><a href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a></span>{/each}</p>
      </SidePart>
    {/if}
  {/if}
  {#if !under}
    <p class="here"><button type="button" onclick={standHere}>Show the ground I am standing on</button>{#if whereabouts}<span role="status">{whereabouts}</span>{/if}</p>
  {/if}
</article>

<style>
  h3 {
    margin: 44px 0 0;
    font: var(--type-heading);
    letter-spacing: -0.01em;
  }
  .lead {
    margin: 14px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.52;
    text-wrap: pretty;
  }
  ol,
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  ol {
    margin-top: 18px;
  }
  li {
    border-top: 1px solid var(--line);
  }
  button {
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  li button {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    width: 100%;
    padding: 9px 0;
    text-align: left;
  }
  b {
    font-family: var(--serif);
    font-size: var(--fs-text);
    font-weight: 420;
    line-height: 1.25;
    letter-spacing: -0.008em;
  }
  li button:hover b,
  .names a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 4px;
  }
  small {
    flex: none;
    font-family: var(--sans);
    font-size: var(--fs-label);
    line-height: 1.45;
    color: var(--muted);
  }
  /* The one who held it in the year being read. */
  .now small {
    color: var(--rubric);
  }
  .names {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--fs-text);
    line-height: 1.6;
  }
  .names span {
    margin-right: 0.7em;
  }
  .names small {
    margin-left: 0.4em;
  }
  .names a {
    color: inherit;
    text-decoration: none;
  }
  .here {
    display: grid;
    gap: 6px;
    margin: 34px 0 0;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    line-height: 1.45;
    color: var(--muted);
  }
  .here button,
  .more {
    justify-self: start;
    min-height: var(--touch);
    padding: 0;
    font: 500 var(--fs-ui) / 1.4 var(--sans);
    color: var(--ink);
    text-decoration: underline 1px var(--muted);
    text-underline-offset: 6px;
  }
</style>
