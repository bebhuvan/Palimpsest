import {
  REGION_LABELS,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";

export type Place = WorldRegion | "all";

/** Every part of the world as a choice, with all of them first. */
export const PLACES: readonly { id: Place; label: string }[] = [
  { id: "all", label: "Everywhere" },
  ...WORLD_REGIONS.map((id) => ({ id, label: REGION_LABELS[id] })),
];

const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Narrows a long list by part of the world and by words, each of which may stand anywhere. */
export function sifter(
  words: string,
  place: Place,
): (region: WorldRegion, text: string) => boolean {
  const asked = fold(words).split(/\s+/).filter(Boolean);
  return (region, text) => {
    if (place !== "all" && region !== place) return false;
    const own = fold(text);
    return asked.every((w) => own.includes(w));
  };
}

const AGES = [
  { from: Number.NEGATIVE_INFINITY, name: "Before the common era" },
  { from: 1, name: "The first thousand years" },
  { from: 1000, name: "The Middle Ages" },
  { from: 1450, name: "Oceans crossed" },
  { from: 1700, name: "Engines and empires" },
  { from: 1900, name: "Our own time" },
];

/** The same list in six ages, oldest first, leaving out an age with nothing in it. */
export function byAge<T>(
  items: readonly T[],
  yearOf: (item: T) => Year,
): { name: string; items: T[] }[] {
  const inOrder = items.toSorted((a, b) => yearOf(a) - yearOf(b));
  return AGES.map(({ from, name }, i) => {
    const to = AGES[i + 1]?.from ?? Number.POSITIVE_INFINITY;
    return { name, items: inOrder.filter((x) => yearOf(x) >= from && yearOf(x) < to) };
  }).filter((age) => age.items.length > 0);
}

/** "1500", "500 BCE" and "-500" all name a year; anything else is ignored until it does. */
export function readYear(text: string): Year | null {
  const m = /^\s*(-?)(\d{1,4})\s*(bce|bc|ce|ad)?\s*$/i.exec(text);
  if (!m) return null;
  const before = m[1] === "-" || /^bc/i.test(m[3] ?? "");
  const parsed = YearSchema.safeParse(Number(m[2]) * (before ? -1 : 1));
  return parsed.success ? parsed.data : null;
}
