import { readFileSync } from "node:fs";
import type { Coords, Year } from "@palimpsest/schema";

/** Natural Earth 1:50m land (public domain), its countries dissolved and Antarctica left out. */
const COAST = JSON.parse(readFileSync(new URL("./coast-fine.json", import.meta.url), "utf8")) as {
  type: "MultiPolygon";
  coordinates: [number, number][][][];
};

const STEP = 0.5;
const COLS = 360 / STEP;
const ROWS = 180 / STEP;
const RAD = Math.PI / 180;

/** Narrow waters a half-degree grid would close: ships went through all of them. */
const STRAITS: readonly Coords[] = [
  [-5.6, 35.9],
  [-5.2, 36],
  [26.2, 40.1],
  [26.7, 40.4],
  [27.5, 40.7],
  [28.3, 40.8],
  [29, 41],
  [29.1, 41.3],
  [36.6, 45.2],
  [43.3, 12.6],
  [56.4, 26.5],
  [98.8, 5.2],
  [100.6, 2.9],
  [103.6, 1.2],
  [104.3, 1.2],
  [105.8, -5.9],
  [12.7, 56],
  [11, 55.6],
  [1.5, 51],
  [15.6, 38.2],
];

const colOf = (lon: number) => Math.floor(((((lon + 180) % 360) + 360) % 360) / STEP) % COLS;
const rowOf = (lat: number) => Math.max(0, Math.min(ROWS - 1, Math.floor((90 - lat) / STEP)));
const centre = (cell: number): Coords => [
  -180 + ((cell % COLS) + 0.5) * STEP,
  90 - (Math.floor(cell / COLS) + 0.5) * STEP,
];

/** Where a ring crosses one line of latitude, west to east. */
function crossings(rings: readonly [number, number][][], lat: number): number[] {
  const xs: number[] = [];
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i += 1) {
      const [a, b] = [ring[i - 1], ring[i]];
      if (!a || !b || a[1] > lat === b[1] > lat) continue;
      xs.push(a[0] + ((lat - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
  }
  return xs.sort((a, b) => a - b);
}

const land: Uint8Array = (() => {
  const grid = new Uint8Array(COLS * ROWS);
  for (let row = 0; row < ROWS; row += 1) {
    const lat = 90 - (row + 0.5) * STEP;
    for (const polygon of COAST.coordinates) {
      const xs = crossings(polygon, lat);
      for (let i = 1; i < xs.length; i += 2) {
        const [from, to] = [xs[i - 1] ?? 0, xs[i] ?? 0];
        const last = Math.floor((to + 180) / STEP - 0.5);
        for (let c = Math.ceil((from + 180) / STEP - 0.5); c <= last; c += 1)
          grid[row * COLS + ((c + COLS) % COLS)] = 1;
      }
    }
  }
  for (const [lon, lat] of STRAITS) grid[rowOf(lat) * COLS + colOf(lon)] = 0;
  return grid;
})();

const isLand = ([lon, lat]: Coords): boolean => land[rowOf(lat) * COLS + colOf(lon)] === 1;

/** What a step costs: open water least, water beside a shore a little more, land most. */
const cost: Float32Array = Float32Array.from(land, (isDry, cell) => {
  if (isDry) return 4;
  const row = Math.floor(cell / COLS);
  const col = cell % COLS;
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    const r = row + dy;
    if (r >= 0 && r < ROWS && land[r * COLS + ((col + dx + COLS) % COLS)] === 1) return 1.5;
  }
  return 1;
});

/** Angle between two places, in degrees. */
export function apart(a: Coords, b: Coords): number {
  const [la, lb] = [a[1] * RAD, b[1] * RAD];
  const h =
    Math.sin((lb - la) / 2) ** 2 +
    Math.cos(la) * Math.cos(lb) * Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2;
  return (2 * Math.asin(Math.min(1, Math.sqrt(h)))) / RAD;
}

/** Eight neighbours and the eight knight's moves, so a lane is not held to 45-degree turns. */
const MOVES: readonly (readonly [number, number])[] = [
  ...[-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const)),
  ...[-2, 2].flatMap((a) => [-1, 1].flatMap((b) => [[a, b] as const, [b, a] as const])),
].filter(([dx, dy]) => dx !== 0 || dy !== 0);

/** A binary heap of cells, least estimate first. */
class Queue {
  private readonly items: { cell: number; rank: number }[] = [];
  push(cell: number, rank: number): void {
    const { items } = this;
    let i = items.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      const parent = items[up];
      if (!parent || parent.rank <= rank) break;
      items[i] = parent;
      i = up;
    }
    items[i] = { cell, rank };
  }
  pop(): number | null {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (!top || !last) return null;
    if (items.length === 0) return top.cell;
    let i = 0;
    for (;;) {
      let next = 2 * i + 1;
      const [left, right] = [items[next], items[next + 1]];
      if (left && right && right.rank < left.rank) next += 1;
      const child = items[next];
      if (!child || child.rank >= last.rank) break;
      items[i] = child;
      i = next;
    }
    items[i] = last;
    return top.cell;
  }
}

function neighbours(cell: number): number[] {
  const row = Math.floor(cell / COLS);
  const col = cell % COLS;
  return MOVES.flatMap(([dx, dy]) => {
    const r = row + dy;
    return r < 0 || r >= ROWS ? [] : [r * COLS + ((col + dx + COLS) % COLS)];
  });
}

function trace(from: ReadonlyMap<number, number>, goal: number): number[] {
  const path = [goal];
  for (let at = from.get(goal); at !== undefined; at = from.get(at)) path.push(at);
  return path.reverse();
}

/**
 * Between Vasco da Gama and the Suez Canal, ships of the Atlantic coasts reached the Indian Ocean
 * round Africa. For them land is as good as closed, and Egypt most of all.
 */
const roundTheCape: Float32Array = cost.map((c, cell) => {
  const [lon, lat] = centre(cell);
  if (lon > 31 && lon < 35 && lat > 27 && lat < 32) return 400;
  return c > 2 ? 40 : c;
});
const onAtlantic = ([lon, lat]: Coords) =>
  (lon > -100 && lon < -5) || (lat > 43 && lon > -11 && lon < 11);
const pastAfrica = ([lon, lat]: Coords) => lon > 38 && lon < 150 && lat < 32;

function sailedRoundTheCape(a: Coords, b: Coords, year: Year): boolean {
  if (year < 1498 || year >= 1869) return false;
  return (onAtlantic(a) && pastAfrica(b)) || (onAtlantic(b) && pastAfrica(a));
}

function cheapest(start: number, goal: number, cost: Float32Array): number[] | null {
  const goalAt = centre(goal);
  const spent = new Map<number, number>([[start, 0]]);
  const from = new Map<number, number>();
  const done = new Set<number>();
  const queue = new Queue();
  queue.push(start, 0);
  for (let cell = queue.pop(); cell !== null; cell = queue.pop()) {
    if (cell === goal) break;
    if (done.has(cell)) continue;
    done.add(cell);
    const at = centre(cell);
    const here = spent.get(cell) ?? 0;
    for (const next of neighbours(cell)) {
      const there = centre(next);
      const total = here + (apart(at, there) * ((cost[cell] ?? 1) + (cost[next] ?? 1))) / 2;
      if (total >= (spent.get(next) ?? Number.POSITIVE_INFINITY)) continue;
      spent.set(next, total);
      from.set(next, cell);
      queue.push(next, total + apart(there, goalAt));
    }
  }
  return from.has(goal) ? trace(from, goal) : null;
}

/** The great circle between two places, `n` steps long. */
function greatCircle(a: Coords, b: Coords, n = 32): Coords[] {
  const vec = ([lon, lat]: Coords) =>
    [
      Math.cos(lat * RAD) * Math.cos(lon * RAD),
      Math.cos(lat * RAD) * Math.sin(lon * RAD),
      Math.sin(lat * RAD),
    ] as const;
  const [p, q] = [vec(a), vec(b)];
  const omega = apart(a, b) * RAD;
  if (omega < 1e-6) return [a, b];
  return Array.from({ length: n + 1 }, (_, i): Coords => {
    const [u, v] = [Math.sin((1 - i / n) * omega), Math.sin((i / n) * omega)];
    const [x, y, z] = [u * p[0] + v * q[0], u * p[1] + v * q[1], u * p[2] + v * q[2]];
    return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
  });
}

/** The way a recorded contact is drawn: by water where there is one, else the shortest way over the globe. */
export const wayBetween = (a: Coords, b: Coords, year: Year): Coords[] =>
  seaLane(a, b, year) ?? greatCircle(a, b, 40);

/**
 * A plausible way by water between two places, or null where the direct line is mostly dry or the
 * way round would be absurdly long. The record holds only the two ends, so every page that draws
 * this says the line between them is approximate.
 */
function seaLane(a: Coords, b: Coords, year: Year): Coords[] | null {
  const direct = greatCircle(a, b, 48);
  if (direct.filter((p) => !isLand(p)).length < direct.length * 0.2) return null;
  const cape = sailedRoundTheCape(a, b, year);
  const cells = cheapest(
    rowOf(a[1]) * COLS + colOf(a[0]),
    rowOf(b[1]) * COLS + colOf(b[0]),
    cape ? roundTheCape : cost,
  );
  if (!cells) return null;
  const path = [a, ...cells.slice(1, -1).map(centre), b];
  let length = 0;
  for (let i = 1; i < path.length; i += 1) length += apart(path[i - 1] ?? a, path[i] ?? b);
  return length > apart(a, b) * (cape ? 3.6 : 2.6) ? null : path;
}
