/**
 * Glaze design constants that code (not CSS) needs: MapLibre paint values, lens swatches and the
 * reader-facing labels the boards specify. CSS custom properties in app.css hold the same colours.
 */
import type {
  ArcKind,
  BridgeCard,
  Coords,
  InsightDiscipline,
  MapLens,
  WorldRegion,
} from "@palimpsest/schema";

/**
 * Lens colours, bright enough to read on the lapis sea and the pale land alike (they are drawn on
 * the map and as legend swatches, never as text; the --lens-* CSS tokens are the text versions).
 */
export const LENS_COLOR: Record<MapLens, string> = {
  peoples: "#E0A23A",
  routes: "#F2CC6B",
  beliefs: "#A88BE0",
  shocks: "#E2604A",
  craft: "#4FB58A",
  voices: "#E173A6",
};

/**
 * The globe, the same by day and by night: a lapis sea under a night sky, pale land, realms
 * hand-coloured in eight muted pigments (a light wash and a band inside each frontier), white
 * hairline frontiers and pale-gold hairline routes.
 */
export const MAP = {
  ocean: "#17345F",
  land: "#DFE3E1",
  graticule: "rgba(255,255,255,0.07)",
  ripple: "#9DB4E4",
  tones: ["#B4583F", "#C2924A", "#4C8268", "#468589", "#566AA3", "#7F4F6D", "#A2785F", "#878A58"],
  /** The same pigments for the band inside each frontier (drawn stronger than the wash). */
  toneEdges: [
    "#B4583F",
    "#C2924A",
    "#4C8268",
    "#468589",
    "#566AA3",
    "#7F4F6D",
    "#A2785F",
    "#878A58",
  ],
  focus: "#D2452B",
  night: "#0B1322",
  focusEdge: "#8E2414",
  edge: "#FFFFFF",
  hair: "#1C2433",
  coast: "#5A6780",
  arc: "#FFE2A0",
  label: "#141821",
  /** Cinnabar: the open story, the present moment. */
  rubric: "#FF6A4D",
  muted: "#AEB6C4",
} as const;

/** Name of the one map symbol: a small diamond, drawn as a signed-distance image so paint can colour it. */
export const DIAMOND = "palimpsest-diamond";

/** Beacon fill: vermilion for the open story, the lens pigment for matches, a quiet grey otherwise. */
export function beaconColor(lens: MapLens): unknown {
  return [
    "case",
    ["==", ["get", "active"], 1],
    MAP.rubric,
    ["==", ["get", "lensMatch"], 1],
    LENS_COLOR[lens],
    MAP.muted,
  ];
}

/**
 * A 32 px diamond as a signed distance field in MapLibre's encoding (edge at alpha 192, 8 px of
 * falloff each side), so one image serves every colour and halo width.
 */
export function diamondSdf(): { width: number; height: number; data: Uint8Array } {
  const size = 32;
  const half = size / 2;
  const reach = 10;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const outside = (Math.abs(x + 0.5 - half) + Math.abs(y + 0.5 - half) - reach) / Math.SQRT2;
      const alpha = Math.max(0, Math.min(255, Math.round(255 * (0.75 - outside / 8))));
      data[(y * size + x) * 4 + 3] = alpha;
    }
  }
  return { width: size, height: size, data };
}

export const DISCIPLINE_LABEL: Record<InsightDiscipline, string> = {
  archaeology: "Archaeology",
  "sky-time": "Sky & time",
  "matter-tech": "Matter & technology",
  "ecology-body": "Ecology & body",
  "mind-cognition": "Mind & cognition",
  "economy-law": "Economy & law",
  "language-script": "Language & script",
  "voices-below": "Voices from below",
};

/** Reader labels for arc kinds; the new S4.7 kinds use the wording on the handoff board. */
export const ARC_KIND_LABEL: Record<ArcKind, string> = {
  trade: "Trade",
  crop: "Crop exchange",
  migration: "Migration",
  pilgrimage: "Pilgrimage",
  script: "Script & text",
  diplomacy: "Diplomacy",
  letter: "Letter",
  conflict: "Conflict",
  plague: "Shock & plague",
  craft: "Craft & science",
  etymology: "Word drift",
  finance: "Credit & coin",
  science: "Sky, maths & medicine",
  ecology: "Climate & ecology",
};

/**
 * Turn `polity-tones.json` into MapLibre `match` arms. Tone 0 is the largest list, so it becomes
 * the fallback and is never sent to the GPU as literals.
 */
export function polityToneExpression(
  tones: readonly (readonly string[])[],
  palette: readonly string[] = MAP.tones,
): unknown {
  const arms: unknown[] = [];
  tones.forEach((names, tone) => {
    if (tone === 0 || names.length === 0) return;
    arms.push([...names], palette[tone]);
  });
  return arms.length === 0 ? palette[0] : ["match", ["get", "name"], ...arms, palette[0]];
}

export interface BridgeView {
  tag: string;
}

/**
 * Handoff §9.1: many rhymes rest on one common word ("daily", "winter"). Until the backend marks
 * meaningful signals, show a rhyme only when its signal is a named thing (starts with a capital).
 */
function rhymeSignal(card: BridgeCard): string | null {
  const raw = card.sharedSignal?.replace(/^shared thread:\s*/i, "").trim() ?? "";
  return /^\p{Lu}/u.test(raw) ? raw : null;
}

/** Keep-going card label per bridge kind, or null when the card should be hidden. */
export function bridgeView(card: BridgeCard): BridgeView | null {
  if (card.bridgeKind === "same-sky") return { tag: "Same sky" };
  if (card.bridgeKind === "unexpected-rhyme") {
    const signal = rhymeSignal(card);
    return signal ? { tag: `Unexpected rhyme: ${signal}` } : null;
  }
  return { tag: "Same thread" };
}

/**
 * Each world region has a deep pigment: whole, it is the region's page cover (white type on it is
 * 7.9-13:1); as a type colour it marks the region's name on white. At night the type colour turns
 * to a light companion of the same hue. The pale wash is kept for the few colour fields left.
 */
export const REGION_TONE: Record<WorldRegion, { wash: string; deep: string; pigment: string }> = {
  europe: { wash: "#DCE4F5", deep: "light-dark(#1E3170, #9DB0F0)", pigment: "#1E3170" },
  americas: { wash: "#F4EAB0", deep: "light-dark(#6E4A10, #E2C27A)", pigment: "#6E4A10" },
  "south-asia": { wash: "#F9DCD3", deep: "light-dark(#7A3B17, #F0A27A)", pigment: "#7A3B17" },
  "central-asia-steppe": {
    wash: "#E5E0F5",
    deep: "light-dark(#4A2440, #D9A3C8)",
    pigment: "#4A2440",
  },
  "east-asia": { wash: "#F4E0E6", deep: "light-dark(#7C1F1C, #F29A92)", pigment: "#7C1F1C" },
  "southeast-asia-oceania": {
    wash: "#DAEBF3",
    deep: "light-dark(#24345F, #A3B6E8)",
    pigment: "#24345F",
  },
  "west-asia-north-africa": {
    wash: "#D3EBEA",
    deep: "light-dark(#124852, #7FCBD4)",
    pigment: "#124852",
  },
  africa: { wash: "#E1ECD6", deep: "light-dark(#1D4F3F, #8FD1B0)", pigment: "#1D4F3F" },
};

/** Where each region's medallion globe turns: a rough centre of the region's land, not a capital. */
export const REGION_CENTRE: Record<WorldRegion, Coords> = {
  africa: [20, 2],
  "west-asia-north-africa": [32, 28],
  europe: [12, 50],
  "east-asia": [115, 35],
  "south-asia": [79, 22],
  "southeast-asia-oceania": [115, 0],
  "central-asia-steppe": [68, 45],
  americas: [-80, 10],
};

/**
 * Cover colours per region, for the three cover options the owner is choosing between (A jewel
 * ground with white type, B white plate, C night). Derived from one mid-tone ground per region;
 * contrast measured 2026-12-06 and recorded in PROGRESS.md: white on ground 6.8-9.2:1, label on
 * ground 5.2-6.2:1, bright label on night 5.8-10.2:1, ground as a label on white 6.8-9.2:1.
 */
export const COVER_TONE: Record<
  WorldRegion,
  {
    ground: string;
    label: string;
    ink: string;
    sea: string;
    land: string;
    bright: string;
    pale: string;
  }
> = {
  africa: {
    ground: "#1a6650",
    label: "#c9ede3",
    ink: "#0d3328",
    sea: "#124738",
    land: "#e4edea",
    bright: "#75d1b7",
    pale: "#d1e0dc",
  },
  "west-asia-north-africa": {
    ground: "#16616c",
    label: "#c9e9ed",
    ink: "#0b3136",
    sea: "#0f444c",
    land: "#e3eced",
    bright: "#75c5d1",
    pale: "#d0dfe2",
  },
  europe: {
    ground: "#2b4a9c",
    label: "#c9d3ed",
    ink: "#16254e",
    sea: "#1e346d",
    land: "#e6e9f3",
    bright: "#758ed1",
    pale: "#d5dbeb",
  },
  "east-asia": {
    ground: "#8e2c27",
    label: "#edcbc9",
    ink: "#471614",
    sea: "#631f1b",
    land: "#f1e6e5",
    bright: "#d17a75",
    pale: "#e8d5d4",
  },
  "south-asia": {
    ground: "#8a4419",
    label: "#edd7c9",
    ink: "#45220d",
    sea: "#613012",
    land: "#f1e9e3",
    bright: "#d19875",
    pale: "#e8dad1",
  },
  "southeast-asia-oceania": {
    ground: "#33497f",
    label: "#c9d4ed",
    ink: "#1a2540",
    sea: "#243359",
    land: "#e7e9f0",
    bright: "#7590d1",
    pale: "#d6dbe5",
  },
  "central-asia-steppe": {
    ground: "#6b3461",
    label: "#edc9e7",
    ink: "#361a31",
    sea: "#4b2444",
    land: "#ede7ec",
    bright: "#d175c0",
    pale: "#e1d6df",
  },
  americas: {
    ground: "#7a5413",
    label: "#ede0c9",
    ink: "#3d2a0a",
    sea: "#553b0d",
    land: "#efeae3",
    bright: "#d1af75",
    pale: "#e4ddd0",
  },
};
