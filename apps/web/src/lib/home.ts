import type { Coords, OpeningMaps, WorldRegion, Year } from "@palimpsest/schema";
import { FIRST_YEAR, placeOnLine } from "./time-bar.ts";

/** A story as the home page tells it. */
export interface HomeStory {
  slug: string;
  year: Year;
  /** The place, short enough to be set very large. */
  place: string;
  headline: string;
  at: Coords;
  /** The few stories that should not be coloured in. */
  night: boolean;
}

export interface Life {
  slug: string;
  name: string;
  about: string;
  picture: string;
  region: WorldRegion;
  from: Year;
  to: Year;
}

export interface OpeningExtras {
  realms: OpeningMaps["realms"];
  lives: Life[];
}

/**
 * The home page opens on one of these, a different one each day: every part of the world, five
 * thousand years, each strong enough to be somebody's first. Neighbours differ in colour, so
 * tomorrow never looks like today.
 */
export const OPENING: readonly (readonly [slug: string, place: string])[] = [
  ["samarkand-herat-1445", "Samarkand"],
  ["caral-supe-2600bce", "Caral"],
  ["muziris-red-sea-60", "Muziris"],
  ["angkor-khmer-1190", "Angkor"],
  ["budj-bim-eel-aquaculture-1500bce", "Budj Bim"],
  ["space-age-apollo-1969", "To the Moon"],
  ["meroe-kush-25bce", "Meroë"],
  ["tenochtitlan-1519", "Tenochtitlan"],
  ["heian-kyoto-1008", "Kyoto"],
  ["knossos-minoan-sea-1600bce", "Knossos"],
  ["baghdad-house-of-wisdom-830", "Baghdad"],
  ["timbuktu-1325", "Timbuktu"],
];

const DAY_MS = 86_400_000;
/** Today's opening story, by the reader's own calendar. */
export function openingOf(now: Date): string {
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY_MS);
  return OPENING[day % OPENING.length]?.[0] ?? "";
}

/** The line of time from the first story to the last, 0 to 1. */
export function storyLine(first: Year, last: Year) {
  const from = placeOnLine(Math.max(FIRST_YEAR, first));
  const span = placeOnLine(last) - from || 1;
  return (year: Year) => (placeOnLine(year) - from) / span;
}

/** Which story lies nearest a place on the line. */
export function nearestStory(places: readonly number[], at: number): number {
  let best = 0;
  places.forEach((p, i) => {
    if (Math.abs(p - at) < Math.abs((places[best] ?? 0) - at)) best = i;
  });
  return best;
}

/** Which arrow of the year's handle a press fell on: back, on, or neither when it was on the year. */
export function arrowAt(x: number, width: number): -1 | 0 | 1 {
  if (x < width * 0.3) return -1;
  return x > width * 0.7 ? 1 : 0;
}

const GROWN = 12;
const FACES = 12;
/** Who was alive in a year: the least told parts of the world first, since Europe's portraits outnumber the rest. */
export function aliveIn(lives: readonly Life[], year: Year): Life[] {
  return lives
    .filter((l) => l.from + GROWN <= year && l.to >= year)
    .toSorted((a, b) => Number(a.region === "europe") - Number(b.region === "europe"))
    .slice(0, FACES);
}

/** Where the globe stands in its pane: its radius and its middle. */
export interface Frame {
  r: number;
  x: number;
  y: number;
}

/** The globe stands to the right and sets behind the line of time; the words keep the left. */
export function frameOf(w: number, h: number, phone: boolean): Frame {
  if (phone) {
    const r = Math.min(w * 0.6, (h - 20) / 2);
    return { r, x: w * 0.62, y: r + 10 };
  }
  const r = h * 0.62;
  return { r, x: Math.max(w - r * 0.76, w * 0.46 + r), y: r + 12 };
}

/** Address queries that open the map itself; before the home page had its own globe they led here. */
const ATLAS_QUERIES = ["year", "lens", "dossier", "polity", "trail", "ground", "surprise"] as const;

/** Where an old map link to the home page should go now, or null for a plain visit. */
export function atlasAddress(search: string): string | null {
  const params = new URLSearchParams(search);
  return ATLAS_QUERIES.some((q) => params.has(q)) ? `/atlas${search}` : null;
}
