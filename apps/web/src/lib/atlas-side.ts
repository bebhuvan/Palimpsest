import {
  type Coords,
  haversineKm,
  LARGEST_SHOWN,
  largestRealms,
  type MapLens,
  type PolityIndexEntry,
  type Year,
} from "@palimpsest/schema";

/** What the column beside the atlas needs to picture a year, in one small file (`atlas/side.json`). */
export interface AtlasSide {
  /** Outlines of the realms that were ever among the largest, by slug. */
  realms: Record<string, string>;
  reigns: Reign[];
  happenings: Happening[];
  /** A picture for each story that has one, by slug. */
  pictures: Record<string, string>;
}

export interface Reign {
  name: string;
  slug: string;
  picture: string;
  from: Year;
  to: Year;
  label: string;
}

export interface Happening {
  lens: Extract<MapLens, "shocks" | "craft" | "beliefs">;
  year: Year;
  name: string;
}

/** How far to either side "around then" looks: the record is thinner the older it is. */
export function reachOf(year: Year): number {
  if (year < 0) return 200;
  if (year < 1000) return 70;
  return year < 1700 ? 22 : 12;
}

const gap = (a: { year: Year }, year: Year) => Math.abs(a.year - year);

const FACES = 6;
/** Those who held a throne in the year, one face each. */
export function onThrone(reigns: readonly Reign[], year: Year): Reign[] {
  const seen = new Set<string>();
  const sitting = reigns.filter((r) => {
    if (r.from > year || r.to < year || seen.has(r.name) || seen.has(r.picture)) return false;
    seen.add(r.name).add(r.picture);
    return true;
  });
  return sitting.slice(0, FACES);
}

const OF_EACH = 3;
/** The nearest few wars, inventions and beliefs, set in the order they came. */
export function aroundThen(happenings: readonly Happening[], year: Year): Happening[] {
  const near = happenings
    .filter((h) => gap(h, year) <= reachOf(year))
    .toSorted((a, b) => gap(a, year) - gap(b, year));
  return (["shocks", "craft", "beliefs"] as const)
    .flatMap((lens) => near.filter((h) => h.lens === lens).slice(0, OF_EACH))
    .toSorted((a, b) => a.year - b.year);
}

/** The year's largest realms, each with its outline where we hold one. */
export function largestDrawn(
  realms: readonly PolityIndexEntry[],
  side: AtlasSide | null,
  year: Year,
) {
  return largestRealms(realms, year, LARGEST_SHOWN).flatMap((r) =>
    r.slug
      ? [{ slug: r.slug, name: r.name, from: r.from, to: r.to, shape: side?.realms[r.slug] }]
      : [],
  );
}

/** Stories set near a place, the nearest first. */
export function storiesNear<T extends { coords: Coords }>(
  stories: readonly T[],
  at: Coords,
  withinKm: number,
): T[] {
  return stories
    .map((s) => ({ s, km: haversineKm(at, s.coords) }))
    .filter(({ km }) => km <= withinKm)
    .toSorted((a, b) => a.km - b.km)
    .map(({ s }) => s);
}
