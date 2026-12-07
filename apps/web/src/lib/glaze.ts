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
 * Lens colours (Daylight, BUILD_PLAN.md §13): the same six hues as the --lens-* CSS tokens. They
 * mark dots, routes, rules, icons and time-bar ticks; colour means a lens and nothing else.
 */
export const LENS_COLOR: Record<MapLens, string> = {
  peoples: "#D99A1E",
  routes: "#2F6FD6",
  beliefs: "#7A55C9",
  shocks: "#A63D2B",
  craft: "#1F8A70",
  voices: "#C2477F",
};

/** The lens names as the Daylight screens set them (sentence case, short enough for one line). */
export const LENS_NAME: Record<MapLens, string> = {
  peoples: "Crowns & peoples",
  routes: "Trade & routes",
  beliefs: "Faiths & scripts",
  shocks: "Wars & plagues",
  craft: "Craft & science",
  voices: "Eyewitnesses",
};

/**
 * The Daylight map: pale relief on a blue sea with lighter shallows at the coast, and realms as
 * soft pastel tints with a white hairline between them (no dark borders: the owner called coloured
 * fills with hard outlines "cartoonish"). The same values live in app.css as --map-* and --tint-*.
 */
export const MAP = {
  ocean: "#7EA8CB",
  shallow: "#B7D2E8",
  coast: "#D6E7F4",
  land: "#F3F4EF",
  graticule: "rgba(255,255,255,0.22)",
  ripple: "#B7D2E8",
  tones: ["#CFDDB2", "#C9BEE6", "#EFC3C6", "#E3C1DB", "#B9DCC6", "#BFE0DD", "#F2CFB6", "#C8D3EE"],
  /** The tint at the frontier: the same pastels, so the edge reads as a soft change of tone. */
  toneEdges: [
    "#CFDDB2",
    "#C9BEE6",
    "#EFC3C6",
    "#E3C1DB",
    "#B9DCC6",
    "#BFE0DD",
    "#F2CFB6",
    "#C8D3EE",
  ],
  /** The realm you are looking into: ink, quietly, never a lens colour. */
  focus: "#121417",
  night: "#FFFFFF",
  focusEdge: "#2A2E35",
  edge: "#FFFFFF",
  hair: "#5D7392",
  arc: "#5B616B",
  label: "#5B616B",
  /** Vermilion: the open story, "you are here". */
  rubric: "#E0482C",
  muted: "#9AA0A9",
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
 * A region's name colour and pale wash. In Daylight colour means a lens and nothing else, so every
 * region is set in the same grey ink; the record keeps the region in words, not in hue.
 */
const NEUTRAL_TONE = { wash: "#F5F7FA", deep: "light-dark(#6A707A, #9AA0A9)" };
export const REGION_TONE: Record<WorldRegion, { wash: string; deep: string }> = {
  europe: NEUTRAL_TONE,
  americas: NEUTRAL_TONE,
  "south-asia": NEUTRAL_TONE,
  "central-asia-steppe": NEUTRAL_TONE,
  "east-asia": NEUTRAL_TONE,
  "southeast-asia-oceania": NEUTRAL_TONE,
  "west-asia-north-africa": NEUTRAL_TONE,
  africa: NEUTRAL_TONE,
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
 * Record covers are white in Daylight (they were jewel grounds in D4c): white ground, ink type, the
 * day map's sea and land on the locator plate. One tone serves every region.
 */
const COVER_TONE = {
  ground: "#FFFFFF",
  label: "#6A707A",
  ink: "#121417",
  sea: "#7EA8CB",
  land: "#F3F4EF",
} as const;

/** The custom properties a record's cover reads (app.css `.cover-root`), for one region. */
export function coverStyle(_region: WorldRegion): string {
  const t = COVER_TONE;
  return `--rg:${t.ground};--rg-label:${t.label};--rg-ink:${t.ink};--rg-sea:${t.sea};--rg-land:${t.land}`;
}
