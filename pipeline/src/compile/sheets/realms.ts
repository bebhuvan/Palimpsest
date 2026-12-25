import {
  type Coords,
  type PolityBrief,
  type RealmSheet,
  RealmSheetSchema,
  washFor,
  type Year,
} from "@palimpsest/schema";
import type { CliopatriaBorder } from "../../sources/index.ts";
import type { Land } from "./draw.ts";
import { letter, type Place } from "./lettering.ts";
import { type Projection, project, viewOfLand } from "./projection.ts";
import { type Job, jobFor, publishedAs, thin } from "./publish.ts";

/** Wide enough for a desk, and for the square a phone cuts from its middle at three dots a pixel. */
const WIDTH = 1920;
/** A phone shows a square from the middle, so a realm's land must fit in one. */
const SHEET = { w: 2880, h: 1560, half: [700, 610], min: 20 } as const;
const SMALL = { w: 480, h: 400, half: [228, 190], min: 6 } as const;
const CITIES = { wide: 6, small: 3 };

const spanOf = (ring: Land[number][number]) => {
  const [xs, ys] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
};

/** Land smaller than this on the sheet is found by a named point, as is land whose border we lack. */
const TINY = 60;

/** Points round a realm's main lands. Far islets and trading posts do not push the map away from it. */
function mainland(land: Land): Coords[] {
  const rings = land.flatMap(([outline]) => (outline ? [outline] : []));
  const largest = Math.max(...rings.map(spanOf));
  return rings
    .filter((r) => spanOf(r) > largest * 0.12)
    .flatMap((r) => {
      const every = Math.ceil(r.length / 60);
      return r.filter((_, i) => i % every === 0).map(([lon, lat]): Coords => [lon, lat]);
    });
}

const distance = (b: CliopatriaBorder, year: Year) => Math.max(b.from - year, year - b.to, 0);

/** An outline in whole units, with turns smaller than `fine` left out. */
function outline(land: Land, flat: Projection, fine = 2): string {
  return land
    .flat()
    .flatMap((ring) => flat.ring(ring))
    .map((ring) => {
      const line: string[] = [];
      let last: readonly [number, number] = [Number.NEGATIVE_INFINITY, 0];
      for (const [x, y] of ring) {
        if (Math.hypot(x - last[0], y - last[1]) < fine) continue;
        last = [x, y];
        line.push(`${Math.round(x)} ${Math.round(y)}`);
      }
      return line.length > 3 ? `M${line.join("L")}Z` : "";
    })
    .join("");
}

/** Up to five moments spread over the realm's life, always its first and its last borders. */
function moments(borders: readonly CliopatriaBorder[]): CliopatriaBorder[] {
  if (borders.length < 4) return [];
  const last = borders.length - 1;
  const picked = [0, 0.25, 0.5, 0.75, 1].map((k) => borders[Math.round(k * last)]);
  return [...new Set(picked)].filter((b) => b !== undefined);
}

/** The land's own size on the sheet, in its units. */
function sizeOn(flat: Projection, points: readonly Coords[]): number {
  const at = points.map((p) => flat.to(p));
  const [xs, ys] = [at.map((p) => p[0]), at.map((p) => p[1])];
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/** A realm's map at its widest and the outlines of its rise and fall. */
export function planRealm(
  brief: PolityBrief,
  borders: readonly CliopatriaBorder[],
): { sheet: RealmSheet; job: Job; shape: string; small: string } {
  const inOrder = borders.toSorted((a, b) => a.from - b.from);
  const widest = inOrder.toSorted(
    (a, b) => distance(a, brief.peakYear) - distance(b, brief.peakYear),
  )[0];
  const land = thin(widest?.land ?? []);
  const points = land.length > 0 ? mainland(land) : [brief.coords];
  const view = viewOfLand(points, SHEET);
  const flat = project(view);
  const wash = washFor(brief.name, brief.peakYear);
  const job = jobFor({ view, night: false, realm: land.length > 0 ? { wash, land } : null }, [
    WIDTH,
  ]);
  const cities = brief.cities
    .filter((c) => (c.populationAtYear ?? 0) > 0)
    .map((c): Place => ({ name: c.name, at: c.coords, here: false }));
  const own: Place[] =
    sizeOn(flat, points) < TINY
      ? [{ name: brief.name, at: flat.from(view.w / 2, view.h / 2) ?? brief.coords, here: true }]
      : [];
  const named = (count: number) => [...own, ...cities.slice(0, own.length > 0 ? 0 : count)];
  const base = { w: view.w, h: view.h, files: publishedAs(job), routes: [] };
  const sheet = RealmSheetSchema.parse({
    schemaVersion: 1,
    slug: brief.slug,
    year: widest ? Math.min(Math.max(brief.peakYear, widest.from), widest.to) : brief.peakYear,
    world: view.world ?? false,
    bordered: land.length > 0,
    wash,
    wide: { ...base, marks: letter(view, "wide", named(CITIES.wide), []) },
    tall: {
      ...base,
      marks: letter(view, view.world ? "strip" : "square", named(CITIES.small), []),
    },
    shapes: shapesOf(inOrder),
  });
  const drawn = (fine: number) =>
    land.length > 0 ? outline(land, project(viewOfLand(points, SMALL)), fine) : "";
  return { sheet, job, shape: drawn(4), small: drawn(9) };
}

function shapesOf(borders: readonly CliopatriaBorder[]): RealmSheet["shapes"] {
  const picked = moments(borders);
  if (picked.length === 0) return [];
  const flat = project(
    viewOfLand(
      picked.flatMap((b) => mainland(b.land)),
      SMALL,
    ),
  );
  const shapes = picked.flatMap((b) => {
    const d = outline(b.land, flat);
    return d ? [{ year: b.from, d }] : [];
  });
  return shapes.length > 2 ? shapes : [];
}
