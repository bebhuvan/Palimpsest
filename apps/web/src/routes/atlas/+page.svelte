<script lang="ts">
import CultureDoor from "#lib/components/CultureDoor.svelte";
import Icon from "#lib/components/Icon.svelte";
import {
  type ArchivesIndex,
  BeaconsIndexSchema,
  type ConnectionArc,
  type Coords,
  CoordsSchema,
  type Dossier,
  DossierSchema,
  type DossierSummary,
  EntitySummariesSchema,
  type EntitySummary,
  formatYear,
  GlobalArcsSchema,
  type GroundDrillResponse,
  type HistoricalBeliefSite,
  HistoricalBeliefSitesSchema,
  isYearInSpan,
  HistoricalCitiesSchema,
  type HistoricalCity,
  type HistoricalConflict,
  HistoricalDiscoveriesSchema,
  type HistoricalDiscovery,
  type HistoricalVoice,
  HistoricalVoicesSchema,
  type LanguagePoint,
  LanguagePointsSchema,
  type LensSpans,
  LensSpansSchema,
  MAP_LENSES,
  type MapLens,
  MapLensSchema,
  type MuseumArchivesShard,
  MuseumArchivesShardSchema,
  type OriginTrail,
  OriginTrailSchema,
  type OriginTrailSummary,
  type PolityBrief,
  type PolityIndexEntry,
  REGION_LABELS,
  type SearchHit,
  type VoicesArchivesShard,
  VoicesArchivesShardSchema,
  type VolumesArchivesShard,
  VolumesArchivesShardSchema,
  type StoryBeacon,
  TrailsIndexSchema,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { onDestroy, onMount } from "svelte";
import { pushState, replaceState } from "$app/navigation";
import { dataUrl, SITE_URL } from "#lib/api.ts";
import AtlasTopBar from "#lib/components/AtlasTopBar.svelte";
import DossierStudio from "#lib/components/DossierStudio.svelte";
import GlobeStage from "#lib/components/GlobeStage.svelte";
import GroundDrillPanel from "#lib/components/GroundDrillPanel.svelte";
import LensChronicle from "#lib/components/LensChronicle.svelte";
import LensPanel from "#lib/components/LensPanel.svelte";
import LensReading from "#lib/components/LensReading.svelte";
import PlayPanel from "#lib/components/PlayPanel.svelte";
import YearColumn from "#lib/components/YearColumn.svelte";
import PolityStudio from "#lib/components/PolityStudio.svelte";
import { bareTitle, countWord } from "#lib/dossier-view.ts";
import { LENS_NAME } from "#lib/glaze.ts";
import { pickSurpriseBeacon, scoreDossierForYearAndLens } from "#lib/lens-focus.ts";
import { type ChronicleEntry, chronicle, journey } from "#lib/lens-chronicle.ts";
import { type CargoLeg, type MapView, placeInView, type ReadingItem, readLens } from "#lib/lens-reading.ts";
import { Playback } from "#lib/playback.svelte.ts";
import PeekCardPopover from "#lib/components/PeekCardPopover.svelte";
import SeoHead from "#lib/components/SeoHead.svelte";
import TimeScrubber from "#lib/components/TimeScrubber.svelte";
import {
  findPolityEntry,
  loadAllConflicts,
  loadPolitiesIndex,
  loadPolityBrief,
  queryGround,
} from "#lib/runtime-client.ts";
import { breadcrumbLd, PUBLISHER, WEBSITE } from "#lib/structured-data.ts";
import { coverage, FIRST_YEAR, yearLabel } from "#lib/time-bar.ts";
import type { PageData } from "./$types";

interface Props {
  data: PageData;
}

const { data }: Props = $props();

type SheetSnap = "peek" | "half" | "full";
// Phone sheet geometry; the CSS for .workbench[data-sheet] uses the same three heights.
const SHEET_PEEK_PX = 52;
const SHEET_HALF_FRACTION = 0.42;
const MOBILE_HEADER_PX = 60;
const SHEET_DRAG_SLOP_PX = 6;
const SHEET_FLICK_PX_PER_MS = 0.5;


let year = $state<Year>(1543);
let lens = $state<MapLens>("routes");
let activeDossier = $state.raw<Dossier | null>(null);
let activeTrail = $state.raw<OriginTrail | null>(null);
let trailStopIdx = $state(0);
let studioMode = $state<"split" | "closed">("closed");
let mobileSnap = $state<SheetSnap>("peek");
// Phone layout: the year dock rides on top of the story sheet; both are measured or dragged here.
let dockHeight = $state(150);
let sidePaneEl = $state<HTMLElement | null>(null);
let dragSheetPx = $state<number | null>(null);
let sheetDrag: {
  startY: number;
  startPx: number;
  samples: { y: number; t: number }[];
  target: HTMLElement;
  pointerId: number;
} | null = null;
// A drag ends with a click on some browsers and not on others; a click this soon after a drag is
// the drag's own and must not also open a link or cycle the sheet.
let suppressClickUntil = 0;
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
let activePolityEntry = $state.raw<PolityIndexEntry | null>(null);
let polityLoading = $state(false);
let hostBrief = $state.raw<PolityBrief | null>(null);
let hostBriefLoading = $state(false);
let drillMode = $state(false);
/** The map across the whole width, both side columns folded away (desktop; the toolbar's last button). */
let fullMap = $state(false);
// Opening anything in the side pane (a story, a realm, a ground report, or the same story again
// by Back) brings the columns back, or it would open out of sight. Turning full map on with a
// panel already open still folds it away: none of these change then.
$effect(() => {
  const opened = studioMode !== "closed" && (activeDossier ?? activePolity ?? activePolityEntry ?? groundPin);
  if (opened) fullMap = false;
});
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
let hostBriefSeq = 0;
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
  activePolityEntry = null;
  polityLoading = false;
}

function clearHostBriefState() {
  hostBriefSeq += 1;
  hostBrief = null;
  hostBriefLoading = false;
}

async function loadHostBriefForDossier(dossier: Dossier): Promise<void> {
  const slug = dossier.hostPolitySlug;
  if (!slug) {
    clearHostBriefState();
    return;
  }
  const seq = ++hostBriefSeq;
  hostBrief = null;
  hostBriefLoading = true;
  void ensureConflictsLoaded();
  try {
    const brief = await loadPolityBrief(slug);
    if (seq !== hostBriefSeq) return;
    hostBrief = brief;
  } finally {
    if (seq === hostBriefSeq) hostBriefLoading = false;
  }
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
    .slice(0, 5)
    .map((d) => ({ d, gap: d.focalYear - year })),
);
const nearRegions = $derived(new Set(nearYear.map((n) => n.d.region)).size);
const TABLE_OBJECTS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: "coffee-and-sugar", label: "Coffee" },
  { slug: "salt-caravans-and-monopolies", label: "Pinch of Salt" },
  { slug: "paper-and-print", label: "Sheet of Paper" },
  { slug: "glass-sand-cristallo-mirrors", label: "Mirror" },
  { slug: "soap-alkali-aleppo-castile", label: "Soap" },
  { slug: "chili-pepper-plot", label: "Chili Pepper" },
  { slug: "eyeglasses-optics-and-lenses", label: "Spectacles" },
  { slug: "how-zero-reached-you", label: "Digit Zero" },
];
const TABLE_OBJECT_SLUGS = new Set(TABLE_OBJECTS.map((o) => o.slug));

const trailBySlug = $derived(new Map(hydratedIndex.trails.map((t) => [t.slug, t])));
const tableObjects = $derived(
  TABLE_OBJECTS.flatMap((obj) => {
    const trail = trailBySlug.get(obj.slug);
    return trail ? [{ ...obj, trail }] : [];
  }),
);
const featuredTrails = $derived.by(() => {
  const nonTable = hydratedIndex.trails.filter((t) => !TABLE_OBJECT_SLUGS.has(t.slug));
  const pool = nonTable.length >= 8 ? nonTable : hydratedIndex.trails;
  const matched = pool.filter((t) => t.lenses.includes(lens));
  const rest = pool.filter((t) => !t.lenses.includes(lens));
  return [...matched, ...rest].slice(0, 8);
});
const gapLabel = (gap: number) =>
  gap === 0 ? "this year" : `${Math.abs(gap)} ${Math.abs(gap) === 1 ? "year" : "years"} ${gap > 0 ? "later" : "earlier"}`;

/* What each lens holds in each year. The realms and the span lists are asked for once the page is
   idle, out of first paint's way; the globe's labels share the realm index. */
let realmList = $state.raw<PolityIndexEntry[]>([]);
let lensSpans = $state.raw<LensSpans | null>(null);
onMount(() => {
  const load = () => {
    void loadPolitiesIndex().then((list) => (realmList = list));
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
const lensCounts = $derived(
  Object.fromEntries(MAP_LENSES.map((l) => [l, lensCoverage[l]?.[year - FIRST_YEAR] ?? null])) as Record<
    MapLens,
    number | null
  >,
);
const realms = $derived(lensCounts.peoples);

/** The time bar's shape: the chosen lens through all of history, or the stories until it loads. */
const storyCoverage = $derived(
  coverage([...hydratedIndex.beacons.map((b) => b.yearSpan), ...globalArcs.map((a) => a.yearSpan)]),
);
const density = $derived(lensCoverage[lens] ?? storyCoverage);
const LENS_UNIT: Record<MapLens, [string, string]> = {
  peoples: ["realm", "realms"],
  routes: ["route", "routes"],
  beliefs: ["place", "places"],
  shocks: ["shock", "shocks"],
  craft: ["tradition", "traditions"],
  voices: ["voice", "voices"],
};
const tally = $derived.by(() => {
  const n = lensCounts[lens];
  return n === null ? "" : `${n.toLocaleString("en")} ${LENS_UNIT[lens][n === 1 ? 0 : 1]}`;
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
  mobileSnap = "peek";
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
  mobileSnap = "peek";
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
  flyTarget = { coords: center as Coords, zoom: 2.05, nonce: ++nonce };
}

const followCargo = (leg: CargoLeg) => void startTrail(leg.slug, leg.stepIdx);

/* The list a story was opened from, kept as it stood, so the reading panel's pager steps along
   it even though opening a story moves the year and reorders "Stories near". */
let readingList = $state.raw<DossierSummary[]>([]);
const pager = $derived.by(() => {
  const slug = activeDossier?.slug;
  const index = readingList.findIndex((d) => d.slug === slug);
  if (index < 0) return undefined;
  const go = (i: number) => {
    const d = readingList[i];
    if (d) void openDossier(d.slug, d.focalYear);
  };
  return { index, total: readingList.length, onPrev: () => go(index - 1), onNext: () => go(index + 1) };
});

/** By chance: one story from this stretch of time that the list above does not already show. */
let chanceTurn = $state(0);
const chance = $derived.by(() => {
  const listed = new Set(nearYear.map((n) => n.d.slug));
  const pool = hydratedIndex.beacons.filter(
    (b) => Math.abs(b.year - year) <= 150 && !listed.has(b.dossierSlug),
  );
  const wide = pool.length > 0 ? pool : hydratedIndex.beacons.filter((b) => !listed.has(b.dossierSlug));
  return wide.length === 0 ? null : (wide[(Math.abs(year) * 7 + chanceTurn * 13) % wide.length] ?? null);
});

/** A story row's meta line: where, and its lens when it is seen through only one. */
const rowMeta = (d: DossierSummary) =>
  d.lenses.length === 1 && d.lenses[0]
    ? `${REGION_LABELS[d.region]} · ${LENS_NAME[d.lenses[0]]}`
    : REGION_LABELS[d.region];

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

$effect(() => {
  panelKey;
  sidePaneEl?.scrollTo({ top: 0 });
});

function cycleSheet() {
  mobileSnap = mobileSnap === "peek" ? "half" : mobileSnap === "half" ? "full" : "peek";
}

/** Pixel heights of the three resting points, matching the CSS for `data-sheet` below. */
function sheetSnapHeights(): Record<SheetSnap, number> {
  const vh = window.innerHeight;
  // The sheet's bottom padding is the phone's home-indicator inset; the CSS peek adds it too.
  const safeBottom = sidePaneEl ? Number.parseFloat(getComputedStyle(sidePaneEl).paddingBottom) || 0 : 0;
  const peek = SHEET_PEEK_PX + safeBottom;
  return {
    peek,
    half: Math.round(vh * SHEET_HALF_FRACTION),
    full: Math.max(peek, vh - MOBILE_HEADER_PX - dockHeight),
  };
}

/** True where the story sheet is drawn: phones upright and narrow tablets, not desktops or phones on their side. */
function sheetLayout(): boolean {
  return (
    window.matchMedia("(max-width: 860px)").matches &&
    !window.matchMedia("(max-height: 500px) and (orientation: landscape)").matches
  );
}

/** How much of the map the raised sheet hides on a phone. */
function coveredBottom(): number {
  if (!sheetLayout() || mobileSnap === "peek") return 0;
  // A sheet raised all the way leaves no map to centre on; the place waits where half would put it.
  const { half, peek } = sheetSnapHeights();
  return half - peek;
}

function onSheetHandleDown(event: PointerEvent) {
  if (!sheetLayout()) return;
  const startPx = sheetSnapHeights()[mobileSnap];
  sheetDrag = {
    startY: event.clientY,
    startPx,
    samples: [{ y: event.clientY, t: event.timeStamp }],
    target: event.currentTarget as HTMLElement,
    pointerId: event.pointerId,
  };
}

/** The peeking sheet is a grip as a whole: a finger can take it anywhere, not only by the bar. */
function onSheetPaneDown(event: PointerEvent) {
  if (mobileSnap === "peek") onSheetHandleDown(event);
}

function onSheetHandleMove(event: PointerEvent) {
  if (!sheetDrag) return;
  const dy = event.clientY - sheetDrag.startY;
  if (dragSheetPx === null && Math.abs(dy) < SHEET_DRAG_SLOP_PX) return;
  // Captured only once it is a drag, so a plain tap still reaches the link under the finger.
  if (!sheetDrag.target.hasPointerCapture(sheetDrag.pointerId)) {
    sheetDrag.target.setPointerCapture(sheetDrag.pointerId);
  }
  sheetDrag.samples.push({ y: event.clientY, t: event.timeStamp });
  // Keep ~100 ms of movement: one jittery frame must not decide whether a swipe was a flick.
  while (sheetDrag.samples.length > 2 && event.timeStamp - (sheetDrag.samples[0]?.t ?? 0) > 100) {
    sheetDrag.samples.shift();
  }
  const { peek, full } = sheetSnapHeights();
  dragSheetPx = Math.min(full, Math.max(peek, sheetDrag.startPx - dy));
}

function onSheetHandleUp() {
  const drag = sheetDrag;
  sheetDrag = null;
  if (!drag || dragSheetPx === null) return;
  const heights = sheetSnapHeights();
  const order: SheetSnap[] = ["peek", "half", "full"];
  const current = dragSheetPx;
  // A flick carries the sheet on in its direction; a slow release settles on the nearest stop.
  let next = order.reduce((best, snap) =>
    Math.abs(heights[snap] - current) < Math.abs(heights[best] - current) ? snap : best,
  );
  const first = drag.samples[0];
  const last = drag.samples[drag.samples.length - 1];
  const velocity = first && last && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
  if (Math.abs(velocity) > SHEET_FLICK_PX_PER_MS) {
    const upward = velocity < 0;
    const beyond = order.filter((snap) => (upward ? heights[snap] > current : heights[snap] < current));
    next = (upward ? beyond[0] : beyond[beyond.length - 1]) ?? next;
  }
  mobileSnap = next;
  dragSheetPx = null;
  suppressClickUntil = performance.now() + 400;
}

function onSheetHandleClick() {
  // Only a plain tap (or Enter) cycles the sheet, never the click that ends a drag.
  if (performance.now() < suppressClickUntil) return;
  cycleSheet();
}

/** A tap on the peeking sheet raises it to half, where its words can be read and its links used. */
function onSheetPaneClickCapture(event: MouseEvent) {
  const afterDrag = performance.now() < suppressClickUntil;
  if (!afterDrag && (mobileSnap !== "peek" || !sheetLayout())) return;
  event.preventDefault();
  event.stopPropagation();
  if (!afterDrag) mobileSnap = "half";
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
  clearHostBriefState();
  clearTrailState();
  if (jumpYear !== undefined) year = jumpYear;
  const loaded = await loadDossier(slug);
  if (!loaded || seq !== fetchSeq) return false;
  activeDossier = loaded;
  void loadHostBriefForDossier(loaded);
  if (jumpYear === undefined) year = loaded.focalYear;
  if (studioMode === "closed") studioMode = "split";
  mobileSnap = "half";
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
  clearHostBriefState();
  clearTrailState();
  highlightedArcId = null;
  if (!keepPolity) clearPolityState();
  if (targetYear !== year) year = targetYear;
  groundPin = coords;
  studioMode = "split";
  mobileSnap = "half";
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
  clearHostBriefState();
  clearTrailState();
  highlightedArcId = null;
  polityLoading = true;
  activePolity = null;
  activePolityEntry = null;
  studioMode = "split";
  mobileSnap = "half";
  void ensureConflictsLoaded();
  const resolvedYear = targetYear ?? year;
  if (targetYear !== undefined) year = targetYear;

  try {
    const entry = await findPolityEntry(slugOrName);
    if (seq !== politySeq) return;
    if (!entry) {
      polityLoading = false;
      if (clickedCoords) {
        await drillGround(clickedCoords, resolvedYear, historyMode, 4.2, true, false);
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
    const brief = await briefPromise;
    if (seq !== politySeq) return;
    activePolity = brief;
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
  const found = await loadTrail(slug);
  if (!found || seq !== trailSeq) return;
  clearGroundState();
  clearPolityState();
  clearHostBriefState();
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
  clearHostBriefState();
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

<div
  class="workbench"
  class:dragging={dragSheetPx !== null}
  data-sheet={mobileSnap}
  style:--dock-h={`${dockHeight}px`}
  style:--sheet-drag={dragSheetPx === null ? null : `${dragSheetPx}px`}
>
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

  <main class="stage" class:open={studioMode !== "closed"} class:full={fullMap}>
    <YearColumn {year} {realms} {lens} counts={lensCounts} compact={studioMode !== "closed"} onSelectLens={selectLens} />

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
        {drillMode}
        onToggleDrillMode={() => (drillMode = !drillMode)}
        {fullMap}
        onToggleFullMap={() => (fullMap = !fullMap)}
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
        readingItems={readingShown ? reading.items : []}
        {hoveredItemId}
        {chosenItem}
        onChooseItem={chooseItem}
        cargo={readingShown ? reading.cargo : []}
        onSelectCargo={followCargo}
        onViewChange={(view) => (mapView = view)}
        {coveredBottom}
        stop={player.heading}
        stopReached={player.arrived}
        onChooseStop={chooseEntry}
      />

      <LensPanel variant="line" {lens} counts={lensCounts} onSelectLens={selectLens} />

      {#if activeTrail}
        {@const activeStop = activeTrail.stops[trailStopIdx]}
        {#if activeStop}
          <aside class="trail-runner" aria-label="Origin trail">
            <div class="runner-head">
              <span class="gz-meta">Origin trail · {activeTrail.everydayItem}</span>
              <button
                type="button"
                class="gz-medal"
                onclick={() => {
                  clearTrailState();
                  syncUrl("replace");
                }}
                aria-label="Close trail"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <h2 class="runner-title">{activeTrail.title}</h2>
            <div class="stop-line">
              <span class="stop-year tabular">{formatYear(activeStop.year)}</span>
              <span class="gz-meta">Stop {trailStopIdx + 1} of {activeTrail.stops.length}, {activeStop.placeName}</span>
            </div>
            <h3 class="stop-title">{activeStop.headline}</h3>
            <p class="stop-detail">{activeStop.detail}</p>
            <div class="runner-actions">
              <button
                type="button"
                class="text-btn"
                disabled={trailStopIdx === 0}
                onclick={() => jumpTrailStep(trailStopIdx - 1)}
              >
                ← Previous
              </button>
              {#if activeStop.dossierSlug}
                {@const targetSlug = activeStop.dossierSlug}
                <button type="button" class="text-btn" onclick={() => void openDossier(targetSlug, activeStop.year)}>
                  Open dossier
                </button>
              {/if}
              {#if activeStop.entitySlug}
                {@const entitySlug = activeStop.entitySlug}
                <button type="button" class="text-btn" onclick={() => (peekSlug = entitySlug)}>
                  Open record
                </button>
              {/if}
              <a href={`/trail/${activeTrail.slug}`} class="text-btn">Full trail</a>
              <button
                type="button"
                class="gz-btn primary next-btn"
                disabled={trailStopIdx >= activeTrail.stops.length - 1}
                onclick={() => jumpTrailStep(trailStopIdx + 1)}
              >
                Next stop →
              </button>
            </div>
          </aside>
        {/if}
      {/if}
    </section>

    <section
      class="side-pane"
      aria-label="Side panel"
      bind:this={sidePaneEl}
      onpointerdown={onSheetPaneDown}
      onpointermove={onSheetHandleMove}
      onpointerup={onSheetHandleUp}
      onpointercancel={onSheetHandleUp}
      onclickcapture={onSheetPaneClickCapture}
    >
      {#if activeDossier !== null && studioMode !== "closed"}
        <DossierStudio
          dossier={activeDossier}
          activeLens={lens}
          backLabel={`Stories near ${yearLabel(year)}`}
          {pager}
          {hostBrief}
          {hostBriefLoading}
          {conflicts}
          {entities}
          onClose={() => {
            studioMode = "closed";
            highlightedArcId = null;
            syncUrl("push");
          }}
          onHoverArc={(id) => (highlightedArcId = id)}
          onFlyTo={(coords, zoom = 4.0) => {
            mobileSnap = "peek";
            flyTarget = { coords, zoom, nonce: ++nonce };
          }}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
          onSelectPolity={(slug, targetY) => {
            void openPolity(slug, undefined, targetY ?? year, "push");
          }}
          onPeekEntity={(slug) => (peekSlug = slug)}
          onJumpYear={(nextYear) => {
            year = nextYear;
            syncUrl("replace");
          }}
        />
      {:else if (activePolity !== null || activePolityEntry !== null || polityLoading) && studioMode === "split"}
        <PolityStudio
          brief={activePolity}
          loading={polityLoading}
          {year}
          activeLens={lens}
          ground={activeGround}
          {groundLoading}
          trails={hydratedIndex.trails}
          {conflicts}
          {entities}
          onClose={() => {
            clearPolityState();
            clearGroundState();
            studioMode = "closed";
            syncUrl("push");
          }}
          onSelectPolity={(slugOrName, targetY) => {
            void openPolity(slugOrName, undefined, targetY ?? year, "push");
          }}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
          onPeekEntity={(slug) => (peekSlug = slug)}
          onJumpYear={(nextYear) => {
            year = nextYear;
            syncUrl("replace");
            if (groundPin) void drillGround(groundPin, nextYear, "replace", 4.2, false, true);
          }}
          onDrillCoords={(nextCoords) => {
            void drillGround(nextCoords, year, "push", 4.2, true, false);
          }}
          onFlyTo={(coords, zoom = 4.2) => {
            mobileSnap = "peek";
            flyTarget = { coords, zoom, nonce: ++nonce };
          }}
          onSelectTrail={(slug) => {
            void startTrail(slug);
          }}
        />
      {:else if groundPin !== null && studioMode === "split"}
        <GroundDrillPanel
          ground={activeGround}
          onLand={landSpot?.join() === groundPin.join()}
          loading={groundLoading}
          {year}
          trails={hydratedIndex.trails}
          onClose={() => {
            clearGroundState();
            clearPolityState();
            studioMode = "closed";
            syncUrl("push");
          }}
          onSelectYear={(nextYear) => {
            year = nextYear;
            if (groundPin) void drillGround(groundPin, nextYear, "replace", 4.2, false);
          }}
          onDrillCoords={(nextCoords) => {
            void drillGround(nextCoords, year, "push", 4.2, true);
          }}
          onFlyTo={(coords, zoom = 4.6) => {
            flyTarget = { coords, zoom, nonce: ++nonce };
          }}
          onSelectDossier={(slug, y) => {
            void openDossier(slug, y);
          }}
          onPeekEntity={(slug) => (peekSlug = slug)}
          onSelectPolity={(slug, peak) => {
            void openPolity(slug, groundPin ?? undefined, peak ?? year, "push");
          }}
          onSelectTrail={(slug) => {
            void startTrail(slug);
          }}
        />
      {:else if player.playing}
        <div class="start-here">
          <PlayPanel
            {lens}
            {year}
            place={placeInView(mapView)}
            passed={player.passed}
            onChoose={chooseEntry}
            onPause={togglePlay}
          />
        </div>
      {:else}
        <div class="start-here">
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
          <LensChronicle {lens} {year} place={placeInView(mapView)} {entries} onChoose={chooseEntry} />
          <div class="list-head">
            <h2 class="label">Stories near {yearLabel(year)}</h2>
            <span class="order">Nearest first</span>
          </div>
          <ol class="stories">
            {#each nearYear as n (n.d.slug)}
              <li>
                <a
                  href={`/dossier/${n.d.slug}`}
                  onclick={(ev) => {
                    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
                    ev.preventDefault();
                    readingList = nearYear.map((m) => m.d);
                    void openDossier(n.d.slug, n.d.focalYear);
                  }}
                >
                  <span class="when">
                    <span class="row-year" class:now={n.gap === 0}>{yearLabel(n.d.focalYear)}</span>
                    <span class="gap">{gapLabel(n.gap)}</span>
                  </span>
                  <span class="what">
                    <span class="row-title">{bareTitle(n.d.title)}</span>
                    <span class="row-meta">{rowMeta(n.d)}</span>
                  </span>
                </a>
              </li>
            {/each}
          </ol>

          <!-- The doorway to the year's culture, under the year's stories, so the phone sheet has it too. -->
          <CultureDoor {year} line="What people wrote, painted and sang" />

          {#if chance}
            {@const c = chance}
            <div class="chance">
              <div class="chance-head">
                <h2 class="label">By chance</h2>
                <button type="button" class="another" onclick={() => (chanceTurn += 1)}>Another ↻</button>
              </div>
              <button type="button" class="chance-text" onclick={() => handleSelectBeacon(c)}>
                <span class="chance-year">{yearLabel(c.year)}, {c.placeLabel}.</span>
                {c.hook}
              </button>
            </div>
          {/if}


          {#if tableObjects.length > 0}
            <h2 class="label section-label">Touch the table</h2>
            <p class="section-dek">Pick one thing on your table to trace how four continents made it.</p>
            <ul class="things" aria-label="Touch the table origin trails">
              {#each tableObjects as item (item.slug)}
                <li>
                  <button
                    type="button"
                    title={`${item.trail.title} (${countWord(item.trail.stopCount)} stops)`}
                    onclick={() => void startTrail(item.trail.slug)}>{item.label}</button
                  >
                </li>
              {/each}
            </ul>
          {/if}

          <h2 class="label section-label">Where did your morning come from?</h2>
          <ul class="trail-list">
            {#each featuredTrails as trail (trail.slug)}
              <li>
                <button type="button" class="trail-row" onclick={() => void startTrail(trail.slug)}>
                  <span class="trail-item">{trail.everydayItem}</span>
                  <span class="trail-stops">{countWord(trail.stopCount)} stops</span>
                </button>
              </li>
            {/each}
          </ul>
          <p class="quiet-link">
            <a href="/explore">All {data.index.stats.dossiersCount} dossiers and {data.index.stats.trailsCount} trails →</a>
          </p>
        </div>
      {/if}
    </section>
  </main>

  <div class="time-dock on-sea" bind:clientHeight={dockHeight}>
    <button
      type="button"
      class="sheet-handle"
      aria-label={mobileSnap === "full" ? "Shrink panel" : "Expand panel"}
      onpointerdown={onSheetHandleDown}
      onpointermove={onSheetHandleMove}
      onpointerup={onSheetHandleUp}
      onpointercancel={onSheetHandleUp}
      onclick={onSheetHandleClick}
    >
      <span></span>
    </button>
    <TimeScrubber
      {year}
      {lens}
      beacons={hydratedIndex.beacons}
      activeSlug={activeDossier?.slug ?? null}
      {tally}
      {density}
      onSelectBeacon={handleSelectBeacon}
      playing={player.playing}
      onTogglePlay={togglePlay}
      onInputYear={(next) => {
        player.pause(true);
        year = next;
      }}
      onCommitYear={(next) => {
        year = next;
        syncUrl("replace");
        if (groundPin !== null && activeDossier === null) {
          const keep = activePolity !== null || activePolityEntry !== null || polityLoading;
          void drillGround(groundPin, next, "replace", 4.2, false, keep);
        }
      }}
    />
  </div>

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
  .workbench {
    height: 100dvh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--paper);
  }
  /* Daylight Home: the year column, the map, the stories; with a story open the column narrows and
     the reading panel widens (§13.7). */
  .stage {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 320px minmax(0, 1fr) 432px;
    position: relative;
    transition: grid-template-columns var(--t-panel) var(--ease);
  }
  .stage.open {
    grid-template-columns: 268px minmax(0, 1fr) 584px;
  }
  /* Drawn in close, the land runs to the map's own edge, so the edge is ruled. */
  .stage.open > .map-pane {
    border-left: 1px solid rgb(18 20 23 / 0.4);
  }
  /* Full map: the columns fold to nothing (kept in the page, so a story stays open behind). */
  .stage.full,
  .stage.full.open {
    grid-template-columns: 0 minmax(0, 1fr) 0;
  }
  .stage.full > :global(.year-col),
  .stage.full > .side-pane {
    visibility: hidden;
    overflow: hidden;
  }
  @media (max-width: 1279px) {
    .stage {
      grid-template-columns: 272px minmax(0, 1fr) 380px;
    }
    .stage.open {
      grid-template-columns: 236px minmax(0, 1fr) 480px;
    }
  }
  .map-pane {
    position: relative;
    min-width: 0;
  }
  .side-pane {
    min-width: 0;
    min-height: 0;
    background: var(--paper);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }
  .sheet-handle {
    display: none;
  }
  .time-dock {
    flex: none;
  }
  .start-here {
    padding: var(--s-8) var(--s-8) var(--s-9);
  }
  .label {
    margin: 0;
    font: var(--type-label);
    font-variant-numeric: tabular-nums;
    color: var(--faint);
  }
  .list-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  .order {
    font-size: var(--fs-data);
    line-height: 1;
    color: var(--muted);
  }
  .stories {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* The stories as a plain list through time: the year in the margin, set like a page number,
     with how far it lies from the map's year beneath; then the title and where it happens. A hairline between rows, nothing else. */
  .stories a {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr);
    column-gap: var(--s-4);
    padding: var(--s-4) 0;
    color: var(--ink);
    text-decoration: none;
  }
  .stories li + li a {
    border-top: 1px solid var(--line);
  }
  .stories a:hover .row-title {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .when,
  .what {
    display: flex;
    flex-direction: column;
  }
  .row-year {
    font-family: var(--serif);
    font-size: var(--fs-item);
    line-height: 1.22;
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--ink-2);
  }
  .row-year.now {
    color: var(--rubric);
  }
  .gap {
    margin-top: 2px;
    font-family: var(--serif);
    font-size: var(--fs-data);
    line-height: 1.3;
    color: var(--faint);
  }
  .row-title {
    font: var(--type-item);
    letter-spacing: -0.008em;
    text-wrap: balance;
    transition: color var(--t-quick) var(--ease);
  }
  .row-meta {
    margin-top: 6px;
    font: var(--type-label);
  }
  .chance {
    margin-top: var(--s-7);
  }
  .chance-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .chance .label {
    color: var(--muted);
  }
  .another,
  .chance-text,
  .things button,
  .trail-row {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .another {
    font-size: var(--fs-data);
    font-weight: 500;
    color: var(--muted);
  }
  .another:hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .chance-text {
    display: block;
    margin-top: var(--s-3);
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--reading);
  }
  .chance-text:hover .chance-year {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .quiet-link {
    margin: var(--s-6) 0 0;
    font-size: var(--fs-data);
  }
  .quiet-link a {
    color: var(--muted);
    text-decoration: none;
  }
  .quiet-link a:hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .section-label {
    margin-top: var(--s-9);
    padding-bottom: var(--s-3);
    border-bottom: 1px solid var(--ink);
  }
  .section-dek {
    margin: var(--s-3) 0 0;
    font-family: var(--serif);
    font-size: var(--fs-ui);
    color: var(--muted);
  }
  .things {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2) var(--s-5);
    margin: var(--s-3) 0 0;
    padding: 0;
    list-style: none;
  }
  .things button {
    min-height: var(--touch);
    font-family: var(--serif);
    font-size: var(--fs-small);
    text-decoration: underline;
    text-decoration-color: var(--underline);
    text-underline-offset: 4px;
  }
  .things button:hover {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .trail-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .trail-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    width: 100%;
    min-height: var(--touch);
    padding: var(--s-2) 0;
    border-bottom: 1px solid var(--line);
  }
  .trail-item {
    font-family: var(--serif);
    font-size: var(--fs-small);
  }
  .trail-row:hover .trail-item {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .trail-stops {
    font-size: var(--fs-data);
    color: var(--faint);
  }
  .text-btn {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--lapis);
    font-size: var(--fs-small);
    font-weight: 500;
  }
  .text-btn:disabled {
    color: var(--muted);
    opacity: 0.6;
    cursor: default;
  }
  .trail-runner {
    position: absolute;
    left: 24px;
    bottom: 52px;
    z-index: 7;
    width: min(380px, calc(100% - 48px));
    max-height: calc(100% - 100px);
    overflow-y: auto;
    padding: 16px 18px 12px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    box-shadow: var(--shadow-pop);
  }
  .runner-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .runner-title {
    font: var(--type-heading);
    margin: 4px 0 12px;
    line-height: 1.25;
  }
  .stop-line {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
  .stop-year {
    font: var(--type-heading);
  }
  .stop-title {
    margin: 4px 0 6px;
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1.35;
  }
  .stop-detail {
    margin: 0;
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--ink-2);
  }
  .runner-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--line);
  }
  .next-btn {
    margin-left: auto;
  }
  .next-btn:disabled {
    opacity: 0.4;
  }
  @media (max-width: 860px) {
    /* Phones: the year dock sits on top of a draggable story sheet, so time stays scrubbable at
       every sheet height. --sheet-drag (set while a finger drags) wins over the resting height. */
    .workbench {
      --sheet-peek: calc(52px + env(safe-area-inset-bottom));
      --sheet-rest: var(--sheet-peek);
      --sheet-h: var(--sheet-drag, var(--sheet-rest));
      padding-bottom: calc(var(--dock-h) + var(--sheet-peek));
    }
    .workbench[data-sheet="half"] {
      --sheet-rest: 42dvh;
    }
    .workbench[data-sheet="full"] {
      --sheet-rest: calc(100dvh - 60px - var(--dock-h));
    }
    .stage,
    .stage.open {
      display: flex;
      flex-direction: column;
    }
    .stage.full > .side-pane {
      visibility: visible;
    }
    .stage > :global(.year-col) {
      display: none;
    }
    .map-pane {
      flex: 1 1 auto;
      min-height: 0;
    }
    .side-pane {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 30;
      max-width: none;
      height: var(--sheet-h);
      padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
      border-left: 0;
      transition: height 220ms ease;
    }
    .time-dock {
      position: fixed;
      left: 0;
      right: 0;
      bottom: var(--sheet-h);
      z-index: 31;
      padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
      background: var(--paper);
      border-top: 1px solid var(--ink);
      transition: bottom 220ms ease;
    }
    .workbench.dragging .side-pane,
    .workbench.dragging .time-dock {
      transition: none;
    }
    .time-dock :global(.time-bar) {
      border-top: 0;
      background: transparent;
    }
    .sheet-handle {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 20px;
      padding: 0;
      border: 0;
      background: none;
      cursor: grab;
      touch-action: none;
    }
    /* The grip is drawn 28px tall but catches a finger 44px tall: the extra reaches up over the
       sheet's top edge, so the dial below keeps all of its own room. */
    .sheet-handle::before {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      top: -16px;
      bottom: 0;
    }
    .sheet-handle span {
      width: 44px;
      height: 5px;
      border-radius: 3px;
      background: var(--muted);
      opacity: 0.55;
    }
    /* Peeking, the sheet shows only its headline: it does not scroll but lifts, by a swipe or a tap. */
    .workbench[data-sheet="peek"] .side-pane {
      overflow: hidden;
      touch-action: none;
      cursor: grab;
    }
    /* Peeking, the sheet shows one line: "Stories near 1543". */
    .start-here {
      padding: 16px 20px 28px;
    }
    .trail-runner {
      left: 12px;
      right: 12px;
      width: auto;
      /* The map already ends above the time bar and the peeking sheet; only a raised sheet covers it. */
      --raised: calc(var(--sheet-h) - var(--sheet-peek));
      bottom: calc(var(--raised) + 12px);
      max-height: min(45dvh, calc(100% - var(--raised) - 24px));
    }
  }
  /* Phones on their side: below the header, a dock and a peeking sheet left the map a 60px strip.
     Here the story stands in a column on the right at full height (as on a desktop) and the dial
     sits under the map, so the map keeps every pixel the column does not need. */
  @media (max-width: 860px) and (max-height: 500px) and (orientation: landscape) {
    .workbench {
      --side-w: min(340px, 42vw);
      padding-bottom: var(--dock-h);
    }
    .stage {
      /* The body already pads the right-hand notch inset; the column covers it. */
      margin-right: calc(var(--side-w) - env(safe-area-inset-right));
    }
    .side-pane {
      top: calc(56px + env(safe-area-inset-top));
      left: auto;
      width: var(--side-w);
      padding-left: 0;
      height: auto;
      border-left: 1px solid var(--line);
      transition: none;
    }
    .time-dock {
      right: var(--side-w);
      bottom: 0;
      padding-right: 0;
      padding-bottom: env(safe-area-inset-bottom);
      border-radius: 0;
      box-shadow: 0 -1px 0 var(--line);
      transition: none;
    }
    .sheet-handle {
      display: none;
    }
    .workbench[data-sheet] .side-pane {
      overflow-y: auto;
      touch-action: auto;
      cursor: auto;
    }
    .trail-runner {
      bottom: 12px;
      max-height: calc(100% - 72px);
    }
  }
</style>
