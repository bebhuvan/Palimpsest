import { type Coords, NAME_SIDES, type SheetMark } from "@palimpsest/schema";
import { type Point, type Projection, project, type View } from "./projection.ts";

export interface Place {
  name: string;
  at: Coords;
  here: boolean;
}

/** Two places nearer than this are one point on a sheet. */
const SAME = 1.6;
const near = (a: Coords, b: Coords) => Math.hypot(a[0] - b[0], a[1] - b[1]) < SAME;

type Box = readonly [left: number, top: number, right: number, bottom: number];
const meet = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** How a sheet meets the screen it is lettered for. */
export type Shown = "wide" | "tall" | "square" | "strip";

interface Pin extends Omit<SheetMark, "side" | "x" | "y"> {
  at: Point;
}

/** Points along a route no further than 12 units apart, so no name can slip between two of them. */
function beads(route: readonly Point[]): Point[] {
  return route.slice(1).flatMap((to, i) => {
    const from = route[i] ?? to;
    const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 12);
    return Array.from({ length: steps }, (_, k): Point => {
      const t = k / steps;
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    });
  });
}

/** Places on the sheet, and for each one off it, the point where its route leaves. */
function pinsOf(
  view: View,
  flat: Projection,
  places: readonly Place[],
  routes: readonly { ends: readonly [Coords, Coords]; line: readonly Point[] }[],
): Pin[] {
  const within = ([x, y]: Point, [l, t, r, b]: Box) =>
    x > view.w * l && x < view.w * r && y > view.h * t && y < view.h * b;
  const onSheet = (p: Point) => within(p, [0.02, 0.1, 0.98, 0.92]);
  const wellIn = (p: Point) => within(p, [0.05, 0.17, 0.95, 0.86]);
  return places.flatMap((place): Pin[] => {
    const at = flat.to(place.at);
    if (onSheet(at)) return [{ at, name: place.name, kind: place.here ? "here" : "place" }];
    const route = routes.find(
      ({ ends }) => ends.some((e) => near(e, place.at)) && ends.some((e) => onSheet(flat.to(e))),
    );
    if (!route) return [];
    const line = beads(onSheet(flat.to(route.ends[0])) ? route.line : route.line.toReversed());
    const out = line.findIndex((p) => !wellIn(p));
    const last = line[Math.max(0, (out < 0 ? line.length : out) - 1)];
    return last ? [{ at: last, name: `to ${place.name}`, kind: "leaving" }] : [];
  });
}

/** How big one screen pixel is on a sheet: a phone shows only the middle of its tall one. */
function pixelOf(view: View, shown: Shown): { px: number; edge: number } {
  if (shown === "wide") return { px: 2, edge: 0.03 };
  // A phone shows a square from the middle of a realm's map, and the whole width of a world map.
  if (shown === "square") return { px: view.h / 390, edge: (1 - view.h / view.w) / 2 + 0.01 };
  if (shown === "strip") return { px: view.w / 390, edge: 0.01 };
  const px = 1 / Math.max(390 / view.w, 557 / view.h);
  return { px, edge: Math.max(0, (1 - (390 * px) / view.w) / 2) + 0.01 };
}

function sidesOf([x, y]: Point, name: string, here: boolean, px: number): Record<string, Box> {
  const w = name.length * (here ? 10.6 : 8.8) * px;
  const h = (here ? 22 : 17) * px;
  const beside = 13 * px;
  const by = 9 * px;
  const box = (left: number, top: number): Box => [left, top, left + w, top + h];
  return {
    right: box(x + beside, y - h / 2),
    left: box(x - beside - w, y - h / 2),
    above: box(x - w / 2, y - by - h),
    below: box(x - w / 2, y + by),
    upright: box(x + by, y - by - h * 0.8),
    downright: box(x + by, y + by * 0.6),
    upleft: box(x - by - w, y - by - h * 0.8),
    downleft: box(x - by - w, y + by * 0.6),
  };
}

interface Crowd {
  view: View;
  px: number;
  edge: number;
  /** Points along every route. */
  lines: readonly Point[];
  /** Room already used by names, and by every other point. */
  taken: readonly Box[];
  dots: readonly Box[];
}

/** The clearest side for one name, or undefined where every side runs into something. */
function clearest(pin: Pin, { view, px, edge, lines, taken, dots }: Crowd) {
  const boxes = sidesOf(pin.at, pin.name, pin.kind === "here", px);
  // A name with no point of its own to hold it off needs more room beside its line.
  const clear = pin.kind === "leaving" ? 7 : 1;
  const fits = (box: Box) =>
    box[0] >= view.w * edge &&
    box[2] <= view.w * (1 - edge) &&
    box[1] >= 60 &&
    box[3] <= view.h * 0.94 &&
    ![...taken, ...dots].some((other) => meet(other, box));
  const crossed = (box: Box) => {
    const wide: Box = [box[0] - 3 * px, box[1] - clear * px, box[2] + 3 * px, box[3] + clear * px];
    return lines.filter(([x, y]) => meet([x, y, x, y], wide)).length;
  };
  return NAME_SIDES.flatMap((side, turn) => {
    const box = boxes[side];
    return box && fits(box) ? [{ side, box, cost: crossed(box) * 10 + turn }] : [];
  }).sort((a, b) => a.cost - b.cost)[0];
}

/** Names go to whichever side of their point is clear. One with no room is left off; its point stays. */
export function letter(
  view: View,
  shown: Shown,
  places: readonly Place[],
  routes: readonly { ends: readonly [Coords, Coords]; line: readonly Point[] }[],
): SheetMark[] {
  const pins = pinsOf(view, project(view), places, routes);
  const { px, edge } = pixelOf(view, shown);
  const dots = pins.map(({ at: [x, y], kind }): Box => {
    const r = (kind === "here" ? 9 : 7) * px;
    return [x - r, y - r, x + r, y + r];
  });
  const lines = routes.flatMap((r) => beads(r.line));
  const taken: Box[] = [];
  const chosen = new Map<Pin, SheetMark["side"]>();
  // The story's own place chooses first.
  for (const pin of pins.toSorted(
    (a, b) => Number(b.kind === "here") - Number(a.kind === "here"),
  )) {
    const others = dots.filter((_, k) => pins[k] !== pin);
    const best = clearest(pin, { view, px, edge, lines, taken, dots: others });
    if (best) taken.push(best.box);
    chosen.set(pin, best?.side ?? (pin.kind === "here" ? "right" : "none"));
  }
  const percent = (v: number, of: number) => Number(((v / of) * 100).toFixed(2));
  return pins.map((pin) => ({
    x: percent(pin.at[0], view.w),
    y: percent(pin.at[1], view.h),
    name: pin.name,
    side: chosen.get(pin) ?? "none",
    kind: pin.kind,
  }));
}

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[^a-z]/gi, "")
    .toLowerCase();

/**
 * One name for one point. The data sometimes gives several ("Potosí & Acapulco"): the city that is
 * really there wins, and never a name another point on the map already carries.
 */
export function placeName(
  name: string,
  at: Coords,
  cities: readonly { name: string; coords: Coords }[],
  taken: readonly string[] = [],
): string {
  const all = name
    .replace(/\s*\([^)]*\)/g, "")
    .split(/ ?→ ?| ?\/ ?|, | & | – /)
    .map((s) => s.trim())
    .filter(Boolean);
  const used = new Set(taken.map(plain));
  const free = all.length > 1 ? all.filter((n) => !used.has(plain(n))) : all;
  const close = cities
    .filter((c) => Math.hypot(c.coords[0] - at[0], c.coords[1] - at[1]) < 0.6)
    .map((c) => plain(c.name))
    .filter(Boolean);
  const real = free.find((n) => {
    const own = plain(n);
    return own !== "" && close.some((c) => own.includes(c) || c.includes(own));
  });
  return real ?? free[0] ?? "";
}
