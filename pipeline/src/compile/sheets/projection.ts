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
}

export interface Projection {
  to(at: Coords): Point;
  /** Null outside the globe's rim. */
  from(x: number, y: number): Coords | null;
}

export function project({ at: [lon0, lat0], rad, w, h, off }: View): Projection {
  const s1 = Math.sin(lat0 * RAD);
  const c1 = Math.cos(lat0 * RAD);
  const mx = w / 2 + off[0];
  const my = h / 2 + off[1];
  return {
    to([lon, lat]) {
      const l = (lon - lon0) * RAD;
      const s = Math.sin(lat * RAD);
      const c = Math.cos(lat * RAD);
      const k = Math.sqrt(2 / Math.max(1e-6, 1 + s1 * s + c1 * c * Math.cos(l)));
      return [mx + rad * k * c * Math.sin(l), my - rad * k * (c1 * s - s1 * c * Math.cos(l))];
    },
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
  const sum = points
    .map(toVector)
    .reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as Vector, [0, 0, 0]);
  const [lon, lat] = toCoords(sum);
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
