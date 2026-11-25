/**
 * Glaze design constants that code (not CSS) needs: MapLibre paint values, lens swatches and the
 * reader-facing labels the boards specify. CSS custom properties in app.css hold the same colours.
 */
import type {
  ArcKind,
  BridgeCard,
  InsightDiscipline,
  MapLens,
  WorldRegion,
} from "@palimpsest/schema";

/** Lens pigments (saffron, lapis, Tyrian, madder, malachite, rose): beacons, legend, chosen lens. */
export const LENS_COLOR: Record<MapLens, string> = {
  peoples: "#B97C0C",
  routes: "#2453B3",
  beliefs: "#7A3FA0",
  shocks: "#A12F2F",
  craft: "#1C8559",
  voices: "#BF3A6B",
};

export const MAP = {
  ocean: "#EEF3F9",
  /** Near-white land, so the frontier colouring reads as laid on by hand. */
  land: "#FAFBFC",
  tones: ["#C5D1EE", "#C4E1D5", "#F1D9C4", "#D8D1EE", "#EDD0D8", "#C7DFEC", "#ECE2BE", "#D3E2C3"],
  /** The same tones laid on heavier, for the hand-coloured ribbon inside each frontier. */
  toneEdges: [
    "#8FA3D6",
    "#86BBA4",
    "#DDAA80",
    "#AC9FD8",
    "#D69AAB",
    "#88B8D2",
    "#CDB86F",
    "#A3C287",
  ],
  focus: "#2E4C99",
  focusEdge: "#172E66",
  edge: "#FFFFFF",
  hair: "#1C2A55",
  coast: "#56607C",
  arc: "#2453B3",
  label: "#26345F",
  /** Vermilion: the open story, the present moment. */
  rubric: "#CF3F28",
  muted: "#B9BFCB",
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
 * Each world region takes one of the map tones as its page atmosphere: a pale wash for colour
 * fields and a deep companion for type accents (>= 4.5:1 on the wash). The deep tone is only ever
 * used as a CSS colour, so it carries its own lighter night value for the dark paper.
 */
export const REGION_TONE: Record<WorldRegion, { wash: string; deep: string }> = {
  europe: { wash: "#DCE4F5", deep: "light-dark(#2E4A9E, #8FA8F0)" },
  americas: { wash: "#F4EAB0", deep: "light-dark(#665600, #D9C25A)" },
  "south-asia": { wash: "#F9DCD3", deep: "light-dark(#953A22, #F08F72)" },
  "central-asia-steppe": { wash: "#E5E0F5", deep: "light-dark(#56459A, #A99AF0)" },
  "east-asia": { wash: "#F4E0E6", deep: "light-dark(#8E3554, #EE8FB0)" },
  "southeast-asia-oceania": { wash: "#DAEBF3", deep: "light-dark(#1F5F7E, #6FBEDF)" },
  "west-asia-north-africa": { wash: "#D3EBEA", deep: "light-dark(#1C605B, #63C7BE)" },
  africa: { wash: "#E1ECD6", deep: "light-dark(#3E6A26, #93C873)" },
};
