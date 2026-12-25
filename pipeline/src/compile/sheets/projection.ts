import type { Coords } from "@palimpsest/schema";

const RAD = Math.PI / 180;
export type Point = [number, number];

/** How one sheet looks at the globe: an equal-area view centred on `at`, `rad` units to the radian. */
export interface View {
  at: Coords;
  rad: number;
  w: number;
  h: number;
  /** Where the centre stands, from the middle of the sheet. */
  off: Point;
  /** The whole world laid flat (Equal Earth), for what spreads too far round the globe to face. */
  world?: true;
}

export interface Projection {
  to(at: Coords): Point;
  /** Null outside the globe's rim. */
  from(x: number, y: number): Coords | null;
  /** A closed line, drawn once for every edge of the map it runs over. */
  ring(line: readonly (readonly [number, number])[]): Point[][];
}

/** Equal Earth's four constants (Šavrič, Patterson and Jenny, 2018). */
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796] as const;
const M = Math.sqrt(3) / 2;
const rise = (t: number) => t * (A1 + A2 * t ** 2 + t ** 6 * (A3 + A4 * t ** 2));
const slope = (t: number) => A1 + 3 * A2 * t ** 2 + t ** 6 * (7 * A3 + 9 * A4 * t ** 2);

function flatWorld({ at: [lon0], rad, w, h, off }: View): Projection {
  const mx = w / 2 + off[0];
  const my = h / 2 + off[1];
  /** Degrees round from the map's middle, by the shorter way. */
  const round = (l: number) => ((((l + 180) % 360) + 360) % 360) - 180;
  const lay = (l: number, lat: number): Point => {
    const t = Math.asin(M * Math.sin(lat * RAD));
    return [mx + (rad * l * RAD * Math.cos(t)) / (M * slope(t)), my - rad * rise(t)];
  };
  return {
    to: ([lon, lat]) => lay(round(lon - lon0), lat),
    ring(line) {
      const ls: number[] = [];
      for (const [lon] of line) {
        const last = ls.at(-1) ?? 0;
        ls.push(last + round(lon - lon0 - last));
      }
      const [west, east] = [Math.min(...ls), Math.max(...ls)];
      return [-360, 0, 360]
        .filter((turn) => east + turn > -180 && west + turn < 180)
        .map((turn) => line.map(([, lat], i) => lay((ls[i] as number) + turn, lat)));
    },
    from(x, y) {
      const up = (my - y) / rad;
      let t = up / A1;
      for (let i = 0; i < 6; i += 1) t -= (rise(t) - up) / slope(t);
      const s = Math.sin(t) / M;
      const l = (((x - mx) / rad) * M * slope(t)) / Math.cos(t) / RAD;
      return Math.abs(s) > 1 || Math.abs(l) > 180 ? null : [lon0 + l, Math.asin(s) / RAD];
    },
  };
}

export function project(view: View): Projection {
  return view.world ? flatWorld(view) : facing(view);
}

function facing({ at: [lon0, lat0], rad, w, h, off }: View): Projection {
  const s1 = Math.sin(lat0 * RAD);
  const c1 = Math.cos(lat0 * RAD);
  const mx = w / 2 + off[0];
  const my = h / 2 + off[1];
  const to = ([lon, lat]: readonly [number, number]): Point => {
    const l = (lon - lon0) * RAD;
    const s = Math.sin(lat * RAD);
    const c = Math.cos(lat * RAD);
    const k = Math.sqrt(2 / Math.max(1e-6, 1 + s1 * s + c1 * c * Math.cos(l)));
    return [mx + rad * k * c * Math.sin(l), my - rad * k * (c1 * s - s1 * c * Math.cos(l))];
  };
  return {
    to,
    ring: (line) => [line.map(to)],
    from(x, y) {
      const px = (x - mx) / rad;
      const py = -(y - my) / rad;
      const r = Math.hypot(px, py);
      if (r > 2) return null;
      if (r < 1e-9) return [lon0, lat0];
      const c = 2 * Math.asin(r / 2);
      const sc = Math.sin(c);
      const cc = Math.cos(c);
      return [
        lon0 + Math.atan2(px * sc, r * c1 * cc - py * s1 * sc) / RAD,
        Math.asin(cc * s1 + (py * sc * c1) / r) / RAD,
      ];
    },
  };
}

type Vector = [number, number, number];
const toVector = ([lon, lat]: Coords): Vector => [
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
];
const toCoords = ([x, y, z]: Vector): Coords => [
  Math.atan2(y, x) / RAD,
  Math.atan2(z, Math.hypot(x, y)) / RAD,
];

/** The point on the globe that all of these stand round. */
const middleOf = (points: readonly Coords[]): Coords =>
  toCoords(
    points
      .map(toVector)
      .reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as Vector, [0, 0, 0]),
  );

interface Framing {
  w: number;
  h: number;
  /** The share of the sheet kept clear on each side. */
  pad: number;
  /** The least and the most of the globe the sheet's width may span, in degrees. */
  min: number;
  max: number;
  off: Point;
}

/** A sheet that holds every one of the points, no closer and no further off than it is allowed. */
function around(points: readonly Coords[], { w, h, pad, min, max, off }: Framing): View {
  const [lon, lat] = middleOf(points);
  const flat = project({ at: [lon, lat], rad: 1, w: 0, h: 0, off: [0, 0] });
  const spread = points.map((p) => flat.to(p));
  const x = Math.max(...spread.map((p) => Math.abs(p[0])), 0.01);
  const y = Math.max(...spread.map((p) => Math.abs(p[1])), 0.01);
  const rad = Math.min((w * (0.5 - pad)) / x, (h * (0.5 - pad)) / y);
  const held = Math.min(w / (min * RAD), Math.max(w / (max * RAD), rad));
  return { at: [Number(lon.toFixed(2)), Number(lat.toFixed(2))], rad: Math.round(held), w, h, off };
}

/**
 * Far-flung places can put a sheet's middle near a pole, which turns the story's own country on its
 * side. Such a sheet is centred on the story instead, and its routes run off the edge.
 */
function upright(view: View, home: Coords): View {
  const flat = project(view);
  const [x, y] = flat.to(home);
  const [north, up] = flat.to([home[0], home[1] + 1]);
  if (Math.abs(Math.atan2(north - x, y - up)) < 0.66) return view;
  return {
    ...view,
    at: [home[0], Math.max(-45, Math.min(45, home[1]))],
    rad: Math.round(view.w / (110 * RAD)),
  };
}

/** Slides a sheet until the story's own place is well inside it. */
function holding(view: View, home: Coords): View {
  const [x, y] = project(view).to(home);
  const dx = Math.min(view.w * 0.84, Math.max(view.w * 0.1, x)) - x;
  const dy = Math.min(view.h * 0.78, Math.max(view.h * 0.2, y)) - y;
  return { ...view, off: [Math.round(view.off[0] + dx), Math.round(view.off[1] + dy)] };
}

const WIDE: Framing = { w: 2880, h: 1560, pad: 0.2, min: 34, max: 130, off: [0, 110] };
const TALL: Framing = { w: 1200, h: 1700, pad: 0.24, min: 24, max: 130, off: [0, 60] };

/** A story's two sheets: one for a screen wider than it is tall, one for a phone. */
export function viewsOf(home: Coords, places: readonly Coords[]): { wide: View; tall: View } {
  const stand = (f: Framing) => holding(upright(around([home, ...places], f), home), home);
  return { wide: stand(WIDE), tall: stand(TALL) };
}

/** What a sheet must hold, measured each way from its middle, and the least width it may span. */
interface Fit {
  w: number;
  h: number;
  half: readonly [number, number];
  min: number;
  /** How far round the globe, in radians, before the sheet becomes a map of the whole world. */
  round?: number;
}

/** A sheet with a realm's land in its middle; the whole world where the land goes too far round. */
export function viewOfLand(points: readonly Coords[], { w, h, half, min, round = 2 }: Fit): View {
  const [lon, lat] = middleOf(points);
  const at: Coords = [Number(lon.toFixed(2)), Number(lat.toFixed(2))];
  const flat = facing({ at, rad: 1, w: 0, h: 0, off: [0, 0] });
  const spread = points.map((p) => flat.to(p));
  const [xs, ys] = [spread.map((p) => p[0]), spread.map((p) => p[1])];
  const [west, east] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const rad = Math.min(
    (2 * half[0]) / Math.max(east - west, 0.01),
    (2 * half[1]) / Math.max(bottom - top, 0.01),
    w / (min * RAD),
  );
  if (east - west > round || bottom - top > round)
    return {
      at: [11, 0],
      rad: Math.round(w * 0.188),
      w,
      h,
      off: [0, Math.round(h * 0.03)],
      world: true,
    };
  const middle = [(west + east) / 2, (top + bottom) / 2] as const;
  return {
    at,
    rad: Math.round(rad),
    w,
    h,
    off: [Math.round(-middle[0] * rad), Math.round(-middle[1] * rad)],
  };
}

/** A way over the globe drawn on a sheet, its small turns eased and its two ends held. */
export function drawWay(flat: Projection, way: readonly Coords[]): Point[] {
  let line = way.map((at) => flat.to(at));
  for (let pass = 0; pass < 10; pass += 1)
    line = line.map(([x, y], i): Point => {
      const [before, after] = [line[i - 1], line[i + 1]];
      return before && after
        ? [(before[0] + 2 * x + after[0]) / 4, (before[1] + 2 * y + after[1]) / 4]
        : [x, y];
    });
  return line;
}

/** Points spaced evenly along a line, its ends left out. */
export function spaced(line: readonly Point[], count: number): Point[] {
  const steps = line.slice(1).map((to, i) => {
    const from = line[i] ?? to;
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  const whole = steps.reduce((sum, s) => sum + s.length, 0);
  return Array.from({ length: count }, (_, i): Point => {
    let left = (whole * (i + 5)) / (count + 9);
    const step = steps.find((s) => {
      if (left <= s.length) return true;
      left -= s.length;
      return false;
    });
    if (!step) return line[line.length - 1] ?? [0, 0];
    const t = left / step.length;
    return [
      step.from[0] + (step.to[0] - step.from[0]) * t,
      step.from[1] + (step.to[1] - step.from[1]) * t,
    ];
  });
}

export const pathOf = (line: readonly Point[]) =>
  `M${line.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}`;

/** A way cut wherever it leaves one edge of a flat map of the world to come back at the other. */
export function unbroken(flat: Projection, way: readonly Coords[], w: number): Coords[][] {
  const pieces: Coords[][] = [];
  let last: Point | null = null;
  for (const at of way) {
    const p = flat.to(at);
    if (!last || Math.abs(p[0] - last[0]) > w / 3) pieces.push([]);
    pieces.at(-1)?.push(at);
    last = p;
  }
  return pieces.filter((piece) => piece.length > 1);
}
