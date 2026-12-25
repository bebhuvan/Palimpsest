<script lang="ts">
import {
  arcMidpointAndZoom,
  atlasSeaOf,
  archiveNoteShard,
  type ArchivesIndex,
  type AtlasIndex,
  cityToPlaceSlug,
  classifyRegionFromCoords,
  type ConnectionArc,
  type Coords,
  type DotNote,
  type Dossier,
  eraTileIdForYear,
  formatYear,
  haversineKm,
  type HistoricalBeliefSite,
  type HistoricalCity,
  type HistoricalConflict,
  type HistoricalDiscovery,
  type HistoricalVoice,
  isComparisonArc,
  isYearInSpan,
  LENS_META,
  type LanguagePoint,
  languageNoteShard,
  type MapLens,
  type OriginTrail,
  placeNoteShard,
  type PolityIndexEntry,
  type StoryBeacon,
  type WikiLink,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { onMount, untrack } from "svelte";
import { dataUrl, resolveTilePmtilesUrl, tileOrigin } from "#lib/api.ts";
import {
  arcEndpointsToGeoJson,
  arcsToGeoJson,
  beaconsToGeoJson,
  beliefsToGeoJson,
  cargoToGeoJson,
  drawnRouteToGeoJson,
  citiesToGeoJson,
  conflictsToGeoJson,
  discoveriesToGeoJson,
  groundPinToGeoJson,
  museumArtifactsToGeoJson,
  peoplesToGeoJson,
  postmarkArcsToGeoJson,
  postmarksToGeoJson,
  voicesToGeoJson,
} from "#lib/geo-arcs.ts";
import { DIAMOND, diamondSdf, MAP, polityToneExpression } from "#lib/glaze.ts";
import { type CargoLeg, type MapView, nearYears, type ReadingItem } from "#lib/lens-reading.ts";
import { loadDotNote } from "#lib/notes-client.ts";
import { globeRadius, onGlobe, openingZoom, type Stance, stanceOf } from "#lib/map-view.ts";
import { placeSeaLabels, SEA_LABEL_H, seaLabelWidth, SEAS, type SeaLabel } from "#lib/seas.ts";
import FirstLand from "./FirstLand.svelte";
import Icon from "./Icon.svelte";
import type { ChronicleEntry } from "#lib/lens-chronicle.ts";
import ModelNote from "./ModelNote.svelte";
import { loadGroundManifest, loadPolitiesIndex, loadRealmTones, normalizeLngLat } from "#lib/runtime-client.ts";

interface Props {
  index: AtlasIndex;
  cities: HistoricalCity[];
  peoples: LanguagePoint[];
  archives?: ArchivesIndex | null | undefined;
  conflicts?: readonly HistoricalConflict[] | undefined;
  beliefs?: readonly HistoricalBeliefSite[] | undefined;
  voices?: readonly HistoricalVoice[] | undefined;
  discoveries?: readonly HistoricalDiscovery[] | undefined;
  year: Year;
  lens: MapLens;
  activeDossier: Dossier | null;
  activePolityName?: string | null | undefined;
  activeTrail: OriginTrail | null;
  trailStopIdx: number;
  highlightedArcId: string | null;
  flyTarget: { coords: Coords; zoom: number; nonce: number } | null;
  groundPin: Coords | null;
  /** `land` when the map draws land at the spot, which settles small islands the outline leaves out. */
  onDrillGround: (coords: Coords, land: boolean) => void;
  onSelectPolity?: ((name: string, coords: Coords) => void) | undefined;
  onSelectDossier: (slug: string, jumpYear?: Year) => void;
  onPeekEntity?: ((slug: string) => void) | undefined;
  /** The entries of the lens's reading, numbered on the map as they are in the list. */
  readingItems?: readonly ReadingItem[] | undefined;
  /** The entry under the pointer in the list, picked out on the map. */
  hoveredItemId?: string | null | undefined;
  /** An entry chosen in the list: the map goes to it and opens its card. */
  chosenItem?: { item: ReadingItem; nonce: number } | null | undefined;
  onChooseItem?: ((item: ReadingItem) => void) | undefined;
  /** Everyday things between two stops of their trail, drawn and named on the trade map. */
  cargo?: readonly CargoLeg[] | undefined;
  onSelectCargo?: ((leg: CargoLeg) => void) | undefined;
  /** The part of the world the reader has moved to; null for the whole globe. */
  onViewChange?: ((view: MapView | null) => void) | undefined;
  /** While time plays: the next thing that happened, and whether time has come to it. */
  stop?: ChronicleEntry | null;
  stopReached?: boolean;
  onChooseStop?: ((entry: ChronicleEntry) => void) | undefined;
}

type CatalogDotCardFields = {
  coords: Coords;
  slug: string;
  name: string;
  year: number;
  blurb: string;
  detail: string;
  wikipediaUrl: string;
  wikiLinks: readonly WikiLink[];
  model: string;
  promptVersion: string;
};

type InspectionCard =
  | {
      kind: "arc";
      coords: Coords;
      label: string;
      route: string;
      summary: string;
      kindLabel: string;
      dossierSlug: string;
    }
  | {
      kind: "artifact";
      id: string;
      coords: Coords;
      name: string;
      providerLabel: string;
      artifactKind: string;
      creatorOrCulture: string;
      dateLabel: string;
      year: number;
      originName: string;
      repository: string;
      museumUrl: string;
      thumbUrl: string;
      description: string;
      dossierSlug: string;
      entitySlug: string;
    }
  | {
      kind: "postmark";
      id: string;
      coords: Coords;
      name: string;
      dateline: string;
      year: number;
      volumeTitle: string;
      incipit: string;
      dossierSlug: string;
    }
  | {
      kind: "city";
      coords: Coords;
      slug: string;
      region: WorldRegion;
      name: string;
      country: string;
      pop: number;
      year: number;
      dossierSlug: string;
      entitySlug: string;
    }
  | {
      kind: "language";
      coords: Coords;
      id: string;
      name: string;
      family: string;
      macroarea: string;
      isHomeland: boolean;
    }
  | (CatalogDotCardFields & {
      kind: "conflict";
      conflictKind: string;
      belligerents: string;
      outcome: string;
    })
  | (CatalogDotCardFields & {
      kind: "belief";
      beliefKind: string;
      tradition: string;
      legacy: string;
    })
  | (CatalogDotCardFields & {
      kind: "voice";
      voiceKind: string;
      author: string;
      work: string;
    })
  | (CatalogDotCardFields & {
      kind: "discovery";
      discoveryKind: string;
      creator: string;
      breakthrough: string;
    });

const {
  index,
  cities,
  peoples,
  archives = null,
  conflicts = [],
  beliefs = [],
  voices = [],
  discoveries = [],
  year,
  lens,
  activeDossier,
  activePolityName = null,
  activeTrail,
  trailStopIdx,
  highlightedArcId,
  flyTarget,
  groundPin,
  onDrillGround,
  onSelectPolity,
  onSelectDossier,
  onPeekEntity,
  readingItems = [],
  hoveredItemId = null,
  chosenItem = null,
  onChooseItem,
  cargo = [],
  onSelectCargo,
  onViewChange,
  stop = null,
  stopReached = false,
  onChooseStop,
}: Props = $props();

/** The tile host when it is not this site, so that its connection is open before the map asks. */
const TILES_ELSEWHERE = tileOrigin("");
const OPENING_CENTER: Coords = [34, 24];

let containerEl: HTMLDivElement | undefined = $state();
let wrapEl: HTMLDivElement | undefined = $state();
let map: MapLibreMap | null = $state(null);
let mapReady = $state(false);
/** True when the map could not start, most often because the browser has no WebGL2. */
let mapFailed = $state(false);
/** The map's own land is on screen, or the reader has turned it; until then FirstLand stands in. */
let landDrawn = $state(false);
/** Where the map has moved to while FirstLand stands in, which moves with it. */
let firstStance = $state.raw<Stance | null>(null);
let projection = $state<"globe" | "mercator">("globe");
/** On a phone the map tools fold behind one mark, so they never sit on the stories. */
let loadedEraId = $state<string | null>(null);
let hoverTip = $state<{ x: number; y: number; title: string; detail: string } | null>(null);
let inspectionCard = $state<InspectionCard | null>(null);
let activeNote = $state<DotNote | null>(null);
let noteFallbackLabel = $state<string | null>(null);
let noteLoadSeq = 0;
let focusName = $state<string | null>(null);
let polityLabels = $state<PolityLabel[]>([]);
/** Turned or tilted away from north; only then is there a way back to offer. */
let turned = $state(false);
let seaLabels = $state<SeaLabel[]>([]);
let politiesForLabels: PolityIndexEntry[] = [];
let lastLabelKey = "";
let rafSyncId = 0;
let MarkerCtor: typeof Marker | null = null;
let markers: Marker[] = [];
/** Set while the map moves by itself (a flight to a story), so only the reader's own moves change the view. */
let flying = false;
/** Relief and coast detail wait for the land and the realms, so those have the connection first. */
const FINISH_WAIT_MS = 12_000;
let finished = false;
let finishTimer: ReturnType<typeof setTimeout> | undefined;

const propStr = (v: unknown, fb = ""): string => (v == null ? fb : String(v));

function inspectCardExtras(card: InspectionCard | null, note: DotNote | null) {
  if (note) {
    return {
      wikipediaUrl: note.wikipediaUrl ?? "",
      wikiLinks: note.wikiLinks ?? [],
      modelMeta: note.modelMeta ?? null,
    };
  }
  if (
    card?.kind === "conflict" ||
    card?.kind === "belief" ||
    card?.kind === "voice" ||
    card?.kind === "discovery"
  ) {
    return {
      wikipediaUrl: card.wikipediaUrl,
      wikiLinks: card.wikiLinks,
      modelMeta: card.model ? { model: card.model, promptVersion: card.promptVersion } : null,
    };
  }
  return { wikipediaUrl: "", wikiLinks: [] as readonly WikiLink[], modelMeta: null };
}
const activeExtras = $derived(inspectCardExtras(inspectionCard, activeNote));

function summarizeCityPopulationArc(
  cityList: readonly HistoricalCity[],
  slug: string,
): string | null {
  const match = cityList.find((c) => cityToPlaceSlug(c.name, c.country) === slug);
  if (!match || match.samples.length < 2) return null;
  const sorted = [...match.samples].sort((a, b) => a[0] - b[0]);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return null;
  let peak = first;
  for (const s of sorted) if (s[1] > peak[1]) peak = s;
  const fmt = (s: readonly [Year, number]) => `${formatYear(s[0])}: ${s[1].toLocaleString()}`;
  const mid = peak[0] !== first[0] && peak[0] !== last[0] ? ` · peak ${fmt(peak)}` : "";
  return `Chandler series: ${fmt(first)}${mid} → ${fmt(last)}`;
}

const cityPopulationArc = $derived(
  inspectionCard?.kind === "city"
    ? summarizeCityPopulationArc(cities, inspectionCard.slug)
    : null,
);

function catalogDotCardBase<
  T extends {
    slug: string;
    name: string;
    year: number;
    blurb: string;
    detail?: string | undefined;
    wikipediaUrl?: string | undefined;
    wikiLinks?: readonly WikiLink[] | undefined;
    modelMeta?: { model: string; promptVersion?: string | undefined } | undefined;
  },
>(list: readonly T[], p: Record<string, unknown>, coords: Coords): { full: T | undefined; base: CatalogDotCardFields } {
  const slug = propStr(p.slug);
  const full = list.find((item) => item.slug === slug);
  return {
    full,
    base: {
      coords,
      slug,
      name: full?.name ?? propStr(p.name),
      year: full?.year ?? Number(p.year ?? 0),
      blurb: full?.blurb ?? "",
      detail: full?.detail ?? "",
      wikipediaUrl: full?.wikipediaUrl ?? "",
      wikiLinks: full?.wikiLinks ?? [],
      model: full?.modelMeta?.model ?? "",
      promptVersion: full?.modelMeta?.promptVersion ?? "",
    },
  };
}

function conflictToCard(p: Record<string, unknown>, coords: Coords): InspectionCard {
  const { full, base } = catalogDotCardBase(conflicts, p, coords);
  return {
    kind: "conflict",
    ...base,
    conflictKind: full?.kind ?? propStr(p.kind, "conflict"),
    belligerents: full?.belligerents ?? propStr(p.belligerents),
    outcome: full?.outcome ?? propStr(p.outcome),
  };
}

function beliefToCard(p: Record<string, unknown>, coords: Coords): InspectionCard {
  const { full, base } = catalogDotCardBase(beliefs, p, coords);
  return {
    kind: "belief",
    ...base,
    beliefKind: full?.kind ?? propStr(p.kind, "sacred"),
    tradition: full?.tradition ?? propStr(p.tradition),
    legacy: full?.legacy ?? propStr(p.legacy),
  };
}

function voiceToCard(p: Record<string, unknown>, coords: Coords): InspectionCard {
  const { full, base } = catalogDotCardBase(voices, p, coords);
  return {
    kind: "voice",
    ...base,
    voiceKind: full?.kind ?? propStr(p.kind, "chronicle"),
    author: full?.author ?? propStr(p.author),
    work: full?.work ?? propStr(p.work),
  };
}

function discoveryToCard(p: Record<string, unknown>, coords: Coords): InspectionCard {
  const { full, base } = catalogDotCardBase(discoveries, p, coords);
  return {
    kind: "discovery",
    ...base,
    discoveryKind: full?.kind ?? propStr(p.kind, "science"),
    creator: full?.creator ?? propStr(p.creator),
    breakthrough: full?.breakthrough ?? propStr(p.breakthrough),
  };
}

function buildLayerInspectionCard(
  layerId: string,
  p: Record<string, unknown>,
  coords: Coords,
): InspectionCard | null {
  switch (layerId) {
    case "conflicts-dots":
      return conflictToCard(p, coords);
    case "beliefs-dots":
      return beliefToCard(p, coords);
    case "voices-dots":
      return voiceToCard(p, coords);
    case "discoveries-dots":
      return discoveryToCard(p, coords);
    case "artifacts-dots":
      return {
        kind: "artifact",
        id: propStr(p.id),
        coords,
        name: propStr(p.title),
        providerLabel: propStr(p.providerLabel),
        artifactKind: propStr(p.kind),
        creatorOrCulture: propStr(p.creatorOrCulture),
        dateLabel: propStr(p.dateLabel),
        year: Number(p.year),
        originName: propStr(p.originName),
        repository: propStr(p.repository),
        museumUrl: propStr(p.museumUrl),
        thumbUrl: propStr(p.thumbUrl),
        description: propStr(p.description),
        dossierSlug: propStr(p.dossierSlug),
        entitySlug: propStr(p.entitySlug),
      };
    case "postmarks-dots": {
      const sender = propStr(p.sender);
      const recipient = propStr(p.recipient);
      return {
        kind: "postmark",
        id: propStr(p.id),
        coords,
        name: recipient ? `${sender} → ${recipient}` : sender,
        dateline: propStr(p.dateline),
        year: Number(p.year),
        volumeTitle: propStr(p.volumeTitle),
        incipit: propStr(p.incipit),
        dossierSlug: propStr(p.dossierSlug),
      };
    }
    case "arcs-solid":
    case "arcs-dashed":
      return {
        kind: "arc",
        coords,
        label: propStr(p.label),
        route: `${propStr(p.fromName)} → ${propStr(p.toName)}`,
        summary: propStr(p.summary),
        kindLabel: propStr(p.kindLabel),
        dossierSlug: propStr(p.dossierSlug),
      };
    case "cities-dots":
      return {
        kind: "city",
        coords,
        slug: propStr(p.slug),
        region: classifyRegionFromCoords(coords),
        name: propStr(p.name),
        country: propStr(p.country),
        pop: Number(p.pop ?? 0),
        year,
        dossierSlug: propStr(p.dossierSlug),
        entitySlug: propStr(p.entitySlug),
      };
    case "peoples-dots":
      return {
        kind: "language",
        coords,
        id: propStr(p.id),
        name: propStr(p.name),
        family: propStr(p.family),
        macroarea: propStr(p.macroarea, "Unknown"),
        isHomeland: Number(p.homeland ?? 0) === 1,
      };
    default:
      return null;
  }
}

function buildHoverContent(
  layerId: string,
  p: Record<string, unknown>,
): { title: string; detail: string } | null {
  switch (layerId) {
    case "beacons-core":
      return { title: propStr(p.title), detail: propStr(p.hook) };
    case "conflicts-dots":
      return {
        title: `${propStr(p.name)} (${formatYear(Number(p.year ?? 0))})`,
        detail: `${propStr(p.kind, "conflict")} · ${propStr(p.belligerents)}`,
      };
    case "beliefs-dots":
      return {
        title: `${propStr(p.name)} (${formatYear(Number(p.year ?? 0))})`,
        detail: `${propStr(p.kind, "sacred")} · ${propStr(p.tradition)}`,
      };
    case "voices-dots":
      return {
        title: `${propStr(p.name)} (${formatYear(Number(p.year ?? 0))})`,
        detail: `${propStr(p.kind, "voice")} · ${propStr(p.author)}`,
      };
    case "discoveries-dots":
      return {
        title: `${propStr(p.name)} (${formatYear(Number(p.year ?? 0))})`,
        detail: `${propStr(p.kind, "science")} · ${propStr(p.creator)}`,
      };
    case "artifacts-dots":
      return {
        title: propStr(p.title),
        detail: `${propStr(p.providerLabel)} · ${propStr(p.dateLabel)} · ${propStr(p.originName)}`,
      };
    case "postmarks-dots": {
      const sender = propStr(p.sender);
      const recipient = propStr(p.recipient);
      return {
        title: recipient ? `${sender} → ${recipient}` : sender,
        detail: `${propStr(p.dateline)} · ${propStr(p.originName)}`,
      };
    }
    case "arcs-solid":
    case "arcs-dashed":
      return {
        title: propStr(p.label),
        detail: `${propStr(p.kindLabel)} · ${propStr(p.fromName)} → ${propStr(p.toName)}`,
      };
    case "cities-dots":
      return {
        title: `${propStr(p.name)} (${formatYear(year)})`,
        detail: `Est. pop. ${Number(p.pop ?? 0).toLocaleString()} · ${propStr(p.country)}`,
      };
    case "peoples-dots":
      return {
        title: propStr(p.name),
        detail: `Family: ${propStr(p.family)} · ${propStr(p.macroarea)}`,
      };
    case "polities-fill":
      return { title: propStr(p.name), detail: `Polity in ${formatYear(year)}` };
    default:
      return null;
  }
}

function resolveDotNoteTarget(card: InspectionCard): { shard: string; key: string } | null {
  if (card.kind === "artifact" && card.id) {
    const key = `artifact:${card.id}`;
    return { shard: archiveNoteShard(key), key };
  }
  if (card.kind === "postmark" && card.id) {
    const key = `postmark:${card.id}`;
    return { shard: archiveNoteShard(key), key };
  }
  if (card.kind === "city" && card.slug) return { shard: placeNoteShard(card.slug), key: card.slug };
  if (card.kind === "language" && card.id) {
    return { shard: languageNoteShard(card.id), key: card.id };
  }
  return null;
}

$effect(() => {
  const card = inspectionCard;
  const seq = ++noteLoadSeq;
  activeNote = null;
  noteFallbackLabel = null;
  if (!card) return;
  const target = resolveDotNoteTarget(card);
  if (!target) return;
  void loadDotNote(target.shard, target.key).then(async (note) => {
    if (seq !== noteLoadSeq) return;
    if (note) {
      activeNote = note;
      return;
    }
    if (card.kind === "language" && !card.isHomeland) {
      const homeland = peoples.find((p) => p.isFamilyHomeland && p.family === card.family);
      if (!homeland) return;
      const familyNote = await loadDotNote(languageNoteShard(homeland.id), homeland.id);
      if (seq !== noteLoadSeq || !familyNote) return;
      activeNote = familyNote;
      noteFallbackLabel = `Via ${card.family} language family`;
    }
  });
});

/** Closer than this, a lens speaks for the part of the world on screen instead of all of it. */
const WORLD_ZOOM = 2.9;

interface PolityLabel {
  name: string;
  /** The name broken into at most two lines, so a long realm does not run across its neighbours. */
  lines: string[];
  x: number;
  y: number;
  major: boolean;
  focus: boolean;
}

/*
 * How many realm names a view can hold: one per ~22,000 px² of map, between 8 and 30, so a phone's
 * small globe carries a handful of names and a desktop's the full set. The first quarter are the
 * large realms, set bigger.
 */
const LABEL_AREA_PX = 22_000;
const LABEL_MIN = 8;
const LABEL_MAX = 30;

/** A story is a small white disc ringed in ink; one of this very year is filled, the open one vermilion. */
const BEACON_RADIUS: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  1,
  ["case", ["==", ["get", "active"], 1], 5.5, 3.2],
  4,
  ["case", ["==", ["get", "active"], 1], 6.5, 4.2],
];
/** With a story open the others step back; so do those the chosen subject does not touch. */
const BEACON_OPACITY: ExpressionSpecification = [
  "case",
  ["==", ["get", "active"], 1],
  1,
  ["==", ["get", "dim"], 1],
  0.35,
  ["==", ["get", "lensMatch"], 1],
  1,
  0.5,
];
const BEACON_SORT: ExpressionSpecification = ["+", ["get", "lensMatch"], ["*", 2, ["get", "active"]]];
/** Routes are fine ink lines, the one being read drawn firm. */
const ARC_WIDTH: ExpressionSpecification = ["case", ["==", ["get", "highlighted"], 1], 1.6, 0.9];
/** Opacity at a zoom: firm when highlighted, faint when quiet, `normal` otherwise. */
function arcOpacityAt(normal: number): ExpressionSpecification {
  return ["case", ["==", ["get", "highlighted"], 1], 1, ["==", ["get", "quiet"], 1], 0.2, normal];
}
// MapLibre allows "zoom" only at the top of an expression, so the zoom ramp wraps the cases.
const ARC_OPACITY: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 1, arcOpacityAt(0.4), 3.5, arcOpacityAt(0.55)];

/** One subject's own records: ink dots, firm for the year being read and faint shortly before or after. */
function lensDots(name: string): object {
  const ifNow = (yes: number, no: number): ExpressionSpecification => ["case", ["==", ["get", "now"], 1], yes, no];
  return {
    id: `${name}-dots`,
    type: "circle",
    source: `${name}-src`,
    layout: { visibility: "none", "circle-sort-key": ["get", "now"] },
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, ifNow(3.8, 2.8), 6, ifNow(6, 4.6)],
      "circle-color": MAP.ink,
      "circle-opacity": ifNow(1, 0.35),
      "circle-stroke-width": 1.6,
      "circle-stroke-color": MAP.white,
      "circle-stroke-opacity": ifNow(1, 0.5),
    },
  };
}

/** Waterlines, as an engraver drew them: fine rules that follow the shore and fade out to sea. */
const WATERLINES = [3, 7, 12, 18, 25];
/** Each rule is a stroke of the drawing colour with the sea laid back over all but its outer edge. */
function waterLayers(year: Year): object[] {
  const { sea, deep } = atlasSeaOf(year);
  return WATERLINES.toReversed().flatMap((out, i) =>
    (["rule", "water"] as const).map((part) => ({
      id: `shore-${part}-${out}`,
      type: "line",
      source: "land-src",
      "source-layer": "land",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": part === "rule" ? deep : sea,
        "line-width": 2 * out + (part === "rule" ? 1.1 : 0),
        "line-opacity": part === "rule" ? 0.1 + i * 0.09 : 1,
      },
    })),
  );
}

/** Seven thousand languages would freckle the whole globe. */
const LANGUAGES_FROM_ZOOM = 3.4;

/** Break a long name at the space nearest its middle; short names stay on one line. */
function labelLines(name: string): string[] {
  if (name.length <= 16 || !name.includes(" ")) return [name];
  const mid = name.length / 2;
  let best = -1;
  for (let i = name.indexOf(" "); i !== -1; i = name.indexOf(" ", i + 1)) {
    if (best === -1 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  }
  return [name.slice(0, best), name.slice(best + 1)];
}

const visibleArcs = $derived.by((): ConnectionArc[] => {
  if (activeTrail !== null) {
    return activeTrail.stops.flatMap((stop) => (stop.arcToNext ? [stop.arcToNext] : []));
  }
  const merged = new Map<string, ConnectionArc>();
  for (const arc of activeDossier?.connections ?? []) {
    if (!isComparisonArc(arc)) merged.set(arc.id, arc);
  }
  for (const arc of index.globalArcs) {
    if (isYearInSpan(year, arc.yearSpan, nearYears(year))) merged.set(arc.id, arc);
  }
  const dossierIds = new Set((activeDossier?.connections ?? []).map((c) => c.id));
  return [...merged.values()].filter((arc) =>
    lens === "peoples" ? dossierIds.has(arc.id) : arc.lenses.includes(lens),
  );
});

const effectiveHighlightedArcId = $derived.by(() => {
  if (highlightedArcId) return highlightedArcId;
  if (hoveredItemId?.startsWith("arc:")) return hoveredItemId.slice(4);
  if (activeTrail) {
    return (
      activeTrail.stops[trailStopIdx]?.arcToNext?.id ??
      activeTrail.stops[Math.max(0, trailStopIdx - 1)]?.arcToNext?.id ??
      null
    );
  }
  return null;
});

function eraTileFor(y: Year) {
  const id = eraTileIdForYear(y);
  return index.tiles.eras.find((e) => e.id === id) ?? index.tiles.eras[0];
}

function buildPolityFilter(targetYear: Year) {
  return [
    "all",
    ["<=", ["get", "fromYear"], targetYear],
    [">=", ["get", "toYear"], targetYear],
    ["!=", ["index-of", "(", ["get", "name"]], 0],
  ] as never;
}

function buildFocusFilter(targetYear: Year, name: string | null) {
  return ["all", buildPolityFilter(targetYear), ["==", ["get", "name"], name ?? ""]] as never;
}

function buildDetailFilter(targetYear: Year) {
  return [
    "all",
    ["<=", ["get", "fromYear"], targetYear],
    [">=", ["get", "toYear"], targetYear],
  ] as never;
}

/**
 * Each setData makes MapLibre re-parse and re-tile the source in its worker, so while the reader
 * scrubs, a source is only re-sent when its features actually changed.
 */
const lastSourceData = new Map<string, string>();
function setSourceData(id: string, data: object) {
  const src = map?.getSource(id) as GeoJSONSource | undefined;
  if (!src) return;
  const json = JSON.stringify(data);
  if (lastSourceData.get(id) === json) return;
  lastSourceData.set(id, json);
  src.setData(data as Parameters<GeoJSONSource["setData"]>[0]);
}

function syncDataToMap() {
  if (!map || !mapReady) return;
  const activeEra = eraTileFor(year);
  if (activeEra && loadedEraId !== activeEra.id) {
    const src = map.getSource("polities-src") as { setUrl?: (u: string) => void } | undefined;
    if (src?.setUrl) {
      src.setUrl(resolveTilePmtilesUrl(activeEra.file, tileOrigin(window.location.origin)));
      loadedEraId = activeEra.id;
    }
  }

  const polityFilter = buildPolityFilter(year);
  for (const id of ["polities-fill", "polities-rim", "polities-line"]) {
    if (map.getLayer(id)) map.setFilter(id, polityFilter);
  }
  const focusFilter = buildFocusFilter(year, focusName);
  if (map.getLayer("focus-edge")) map.setFilter("focus-edge", focusFilter);

  if (map.getLayer("detail-lines")) {
    map.setFilter("detail-lines", buildDetailFilter(year));
    map.setLayoutProperty("detail-lines", "visibility", finished && LENS_META[lens].showDetail ? "visible" : "none");
  }

  setSourceData("cities-src", citiesToGeoJson(cities, year));
  setSourceData("peoples-src", peoplesToGeoJson(peoples, year));
  const foreground = activeDossier && !activeTrail ? new Set(activeDossier.connections.map((c) => c.id)) : null;
  setSourceData("arcs-src", arcsToGeoJson(visibleArcs, effectiveHighlightedArcId, foreground, activeTrail ? null : year));
  setSourceData("cargo-src", cargoToGeoJson(cargo));
  setSourceData("arc-endpoints-src", arcEndpointsToGeoJson(visibleArcs));
  setSourceData("beacons-src", beaconsToGeoJson(index.beacons, year, lens, activeDossier?.slug ?? null));
  setSourceData("ground-pin-src", groundPinToGeoJson(groundPin));

  const dispatches = archives?.postmarkDispatches ?? [];
  const museumWorks = archives?.museumArtifacts ?? [];
  setSourceData("postmark-arcs-src", postmarkArcsToGeoJson(dispatches, year));
  setSourceData("postmarks-src", postmarksToGeoJson(dispatches, year));
  setSourceData("artifacts-src", museumArtifactsToGeoJson(museumWorks, year, lens));
  setSourceData("conflicts-src", conflictsToGeoJson(conflicts, year));
  setSourceData("beliefs-src", beliefsToGeoJson(beliefs, year));
  setSourceData("voices-src", voicesToGeoJson(voices, year));
  setSourceData("discoveries-src", discoveriesToGeoJson(discoveries, year));

  const lensCfg = LENS_META[lens];
  if (map.getLayer("peoples-dots")) {
    map.setLayoutProperty("peoples-dots", "visibility", lensCfg.showPeoples ? "visible" : "none");
  }
  const cityVis = lensCfg.showCities ? "visible" : "none";
  if (map.getLayer("cities-dots")) map.setLayoutProperty("cities-dots", "visibility", cityVis);
  // The tints belong to the map of who ruled; for every other subject the land is bare plaster.
  const washes = lens === "peoples" ? 1 : 0;
  if (map.getLayer("polities-fill")) map.setPaintProperty("polities-fill", "fill-opacity", washes);
  if (map.getLayer("polities-rim")) map.setPaintProperty("polities-rim", "line-opacity", washes * 0.8);

  const postmarkVis = lens === "voices" && activeTrail === null ? "visible" : "none";
  for (const layerId of ["postmark-arcs-line", "postmarks-dots", "voices-dots"]) {
    if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", postmarkVis);
  }

  const artifactVis =
    (lens === "craft" || lens === "routes") && activeTrail === null ? "visible" : "none";
  // While time plays the stories step aside, so the map tells one thing at a time.
  if (map.getLayer("beacons-core")) map.setLayoutProperty("beacons-core", "visibility", stop ? "none" : "visible");
  if (map.getLayer("artifacts-dots")) map.setLayoutProperty("artifacts-dots", "visibility", artifactVis);

  const conflictVis = lens === "shocks" && activeTrail === null ? "visible" : "none";
  if (map.getLayer("conflicts-dots")) map.setLayoutProperty("conflicts-dots", "visibility", conflictVis);

  const beliefVis = lens === "beliefs" && activeTrail === null ? "visible" : "none";
  if (map.getLayer("beliefs-dots")) map.setLayoutProperty("beliefs-dots", "visibility", beliefVis);

  const discoveryVis = lens === "craft" && activeTrail === null ? "visible" : "none";
  if (map.getLayer("discoveries-dots")) map.setLayoutProperty("discoveries-dots", "visibility", discoveryVis);
}

/** The opening globe, a little larger than its pane. */
function frameGlobe(m: MapLibreMap) {
  if (projection !== "globe") return;
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  m.jumpTo({ zoom: openingZoom(w, h, m.getCenter().lat, window.matchMedia("(max-width: 860px)").matches) });
}

/** The globe's edge, a fine line in the sea's own colour, kept on it as it turns and grows. */
let keyOpen = $state(false);
/** What the marks on this map mean, in the order they matter. */
const keyRows = $derived<[string, string][]>([
  ...(lens === "peoples" ? ([["wash", "A realm, inside its border"]] as [string, string][]) : []),
  ...(lens === "peoples"
    ? ([
        ["town", "A city, larger for more people"],
        ["tongue", "Where a language is spoken"],
      ] as [string, string][])
    : ([
        ["number", "In the list beside the map"],
        ["dot", "Something from this year"],
        ["dot faint", "Shortly before or after"],
      ] as [string, string][])),
  ...(visibleArcs.length > 0 ? ([["way", "A route"]] as [string, string][]) : []),
  ["ring", "A story to open"],
  ["here", "The one you have open"],
]);
const waters = $derived(atlasSeaOf(year));
let limbEl: HTMLDivElement | undefined = $state();
const LIMB_MAX_PX = 6000;
function drawLimb(m: MapLibreMap) {
  if (!limbEl) return;
  const r = globeRadius(m.getZoom(), m.getCenter().lat, m.getContainer().clientHeight);
  limbEl.hidden = projection !== "globe" || r > LIMB_MAX_PX || m.getPitch() > 1;
  limbEl.style.width = `${2 * r}px`;
}

/** The globe's outline on the screen, or null on a flat or tilted map, which has none. */
function rimOf(m: MapLibreMap) {
  if (projection !== "globe" || m.getPitch() > 1) return null;
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  return { x: w / 2, y: h / 2, r: globeRadius(m.getZoom(), m.getCenter().lat, h) };
}

$effect(() => {
  if (!map || !mapReady) return;
  const { sea, deep } = waters;
  map.setPaintProperty("ocean", "background-color", sea);
  for (const out of WATERLINES) {
    map.setPaintProperty(`shore-rule-${out}`, "line-color", deep);
    map.setPaintProperty(`shore-water-${out}`, "line-color", sea);
  }
});

function scheduleSync() {
  if (!map || !mapReady || rafSyncId !== 0) return;
  rafSyncId = requestAnimationFrame(() => {
    rafSyncId = 0;
    syncDataToMap();
  });
}

$effect(() => {
  year;
  lens;
  cities;
  peoples;
  archives;
  conflicts;
  beliefs;
  voices;
  discoveries;
  activeDossier;
  activeTrail;
  trailStopIdx;
  visibleArcs;
  effectiveHighlightedArcId;
  groundPin;
  focusName;
  cargo;
  stop;
  scheduleSync();
});

$effect(() => {
  if (!map || !mapReady || !flyTarget) return;
  flying = true;
  map.flyTo({
    center: flyTarget.coords,
    zoom: flyTarget.zoom,
    duration: 900,
    essential: true,
  });
});

/** The layer an entry of the reading is drawn on, and what that layer knows it by. */
function cardForItem(item: ReadingItem): InspectionCard | null {
  switch (item.kind) {
    case "conflict":
    case "belief":
    case "voice":
      return buildLayerInspectionCard(`${item.kind}s-dots`, { slug: item.key }, item.coords);
    case "discovery":
      return buildLayerInspectionCard("discoveries-dots", { slug: item.key }, item.coords);
    case "arc": {
      const arc = index.globalArcs.find((a) => a.id === item.key);
      const props = arc && arcsToGeoJson([arc], null).features[0]?.properties;
      return props ? buildLayerInspectionCard("arcs-solid", props, item.coords) : null;
    }
    case "letter": {
      const sent = (archives?.postmarkDispatches ?? []).filter((d) => d.id === item.key);
      const props = sent[0] && postmarksToGeoJson(sent, sent[0].year).features[0]?.properties;
      return props ? buildLayerInspectionCard("postmarks-dots", props, item.coords) : null;
    }
    case "city": {
      const city = cities.filter((c) => `${c.name}:${c.country}` === item.key);
      const props = citiesToGeoJson(city, year).features[0]?.properties;
      return props ? buildLayerInspectionCard("cities-dots", props, item.coords) : null;
    }
    default:
      return null;
  }
}

/** Another year or lens: the open card belongs to the map that was. Runs before the next, which opens one. */
$effect(() => {
  year;
  lens;
  untrack(() => {
    if (inspectionCard && inspectionCard.kind !== "city") inspectionCard = null;
  });
});

$effect(() => {
  if (!map || !mapReady || !chosenItem) return;
  const { item } = chosenItem;
  untrack(() => {
    inspectionCard = cardForItem(item);
    flying = true;
    map?.flyTo({ center: item.coords, zoom: Math.max(map.getZoom(), 3), duration: 900, essential: true });
  });
});

/**
 * The reading's numbers and the names of things on their way, as real buttons fixed to the globe
 * (the style carries no glyphs). MapLibre turns them with the map and hides those behind it.
 */
$effect(() => {
  if (!map || !mapReady || !MarkerCtor) return;
  const Pin = MarkerCtor;
  const m = map;
  const add = (coords: Coords, className: string, text: string, label: string, onPick: () => void) => {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = text;
    element.setAttribute("aria-label", label);
    element.dataset.mapCover = "";
    element.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onPick();
    });
    markers.push(new Pin({ element, opacityWhenCovered: "0" }).setLngLat(coords).addTo(m));
    return element;
  };
  readingItems.forEach((item, i) => {
    const el = add(item.coords, "reading-pin", String(i + 1), `${i + 1}. ${item.title}`, () => onChooseItem?.(item));
    el.dataset.item = item.id;
    el.classList.toggle("near", !item.now);
  });
  for (const leg of cargo) {
    const mid = arcMidpointAndZoom(leg.from, leg.to).coords;
    add(mid, "cargo-name", leg.label, `${leg.label}: follow its trail`, () => onSelectCargo?.(leg));
  }
  lastLabelKey = "";
  refreshLabels();
  return () => {
    for (const marker of markers) marker.remove();
    markers = [];
  };
});

$effect(() => {
  const id = hoveredItemId;
  readingItems;
  for (const marker of markers) {
    const el = marker.getElement();
    if (el.dataset.item) el.classList.toggle("on", el.dataset.item === id);
  }
});

/** Time plays: turn the globe to face the next thing, unless the reader is watching one region. */
$effect(() => {
  if (!map || !mapReady || !stop) return;
  if (map.getZoom() >= WORLD_ZOOM) return;
  const [lng, lat] = stop.ends ? arcMidpointAndZoom(...stop.ends).coords : stop.item.coords;
  flying = true;
  // Leaning only partway to the latitude keeps north up and the globe from rolling about.
  map.easeTo({ center: [lng, lat * 0.6], duration: 900 });
});

const ROUTE_DRAW_MS = 1400;

/** Time waits: name the thing where it happened, and draw a route from its start to its end. */
$effect(() => {
  if (!map || !mapReady || !MarkerCtor || !stop || !stopReached) return;
  const entry = stop;
  const element = document.createElement("button");
  element.type = "button";
  element.className = "stop-mark";
  element.dataset.mapCover = "";
  const name = document.createElement("span");
  name.textContent = entry.item.title;
  name.dataset.mapCover = "";
  element.append(name);
  element.addEventListener("click", (ev) => {
    ev.stopPropagation();
    onChooseStop?.(entry);
  });
  // The name runs toward the middle of the map, where there is room for it.
  element.classList.toggle("leftward", map.project(entry.item.coords).x > map.getContainer().clientWidth * 0.52);
  const mark = new MarkerCtor({ element, opacityWhenCovered: "0" }).setLngLat(entry.item.coords).addTo(map);
  lastLabelKey = "";
  refreshLabels();
  let frame = 0;
  if (entry.ends) {
    const [from, to] = entry.ends;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const begun = performance.now();
    const draw = (now: number) => {
      const share = still ? 1 : Math.min(1, Math.max(0, now - begun) / ROUTE_DRAW_MS);
      setSourceData("stop-src", drawnRouteToGeoJson(from, to, share));
      if (share < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  }
  return () => {
    cancelAnimationFrame(frame);
    mark.remove();
    setSourceData("stop-src", { type: "FeatureCollection", features: [] });
  };
});

/** What part of the world the pane shows, once the reader has come closer than the whole globe. */
function currentView(m: MapLibreMap): MapView | null {
  if (m.getZoom() < WORLD_ZOOM) return null;
  const { lng, lat } = m.getCenter();
  const { clientWidth: w, clientHeight: h } = m.getContainer();
  const centre: Coords = [lng, lat];
  const mid = m.project(m.getCenter());
  const edge = m.unproject([mid.x, mid.y - Math.min(w, h) / 2]);
  return { center: normalizeLngLat(lng, lat), radiusKm: Math.max(600, Math.min(6000, haversineKm(centre, [edge.lng, edge.lat]))) };
}

$effect(() => {
  if (map && mapReady && landDrawn) map.setPaintProperty("ocean", "background-opacity", 1);
});

/** Turned on once the map has settled, or after a while for a reader who never lets it. */
function showFinish(m: MapLibreMap) {
  if (finished || map !== m || !mapReady) return;
  finished = true;
  if (m.getLayer("relief")) m.setLayoutProperty("relief", "visibility", "visible");
  scheduleSync();
}

function setProjection(next: "globe" | "mercator") {
  projection = next;
  if (!map || !mapReady) return;
  map.setProjection({ type: projection });
  drawLimb(map);
}

/** The selected polity or the polity under the open dossier's point becomes the one strong colour on the map. */
function refreshFocus() {
  if (activePolityName) {
    focusName = activePolityName;
    return;
  }
  if (!map || !mapReady || !activeDossier) {
    focusName = null;
    return;
  }
  const hit = map.queryRenderedFeatures(map.project(activeDossier.coords), {
    layers: ["polities-fill"],
  })[0];
  const name = hit?.properties?.name;
  focusName = typeof name === "string" ? name : null;
}

$effect(() => {
  activePolityName;
  activeDossier;
  refreshFocus();
});

type Box = { x: number; y: number; w: number; h?: number };

function overlaps(a: Box, b: Box) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < (a.h ?? 18) + (b.h ?? 18);
}

/**
 * Panels laid over the map (the lens key and the map buttons) hide whatever is under them, so
 * names keep off them. They are measured, not assumed, because their size changes with the layout.
 */
function mapCovers(container: HTMLElement): Box[] {
  const origin = container.getBoundingClientRect();
  return [...document.querySelectorAll("[data-map-cover]")]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({ x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2, w: r.width, h: r.height }));
}

/**
 * Polity names as HTML overlays (the style has no glyphs). A name is placed only where a hit-test
 * confirms that polity is drawn under its interior point, so nothing floats on the far side of the globe.
 */
function refreshLabels() {
  if (!map || !mapReady || politiesForLabels.length === 0) return;
  // A name placed mid-flight stays where the map was: the Kazakh Khanate over the Netherlands.
  if (map.isMoving()) return;
  const { clientWidth: viewW, clientHeight: viewH } = map.getContainer();
  // The map goes idle again whenever any source settles, not only after a move; placing the same
  // names for the same view twice was a large share of a cold load's main-thread time.
  const c = map.getCenter();
  const key = [c.lng, c.lat, map.getZoom(), map.getBearing(), map.getPitch(), viewW, viewH, year, focusName, politiesForLabels.length, loadedEraId].join("|");
  if (key === lastLabelKey) return;
  // A pass made while tiles are still arriving finds fewer polities drawn; only a settled one may stand.
  lastLabelKey = map.loaded() ? key : "";
  const candidates = politiesForLabels
    .filter((p) => p.from <= year && p.to >= year)
    .sort((a, b) => b.maxAreaKm2 - a.maxAreaKm2);
  const rim = rimOf(map);
  const placed: (PolityLabel & { w: number; h: number })[] = [];
  const covers = mapCovers(map.getContainer());
  const limit = Math.min(LABEL_MAX, Math.max(LABEL_MIN, Math.round((viewW * viewH) / LABEL_AREA_PX)));
  const majors = Math.ceil(limit / 4);
  // Average widths of the letters as set in the CSS below; narrower guesses let names overprint.
  const charW = { major: 8.2, minor: 7.2 };
  const lineH = { major: 17, minor: 15 };
  for (const p of candidates) {
    if (placed.length >= limit) break;
    const pt = map.project(p.coords);
    const size = placed.length < majors ? "major" : "minor";
    const major = size === "major";
    const lines = labelLines(p.name);
    const longest = Math.max(...lines.map((l) => l.length));
    const box = { x: pt.x, y: pt.y, w: longest * charW[size] + 10, h: lines.length * lineH[size] + 6 };
    if (rim && !onGlobe(box, rim)) continue;
    // Half a name cut off by the map's edge reads as a different word; on a phone that is common.
    if (box.x - box.w / 2 < 0 || box.x + box.w / 2 > viewW) continue;
    if (box.y - box.h / 2 < 0 || box.y + box.h / 2 > viewH) continue;
    if (placed.some((q) => overlaps(q, box)) || covers.some((q) => overlaps(q, box))) continue;
    // Only now the hit-test, one point at a time: it is the costly step, and most candidates
    // have already fallen off the edge or under a larger name.
    const under = map.queryRenderedFeatures(pt, { layers: ["polities-fill"] })[0];
    if (under?.properties?.name !== p.name) continue;
    placed.push({ ...box, name: p.name, lines, major, focus: p.name === focusName });
  }
  polityLabels = placed;
  refreshSeas([...placed, ...covers]);
}

/** Sea names in spaced italic, only where the sea faces the reader and no polity name sits. */
function refreshSeas(taken: readonly Box[]) {
  if (!map) return;
  const c = map.getCenter();
  const c0 = c.lng * (Math.PI / 180);
  const c1 = c.lat * (Math.PI / 180);
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const candidates: SeaLabel[] = [];
  for (const sea of SEAS) {
    const l = sea.at[0] * (Math.PI / 180);
    const p = sea.at[1] * (Math.PI / 180);
    const cos = Math.sin(c1) * Math.sin(p) + Math.cos(c1) * Math.cos(p) * Math.cos(l - c0);
    if (projection === "globe" && cos < Math.cos(70 * (Math.PI / 180))) continue;
    const pt = map.project(sea.at);
    candidates.push({ name: sea.name, x: pt.x, y: pt.y, ocean: Boolean(sea.ocean) });
  }
  const rim = rimOf(map);
  const onSea = rim ? candidates.filter((s) => onGlobe({ ...s, w: seaLabelWidth(s.name, s.ocean), h: SEA_LABEL_H }, rim)) : candidates;
  seaLabels = placeSeaLabels(onSea, taken, { width, height });
}

async function loadPolityTones(m: MapLibreMap) {
  const tones = await loadRealmTones();
  m.setPaintProperty("polities-fill", "fill-color", polityToneExpression(tones) as never);
  m.setPaintProperty("polities-rim", "line-color", polityToneExpression(tones, MAP.toneEdges) as never);
  m.setPaintProperty("polities-line", "line-color", polityToneExpression(tones, MAP.toneBorders) as never);
}

function placeHoverTip(px: number, py: number, title: string, detail: string) {
  const maxW = wrapEl?.clientWidth ?? 960;
  const maxH = wrapEl?.clientHeight ?? 640;
  const x = Math.max(12, Math.min(px + 14, maxW - 275));
  const y = Math.max(12, Math.min(py + 14, maxH - 86));
  hoverTip = { x, y, title, detail };
}

function openConnectedDossier(slug: string, cardYear?: number) {
  inspectionCard = null;
  const targetYear =
    cardYear !== undefined && Number.isFinite(cardYear) && cardYear !== 0
      ? (cardYear as Year)
      : year;
  onSelectDossier(slug, targetYear);
}

onMount(() => {
  let active = true;
  let observer: ResizeObserver | undefined;
  let instance: MapLibreMap | undefined;

  (async () => {
    const [{ default: workerUrl }, maplibregl, { Protocol }] = await Promise.all([
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
      import("maplibre-gl"),
      import("pmtiles"),
    ]);
    if (!active || !containerEl) return;

    maplibregl.setWorkerUrl(new URL(workerUrl, window.location.origin).href);

    const protocol = new Protocol();
    try {
      maplibregl.addProtocol("pmtiles", protocol.tile);
    } catch {
      // Protocol already registered during HMR/navigation.
    }

    const startEra = eraTileFor(year);
    loadedEraId = startEra?.id ?? null;
    const origin = tileOrigin(window.location.origin);

    const sources: Record<string, object> = {
      "land-src": { type: "vector", maxzoom: 7, url: resolveTilePmtilesUrl(index.tiles.landFile, origin) },
      "polities-src": {
        type: "vector",
        maxzoom: 7,
        url: resolveTilePmtilesUrl(startEra?.file ?? index.tiles.eras[0]?.file ?? "", origin),
      },
      "cities-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "peoples-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "cargo-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "stop-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "arcs-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "arc-endpoints-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "postmark-arcs-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "postmarks-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "artifacts-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "conflicts-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "beliefs-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "voices-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "discoveries-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "beacons-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "ground-pin-src": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    };
    if (index.tiles.reliefFile) {
      sources["relief-src"] = {
        type: "raster",
        url: resolveTilePmtilesUrl(index.tiles.reliefFile, origin),
        tileSize: 256,
        maxzoom: 5,
      };
    } else if (index.tiles.reliefTemplate) {
      sources["relief-src"] = {
        type: "raster",
        // Plain concatenation: new URL() would percent-encode the {z}/{y}/{x} placeholders.
        tiles: [`${origin}/${index.tiles.reliefTemplate.replace(/^\//, "")}`],
        tileSize: 256,
        maxzoom: 5,
      };
    }
    if (index.tiles.detailFile) {
      sources["detail-src"] = {
        type: "vector",
        minzoom: 8,
        maxzoom: 14,
        url: resolveTilePmtilesUrl(index.tiles.detailFile, origin),
      };
    }

    const initialPolityFilter = buildPolityFilter(year);
    const initialLensCfg = LENS_META[lens];
    const initialCityVis = initialLensCfg.showCities ? "visible" : "none";

    const layers: object[] = [
      // Clear until the map's own land is drawn: FirstLand lies beneath, and dots and routes above it.
      { id: "ocean", type: "background", paint: { "background-color": atlasSeaOf(year).sea, "background-opacity": 0 } },
      ...waterLayers(year),
      {
        id: "land-base",
        type: "fill",
        source: "land-src",
        "source-layer": "land",
        paint: { "fill-color": MAP.land },
      },
      {
        id: "polities-fill",
        type: "fill",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        paint: { "fill-color": MAP.tones[0], "fill-opacity": 0 },
      },
      {
        id: "polities-rim",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        layout: { "line-join": "round" },
        // The wash gathered along the inside of the border, as a brush leaves it.
        paint: { "line-color": MAP.toneEdges[0], "line-width": 5, "line-offset": 2.5, "line-blur": 3, "line-opacity": 0 },
      },
      ...(index.tiles.reliefFile || index.tiles.reliefTemplate
        ? [
            {
              id: "relief",
              type: "raster",
              source: "relief-src",
              layout: { visibility: "none" },
              paint: {
                "raster-opacity": ["interpolate", ["linear"], ["zoom"], 1, 0.8, 4, 0.9, 8, 0.7],
                "raster-fade-duration": 200,
              },
            },
          ]
        : []),
      {
        id: "polities-line",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: initialPolityFilter,
        layout: { "line-join": "round" },
        paint: { "line-color": MAP.toneBorders[0], "line-width": 0.8, "line-opacity": 0.75 },
      },
      {
        id: "focus-edge",
        type: "line",
        source: "polities-src",
        "source-layer": "polities",
        filter: buildFocusFilter(year, null),
        layout: { "line-join": "round" },
        paint: { "line-color": MAP.ink, "line-width": 1.4 },
      },
      {
        id: "coast",
        type: "line",
        source: "land-src",
        "source-layer": "land",
        layout: { "line-join": "round" },
        paint: { "line-color": MAP.ink, "line-width": 0.6, "line-opacity": 0.42 },
      },
    ];

    if (index.tiles.detailFile) {
      layers.push({
        id: "detail-lines",
        type: "line",
        source: "detail-src",
        "source-layer": "detail",
        minzoom: 8,
        filter: buildDetailFilter(year),
        layout: { visibility: "none" },
        paint: { "line-color": MAP.ink, "line-width": 0.6, "line-opacity": 0.3 },
      });
    }

    layers.push(
      {
        id: "peoples-dots",
        type: "circle",
        source: "peoples-src",
        // Close in, when a reader has come to look at one part of the world.
        minzoom: LANGUAGES_FROM_ZOOM,
        layout: { visibility: initialLensCfg.showPeoples ? "visible" : "none" },
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            1.5,
            ["case", ["==", ["get", "homeland"], 1], 4, 2],
            6,
            ["case", ["==", ["get", "homeland"], 1], 6.5, 3.6],
          ],
          "circle-color": MAP.ink,
          "circle-opacity": ["case", ["==", ["get", "homeland"], 1], 0.6, 0.22],
          "circle-stroke-width": ["case", ["==", ["get", "homeland"], 1], 1.5, 0],
          "circle-stroke-color": "#FFFFFF",
        },
      },
      {
        id: "cities-dots",
        type: "circle",
        source: "cities-src",
        layout: { visibility: initialCityVis },
        paint: {
          // Towns are small engraved points, so they never compete with the stories.
          "circle-radius": ["*", ["get", "radius"], 0.62],
          "circle-color": MAP.ink,
          "circle-opacity": 0.55,
        },
      },
      {
        id: "postmark-arcs-line",
        type: "line",
        source: "postmark-arcs-src",
        layout: { visibility: "none", "line-cap": "round" },
        paint: {
          "line-color": MAP.ink,
          "line-width": 1.4,
          "line-opacity": 0.45,
        },
      },
      {
        id: "arcs-halo",
        type: "line",
        source: "arcs-src",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": MAP.white,
          "line-width": ["case", ["==", ["get", "highlighted"], 1], 4.5, 2.5],
          "line-opacity": ["case", ["==", ["get", "highlighted"], 1], 0.35, 0],
        },
      },
      {
        id: "arcs-solid",
        type: "line",
        source: "arcs-src",
        filter: ["==", ["get", "dashed"], 0],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": MAP.ink,
          "line-width": ARC_WIDTH,
          "line-opacity": ARC_OPACITY,
        },
      },
      {
        id: "arcs-dashed",
        type: "line",
        source: "arcs-src",
        filter: ["==", ["get", "dashed"], 1],
        layout: { "line-join": "round" },
        paint: {
          "line-color": MAP.ink,
          "line-width": ARC_WIDTH,
          "line-opacity": ARC_OPACITY,
          "line-dasharray": [2.7, 3.2],
        },
      },
      {
        id: "arc-endpoints",
        type: "circle",
        source: "arc-endpoints-src",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 2.2, 4, 3],
          "circle-color": MAP.ink,
          "circle-stroke-width": 1,
          "circle-stroke-color": MAP.white,
          "circle-stroke-opacity": 0.5,
        },
      },
      {
        id: "cargo-line",
        type: "line",
        source: "cargo-src",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": MAP.ink, "line-width": 1.4 },
      },
      {
        id: "stop-line",
        type: "line",
        source: "stop-src",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": MAP.rubric, "line-width": 2 },
      },
      ...["postmarks", "artifacts", "conflicts", "beliefs", "voices", "discoveries"].map(lensDots),
      {
        id: "beacons-core",
        type: "circle",
        source: "beacons-src",
        layout: { "circle-sort-key": BEACON_SORT },
        paint: {
          "circle-radius": BEACON_RADIUS,
          "circle-color": [
            "case",
            ["==", ["get", "active"], 1],
            MAP.rubric,
            ["==", ["get", "thisYear"], 1],
            MAP.ink,
            MAP.white,
          ],
          "circle-stroke-width": ["case", ["==", ["get", "active"], 1], 2, 1.4],
          "circle-stroke-color": ["case", ["==", ["get", "active"], 1], MAP.white, MAP.ink],
          "circle-opacity": BEACON_OPACITY,
          "circle-stroke-opacity": BEACON_OPACITY,
          "circle-pitch-alignment": "viewport",
        },
      },
      {
        id: "ground-pin-core",
        type: "symbol",
        source: "ground-pin-src",
        layout: { "icon-image": DIAMOND, "icon-size": 1, "icon-allow-overlap": true, "icon-ignore-placement": true },
        paint: { "icon-color": MAP.rubric, "icon-halo-color": MAP.white, "icon-halo-width": 1.8 },
      },
    );

    const m = new maplibregl.Map({
      container: containerEl,
      center: activeDossier?.coords ?? OPENING_CENTER,
      zoom: activeDossier?.zoom ?? 2.05,
      attributionControl: false,
      // Sharp on a retina desktop (2x) without asking a phone's GPU to fill 3x the pixels on
      // every frame of a spin: past 2x the difference is not visible on a moving globe.
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      // Place names appear at once instead of fading in: a fade repaints the whole globe for
      // 300ms after every move, which a phone pays for and nobody sees on a moving map.
      fadeDuration: 0,
      style: { version: 8, projection: { type: projection }, sources, layers } as never,
    });

    instance = m;
    MarkerCtor = maplibregl.Marker;
    map = m;

    let initialized = false;
    const initMapOnce = () => {
      if (!active || initialized) return;
      initialized = true;
      m.setProjection({ type: projection });
      mapReady = true;
      if (!activeDossier) frameGlobe(m);
      drawLimb(m);
      syncDataToMap();
      loadPolityTones(m).catch((err: unknown) => {
        console.error("Polity tones unavailable; map falls back to one tone", err);
      });
      loadPolitiesIndex()
        .then((list) => {
          politiesForLabels = list;
          refreshLabels();
        })
        .catch((err: unknown) => console.error("Polity labels unavailable", err));
    };
    m.on("movestart", () => {
      lastLabelKey = "";
      polityLabels = [];
      seaLabels = [];
    });
    m.on("moveend", () => {
      if (flying) {
        flying = false;
      } else if (initialized) onViewChange?.(currentView(m));
    });
    m.on("idle", () => {
      refreshFocus();
      refreshLabels();
    });
    m.on("styleimagemissing", (e: { id: string }) => {
      if (e.id === DIAMOND && !m.hasImage(DIAMOND)) m.addImage(DIAMOND, diamondSdf(), { sdf: true });
    });
    m.on("idle", () => {
      if (!landDrawn) landDrawn = m.queryRenderedFeatures({ layers: ["land-base"] }).length > 0;
    });
    m.on("move", () => {
      if (!landDrawn) firstStance = stanceOf(m);
      drawLimb(m);
      turned = Math.abs(m.getBearing()) > 1 || m.getPitch() > 1;
    });
    m.once("idle", () => showFinish(m));
    finishTimer = setTimeout(() => showFinish(m), FINISH_WAIT_MS);
    m.on("movestart", (e) => {
      if (e.originalEvent) landDrawn = true;
    });
    m.on("style.load", initMapOnce);
    m.on("load", initMapOnce);

    const clickableLayers = [
      "beacons-core",
      "conflicts-dots",
      "beliefs-dots",
      "voices-dots",
      "discoveries-dots",
      "artifacts-dots",
      "postmarks-dots",
      "arcs-solid",
      "arcs-dashed",
      "cities-dots",
      "peoples-dots",
      "polities-fill",
    ];

    m.on("click", (ev) => {
      const clickedCoords = normalizeLngLat(ev.lngLat.lng, ev.lngLat.lat);
      const onLand = () => m.queryRenderedFeatures(ev.point, { layers: ["land-base"] }).length > 0;
      const hits = m.queryRenderedFeatures(ev.point, { layers: clickableLayers });
      const top = hits[0];
      if (!top) {
        if (inspectionCard !== null) inspectionCard = null;
        else onDrillGround(clickedCoords, onLand());
        return;
      }
      const p = top.properties ?? {};
      if (top.layer.id === "beacons-core" && typeof p.dossierSlug === "string") {
        openConnectedDossier(p.dossierSlug, Number(p.year));
        return;
      }
      if (top.layer.id === "polities-fill" && p.name) {
        inspectionCard = null;
        if (onSelectPolity) onSelectPolity(String(p.name), clickedCoords);
        else onDrillGround(clickedCoords, onLand());
        return;
      }
      const nextCard = buildLayerInspectionCard(top.layer.id, p, clickedCoords);
      if (nextCard) inspectionCard = nextCard;
    });

    for (const layerId of clickableLayers) {
      m.on("mouseenter", layerId, () => {
        m.getCanvas().style.cursor = "pointer";
      });
      m.on("mouseleave", layerId, () => {
        m.getCanvas().style.cursor = "";
      });
    }

    m.on("mousemove", (ev) => {
      const top = m.queryRenderedFeatures(ev.point, { layers: clickableLayers })[0];
      if (!top) {
        hoverTip = null;
        return;
      }
      const tip = buildHoverContent(top.layer.id, top.properties ?? {});
      if (tip) placeHoverTip(ev.point.x, ev.point.y, tip.title, tip.detail);
      else hoverTip = null;
    });

    let readerMoved = false;
    m.on("movestart", (e) => {
      if (e.originalEvent) readerMoved = true;
    });
    observer = new ResizeObserver(() => {
      m.resize();
      if (!flying && !readerMoved && !activeDossier) frameGlobe(m);
      drawLimb(m);
    });
    observer.observe(containerEl);
  })().catch((err: unknown) => {
    console.error("The map could not start", err);
    if (active) mapFailed = true;
  });

  return () => {
    active = false;
    if (rafSyncId !== 0) cancelAnimationFrame(rafSyncId);
    observer?.disconnect();
    clearTimeout(finishTimer);
    instance?.remove();
    map = null;
    mapReady = false;
  };
});
</script>

<svelte:head>
  {#if TILES_ELSEWHERE}<link rel="preconnect" href={TILES_ELSEWHERE} crossorigin="anonymous" />{/if}
</svelte:head>

<div
  bind:this={wrapEl}
  class="globe-wrap"
  style:--atlas-sea={waters.sea}
  style:--atlas-deep={waters.deep}
  role="region"
  aria-label="Map"
  onmouseleave={() => (hoverTip = null)}
>
  {#if !landDrawn && !mapFailed && projection === "globe"}
    <FirstLand center={activeDossier?.coords ?? OPENING_CENTER} zoom={activeDossier?.zoom} stance={firstStance} />
  {/if}
  <div bind:this={containerEl} class="globe-canvas" aria-label="Historical globe"></div>
  <div bind:this={limbEl} class="limb" hidden></div>

  {#if mapFailed}
    <div class="map-failed" role="status">
      <Icon name="globe" size={40} />
      <p class="lead">The map can’t be drawn in this browser.</p>
      <p>It needs WebGL2, a graphics feature that is switched off or not supported here. Try another browser, or turn on hardware acceleration in this one. The lenses, the timeline and every story still work.</p>
    </div>
  {/if}

  <div class="labels" aria-hidden="true">
    {#each seaLabels as sl (`${sl.name}-${sl.x}`)}
      <span class="sea-label" class:ocean={sl.ocean} style:left={`${sl.x}px`} style:top={`${sl.y}px`}>{sl.name}</span>
    {/each}
    {#each polityLabels as l (l.name)}
      <span class="polity-label" class:major={l.major} class:focus={l.focus} style:left={`${l.x}px`} style:top={`${l.y}px`}>
        {#each l.lines as line, i (i)}{#if i > 0}<br />{/if}{line}{/each}
      </span>
    {/each}
  </div>

  <div class="nearer" role="group" aria-label="Closer or farther" hidden={mapFailed} data-map-cover>
    <button type="button" aria-label="Closer" title="Closer" onclick={() => map?.zoomIn()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
    </button>
    <button type="button" aria-label="Farther" title="Farther" onclick={() => map?.zoomOut()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
    </button>
  </div>

  <div class="foot">
    <div class="ways" hidden={mapFailed} data-map-cover>
      <button type="button" onclick={() => setProjection(projection === "globe" ? "mercator" : "globe")}
        >{projection === "globe" ? "Flat map" : "Globe"}</button
      >
      {#if turned}<button type="button" onclick={() => map?.resetNorthPitch()}>North up</button>{/if}
      <button type="button" aria-expanded={keyOpen} aria-controls="map-key" onclick={() => (keyOpen = !keyOpen)}>Key</button>
    </div>
    <p class="credit">Borders: Cliopatria, CC BY 4.0{index.tiles.reliefFile || index.tiles.reliefTemplate ? ". Relief: Natural Earth" : ""}. <a href="/credits">Credits</a></p>
    {#if keyOpen}
      <ul class="key" id="map-key" data-map-cover>
        {#each keyRows as [mark, says] (mark)}<li><i class={mark}></i>{says}</li>{/each}
      </ul>
    {/if}
  </div>

  {#if inspectionCard}
    {@const drillCoords = inspectionCard.coords}
    <div class="inspect-card">
      <div class="inspect-head">
        <strong>
          {inspectionCard.kind === "arc" ? inspectionCard.label : inspectionCard.name}
        </strong>
        <button type="button" class="close-mini" onclick={() => (inspectionCard = null)} aria-label="Close">×</button>
      </div>

      {#snippet peekDoorButton(entitySlug: string | undefined)}
        {#if entitySlug && onPeekEntity}
          <button
            type="button"
            class="ground-door-btn"
            onclick={() => {
              inspectionCard = null;
              onPeekEntity(entitySlug);
            }}
          >
            Open record
          </button>
        {/if}
      {/snippet}

      {#if inspectionCard.kind === "arc"}
        <p class="inspect-meta">{inspectionCard.kindLabel} · {inspectionCard.route}</p>
        <p class="inspect-summary">{inspectionCard.summary}</p>
        <ModelNote certainty="may" />
      {:else if inspectionCard.kind === "artifact"}
        <div class="inspect-badge-row">
          <span class="inspect-pill" class:mint={inspectionCard.artifactKind === "mint" || inspectionCard.artifactKind === "hoard"}>
            {inspectionCard.providerLabel}
          </span>
          <span class="inspect-repo">{inspectionCard.repository}</span>
        </div>
        {#if inspectionCard.thumbUrl}
          <img
            decoding="async"
            src={inspectionCard.thumbUrl}
            alt={inspectionCard.name}
            class="inspect-thumb gz-pic"
            loading="lazy"
          />
        {/if}
        <p class="inspect-meta">
          {inspectionCard.creatorOrCulture} · {inspectionCard.dateLabel} · {inspectionCard.originName}
        </p>
        <p class="inspect-summary">{activeNote ? activeNote.blurb : inspectionCard.description}</p>
        {#if activeNote?.detail}
          <p class="inspect-detail">{activeNote.detail}</p>
        {/if}
        {#if inspectionCard.museumUrl || (inspectionCard.entitySlug && onPeekEntity)}
          <div class="inspect-actions">
            {#if inspectionCard.museumUrl}
              <a class="inspect-link" href={inspectionCard.museumUrl} target="_blank" rel="noreferrer">
                Museum record ↗
              </a>
            {/if}
            {@render peekDoorButton(inspectionCard.entitySlug)}
          </div>
        {/if}
      {:else if inspectionCard.kind === "postmark"}
        <p class="inspect-meta">{inspectionCard.dateline} · {inspectionCard.volumeTitle}</p>
        <blockquote class="inspect-quote">“{inspectionCard.incipit}”</blockquote>
        {#if activeNote}
          <p class="inspect-summary">{activeNote.blurb}</p>
          {#if activeNote.detail}
            <p class="inspect-detail">{activeNote.detail}</p>
          {/if}
        {/if}
      {:else if inspectionCard.kind === "city"}
        <p class="inspect-meta">
          {formatYear(inspectionCard.year)} · Est. pop. {inspectionCard.pop.toLocaleString()} · {inspectionCard.country}
        </p>
        {#if cityPopulationArc}
          <p class="inspect-meta">{cityPopulationArc}</p>
        {/if}
        {#if activeNote}
          <p class="inspect-summary">{activeNote.blurb}</p>
          {#each activeNote.overview ?? [] as para, idx (idx)}
            <p class="inspect-detail">{para}</p>
          {/each}
          {#if activeNote.detail}
            <p class="inspect-detail">{activeNote.detail}</p>
          {/if}
        {:else}
          <p class="inspect-meta">Urban settlement tracked in Chandler’s historical population series.</p>
        {/if}
        {#if inspectionCard.entitySlug && onPeekEntity}
          <div class="inspect-actions">
            {@render peekDoorButton(inspectionCard.entitySlug)}
          </div>
        {/if}
      {:else if inspectionCard.kind === "language"}
        <div class="inspect-badge-row">
          {#if inspectionCard.isHomeland}
            <span class="inspect-pill">Family homeland</span>
          {/if}
          <span>Family: {inspectionCard.family} · {inspectionCard.macroarea}</span>
        </div>
        {#if activeNote}
          {#if noteFallbackLabel}
            <p class="inspect-fallback">{noteFallbackLabel}</p>
          {/if}
          <p class="inspect-summary">{activeNote.blurb}</p>
          {#if activeNote.detail}
            <p class="inspect-detail">{activeNote.detail}</p>
          {/if}
        {:else}
          <p class="inspect-meta">Mapped from Glottolog v5.3 linguistic geography.</p>
        {/if}
      {:else if inspectionCard.kind === "conflict"}
        <div class="inspect-badge-row">
          <span class="inspect-pill shock">{inspectionCard.conflictKind}</span>
          <span>{formatYear(inspectionCard.year)}</span>
        </div>
        <p class="inspect-meta">{inspectionCard.belligerents}</p>
        <p class="inspect-summary">{inspectionCard.blurb}</p>
        <p class="inspect-detail"><strong>Outcome:</strong> {inspectionCard.outcome}</p>
        {#if inspectionCard.detail}
          <p class="inspect-detail">{inspectionCard.detail}</p>
        {/if}
      {:else if inspectionCard.kind === "belief"}
        <div class="inspect-badge-row">
          <span class="inspect-pill belief">{inspectionCard.beliefKind}</span>
          <span>{formatYear(inspectionCard.year)}</span>
        </div>
        <p class="inspect-meta">{inspectionCard.tradition}</p>
        <p class="inspect-summary">{inspectionCard.blurb}</p>
        <p class="inspect-detail"><strong>Reach:</strong> {inspectionCard.legacy}</p>
        {#if inspectionCard.detail}
          <p class="inspect-detail">{inspectionCard.detail}</p>
        {/if}
      {:else if inspectionCard.kind === "voice"}
        <div class="inspect-badge-row">
          <span class="inspect-pill voice">{inspectionCard.voiceKind}</span>
          <span>{formatYear(inspectionCard.year)}</span>
        </div>
        <p class="inspect-meta">{inspectionCard.author} · {inspectionCard.work}</p>
        <p class="inspect-summary">{inspectionCard.blurb}</p>
        {#if inspectionCard.detail}
          <p class="inspect-detail">{inspectionCard.detail}</p>
        {/if}
      {:else if inspectionCard.kind === "discovery"}
        <div class="inspect-badge-row">
          <span class="inspect-pill discovery">{inspectionCard.discoveryKind}</span>
          <span>{formatYear(inspectionCard.year)}</span>
        </div>
        <p class="inspect-meta">{inspectionCard.creator}</p>
        <p class="inspect-summary">{inspectionCard.blurb}</p>
        <p class="inspect-detail"><strong>Breakthrough:</strong> {inspectionCard.breakthrough}</p>
        {#if inspectionCard.detail}
          <p class="inspect-detail">{inspectionCard.detail}</p>
        {/if}
      {/if}

      {#if activeExtras.wikipediaUrl || activeExtras.wikiLinks.length > 0}
        <div class="inspect-wiki-holes">
          {#if activeExtras.wikipediaUrl}
            <a class="inspect-wiki-chip" href={activeExtras.wikipediaUrl} target="_blank" rel="noopener noreferrer">
              Wikipedia ↗
            </a>
          {/if}
          {#each activeExtras.wikiLinks.slice(0, 3) as link (link.url)}
            <a class="inspect-wiki-chip" href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label} ↗
            </a>
          {/each}
        </div>
      {/if}

      {#if activeExtras.modelMeta}
        <div class="inspect-model-note">
          <ModelNote model={activeExtras.modelMeta.model} promptVersion={activeExtras.modelMeta.promptVersion} />
        </div>
      {/if}

      {#if "dossierSlug" in inspectionCard && inspectionCard.dossierSlug}
        {@const targetSlug = inspectionCard.dossierSlug}
        {@const targetYear = "year" in inspectionCard ? inspectionCard.year : undefined}
        <button
          type="button"
          class="ground-door-btn inspect-dossier-btn"
          onclick={() => openConnectedDossier(targetSlug, targetYear)}
        >
          Open dossier →
        </button>
      {/if}

      <button
        type="button"
        class="ground-door-btn inspect-drill-btn"
        onclick={() => {
          inspectionCard = null;
          onDrillGround(drillCoords, false);
        }}
      >
        {inspectionCard.kind === "city" ||
        inspectionCard.kind === "language" ||
        inspectionCard.kind === "conflict"
          ? "Stand on this ground →"
          : "Look beneath this spot"}
      </button>
    </div>
  {/if}

  {#if hoverTip}
    <div class="hover-tip" style:left={`${hoverTip.x}px`} style:top={`${hoverTip.y}px`}>
      <div class="tip-title">{hoverTip.title}</div>
      {#if hoverTip.detail}
        <div class="tip-detail">{hoverTip.detail}</div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .globe-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    container-type: inline-size;
    background: var(--paper);
    color: var(--ink);
  }
  .limb {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 2;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border: 1px solid var(--atlas-deep);
    border-radius: 50%;
    opacity: 0.6;
    pointer-events: none;
  }
  .globe-canvas {
    width: 100%;
    height: 100%;
  }
  .map-failed {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 24px;
    text-align: center;
    color: var(--muted);
  }
  .map-failed p {
    max-width: 30em;
    margin: 0;
    font-size: var(--fs-small);
    line-height: 1.55;
  }
  .map-failed .lead {
    font: var(--type-dek);
    color: var(--ink);
  }
  .labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 3;
  }
  /* Realm names, lettered on the map: the great realms a step larger. */
  .polity-label {
    position: absolute;
    transform: translate(-50%, -50%);
    font-family: var(--sans);
    font-size: var(--fs-mapname);
    font-weight: 500;
    line-height: 1.18;
    letter-spacing: 0.03em;
    text-align: center;
    color: #2b2f35;
    white-space: nowrap;
    text-shadow: var(--halo);
  }
  .polity-label.major {
    font-size: var(--fs-label);
  }
  .polity-label.focus {
    color: #121417;
    font-weight: 600;
  }
  /* The reading's numbers: the same figure as in the list, in a white disc ringed in the lens colour. */
  .globe-wrap :global(.reading-pin) {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 1.3px solid #121417;
    border-radius: 50%;
    background: #fff;
    color: #121417;
    font: var(--type-label);
    font-variant-numeric: lining-nums tabular-nums;
    cursor: pointer;
  }
  /* A finger needs more than the disc's 22px. */
  .globe-wrap :global(.reading-pin)::after {
    content: "";
    position: absolute;
    inset: -11px;
  }
  .globe-wrap :global(.reading-pin.near) {
    border-style: dashed;
    color: #62676e;
  }
  .globe-wrap :global(.reading-pin.on),
  .globe-wrap :global(.reading-pin:hover) {
    z-index: 2;
    background: #121417;
    color: #fff;
  }
  /* Where time has stopped: a ring drawn once around the place, and its name. */
  .globe-wrap :global(.stop-mark) {
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1.5px solid var(--rubric);
    border-radius: 50%;
    background: none;
    cursor: pointer;
  }
  .globe-wrap :global(.stop-mark span) {
    position: absolute;
    top: 50%;
    left: calc(100% + 8px);
    width: max-content;
    max-width: min(200px, 42cqi);
    transform: translateY(-50%);
    color: var(--map-place);
    font: var(--type-item);
    text-align: left;
    text-shadow: var(--halo);
  }
  .globe-wrap :global(.stop-mark.leftward span) {
    right: calc(100% + 8px);
    left: auto;
    text-align: right;
  }
  @media (prefers-reduced-motion: no-preference) {
    .globe-wrap :global(.stop-mark span) {
      animation: stop-name 500ms var(--ease) both;
    }
  }
  @keyframes -global-stop-name {
    from {
      opacity: 0;
    }
  }
  /* A thing on its way, named along its route as a map names a river. */
  .globe-wrap :global(.cargo-name) {
    padding: 2px 4px;
    border: 0;
    background: none;
    color: var(--map-place);
    font-family: var(--serif);
    font-size: var(--fs-small);
    line-height: 1.1;
    text-shadow: var(--halo);
    white-space: nowrap;
    cursor: pointer;
  }
  .globe-wrap :global(.cargo-name:hover) {
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .sea-label {
    position: absolute;
    transform: translate(-50%, -50%);
    font-family: var(--serif);
    font-size: var(--fs-ui);
    color: var(--atlas-deep);
    white-space: nowrap;
  }
  .sea-label.ocean {
    letter-spacing: 0.24em;
  }
  .nearer {
    position: absolute;
    right: 16px;
    bottom: 12px;
    z-index: 5;
    display: grid;
  }
  .nearer[hidden],
  .ways[hidden],
  .limb[hidden] {
    display: none;
  }
  .nearer button {
    display: grid;
    place-items: center;
    width: var(--touch);
    height: var(--touch);
    padding: 0;
    border: 0;
    background: light-dark(transparent, var(--paper));
    color: var(--ink);
    cursor: pointer;
  }
  .nearer svg {
    width: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
  }
  .nearer button:hover svg {
    stroke-width: 2.4;
  }
  .foot {
    position: absolute;
    left: var(--page-x);
    bottom: 12px;
    z-index: 5;
    font-family: var(--sans);
    color: var(--ink);
    /* The map is a sheet of white paper by day and by night; only by night do its tools need ground. */
    background: light-dark(transparent, var(--paper));
    text-shadow: 0 0 3px var(--paper), 0 0 6px var(--paper);
  }
  .ways {
    display: flex;
    gap: 20px;
  }
  .ways button {
    min-height: 32px;
    padding: 0;
    border: 0;
    background: none;
    font: 500 var(--fs-ui) / 1.4 var(--sans);
    color: inherit;
    cursor: pointer;
  }
  .ways button:hover,
  .ways button[aria-expanded="true"] {
    text-decoration: underline 1px;
    text-underline-offset: 5px;
  }
  .credit {
    margin: 0;
    font-size: var(--fs-micro);
    line-height: 1.5;
    color: var(--grey);
  }
  .credit a {
    color: inherit;
  }
  .key {
    position: absolute;
    left: -16px;
    bottom: calc(100% + 8px);
    display: grid;
    gap: 8px;
    width: max-content;
    max-width: 290px;
    margin: 0;
    padding: 14px 18px 14px 16px;
    background: var(--paper);
    border: 1px solid var(--line);
    font-size: var(--fs-label);
    line-height: 1.4;
    list-style: none;
  }
  .key li {
    display: grid;
    grid-template-columns: 26px 1fr;
    align-items: center;
  }
  .key i {
    justify-self: start;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--ink);
  }
  .key .wash {
    width: 16px;
    height: 12px;
    border: 1px solid #7a8f82;
    border-radius: 0;
    background: #d6e6dc;
  }
  .key .number,
  .key .ring {
    border: 1.3px solid var(--ink);
    background: none;
  }
  .key .number {
    width: 15px;
    height: 15px;
  }
  .key .town {
    width: 6px;
    height: 6px;
    margin-left: 2px;
    opacity: 0.6;
  }
  .key .tongue {
    width: 5px;
    height: 5px;
    margin-left: 2px;
    opacity: 0.3;
  }
  .key .faint {
    opacity: 0.35;
  }
  .key .way {
    width: 16px;
    height: 1px;
    border-radius: 0;
  }
  .key .here {
    background: var(--rubric);
  }
  .inspect-card {
    position: absolute;
    top: 16px;
    left: var(--page-x);
    z-index: 8;
    width: min(300px, calc(100% - 48px));
    max-height: min(62vh, 460px);
    overflow-y: auto;
    background: var(--paper);
    border: 1px solid var(--line);
    padding: var(--s-5) var(--s-5) var(--s-4);
  }
  .inspect-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
  }
  .inspect-head strong {
    font: var(--type-heading);
    line-height: 1.3;
  }
  .close-mini {
    flex: none;
    width: 36px;
    height: 36px;
    margin: -6px -8px 0 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--muted);
    font-size: var(--fs-text);
    font-weight: 400;
    line-height: 1;
  }
  .inspect-meta {
    margin: 6px 0 0;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .inspect-summary {
    margin: 8px 0 0;
    font-size: var(--fs-small);
    line-height: 1.55;
    color: var(--ink-2);
  }
  .inspect-detail {
    margin: 7px 0 0;
    font-size: var(--fs-data);
    line-height: 1.5;
    color: var(--muted);
  }
  .inspect-fallback {
    font: var(--type-label);
    margin: 6px 0 -2px;
    color: var(--lapis);
  }
  .inspect-wiki-holes {
    display: flex;
    flex-wrap: wrap;
    gap: 6px var(--s-4);
    margin-top: 10px;
  }
  .inspect-wiki-chip {
    padding: 3px 0;
    border-bottom: 1px solid var(--underline);
    font-size: var(--fs-data);
    color: var(--ink);
    text-decoration: none;
  }
  .inspect-wiki-chip:hover {
    border-color: var(--ink);
    text-decoration: underline 1px;
    text-underline-offset: 0.2em;
  }
  .inspect-model-note {
    margin-top: 10px;
  }
  .inspect-model-note :global(.model-note) {
    margin: 0;
  }
  .inspect-link {
    display: inline-block;
    margin-top: 8px;
    font-size: var(--fs-small);
    font-weight: 500;
  }
  .inspect-badge-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
    font-size: var(--fs-data);
    color: var(--muted);
  }
  .inspect-pill {
    font-weight: 600;
    color: var(--kind-object);
  }
  .inspect-pill.mint {
    color: var(--kind-event);
  }
  .inspect-pill.shock {
    color: var(--lens-shocks);
    text-transform: capitalize;
  }
  .inspect-pill.belief {
    color: var(--lens-beliefs);
    text-transform: capitalize;
  }
  .inspect-pill.voice {
    color: var(--lens-voices);
    text-transform: capitalize;
  }
  .inspect-pill.discovery {
    color: var(--lens-craft);
    text-transform: capitalize;
  }
  .inspect-thumb {
    display: block;
    width: 100%;
    max-height: 180px;
    object-fit: contain;
    margin-top: 10px;
    background: var(--field);
  }
  .inspect-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    align-items: center;
  }
  .inspect-quote {
    margin: 10px 0 0;
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 400;
    line-height: 1.55;
    color: var(--ink);
  }
  .ground-door-btn {
    display: flex;
    align-items: center;
    min-height: 40px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--lapis);
    font-size: var(--fs-small);
    font-weight: 500;
    text-align: left;
  }
  .ground-door-btn:hover {
    color: var(--lapis-deep);
  }
  .inspect-dossier-btn {
    margin-top: 8px;
    font-weight: 600;
  }
  .inspect-drill-btn {
    width: 100%;
    margin-top: 10px;
    padding-top: 6px;
    border-top: 1px solid var(--line);
    color: var(--ink-2);
  }
  /* What the pointer is over, lettered on the map like its other names (a halo, no card). */
  .hover-tip {
    position: absolute;
    z-index: 9;
    max-width: 260px;
    pointer-events: none;
    padding: 6px 10px;
    text-shadow: var(--halo);
  }
  .tip-title {
    font-family: var(--serif);
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.2;
    color: var(--map-place);
  }
  .tip-detail {
    margin-top: 3px;
    font: var(--type-label);
    color: var(--map-label);
  }
  @media (max-width: 860px) {
    .nearer {
      display: none;
    }
    .foot {
      bottom: 4px;
    }
    .inspect-card {
      left: 12px;
      top: 12px;
      width: calc(100% - 24px);
      max-height: calc(100% - 24px);
    }
  }
</style>
