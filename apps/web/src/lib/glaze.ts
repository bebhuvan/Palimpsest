/**
 * Glaze design constants that code (not CSS) needs: MapLibre paint values, lens swatches and the
 * reader-facing labels the boards specify. CSS custom properties in app.css hold the same colours.
 */
import type { ArcKind, BridgeCard, InsightDiscipline, MapLens, WorldRegion } from "@atlas/schema";

/** Lens swatches, beacon fills and connection dots. Never used as text colour (too light). */
export const LENS_COLOR: Record<MapLens, string> = {
  peoples: "#D9668A",
  routes: "#D9853F",
  beliefs: "#8B72DB",
  shocks: "#C9573F",
  craft: "#2E9E83",
  voices: "#3F76E0",
};

export const MAP = {
  ocean: "#F6F8FC",
  land: "#ECEEF1",
  tones: ["#C5D1EE", "#C4E1D5", "#F1D9C4", "#D8D1EE", "#EDD0D8", "#C7DFEC", "#ECE2BE", "#D3E2C3"],
  focus: "#2F4FCF",
  focusEdge: "#1A33A0",
  edge: "#FFFFFF",
  hair: "#1C2A55",
  coast: "#7D89A3",
  arc: "#2443C9",
  label: "#26345F",
} as const;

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
export function polityToneExpression(tones: readonly (readonly string[])[]): unknown {
  const arms: unknown[] = [];
  tones.forEach((names, tone) => {
    if (tone === 0 || names.length === 0) return;
    arms.push([...names], MAP.tones[tone]);
  });
  return arms.length === 0 ? MAP.tones[0] : ["match", ["get", "name"], ...arms, MAP.tones[0]];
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
 * fields and a deep companion for type accents (>= 4.5:1 on the wash).
 */
export const REGION_TONE: Record<WorldRegion, { wash: string; deep: string }> = {
  europe: { wash: "#DCE4F5", deep: "#2E4A9E" },
  americas: { wash: "#F4EAB0", deep: "#665600" },
  "south-asia": { wash: "#F9DCD3", deep: "#953A22" },
  "central-asia-steppe": { wash: "#E5E0F5", deep: "#56459A" },
  "east-asia": { wash: "#F4E0E6", deep: "#8E3554" },
  "southeast-asia-oceania": { wash: "#DAEBF3", deep: "#1F5F7E" },
  "west-asia-north-africa": { wash: "#D3EBEA", deep: "#1C605B" },
  africa: { wash: "#E1ECD6", deep: "#3E6A26" },
};
