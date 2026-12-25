<script lang="ts">
import { type ArchivesIndex, bareTitle, BeaconsIndexSchema, type ConnectionArc, type Coords, CoordsSchema, type Dossier, DossierSchema, type DossierSummary, EntitySummariesSchema, type EntitySummary, formatYear, GlobalArcsSchema, type GroundDrillResponse, type HistoricalBeliefSite, HistoricalBeliefSitesSchema, HistoricalCitiesSchema, type HistoricalCity, type HistoricalConflict, HistoricalDiscoveriesSchema, type HistoricalDiscovery, type HistoricalVoice, HistoricalVoicesSchema, isYearInSpan, type LanguagePoint, LanguagePointsSchema, type LensSpans, LensSpansSchema, MAP_LENSES, type MapLens, MapLensSchema, type MuseumArchivesShard, MuseumArchivesShardSchema, type OriginTrail, OriginTrailSchema, type OriginTrailSummary, type PolityBrief, type PolityIndexEntry, REGION_LABELS, type RealmSheet, type SearchHit, type StoryBeacon, TrailsIndexSchema, type VoicesArchivesShard, VoicesArchivesShardSchema, type VolumesArchivesShard, VolumesArchivesShardSchema, type Year, YearSchema } from "@palimpsest/schema";
import { onDestroy, onMount } from "svelte";
import { pushState, replaceState } from "$app/navigation";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import AtlasTopBar from "#lib/components/AtlasTopBar.svelte";
import GlobeStage from "#lib/components/GlobeStage.svelte";
import LensChronicle from "#lib/components/LensChronicle.svelte";
import GroundPanel from "#lib/components/GroundPanel.svelte";
import LensRow from "#lib/components/LensRow.svelte";
import RealmPanel from "#lib/components/RealmPanel.svelte";
import SidePart from "#lib/components/SidePart.svelte";
import SideRow from "#lib/components/SideRow.svelte";
import Thumb from "#lib/components/Thumb.svelte";
import SiteFooter from "#lib/components/SiteFooter.svelte";
import StoryPanel from "#lib/components/StoryPanel.svelte";
import TimeLine from "#lib/components/TimeLine.svelte";
import TrailPanel from "#lib/components/TrailPanel.svelte";
import YearPanel from "#lib/components/YearPanel.svelte";
import type { AtlasSide } from "#lib/atlas-side.ts";
import LensReading from "#lib/components/LensReading.svelte";
import PlayPanel from "#lib/components/PlayPanel.svelte";
import { pickSurpriseBeacon, scoreDossierForYearAndLens } from "#lib/lens-focus.ts";
import { type ChronicleEntry, chronicle, journey } from "#lib/lens-chronicle.ts";
import { type CargoLeg, type MapView, placeInView, type ReadingItem, readLens } from "#lib/lens-reading.ts";
import { Playback } from "#lib/playback.svelte.ts";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import {
  findPolityEntry,
  loadAllConflicts,
  loadPolitiesIndex,
  loadPolityBrief,
  loadRealmTones,
  queryGround,
} from "#lib/runtime-client.ts";
import { breadcrumbLd, PUBLISHER, WEBSITE } from "#lib/structured-data.ts";
import { coverage, FIRST_YEAR, LAST_YEAR, yearLabel } from "#lib/time-bar.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

/** The atlas opens on a world without a stretch of blank map: every inhabited continent has realms in 1400. */
let year = $state<Year>(1400);
let lens = $state<MapLens>("peoples");
let activeDossier = $state.raw<Dossier | null>(null);
let activeTrail = $state.raw<OriginTrail | null>(null);
let trailStopIdx = $state(0);
let studioMode = $state<"split" | "closed">("closed");
/** What was asked for and could not be opened, said in words beside the map. */
let couldNotOpen = $state<"story" | "realm" | "trail" | null>(null);
let sidePaneEl = $state<HTMLElement | null>(null);
let highlightedArcId = $state<string | null>(null);
let flyTarget = $state<{ coords: Coords; zoom: number; nonce: number } | null>(null);
// Loaded data is .raw: it is only ever replaced whole, and deep proxies over thousands of records
// made every map rebuild pay a proxy trap per field read.
let cities = $state.raw<HistoricalCity[]>([]);
let peoples = $state.raw<LanguagePoint[]>([]);
let fetchedGlobalArcs = $state.raw<ConnectionArc[] | null>(null);
let fetchedBeacons = $state.raw<StoryBeacon[] | null>(null);
let fetchedTrails = $state.raw<OriginTrailSummary[] | null>(null);
let trailsLoaded = $state(false);
const hydratedIndex = $derived.by(() => ({
  ...data.index,
  ...(fetchedBeacons !== null ? { beacons: fetchedBeacons } : {}),
  ...(fetchedTrails !== null ? { trails: fetchedTrails } : {}),
  ...(fetchedGlobalArcs !== null ? { globalArcs: fetchedGlobalArcs } : {}),
}));
const globalArcs = $derived(hydratedIndex.globalArcs);
let entities = $state.raw<EntitySummary[]>([]);
let archives = $state.raw<ArchivesIndex | null>(null);
let conflicts = $state.raw<HistoricalConflict[]>([]);
let beliefs = $state.raw<HistoricalBeliefSite[]>([]);
let voices = $state.raw<HistoricalVoice[]>([]);
let discoveries = $state.raw<HistoricalDiscovery[]>([]);
let activeGround = $state.raw<GroundDrillResponse | null>(null);
let groundPin = $state<Coords | null>(null);
/** The last clicked spot where the map draws land. */
let landSpot = $state.raw<Coords | null>(null);
let groundLoading = $state(false);
let activePolity = $state.raw<PolityBrief | null>(null);
let activeSheet = $state.raw<RealmSheet | null>(null);
let activePolityEntry = $state.raw<PolityIndexEntry | null>(null);
let polityLoading = $state(false);
let peekSlug = $state<string | null>(null);
const peekSummary = $derived(
  peekSlug
    ? (entities.find((e) => e.slug === peekSlug) ??
        activeDossier?.peekDoors?.find((e) => e.slug === peekSlug))
    : undefined,
);
let nonce = 0;
let fetchSeq = 0;
let groundSeq = 0;
let politySeq = 0;
let trailSeq = 0;
let recentSurprises: string[] = [];
let museumPromise: Promise<MuseumArchivesShard | null> | null = null;
let voicesShardPromise: Promise<VoicesArchivesShard | null> | null = null;
let museumShardLoaded = false;
let voicesShardLoaded = false;
let volumesPromise: Promise<VolumesArchivesShard | null> | null = null;
let volumesShardLoaded = false;
let conflictsPromise: Promise<HistoricalConflict[] | null> | null = null;
let peoplesPromise: Promise<LanguagePoint[] | null> | null = null;
let beliefsPromise: Promise<HistoricalBeliefSite[] | null> | null = null;
let voicesPromise: Promise<HistoricalVoice[] | null> | null = null;
let discoveriesPromise: Promise<HistoricalDiscovery[] | null> | null = null;
const dossierCache = new Map<string, Dossier>();
const trailCache = new Map<string, OriginTrail>();

function mergeArchivesState(partial: {
  generatedAt: string;
  sourceMode: ArchivesIndex["sourceMode"];
  sources?: ArchivesIndex["sources"];
  paperLanternsVolumes?: VolumesArchivesShard["paperLanternsVolumes"];
  postmarkDispatches?: VoicesArchivesShard["postmarkDispatches"];
  aksharaBooks?: VoicesArchivesShard["aksharaBooks"];
  museumArtifacts?: MuseumArchivesShard["museumArtifacts"];
}): ArchivesIndex {
  const prev = archives;
  const sourceMap = new Map((prev?.sources ?? []).map((s) => [s.id, s]));
  for (const s of partial.sources ?? []) sourceMap.set(s.id, s);
  const vols = partial.paperLanternsVolumes ?? prev?.paperLanternsVolumes ?? [];
  const posts = partial.postmarkDispatches ?? prev?.postmarkDispatches ?? [];
  const books = partial.aksharaBooks ?? prev?.aksharaBooks ?? [];
  const artifacts = partial.museumArtifacts ?? prev?.museumArtifacts ?? [];
  return {
    schemaVersion: 1,
    generatedAt: partial.generatedAt,
    sourceMode: partial.sourceMode,
    totals: {
      paperLanternsVolumes: vols.length,
      paperLanternsLetters: data.index.stats.lettersCount,
      postmarkDispatches: posts.length,
      aksharaBooks: books.length,
      aksharaTables: data.index.stats.aksharaTablesCount,
      museumArtifacts: artifacts.length,
    },
    paperLanternsVolumes: vols,
    postmarkDispatches: posts,
    aksharaBooks: books,
    museumArtifacts: artifacts,
    sources: [...sourceMap.values()],
  };
}

function lazyFetchValidated<T>(
  url: string,
  parse: (raw: unknown) => T,
  onLoaded: (val: T) => void,
  onFail: () => void,
): Promise<T | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  return fetch(dataUrl(url))
    .then(async (res) => {
      if (!res.ok) return null;
      const parsed = parse(await res.json());
      onLoaded(parsed);
      return parsed;
    })
    .catch(() => {
      onFail();
      return null;
    });
}

/** Language points are drawn only by the peoples lens; ground reports and search use them too. */
function ensurePeoplesLoaded(): Promise<LanguagePoint[] | null> {
  if (peoples.length > 0) return Promise.resolve(peoples);
  peoplesPromise ??= lazyFetchValidated(
    "/api/v1/peoples.json",
    (raw) => LanguagePointsSchema.parse(raw),
    (parsed) => {
      peoples = parsed;
    },
    () => {
      peoplesPromise = null;
    },
  );
  return peoplesPromise;
}

function ensureConflictsLoaded(): Promise<HistoricalConflict[] | null> {
  if (conflicts.length > 0) return Promise.resolve(conflicts);
  conflictsPromise ??= loadAllConflicts().then((parsed) => {
    if (parsed) conflicts = parsed;
    else conflictsPromise = null;
    return parsed;
  });
  return conflictsPromise;
}

function ensureBeliefsLoaded(): Promise<HistoricalBeliefSite[] | null> {
  if (beliefs.length > 0) return Promise.resolve(beliefs);
  beliefsPromise ??= lazyFetchValidated(
    "/api/v1/beliefs.json",
    (raw) => HistoricalBeliefSitesSchema.parse(raw),
    (parsed) => {
      beliefs = parsed;
    },
    () => {
      beliefsPromise = null;
    },
  );
  return beliefsPromise;
}

function ensureVoicesLoaded(): Promise<HistoricalVoice[] | null> {
  if (voices.length > 0) return Promise.resolve(voices);
  voicesPromise ??= lazyFetchValidated(
    "/api/v1/voices.json",
    (raw) => HistoricalVoicesSchema.parse(raw),
    (parsed) => {
      voices = parsed;
    },
    () => {
      voicesPromise = null;
    },
  );
  return voicesPromise;
}

function ensureDiscoveriesLoaded(): Promise<HistoricalDiscovery[] | null> {
  if (discoveries.length > 0) return Promise.resolve(discoveries);
  if (typeof window === "undefined") return Promise.resolve(null);
  discoveriesPromise ??= Promise.all([
    fetch(dataUrl("/api/v1/discoveries/stem.json")),
    fetch(dataUrl("/api/v1/discoveries/humanities.json")),
  ])
    .then(async ([stemRes, humRes]) => {
      if (!stemRes.ok || !humRes.ok) {
        discoveriesPromise = null;
        return null;
      }
      const merged = [
        ...HistoricalDiscoveriesSchema.parse(await stemRes.json()),
        ...HistoricalDiscoveriesSchema.parse(await humRes.json()),
      ];
      discoveries = merged;
      return merged;
    })
    .catch(() => {
      discoveriesPromise = null;
      return null;
    });
  return discoveriesPromise;
}

$effect(() => {
  if (lens === "peoples") void ensurePeoplesLoaded();
  if (lens === "shocks") void ensureConflictsLoaded();
  if (lens === "beliefs") void ensureBeliefsLoaded();
  if (lens === "craft") {
    void ensureDiscoveriesLoaded();
    void ensureArchivesLoaded("craft");
  }
  if (lens === "voices") {
    void ensureVoicesLoaded();
    void ensureArchivesLoaded("voices");
  }
});

function ensureMuseumShardLoaded(): Promise<MuseumArchivesShard | null> {
  if (museumShardLoaded) return Promise.resolve(null);
  museumPromise ??= lazyFetchValidated(
    "/api/v1/archives/museum.json",
    (raw) => MuseumArchivesShardSchema.parse(raw),
    (parsed) => {
      museumShardLoaded = true;
      archives = mergeArchivesState(parsed);
    },
    () => {
      museumPromise = null;
    },
  );
  return museumPromise;
}

function ensureVoicesShardLoaded(): Promise<VoicesArchivesShard | null> {
  if (voicesShardLoaded) return Promise.resolve(null);
  voicesShardPromise ??= lazyFetchValidated(
    "/api/v1/archives/voices.json",
    (raw) => VoicesArchivesShardSchema.parse(raw),
    (parsed) => {
      voicesShardLoaded = true;
      archives = mergeArchivesState(parsed);
    },
    () => {
      voicesShardPromise = null;
    },
  );
  return voicesShardPromise;
}

function ensureVolumesShardLoaded(): Promise<VolumesArchivesShard | null> {
  if (volumesShardLoaded) return Promise.resolve(null);
  volumesPromise ??= lazyFetchValidated(
    "/api/v1/archives/volumes.json",
    (raw) => VolumesArchivesShardSchema.parse(raw),
    (parsed) => {
      volumesShardLoaded = true;
      archives = mergeArchivesState(parsed);
    },
    () => {
      volumesPromise = null;
    },
  );
  return volumesPromise;
}

async function ensureArchivesLoaded(
  scope: "craft" | "voices" | "all" = "all",
): Promise<ArchivesIndex | null> {
  if (scope === "craft") {
    await ensureMuseumShardLoaded();
    return archives;
  }
  if (scope === "voices") {
    await ensureVoicesShardLoaded();
    return archives;
  }
  if (museumShardLoaded && voicesShardLoaded && volumesShardLoaded) return archives;
  await Promise.all([
    ensureMuseumShardLoaded(),
    ensureVoicesShardLoaded(),
    ensureVolumesShardLoaded(),
  ]);
  return archives;
}

function clearGroundState() {
  groundSeq += 1;
  activeGround = null;
  groundPin = null;
  groundLoading = false;
}

function clearPolityState() {
  politySeq += 1;
  activePolity = null;
  activeSheet = null;
  activePolityEntry = null;
  polityLoading = false;
}

function clearTrailState() {
  trailSeq += 1;
  activeTrail = null;
}

/**
 * The front page of the year being read: the dossiers nearest to it, wherever they happened, so
 * every turn of the timeline reprints the news from another century.
 */
const nearYear = $derived(
  [...hydratedIndex.dossiers]
    .sort((a, b) => scoreDossierForYearAndLens(a, year, lens) - scoreDossierForYearAndLens(b, year, lens))
    .slice(0, 6),
);
const storyYears = $derived(hydratedIndex.dossiers.map((d) => d.focalYear));
const TABLE_OBJECTS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: "coffee-and-sugar", label: "Coffee" },
  { slug: "salt-caravans-and-monopolies", label: "Salt" },
  { slug: "paper-and-print", label: "Paper" },
  { slug: "glass-sand-cristallo-mirrors", label: "Mirror" },
  { slug: "soap-alkali-aleppo-castile", label: "Soap" },
  { slug: "chili-pepper-plot", label: "Chili" },
  { slug: "eyeglasses-optics-and-lenses", label: "Spectacles" },
  { slug: "how-zero-reached-you", label: "The number zero" },
];
const TABLE_OBJECT_SLUGS = new Set(TABLE_OBJECTS.map((o) => o.slug));

const trailBySlug = $derived(new Map(hydratedIndex.trails.map((t) => [t.slug, t])));
const tableObjects = $derived(
  TABLE_OBJECTS.flatMap((obj) => {
    const trail = trailBySlug.get(obj.slug);
    return trail ? [{ ...obj, trail }] : [];
  }),
);
/* What each lens holds in each year. The realms and the span lists are asked for once the page is
   idle, out of first paint's way; the globe's labels share the realm index. */
let realmList = $state.raw<PolityIndexEntry[]>([]);
let lensSpans = $state.raw<LensSpans | null>(null);
/** Outlines, faces and pictures for the column beside the map. */
let side = $state.raw<AtlasSide | null>(null);
let tones = $state.raw<ReadonlyMap<string, number>>(new Map());
onMount(() => {
  const load = () => {
    void loadPolitiesIndex().then((list) => (realmList = list));
    loadRealmTones().then(
      (lists) => (tones = new Map(lists.flatMap((names, tone) => names.map((name) => [name, tone] as const)))),
      (err: unknown) => console.error("Realm colours unavailable", err),
    );
    void fetch("/atlas/side.json").then(async (res) => {
      if (res.ok) side = (await res.json()) as AtlasSide;
    });
    void lazyFetchValidated(
      "/api/v1/lens-spans.json",
      (raw) => LensSpansSchema.parse(raw),
      (parsed) => (lensSpans = parsed),
      () => {},
    );
  };
  if ("requestIdleCallback" in window) {
    const id = requestIdleCallback(load, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(load, 2000);
  return () => clearTimeout(id);
});

/** How much each lens holds in every year of history (index 0 is FIRST_YEAR). */
const lensCoverage = $derived<Record<MapLens, Int32Array | null>>({
  peoples: realmList.length > 0 ? coverage(realmList.map((r) => [r.from, r.to] as const)) : null,
  routes: globalArcs.length > 0 ? coverage(globalArcs.filter((a) => a.lenses.includes("routes")).map((a) => a.yearSpan)) : null,
  beliefs: lensSpans && coverage(lensSpans.beliefs),
  shocks: lensSpans && coverage(lensSpans.shocks),
  craft: lensSpans && coverage(lensSpans.craft),
  voices: lensSpans && coverage(lensSpans.voices),
});
const LENS_UNIT: Record<MapLens, [string, string]> = {
  peoples: ["realm", "realms"],
  routes: ["route", "routes"],
  beliefs: ["place", "places"],
  shocks: ["shock", "shocks"],
  craft: ["tradition", "traditions"],
  voices: ["voice", "voices"],
};
const tally = $derived.by(() => {
  const n = lensCoverage[lens]?.[year - FIRST_YEAR];
  return n === undefined ? "" : `${n === 0 ? "no" : n.toLocaleString("en")} ${LENS_UNIT[lens][n === 1 ? 0 : 1]}`;
});

/* The lens's reading of the year, for the whole world or for the part the reader has moved to. */
let mapView = $state.raw<MapView | null>(null);
let hoveredItemId = $state<string | null>(null);
let chosenItem = $state.raw<{ item: ReadingItem; nonce: number } | null>(null);
const readingData = $derived({
  arcs: globalArcs,
  trails: hydratedIndex.trails,
  conflicts,
  beliefs,
  voices,
  letters: archives?.postmarkDispatches ?? [],
  discoveries,
  realms: realmList,
  cities,
});
const reading = $derived(readLens(lens, year, readingData, mapView));
const entries = $derived(chronicle(lens, readingData, mapView));
const stops = $derived(journey(entries));
const player = new Playback({
  year: () => year,
  stops: () => stops,
  setYear: (next) => (year = next),
  onPause: () => syncUrl("replace"),
});
onDestroy(() => player.pause(true));

/** Play starts from a clear map: whatever was open is put away. */
function togglePlay() {
  if (player.playing) {
    player.pause();
    return;
  }
  closeAll();
  player.start();
}
$effect(() => {
  if (studioMode !== "closed" || activeTrail) player.pause(true);
});
const readingLoading = $derived(
  {
    peoples: realmList.length === 0,
    routes: globalArcs.length === 0,
    beliefs: beliefs.length === 0,
    shocks: conflicts.length === 0,
    craft: discoveries.length === 0,
    voices: voices.length === 0,
  }[lens],
);
/** The numbers stand on the map only beside the list they belong to. */
const readingShown = $derived(studioMode === "closed" && activeTrail === null && !readingLoading && !player.playing);

function chooseItem(item: ReadingItem) {
  hoveredItemId = null;
  if (item.kind === "realm") {
    void openPolity(item.key, item.coords);
    return;
  }
  chosenItem = { item, nonce: ++nonce };
}

/** An entry of the whole record: its year first, then the thing itself. */
function chooseEntry(entry: ChronicleEntry) {
  player.pause(true);
  year = entry.year;
  chooseItem(entry.item);
  if (entry.item.kind !== "realm") syncUrl("push");
}

function travelTo(next: Year) {
  year = next;
  syncUrl("push");
}

function showWholeWorld() {
  const center = mapView?.center ?? [45, 22];
  mapView = null;
  flyTarget = { coords: center as Coords, zoom: 1.6, nonce: ++nonce };
}

const followCargo = (leg: CargoLeg) => void startTrail(leg.slug, leg.stepIdx);

// Which panel the side pane shows. When it changes the pane starts at its top: a story opened
// from halfway down the year's list used to open halfway down the story.
const panelKey = $derived(
  [
    studioMode,
    activeTrail?.slug,
    activeDossier?.slug,
    activePolity?.slug ?? activePolityEntry?.slug,
    groundPin?.join(","),
  ].join("|"),
);

/** On a phone the column lies under the map, in one page. */
const stacked = () => window.matchMedia("(max-width: 860px)").matches;
$effect(() => {
  panelKey;
  sidePaneEl?.scrollTo({ top: 0 });
  // Something opened from far down the page would otherwise open above what is on the screen.
  if (stacked() && sidePaneEl && sidePaneEl.getBoundingClientRect().top < 0) sidePaneEl.scrollIntoView();
});

/** Shows a place on the map, which on a phone may have been scrolled out of sight. */
function showOnMap(coords: Coords, zoom: number) {
  if (stacked()) window.scrollTo({ top: 0, behavior: "smooth" });
  flyTarget = { coords, zoom, nonce: ++nonce };
}

/** What is open, by name: on a phone it stands over the time line and leads down to its telling. */
const openName = $derived(
  activeTrail?.title ??
    (studioMode === "closed"
      ? null
      : activeDossier
        ? bareTitle(activeDossier.title)
        : (activePolity?.name ?? activePolityEntry?.name ?? (groundPin ? "This ground" : null))),
);

function backToYear() {
  closeAll();
  highlightedArcId = null;
  syncUrl("push");
}

/** Moving through time puts a story or a trail away, for each has years of its own; a place stays open. */
function moveTo(next: Year) {
  player.pause(true);
  if (activeDossier || activeTrail) closeAll();
  year = next;
}
function settleOn(next: Year) {
  moveTo(next);
  syncUrl("replace");
  if (groundPin === null) return;
  const keep = activePolity !== null || activePolityEntry !== null || polityLoading;
  void drillGround(groundPin, next, "replace", 4.2, false, keep);
}
const nextYearTo = (by: 1 | -1) => (year + by === 0 ? by : Math.max(FIRST_YEAR, Math.min(LAST_YEAR, year + by))) as Year;

function goTo(next: Year, look: MapLens) {
  selectLens(look);
  travelTo(next);
}

function buildUrlQuery(): string {
  const params = new URLSearchParams();
  params.set("year", String(year));
  params.set("lens", lens);
  if (activeTrail) {
    params.set("trail", activeTrail.slug);
    params.set("step", String(trailStopIdx + 1));
  } else if (activeDossier && studioMode !== "closed") {
    params.set("dossier", activeDossier.slug);
  } else if ((activePolity || activePolityEntry) && studioMode !== "closed") {
    const slug = activePolity?.slug ?? activePolityEntry?.slug;
    if (slug) params.set("polity", slug);
  } else if (groundPin && studioMode !== "closed") {
    const lat = Math.round(groundPin[1] * 1000) / 1000;
    const lon = Math.round(groundPin[0] * 1000) / 1000;
    params.set("ground", `${lat},${lon}`);
  }
  return `/atlas?${params.toString()}`;
}

function syncUrl(mode: "push" | "replace" = "replace") {
  if (typeof window === "undefined") return;
  const target = buildUrlQuery();
  if (mode === "push") pushState(target, {});
  else replaceState(target, {});
}

function selectLens(next: MapLens) {
  lens = next;
  if (next === "voices" || next === "craft") {
    void ensureArchivesLoaded(next);
  }
  syncUrl("replace");
}

async function loadDossier(slug: string): Promise<Dossier | null> {
  const cached = dossierCache.get(slug);
  if (cached) return cached;
  const res = await fetch(dataUrl(`/api/v1/dossiers/${slug}.json`));
  if (!res.ok) return null;
  const parsed = DossierSchema.parse(await res.json());
  dossierCache.set(slug, parsed);
  return parsed;
}

/** A record that could not be fetched is treated as one that is not there. */
function unreadable(err: unknown): null {
  console.error("A record could not be read", err);
  return null;
}

function giveUpOn(what: "story" | "realm" | "trail") {
  studioMode = "closed";
  couldNotOpen = what;
}

async function openDossier(
  slug: string,
  jumpYear?: Year,
  historyMode: "push" | "replace" = "push",
  focusCoords?: Coords,
  focusZoom?: number,
): Promise<boolean> {
  const seq = ++fetchSeq;
  clearGroundState();
  clearPolityState();
  clearTrailState();
  couldNotOpen = null;
  if (jumpYear !== undefined) year = jumpYear;
  const loaded = await loadDossier(slug).catch(unreadable);
  if (seq !== fetchSeq) return false;
  if (!loaded) {
    if (activeDossier === null) giveUpOn("story");
    return false;
  }
  activeDossier = loaded;
  if (jumpYear === undefined) year = loaded.focalYear;
  if (studioMode === "closed") studioMode = "split";
  highlightedArcId = null;
  flyTarget = {
    coords: focusCoords ?? loaded.coords,
    zoom: focusZoom ?? loaded.zoom,
    nonce: ++nonce,
  };
  syncUrl(historyMode);
  return true;
}

async function drillGround(
  coords: Coords,
  targetYear: Year = year,
  historyMode: "push" | "replace" = "push",
  zoom = 4.2,
  fly = true,
  keepPolity = false,
): Promise<void> {
  const seq = ++groundSeq;
  activeDossier = null;
  clearTrailState();
  highlightedArcId = null;
  if (!keepPolity) clearPolityState();
  if (targetYear !== year) year = targetYear;
  groundPin = coords;
  studioMode = "split";
  groundLoading = true;
  if (fly) {
    flyTarget = { coords, zoom, nonce: ++nonce };
  }
  syncUrl(historyMode);
  try {
    const [loadedArchives] = await Promise.all([
      ensureArchivesLoaded("all"),
      ensurePeoplesLoaded(),
    ]);
    if (seq !== groundSeq) return;
    const result = await queryGround(coords, targetYear, {
      index: hydratedIndex,
      trails: hydratedIndex.trails,
      entities,
      cities,
      languages: peoples,
      archives: loadedArchives,
      dossiers: hydratedIndex.dossiers,
    });
    if (seq !== groundSeq) return;
    activeGround = result;
  } finally {
    if (seq === groundSeq) groundLoading = false;
  }
}

async function openPolity(
  slugOrName: string,
  clickedCoords?: Coords,
  targetYear?: Year,
  historyMode: "push" | "replace" = "push",
): Promise<void> {
  const seq = ++politySeq;
  activeDossier = null;
  clearTrailState();
  highlightedArcId = null;
  polityLoading = true;
  activePolity = null;
  activeSheet = null;
  activePolityEntry = null;
  couldNotOpen = null;
  studioMode = "split";
  const resolvedYear = targetYear ?? year;
  if (targetYear !== undefined) year = targetYear;

  try {
    const entry = await findPolityEntry(slugOrName).catch(unreadable);
    if (seq !== politySeq) return;
    if (!entry) {
      polityLoading = false;
      if (clickedCoords) {
        await drillGround(clickedCoords, resolvedYear, historyMode, 4.2, true, false);
      } else {
        giveUpOn("realm");
      }
      return;
    }
    activePolityEntry = entry;
    const focusCoords = clickedCoords ?? entry.coords;
    const briefPromise = entry.slug ? loadPolityBrief(entry.slug) : Promise.resolve(null);
    void drillGround(
      focusCoords,
      resolvedYear,
      historyMode,
      clickedCoords ? 4.2 : 3.8,
      true,
      true,
    );
    const record = await briefPromise;
    if (seq !== politySeq) return;
    activePolity = record?.brief ?? null;
    activeSheet = record?.sheet ?? null;
  } finally {
    if (seq === politySeq) polityLoading = false;
  }
}

async function loadTrail(slug: string): Promise<OriginTrail | null> {
  const cached = trailCache.get(slug);
  if (cached) return cached;
  const res = await fetch(dataUrl(`/api/v1/trails/${encodeURIComponent(slug)}.json`));
  if (!res.ok) return null;
  const parsed = OriginTrailSchema.parse(await res.json());
  trailCache.set(slug, parsed);
  return parsed;
}

async function startTrail(slug: string, stepIdx = 0, historyMode: "push" | "replace" = "push") {
  const seq = ++trailSeq;
  couldNotOpen = null;
  const found = await loadTrail(slug).catch(unreadable);
  if (seq !== trailSeq) return;
  if (!found) {
    couldNotOpen = "trail";
    return;
  }
  clearGroundState();
  clearPolityState();
  activeDossier = null;
  studioMode = "closed";
  activeTrail = found;
  const bounded = Math.max(0, Math.min(found.stops.length - 1, stepIdx));
  trailStopIdx = bounded;
  const stop = found.stops[bounded];
  if (stop) {
    year = stop.year;
    lens = found.lenses[0] ?? "routes";
    if (lens === "voices" || lens === "craft") void ensureArchivesLoaded(lens);
    flyTarget = { coords: stop.coords, zoom: 3.1, nonce: ++nonce };
  }
  syncUrl(historyMode);
}

function jumpTrailStep(nextIdx: number) {
  if (!activeTrail) return;
  const bounded = Math.max(0, Math.min(activeTrail.stops.length - 1, nextIdx));
  trailStopIdx = bounded;
  const stop = activeTrail.stops[bounded];
  if (stop) {
    year = stop.year;
    flyTarget = { coords: stop.coords, zoom: 3.3, nonce: ++nonce };
  }
  syncUrl("replace");
}

function handleSelectBeacon(beacon: StoryBeacon, historyMode: "push" | "replace" = "push") {
  lens = beacon.lenses[0] ?? lens;
  if (lens === "voices" || lens === "craft") void ensureArchivesLoaded(lens);
  void openDossier(beacon.dossierSlug, beacon.year, historyMode);
}

function handleSelectCity(city: HistoricalCity) {
  clearTrailState();
  const peak = [...city.samples].sort((a, b) => b[1] - a[1])[0] ?? city.samples[0];
  const targetYear = peak?.[0] ?? year;
  lens = "peoples";
  void drillGround(city.coords, targetYear, "push", 5.2, true, false);
}

function surprise(historyMode: "push" | "replace") {
  const pick = pickSurpriseBeacon(hydratedIndex.beacons, lens, activeDossier?.slug, recentSurprises);
  if (!pick) return;
  recentSurprises = [pick.dossierSlug, ...recentSurprises.filter((s) => s !== pick.dossierSlug)].slice(0, 8);
  handleSelectBeacon(pick, historyMode);
}

function handleSurpriseMe() {
  surprise("push");
}

// The installed app's "Surprise me" shortcut opens /?surprise. The story replaces that address, so
// Back never draws a second surprise; it waits for the story beacons if they are still loading.
let surpriseOnArrival = $state(false);
$effect(() => {
  if (!surpriseOnArrival || hydratedIndex.beacons.length === 0) return;
  surpriseOnArrival = false;
  surprise("replace");
});

function handleSelectEntityHit(entity: EntitySummary) {
  year = entity.focalYear;
  if (entity.coords) {
    flyTarget = { coords: entity.coords, zoom: 4.4, nonce: ++nonce };
  } else {
    void openDossier(entity.primaryDossierSlug, entity.focalYear);
  }
  peekSlug = entity.slug;
}

async function handleSelectArchiveSpot(
  coords: Coords,
  spotYear: Year,
  targetLens: MapLens,
  dossierSlug?: string,
) {
  clearGroundState();
  clearTrailState();
  year = spotYear;
  lens = targetLens;
  if (targetLens === "voices" || targetLens === "craft") void ensureArchivesLoaded(targetLens);
  if (dossierSlug && (await openDossier(dossierSlug, spotYear, "push", coords, 4.6))) {
    return;
  }
  flyTarget = { coords, zoom: 4.6, nonce: ++nonce };
  syncUrl("push");
}

function handleSelectSearchHit(hit: SearchHit) {
  switch (hit.kind) {
    case "trail":
      startTrail(hit.slug ?? hit.id.replace(/^trail:/, ""));
      return;
    case "dossier":
      void openDossier(hit.dossierSlug ?? hit.slug ?? hit.id.replace(/^dossier:/, ""), hit.year);
      return;
    case "entity": {
      const slug = hit.entitySlug ?? hit.slug ?? hit.id.replace(/^entity:/, "");
      const found = entities.find((e) => e.slug === slug);
      if (found) {
        handleSelectEntityHit(found);
      } else {
        if (hit.year !== undefined) year = hit.year;
        if (hit.coords) {
          flyTarget = { coords: hit.coords, zoom: 4.4, nonce: ++nonce };
        } else if (hit.dossierSlug) {
          void openDossier(hit.dossierSlug, hit.year);
        }
        peekSlug = slug;
      }
      return;
    }
    case "polity": {
      lens = "peoples";
      const targetYear = hit.year ?? year;
      void openPolity(hit.slug ?? hit.title, hit.coords, targetYear, "push");
      return;
    }
    case "city": {
      lens = "peoples";
      const city = cities.find((c) => `city:${c.name}:${c.country}` === hit.id);
      const peak = city
        ? ([...city.samples].sort((a, b) => b[1] - a[1])[0] ?? city.samples[0])
        : undefined;
      const targetYear = peak?.[0] ?? hit.year ?? year;
      const coords = city?.coords ?? hit.coords;
      if (coords) void drillGround(coords, targetYear, "push", 5.0, true);
      else {
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "language": {
      lens = "peoples";
      const targetYear = hit.year ?? year;
      if (hit.coords) void drillGround(hit.coords, targetYear, "push", 4.6, true);
      else {
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "letter": {
      void ensureArchivesLoaded("voices");
      const targetYear = hit.year ?? year;
      if (hit.coords) void handleSelectArchiveSpot(hit.coords, targetYear, "voices", hit.dossierSlug);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      else {
        lens = "voices";
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "volume":
      void ensureArchivesLoaded("voices");
      lens = "voices";
      if (hit.dossierSlug) void openDossier(hit.dossierSlug, hit.year);
      else {
        if (hit.year !== undefined) year = hit.year;
        syncUrl("push");
      }
      return;
    case "book": {
      void ensureArchivesLoaded("voices");
      const targetYear = hit.year ?? year;
      if (hit.coords) void handleSelectArchiveSpot(hit.coords, targetYear, "craft", hit.dossierSlug);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      else {
        lens = "craft";
        year = targetYear;
        syncUrl("push");
      }
      return;
    }
    case "table":
      void ensureArchivesLoaded("voices");
      lens = "craft";
      if (hit.dossierSlug) void openDossier(hit.dossierSlug, hit.year);
      else if (hit.coords) void drillGround(hit.coords, hit.year ?? year, "push", 4.6, true);
      return;
    case "artifact": {
      void ensureArchivesLoaded("craft");
      const targetYear = hit.year ?? year;
      if (hit.coords) void handleSelectArchiveSpot(hit.coords, targetYear, "craft", hit.dossierSlug);
      else if (hit.dossierSlug) void openDossier(hit.dossierSlug, targetYear);
      if (hit.entitySlug) peekSlug = hit.entitySlug;
      return;
    }
  }
}

function applyUrlState(search: string) {
  const params = new URLSearchParams(search);
  const qYear = Number(params.get("year"));
  const parsedYear = YearSchema.safeParse(qYear);
  if (parsedYear.success) year = parsedYear.data;

  const parsedLens = MapLensSchema.safeParse(params.get("lens"));
  if (parsedLens.success) {
    lens = parsedLens.data;
    if (lens === "voices" || lens === "craft") void ensureArchivesLoaded(lens);
  }

  if (params.has("surprise")) {
    surpriseOnArrival = true;
    return;
  }

  const qTrail = params.get("trail");
  if (qTrail) {
    const qStep = Math.max(1, Number(params.get("step") ?? "1")) - 1;
    void startTrail(qTrail, qStep, "replace");
    return;
  }

  const qDossier = params.get("dossier");
  if (qDossier) {
    clearGroundState();
    clearPolityState();
    studioMode = "split";
    void openDossier(qDossier, parsedYear.success ? parsedYear.data : undefined, "replace");
    return;
  }

  const qPolity = params.get("polity");
  if (qPolity) {
    void openPolity(
      qPolity,
      undefined,
      parsedYear.success ? parsedYear.data : undefined,
      "replace",
    );
    return;
  }

  const qGround = params.get("ground");
  if (qGround) {
    const parts = qGround.split(",").map((s) => Number(s.trim()));
    const parsedCoords =
      parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])
        ? CoordsSchema.safeParse([parts[1], parts[0]])
        : null;
    if (parsedCoords?.success) {
      void drillGround(
        parsedCoords.data,
        parsedYear.success ? parsedYear.data : year,
        "replace",
        4.2,
        true,
        false,
      );
      return;
    }
  }

  closeAll();
}

function closeAll() {
  activeDossier = null;
  clearTrailState();
  clearGroundState();
  clearPolityState();
  studioMode = "closed";
}

onMount(() => {
  applyUrlState(window.location.search);
  // The map needs cities now. The entity list (322 KB, for search, peek cards and the realm panel's
  // entity links) and the language points (279 KB, drawn only by the peoples lens) are only needed
  // once the reader does something, so a plain visit never pays for them; a link that opens
  // straight into a story, trail or year loads them at once.
  // "click" is included because screen readers in browse mode send a click and nothing else.
  const idle = () =>
    new Promise<void>((resolve) => {
      if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 3000 });
      else setTimeout(resolve, 1500);
    });
  const loadEntities = async () => {
    const res = await fetch(dataUrl("/api/v1/entities-index.json"));
    if (res.ok) entities = EntitySummariesSchema.parse(await res.json());
  };
  const deepLinked = window.location.search.length > 1;
  const firstTouch = ["pointerdown", "keydown", "wheel", "touchstart", "focusin", "click"] as const;
  const onFirstTouch = () => {
    for (const type of firstTouch) window.removeEventListener(type, onFirstTouch, true);
    void idle().then(() => Promise.all([loadEntities(), ensurePeoplesLoaded()]));
  };
  if (!deepLinked) {
    for (const type of firstTouch) window.addEventListener(type, onFirstTouch, { capture: true, passive: true });
  }
  const qTrailInitial = new URLSearchParams(window.location.search).get("trail");
  void Promise.all([
    ...(data.index.beacons.length === 0
      ? [
          fetch(dataUrl("/api/v1/beacons.json")).then(async (res) => {
            if (!res.ok) return;
            fetchedBeacons = BeaconsIndexSchema.parse(await res.json()).beacons;
          }),
        ]
      : []),
    ...(data.index.trails.length === 0
      ? [
          fetch(dataUrl("/api/v1/trails-index.json"))
            .then(async (res) => {
              if (!res.ok) return;
              fetchedTrails = TrailsIndexSchema.parse(await res.json()).trails;
              if (qTrailInitial && !activeTrail) applyUrlState(window.location.search);
            })
            .finally(() => {
              trailsLoaded = true;
            }),
        ]
      : []),
    fetch(dataUrl("/api/v1/global-arcs.json")).then(async (res) => {
      if (res.ok) fetchedGlobalArcs = GlobalArcsSchema.parse(await res.json());
    }),
    fetch(dataUrl("/api/v1/cities.json")).then(async (res) => {
      if (res.ok) cities = HistoricalCitiesSchema.parse(await res.json());
    }),
    ...(deepLinked ? [idle().then(loadEntities), ensurePeoplesLoaded()] : []),
  ]).then(() => {
    if (groundPin !== null && activeGround?.source !== "d1") {
      const keep = activePolity !== null || activePolityEntry !== null || polityLoading;
      void drillGround(groundPin, year, "replace", 4.2, false, keep);
    }
  });
  return () => {
    for (const type of firstTouch) window.removeEventListener(type, onFirstTouch, true);
  };
});
</script>

<svelte:window
  onpopstate={() => {
    player.pause(true);
    applyUrlState(window.location.search);
  }}
/>

<SeoHead
  title="Historical World Map by Year, 3400 BCE to Today — Palimpsest"
  description="Pick any year and see who ruled where, with the cities, languages, trade routes, wars and faiths of the time on one interactive map."
  canonicalPath="/atlas"
  jsonLd={{
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "Historical world map by year",
        url: `${SITE_URL}/atlas`,
        publisher: PUBLISHER,
        isPartOf: WEBSITE,
      },
      breadcrumbLd([
        { name: "Palimpsest", path: "/" },
        { name: "Atlas", path: "/atlas" },
      ]),
    ],
  }}
/>

<div class="workbench">
  <AtlasTopBar
    index={hydratedIndex}
    {cities}
    {peoples}
    {entities}
    trails={hydratedIndex.trails}
    {archives}
    activeSlug={activeDossier?.slug ?? null}
    onSelectSearchHit={handleSelectSearchHit}
    onSelectDossier={(slug, y) => {
      void openDossier(slug, y);
    }}
    onSelectTrail={(slug) => void startTrail(slug)}
    onSelectCity={handleSelectCity}
    onSelectEntity={handleSelectEntityHit}
    onSelectArchiveSpot={(coords, spotYear, targetLens, dossierSlug) => {
      void handleSelectArchiveSpot(coords, spotYear, targetLens, dossierSlug);
    }}
    onSurpriseMe={handleSurpriseMe}
  />

  <main class="stage">
    <div class="lenses"><LensRow {lens} onSelect={selectLens} /></div>

    <section class="map-pane">
      <GlobeStage
        index={hydratedIndex}
        {cities}
        {peoples}
        {archives}
        {conflicts}
        {beliefs}
        {voices}
        {discoveries}
        {year}
        {lens}
        {activeDossier}
        activePolityName={activePolity?.name ?? activePolityEntry?.name ?? null}
        {activeTrail}
        {trailStopIdx}
        {highlightedArcId}
        {flyTarget}
        {groundPin}
        onDrillGround={(coords, land) => {
          landSpot = land ? coords : null;
          void drillGround(coords);
        }}
        onSelectPolity={(name, coords) => {
          void openPolity(name, coords);
        }}
        onSelectDossier={(slug, y) => {
          void openDossier(slug, y);
        }}
        onPeekEntity={(slug) => (peekSlug = slug)}
        readingItems={readingShown && lens !== "peoples" ? reading.items : []}
        {hoveredItemId}
        {chosenItem}
        onChooseItem={chooseItem}
        cargo={readingShown ? reading.cargo : []}
        onSelectCargo={followCargo}
        onViewChange={(view) => (mapView = view)}
        stop={player.heading}
        stopReached={player.arrived}
        onChooseStop={chooseEntry}
      />

    </section>

    <div class="time">
      <div class="when">
        <output class="year">{Math.abs(year)}{#if year < 1000}<small>{year < 0 ? "BCE" : "CE"}</small>{/if}</output>
        <p class="acts">
          <button type="button" class="play" class:spare={openName !== null} onclick={togglePlay}>{player.playing ? "Pause" : "Play"}</button>
          <span class="nudge">
            <button type="button" aria-label="Earlier by one year" onclick={() => settleOn(nextYearTo(-1))}>‹ Earlier</button><button type="button" aria-label="Later by one year" onclick={() => settleOn(nextYearTo(1))}>Later ›</button>
          </span>
          {#if openName}<a class="open" href="#beside">{openName}</a>{/if}
          <span class="count" class:hushed={openName !== null}>{tally}</span>
        </p>
      </div>
      <TimeLine {year} stories={storyYears} onInput={moveTo} onCommit={settleOn} />
    </div>

    <section class="side-pane" id="beside" aria-label="Beside the map" bind:this={sidePaneEl}>
      {#if activeTrail}
        <TrailPanel
          trail={activeTrail}
          at={trailStopIdx}
          back={yearLabel(year)}
          onBack={backToYear}
          onStep={jumpTrailStep}
          onSelectDossier={(slug) => void openDossier(slug)}
          onPeekEntity={(slug) => (peekSlug = slug)}
        />
      {:else if activeDossier !== null && studioMode !== "closed"}
        <StoryPanel
          dossier={activeDossier}
          back={yearLabel(year)}
          onBack={backToYear}
          onPeekEntity={(slug) => (peekSlug = slug)}
          onOpenRealm={(slug) => void openPolity(slug)}
          onHoverArc={(id) => (highlightedArcId = id)}
          onFlyTo={showOnMap}
        />
      {:else if studioMode === "split"}
        {@const realmOpen = activePolity !== null || activePolityEntry !== null || polityLoading}
        {#if realmOpen}
          <RealmPanel
            entry={activePolityEntry}
            brief={activePolity}
            sheet={activeSheet}
            tone={tones.get(activePolityEntry?.name ?? "") ?? 0}
            loading={polityLoading}
            {year}
            reigns={side?.reigns ?? []}
            back={yearLabel(year)}
            onBack={backToYear}
            onPeekEntity={(slug) => (peekSlug = slug)}
            onJumpYear={settleOn}
          />
        {/if}
        {#if groundPin !== null}
          <GroundPanel
            ground={activeGround}
            under={realmOpen}
            onLand={landSpot?.join() === groundPin.join()}
            loading={groundLoading}
            {year}
            trails={hydratedIndex.trails}
            back={yearLabel(year)}
            onBack={backToYear}
            onSelectYear={settleOn}
            onGo={(coords) => void drillGround(coords)}
            onSelectDossier={(slug, y) => void openDossier(slug, y)}
            onPeekEntity={(slug) => (peekSlug = slug)}
            onSelectPolity={(slug, y) => void openPolity(slug, groundPin ?? undefined, y)}
            onSelectTrail={(slug) => void startTrail(slug)}
          />
        {/if}
      {:else if player.playing}
        <PlayPanel {lens} {year} place={placeInView(mapView)} passed={player.passed} onChoose={chooseEntry} onPause={togglePlay} />
      {:else}
        {#if couldNotOpen}
          <p class="side-note missed" role="status">That {couldNotOpen} could not be opened. Check the link or your connection and try again.</p>
        {/if}
        {#if lens === "peoples"}
          <YearPanel
            {year}
            lead={readingLoading ? "Reading the map." : reading.lead}
            realms={realmList}
            {side}
            {tones}
            onOpenRealm={(slug) => void openPolity(slug)}
            onPeekEntity={(slug) => (peekSlug = slug)}
            onGoTo={goTo}
          />
        {:else}
          <LensReading
            {lens}
            {year}
            {reading}
            loading={readingLoading}
            onHover={(id) => (hoveredItemId = id)}
            onChoose={chooseItem}
            onFollow={followCargo}
            onTravel={travelTo}
            onWholeWorld={showWholeWorld}
          />
        {/if}
        <SidePart name="Stories near this year">
          <ul>
            {#each nearYear as d (d.slug)}
              {@const picture = side?.pictures[d.slug]}
              <SideRow title={bareTitle(d.title)} note={`${yearLabel(d.focalYear)}, ${REGION_LABELS[d.region]}`} href={`/dossier/${d.slug}`} onOpen={() => void openDossier(d.slug, d.focalYear)}>
                {#snippet look()}{#if picture}<Thumb src={picture} />{/if}{/snippet}
              </SideRow>
            {/each}
          </ul>
        </SidePart>
        <p class="hint">Press anywhere on land to see everyone who has held that ground.</p>
        <LensChronicle {lens} {year} place={placeInView(mapView)} {entries} onChoose={chooseEntry} />
        {#if tableObjects.length > 0}
          <SidePart name="Follow a thing on your table" note="Each one crossed the world to reach it.">
            <p class="things">
              {#each tableObjects as item (item.slug)}<button type="button" onclick={() => void startTrail(item.trail.slug)}>{item.label}</button>{/each}
            </p>
          </SidePart>
        {/if}
        <p class="onward"><a href={`/culture?year=${year}`}>What people wrote, painted and sang in {yearLabel(year)}</a><a href="/trail">Every trail</a></p>
      {/if}
    </section>
  </main>
  <div class="foot"><SiteFooter /></div>

  {#if peekSlug !== null}
    <PeekCardPopover
      slug={peekSlug}
      initialSummary={peekSummary}
      onClose={() => (peekSlug = null)}
      onSelectEntity={(next) => (peekSlug = next)}
      onSelectDossier={(slug, y) => {
        void openDossier(slug, y);
      }}
      onFlyTo={(coords, zoom = 4.6) => {
        flyTarget = { coords, zoom, nonce: ++nonce };
      }}
    />
  {/if}
</div>

<style>
  .missed {
    margin: 0 0 24px;
  }
  .workbench {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    overflow: hidden;
    background: var(--paper);
  }
  .stage {
    --side: clamp(340px, 27vw, 440px);

    flex: 1;
    display: grid;
    grid-template: "map lenses" auto "map side" minmax(0, 1fr) "time side" 126px / minmax(0, 1fr) var(--side);
    min-height: 0;
  }
  .map-pane {
    grid-area: map;
    position: relative;
    min-width: 0;
  }
  .lenses {
    grid-area: lenses;
    padding: 6px var(--page-x) 0 20px;
  }
  .side-pane {
    grid-area: side;
    --under: 48px;

    padding: 30px var(--page-x) var(--under) 28px;
    border-left: 1px solid var(--line);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .time {
    grid-area: time;
    display: grid;
    grid-template-columns: 264px minmax(0, 1fr);
    gap: 28px;
    padding: 16px 28px 0 var(--page-x);
    border-top: 1px solid var(--line);
  }
  .foot {
    display: none;
  }
  .year {
    display: block;
    font: var(--type-timeyear);
    letter-spacing: -0.05em;
    white-space: nowrap;
  }
  .year small {
    margin-left: 0.6em;
    font: var(--type-label);
    line-height: 1;
    letter-spacing: 0;
  }
  p {
    margin: 0;
  }
  .acts {
    display: flex;
    align-items: baseline;
    gap: 16px;
    font-family: var(--sans);
    font-size: var(--fs-ui);
    white-space: nowrap;
  }
  button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    cursor: pointer;
  }
  .play {
    min-height: 36px;
    font-weight: 500;
  }
  .play:hover,
  .open:hover,
  .nudge button:hover,
  .things button:hover,
  .onward a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  /* In words, because years BCE count down as time goes on and a bare arrow then looks wrong. */
  .nudge {
    display: flex;
    gap: 14px;
  }
  .nudge button {
    min-height: 36px;
    font-weight: 500;
  }
  .count {
    color: var(--muted);
  }
  /* On a wide screen what is open stands beside the map already. */
  .open {
    display: none;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .hint {
    margin-top: 30px;
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--muted);
  }
  .things {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 18px;
    font-family: var(--serif);
  }
  .things button {
    min-height: 36px;
    font-size: var(--fs-item);
  }
  .onward {
    display: grid;
    gap: 14px;
    margin-top: 38px;
    padding-top: 20px;
    border-top: 1px solid var(--line);
    font: var(--type-word);
  }
  .onward a {
    color: inherit;
    text-decoration: none;
  }
  /* A phone reads it as one page: the map, time under it, and the telling below. */
  @media (max-width: 860px) {
    .workbench {
      display: block;
      height: auto;
      overflow: visible;
    }
    .stage {
      display: block;
    }
    .lenses {
      padding: 0 calc(var(--page-x) - 8px);
      border-bottom: 1px solid var(--line);
    }
    .map-pane {
      height: calc(100svh - var(--header-h) - 53px - 172px);
      min-height: 300px;
    }
    .time {
      display: block;
      padding: 12px var(--page-x) 0;
      border: 0;
    }
    .when {
      display: flex;
      align-items: baseline;
      gap: 14px;
    }
    .acts {
      flex: 1;
      min-width: 0;
      gap: 10px;
    }
    .play {
      order: 3;
      min-height: var(--touch);
    }
    .nudge {
      order: 2;
      gap: 8px;
      margin-left: auto;
    }
    .nudge button {
      min-height: var(--touch);
    }
    /* With something open there is room for its name or for Play, and its name leads on. */
    .spare {
      display: none;
    }
    .open {
      display: block;
      min-width: 0;
      overflow: hidden;
      font-weight: 500;
      text-overflow: ellipsis;
      text-decoration: underline 1px var(--muted);
      text-underline-offset: 5px;
    }
    .hushed {
      display: none;
    }
    .side-pane {
      --under: 0px;

      padding: 32px var(--page-x) 0;
      border: 0;
      overflow: visible;
      scroll-margin-top: 0;
    }
    .foot {
      display: block;
    }
  }
  @media (max-width: 385px) {
    .count {
      display: none;
    }
  }
</style>
