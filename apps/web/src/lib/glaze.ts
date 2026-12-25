/**
 * Glaze design constants that code (not CSS) needs: MapLibre paint values, lens swatches and the
 * reader-facing labels the boards specify. CSS custom properties in app.css hold the same colours.
 */
import {
  type ArcKind,
  type BridgeCard,
  type InsightDiscipline,
  type MapLens,
  POLITY_TONE_COUNT,
  type WorldRegion,
  washOfTone,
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

const TONES = Array.from({ length: POLITY_TONE_COUNT }, (_, tone) => washOfTone(tone));

/**
 * The map as a plaster relief: white land on a very pale sea in the year's own hue (`atlasSeaOf`),
 * realms tinted by hand in four washes, gathered a little darker inside a fine border. Everything
 * the reader can press is ink on white; vermilion is only ever "you are here".
 */
export const MAP = {
  land: "#fcfcfc",
  tones: TONES.map((t) => t.pale),
  toneEdges: TONES.map((t) => t.rich),
  toneBorders: TONES.map((t) => t.strong),
  ink: "#121417",
  white: "#ffffff",
  rubric: "#e5402a",
} as const;

/** Name of the one map symbol: a small diamond, drawn as a signed-distance image so paint can colour it. */
export const DIAMOND = "palimpsest-diamond";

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
