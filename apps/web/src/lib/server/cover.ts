import { type Coords, type Dossier, isComparisonArc } from "@palimpsest/schema";
import { type GeoProjection, geoAzimuthalEqualArea, geoPath } from "d3-geo";
import type { Cover, CoverFrame, CoverPlace, CoverRoute, FrameName } from "#lib/cover.ts";
import { mapName, titleParts } from "#lib/dossier-view.ts";
import { apart, COAST, greatCircle, isLand, seaLane } from "./sea-lanes.ts";

type Point = [number, number];
type Box = readonly [x0: number, y0: number, x1: number, y1: number];

interface Sheet {
  w: number;
  h: number;
  /** Where the story's places must fall, clear of the header, the year and the title. */
  box: Box;
  /** Set type: the year and the title, which no place name may run into. */
  type: readonly Box[];
  /** The closest the map may stand, in units to the radian. */
  near: number;
  letter: number;
}

const SHEETS: Record<FrameName, Sheet> = {
  wide: {
    w: 1600,
    h: 900,
    box: [190, 150, 1410, 500],
    type: [
      [0, 545, 960, 900],
      [1040, 560, 1600, 900],
      [0, 0, 1600, 92],
    ],
    near: 2600,
    letter: 21,
  },
  tall: {
    w: 500,
    h: 1000,
    box: [65, 165, 435, 505],
    type: [
      [0, 575, 500, 1000],
      [0, 0, 500, 84],
    ],
    near: 1500,
    letter: 15.5,
  },
};
const SEA_WANTED = 0.3;
/** Land further round the world than this is stretched past knowing, so it is left out. */
const RIM = 125;

/** A year of three figures or fewer is set larger, so it asks for more of the sheet. */
function sheetFor(dossier: Dossier, frame: FrameName): Sheet {
  const sheet = SHEETS[frame];
  if (frame === "tall" || Math.abs(dossier.focalYear) >= 1000) return sheet;
  const [x0, y0, x1] = sheet.box;
  const [, ...rest] = sheet.type;
  return { ...sheet, box: [x0, y0, x1, 440], type: [[0, 455, 960, 900], ...rest] };
}

/** A crossing drawn as one mark for each person killed on it, never as a line. */
const MARKS: Readonly<Record<string, number>> = { "zong-abolition-reckoning-1783": 132 };

/** A cover draws recorded contacts only, never two places that are merely compared. */
const contactsOf = (dossier: Dossier) => dossier.connections.filter((c) => !isComparisonArc(c));

interface Leg {
  points: Coords[];
  /** By water, or else over land. */
  wet: boolean;
  marks: number;
}

const legsBySlug = new Map<string, Leg[]>();
/** Each connection as a line on the earth: by water where water lies between, else direct. */
function legsOf(dossier: Dossier): Leg[] {
  const known = legsBySlug.get(dossier.slug);
  if (known) return known;
  const legs = contactsOf(dossier)
    .filter((c) => apart(c.from.coords, c.to.coords) > 0.2)
    .map((c, i) => {
      const lane = seaLane(c.from.coords, c.to.coords);
      return {
        points: lane ?? greatCircle(c.from.coords, c.to.coords),
        wet: lane !== null,
        marks: i === 0 ? (MARKS[dossier.slug] ?? 0) : 0,
      };
    });
  // A crossing told in marks stands alone: nothing else on the page competes with it.
  const told = legs.some((l) => l.marks > 0) ? legs.filter((l) => l.marks > 0) : legs;
  legsBySlug.set(dossier.slug, told);
  return told;
}

function middle(points: readonly Coords[]): Coords {
  const rad = Math.PI / 180;
  const sum = [0, 0, 0];
  for (const [lon, lat] of points) {
    sum[0] = (sum[0] ?? 0) + Math.cos(lat * rad) * Math.cos(lon * rad);
    sum[1] = (sum[1] ?? 0) + Math.cos(lat * rad) * Math.sin(lon * rad);
    sum[2] = (sum[2] ?? 0) + Math.sin(lat * rad);
  }
  const [x = 0, y = 0, z = 0] = sum;
  return [Math.atan2(y, x) / rad, Math.atan2(z, Math.hypot(x, y)) / rad];
}

const project = (proj: GeoProjection, c: Coords): Point => proj(c) ?? [Number.NaN, Number.NaN];

const reachOf = (home: Coords, leg: Leg) => Math.max(...leg.points.map((p) => apart(home, p)));

/** How much of the sheet is water. */
function seaShare(proj: GeoProjection, { w, h }: Sheet): number {
  let sea = 0;
  for (let i = 0; i < 24; i += 1)
    for (let j = 0; j < 16; j += 1) {
      const at = proj.invert?.([((i + 0.5) / 24) * w, ((j + 0.5) / 16) * h]);
      if (at && !isLand(at)) sea += 1;
    }
  return sea / 384;
}

interface Framing {
  proj: GeoProjection;
  /** The framed points' bounds at a scale of 1000 about the middle. */
  bounds: Box;
  fit: number;
}

function framing(points: readonly Coords[], [bx0, by0, bx1, by1]: Box): Framing {
  const [lon, lat] = middle(points);
  // A story as wide as the world keeps north near the top of the sheet.
  const reach = Math.max(...points.map((p) => apart(p, [lon, lat])));
  const tilt = Math.max(0, Math.min(1, (reach - 25) / 30));
  const limit = 80 - 50 * tilt;
  const proj = geoAzimuthalEqualArea()
    .rotate([-lon, -Math.max(-limit, Math.min(limit, lat))])
    .scale(1000)
    .translate([0, 0])
    .clipAngle(RIM)
    .precision(0.6);
  const flat = points.map((p) => project(proj, p));
  const xs = flat.map((p) => p[0]);
  const ys = flat.map((p) => p[1]);
  const bounds: Box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const [x0, y0, x1, y1] = bounds;
  return {
    proj,
    bounds,
    fit: 1000 * Math.min((bx1 - bx0) / (x1 - x0 || 1), (by1 - by0) / (y1 - y0 || 1)),
  };
}

/**
 * Stand the map so the story's places fall inside the open box, as near as it can be while enough
 * water shows to carry the colour: an inland story steps back, or slides, until it meets a sea. A
 * story too wide for one sheet keeps its own place and lets its furthest ways run off the edge.
 */
function stand(home: Coords, legs: readonly Leg[], sheet: Sheet): GeoProjection {
  const [bx0, by0, bx1, by1] = sheet.box;
  // Never so far off that the edge of the world comes into the sheet.
  // A crossing told in marks is the exception: every one of them has to be on the sheet.
  const told = legs.some((l) => l.marks > 0);
  const floor = Math.hypot(sheet.w / 2, sheet.h - (by0 + by1) / 2) / (told ? 3 : 1.86);
  const kept = [...legs].sort((a, b) => reachOf(home, a) - reachOf(home, b));
  const frame = () => framing([home, ...kept.flatMap((l) => l.points)], sheet.box);
  let framed = frame();
  while (framed.fit < floor * 0.85 && kept.length > 1) {
    kept.pop();
    framed = frame();
  }
  const { proj, fit } = framed;
  const [x0, y0, x1, y1] = framed.bounds;
  // Whatever else runs off the sheet, the story's own place stays on it.
  const at0 = project(proj, home);
  const held = ([x, y]: Point, k: number): Point => [
    Math.max(bx0 - k * at0[0], Math.min(bx1 - k * at0[0], x)),
    Math.max(by0 - k * at0[1], Math.min(by1 - k * at0[1], y)),
  ];
  let best = { share: -1, scale: 0, at: [0, 0] as Point };
  for (let scale = Math.max(floor, Math.min(fit, sheet.near)); ; scale *= 0.86) {
    const k = scale / 1000;
    const slack: Point = [(bx1 - bx0 - k * (x1 - x0)) / 2, (by1 - by0 - k * (y1 - y0)) / 2];
    for (const [sx, sy] of [
      [0, 0],
      [-0.7, 0],
      [0.7, 0],
      [0, 0.8],
      [0, -0.8],
      [-0.7, -0.8],
      [0.7, -0.8],
      [-0.7, 0.8],
      [0.7, 0.8],
    ] as const) {
      const at = held(
        [
          (bx0 + bx1) / 2 - (k * (x0 + x1)) / 2 + sx * slack[0],
          (by0 + by1) / 2 - (k * (y0 + y1)) / 2 + sy * slack[1],
        ],
        k,
      );
      const share = seaShare(proj.scale(scale).translate(at), sheet);
      if (share > best.share + 0.02) best = { share, scale, at };
      if (share >= SEA_WANTED) return proj;
    }
    if (scale * 0.86 < floor) return proj.scale(best.scale).translate(best.at);
  }
}

const standing = new Map<string, GeoProjection>();
function standFor(dossier: Dossier, frame: FrameName): GeoProjection {
  const key = `${dossier.slug}/${frame}`;
  const known = standing.get(key);
  if (known) return known;
  const proj = stand(dossier.coords, legsOf(dossier), sheetFor(dossier, frame));
  standing.set(key, proj);
  return proj;
}

const ORIGIN: Point = [0, 0];

/** Points nearer than `gap` to the last one kept are dropped. */
function thin(points: readonly Point[], gap: number): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    const last = out.at(-1);
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= gap) out.push(p);
  }
  return out;
}

/** The point `want` units along a line whose running length is `run`. */
function along(line: readonly Point[], run: readonly number[], want: number): Point {
  const found = run.findIndex((r) => r >= want);
  const k = found < 0 ? line.length - 1 : Math.max(1, found);
  const [a, b] = [line[k - 1] ?? ORIGIN, line[k] ?? ORIGIN];
  const from = run[k - 1] ?? 0;
  const f = (want - from) / ((run[k] ?? from + 1) - from || 1);
  return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
}

function runOf(line: readonly Point[]): number[] {
  const run = [0];
  for (let i = 1; i < line.length; i += 1) {
    const [a, b] = [line[i - 1] ?? ORIGIN, line[i] ?? ORIGIN];
    run.push((run[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return run;
}

/** A lane as a hand would draw it: the grid's corners eased into one line, its ends kept. */
function ease(line: readonly Point[]): Point[] {
  const run = runOf(line);
  const total = run.at(-1) ?? 0;
  const n = Math.max(2, Math.round(total / 4));
  let out = Array.from({ length: n + 1 }, (_, i) => along(line, run, (total * i) / n));
  for (let pass = 0; pass < 3; pass += 1) {
    out = out.map((_, i) => {
      const reach = Math.min(i, n - i, 7);
      const near = out.slice(i - reach, i + reach + 1);
      const mean = (k: 0 | 1) => near.reduce((sum, p) => sum + p[k], 0) / near.length;
      return [mean(0), mean(1)];
    });
  }
  return out;
}

/** A way over land, which nobody recorded, as one gentle bow. */
function bow(a: Point, b: Point): Point[] {
  const side = b[0] >= a[0] ? 0.11 : -0.11;
  const [dx, dy] = [(b[0] - a[0]) * side, (b[1] - a[1]) * side];
  return Array.from({ length: 41 }, (_, i): Point => {
    const t = i / 40;
    const rise = 4 * t * (1 - t);
    return [a[0] + (b[0] - a[0]) * t + dy * rise, a[1] + (b[1] - a[1]) * t - dx * rise];
  });
}

/** `n` points spread evenly along a line, a little in from each end. */
function spread(line: readonly Point[], n: number): Point[] {
  const run = runOf(line);
  const total = run.at(-1) ?? 0;
  return Array.from({ length: n }, (_, i) =>
    along(line, run, total * (0.035 + (0.93 * i) / (n - 1))),
  );
}

const num = (n: number) => String(Number(n.toFixed(1)));
const pathData = (p: readonly Point[]) => `M${p.map(([x, y]) => `${num(x)} ${num(y)}`).join("L")}`;

const meets = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Where a name may stand about its point: beside it first, then above and below. */
const SIDES = [
  { anchor: "start", dx: 15, dy: 0.32 },
  { anchor: "end", dx: -15, dy: 0.32 },
  { anchor: "start", dx: 11, dy: -0.45 },
  { anchor: "end", dx: -11, dy: -0.45 },
  { anchor: "start", dx: 11, dy: 1.15 },
  { anchor: "end", dx: -11, dy: 1.15 },
  { anchor: "middle", dx: 0, dy: -0.85 },
  { anchor: "middle", dx: 0, dy: 1.6 },
] as const;

type Lettered = Omit<CoverPlace, "text"> & { name: string };

type Side = (typeof SIDES)[number];

function boxOf(place: Lettered, side: Side, letter: number): Box {
  const width = place.name.length * letter * 0.47;
  const x = place.x + side.dx;
  const y = place.y + side.dy * letter;
  const left = { start: x, end: x - width, middle: x - width / 2 }[side.anchor];
  return [left - 3, y - letter * 0.8, left + width + 3, y + letter * 0.28];
}

/** Letter the places, the story's own first; a name with no clear room is left to the page below. */
function letterAll(
  places: readonly Lettered[],
  lines: readonly Point[],
  { type, w, letter }: Sheet,
): CoverPlace[] {
  const taken: Box[] = [...type];
  const inset = w * 0.055;
  const crossed = (box: Box) =>
    lines.filter(([x, y]) => meets([x - 2, y - 2, x + 2, y + 2], box)).length;
  return places.map((place) => {
    const others = places.filter((p) => p !== place);
    const clear = (box: Box) =>
      box[0] >= inset &&
      box[2] <= w - inset &&
      !taken.some((t) => meets(t, box)) &&
      !others.some((p) => meets([p.x - 9, p.y - 9, p.x + 9, p.y + 9], box));
    const [best] = SIDES.map((side, rank) => ({ side, rank, box: boxOf(place, side, letter) }))
      .filter(({ box }) => clear(box))
      .map((s) => ({ ...s, score: crossed(s.box) * 3 + s.rank }))
      .sort((a, b) => a.score - b.score);
    const { name, x, y, focal } = place;
    if (!best || !name) return { x, y, focal, text: null };
    taken.push(best.box);
    const { anchor, dx, dy } = best.side;
    return {
      x,
      y,
      focal,
      text: { name, x: Number(num(x + dx)), y: Number(num(y + dy * letter)), anchor },
    };
  });
}

function placesOf(dossier: Dossier, proj: GeoProjection): Lettered[] {
  const told = MARKS[dossier.slug] !== undefined;
  const ends = contactsOf(dossier)
    .slice(0, told ? 1 : undefined)
    .flatMap((c) => [c.from, c.to]);
  const own = { name: titleParts(dossier.title).place, coords: dossier.coords };
  const home = ends.find((e) => apart(e.coords, own.coords) < 0.6);
  const out: Lettered[] = [];
  for (const [i, place] of [home ?? own, ...ends].entries()) {
    const [x, y] = project(proj, i === 0 ? own.coords : place.coords);
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 12)) continue;
    // A story's title is not a place's name: without a named end near it, its point stands alone.
    const name = home || i > 0 ? mapName(place.name) : "";
    out.push({ name, x: Number(num(x)), y: Number(num(y)), focal: i === 0 });
  }
  return out;
}

function frameOf(dossier: Dossier, frame: FrameName): CoverFrame {
  const sheet = sheetFor(dossier, frame);
  const proj = standFor(dossier, frame);
  const drawn = legsOf(dossier).map((leg) => {
    const flat = leg.points.map((p) => project(proj, p));
    const line = leg.wet ? ease(flat) : bow(flat[0] ?? ORIGIN, flat.at(-1) ?? ORIGIN);
    return { line, marks: leg.marks };
  });
  const routes = drawn.map(
    ({ line, marks }): CoverRoute =>
      marks > 0
        ? { marks: spread(line, marks).map(([x, y]) => [Number(num(x)), Number(num(y))]) }
        : { d: pathData(thin(line, 5)) },
  );
  const places = letterAll(
    placesOf(dossier, proj),
    drawn.flatMap((r) => r.line),
    sheet,
  );
  return { w: sheet.w, h: sheet.h, letter: sheet.letter, routes, places };
}

/** A story's cover: its routes and places on a wide sheet and a tall one. */
export function coverOf(dossier: Dossier): Cover {
  return { wide: frameOf(dossier, "wide"), tall: frameOf(dossier, "tall") };
}

/** d3's path text, thinned to what a screen can show. */
function ringsData(data: string): string {
  return data
    .split("Z")
    .map((ring) => ring.slice(1).split("L"))
    .map((points) =>
      thin(
        points.map((p) => p.split(",").map(Number) as Point),
        1.1,
      ),
    )
    .filter((points) => points.length > 2)
    .map((points) => `${pathData(points)}Z`)
    .join("");
}

/** The land under a cover, as its own picture so a page never carries the sheet it does not show. */
export function coverLand(dossier: Dossier, frame: FrameName, fill: string): string {
  const { w, h } = SHEETS[frame];
  const standing = standFor(dossier, frame);
  const proj = geoAzimuthalEqualArea()
    .rotate(standing.rotate())
    .scale(standing.scale())
    .translate(standing.translate())
    .clipAngle(RIM)
    .precision(0.6)
    .clipExtent([
      [-12, -12],
      [w + 12, h + 12],
    ]);
  const path = geoPath(proj);
  const drawn = COAST.coordinates.map((coordinates) => ({ type: "Polygon" as const, coordinates }));
  const large = drawn.filter((shape) => path.area(shape) > 3);
  const d = large.map((shape) => ringsData(path(shape) ?? "")).join("");
  // An island too small to draw still gets a point: in the open ocean they are the story.
  const open = seaShare(standing, SHEETS[frame]) > 0.8;
  const specks = drawn
    .filter((shape) => open && !large.includes(shape))
    .map((shape) => path.centroid(shape))
    .filter(([x, y]) => x > 0 && x < w && y > 0 && y < h)
    .map(([x, y]) => `<circle cx="${num(x)}" cy="${num(y)}" r="${frame === "wide" ? 1.7 : 1}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"><g fill="${fill}"><path d="${d}" stroke="${fill}" stroke-width=".8" stroke-linejoin="round"/>${specks}</g></svg>`;
}
