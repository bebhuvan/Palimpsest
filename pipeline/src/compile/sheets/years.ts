import {
  type MapSheet,
  type SheetMark,
  washFor,
  type Year,
  type YearSheet,
} from "@palimpsest/schema";
import type { Land } from "./draw.ts";
import { type Point, type Projection, project, type View } from "./projection.ts";
import { type Job, jobFor, publishedAs, thin } from "./publish.ts";
import { inYear, type World } from "./world.ts";

const FLAT: View = { at: [11, 0], rad: 541, w: 2880, h: 1560, off: [0, 47], world: true };
/** A phone shows the half of the globe where most of the realms we hold borders for are. */
const HALF = (year: Year): View => ({
  at: [year > 1500 ? 20 : 60, 28],
  rad: 760,
  w: 1200,
  h: 1500,
  off: [0, 40],
});

const equalArea = project({ at: [0, 0], rad: 100, w: 0, h: 0, off: [0, 0], world: true });

function measured(line: readonly Point[]): { size: number; middle: Point; w: number } {
  let [size, x, y] = [0, 0, 0];
  for (const [i, to] of line.entries()) {
    const from = line.at(i - 1) ?? to;
    const cross = from[0] * to[1] - to[0] * from[1];
    size += cross / 2;
    x += (from[0] + to[0]) * cross;
    y += (from[1] + to[1]) * cross;
  }
  const xs = line.map((p) => p[0]);
  return {
    size: Math.abs(size),
    middle: size === 0 ? (line[0] ?? [0, 0]) : [x / (6 * size), y / (6 * size)],
    w: Math.max(...xs) - Math.min(...xs),
  };
}

const outlines = (land: Land, flat: Projection) =>
  land.flatMap(([ring]) => (ring ? [measured(ring.map(([lon, lat]) => flat.to([lon, lat])))] : []));
const areaOf = (land: Land) => outlines(land, equalArea).reduce((sum, o) => sum + o.size, 0);

/** Names written across their own land, the largest first, and only where one has room to be read. */
function lettered(
  view: View,
  px: number,
  edge: number,
  realms: readonly { name: string; land: Land }[],
): SheetMark[] {
  const flat = project(view);
  const taken: (readonly [number, number, number, number])[] = [];
  return realms.flatMap(({ name, land }): SheetMark[] => {
    const main = outlines(land, flat).toSorted((a, b) => b.size - a.size)[0];
    if (!main) return [];
    const [half, tall] = [name.length * 4.4 * px, 11 * px];
    const [x, y] = main.middle;
    const box = [x - half, y - tall, x + half, y + tall] as const;
    const inside = box[0] > edge && box[2] < view.w - edge && box[1] > 0 && box[3] < view.h;
    const met = taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
    if (!inside || met || half * 2 > main.w * 1.25) return [];
    taken.push(box);
    const percent = (v: number, of: number) => Number(((v / of) * 100).toFixed(2));
    return [{ x: percent(x, view.w), y: percent(y, view.h), name, side: "none", kind: "land" }];
  });
}

/** Every realm on the map in one year, each in its own wash. */
export function planYear(year: Year, world: World): { sheet: YearSheet; jobs: Job[] } {
  const realms = inYear(world.borders, year)
    .map((b) => ({ name: b.name, land: thin(b.land), size: areaOf(b.land) }))
    .filter((r) => r.land.length > 0)
    .sort((a, b) => b.size - a.size);
  const washes = realms.map(({ name, land }) => ({ wash: washFor(name, year), land }));
  const draw = (
    view: View,
    width: number,
    px: number,
    edge: number,
  ): { sheet: MapSheet; job: Job } => {
    const job = jobFor({ view, night: false, realm: null, realms: washes }, [width]);
    const marks = lettered(view, px, edge, realms.slice(0, 40));
    return { job, sheet: { w: view.w, h: view.h, files: publishedAs(job), routes: [], marks } };
  };
  const wide = draw(FLAT, 2400, 2, 24);
  const tall = draw(HALF(year), 1080, 2.7, 96);
  return {
    jobs: [wide.job, tall.job],
    sheet: {
      wide: wide.sheet,
      tall: tall.sheet,
      realms: realms.length,
      largest: realms
        .slice(0, 4)
        .map(({ name }) => ({ name, slug: world.slugOf.get(name) ?? null })),
    },
  };
}
