import type { Coords, StorySheets } from "@palimpsest/schema";
import type { CliopatriaBorder } from "../../sources/index.ts";

type Holding = StorySheets["ground"][number];
type Ring = CliopatriaBorder["land"][number][number];

function inRing(ring: Ring, [x, y]: Coords): boolean {
  let within = false;
  for (const [i, [x1, y1]] of ring.entries()) {
    const [x0, y0] = ring.at(i - 1) ?? [0, 0];
    if (y1 > y !== y0 > y && x < ((x0 - x1) * (y - y1)) / (y0 - y1) + x1) within = !within;
  }
  return within;
}

/** The box round each set of borders, so most of the world is ruled out without walking its coasts. */
const boxes = new WeakMap<CliopatriaBorder, readonly [number, number, number, number]>();
function boxOf(border: CliopatriaBorder) {
  let box = boxes.get(border);
  if (!box) {
    let [west, south, east, north] = [180, 90, -180, -90];
    for (const [outline = []] of border.land)
      for (const [x, y] of outline) {
        west = Math.min(west, x);
        south = Math.min(south, y);
        east = Math.max(east, x);
        north = Math.max(north, y);
      }
    box = [west, south, east, north];
    boxes.set(border, box);
  }
  return box;
}
const mayHold = (border: CliopatriaBorder, [x, y]: Coords) => {
  const [west, south, east, north] = boxOf(border);
  return x > west - 0.3 && x < east + 0.3 && y > south - 0.3 && y < north + 0.3;
};

const holds = ({ land }: CliopatriaBorder, at: Coords) =>
  land.some(
    ([outline, ...holes]) => outline && inRing(outline, at) && !holes.some((h) => inRing(h, at)),
  );

/** Ports sit on simplified coasts and fall just into the sea, so the ground close by counts too. */
const ABOUT = [
  [0, 0],
  [0.2, 0],
  [-0.2, 0],
  [0, 0.2],
  [0, -0.2],
] as const;

/** Runs of years with no more than `gap` between them become one. */
function joined(runs: readonly Holding[], gap: number): Holding[] {
  const out: Holding[] = [];
  for (const run of runs) {
    const last = out.at(-1);
    if (last && last.name === run.name && run.from - last.to <= gap) {
      last.to = Math.max(last.to, run.to);
    } else out.push({ ...run });
  }
  return out;
}

/** The last year the borders reach. */
const TODAY = 2020;

/** Who has held one spot of ground, oldest first. */
export function groundOf(
  at: Coords,
  borders: readonly CliopatriaBorder[],
  slugOf: ReadonlyMap<string, string>,
): Holding[] {
  const here = borders
    .filter(
      (b) =>
        mayHold(b, at) && ABOUT.filter(([x, y]) => holds(b, [at[0] + x, at[1] + y])).length >= 2,
    )
    .map(({ name, from, to }) => ({ name, slug: slugOf.get(name) ?? null, from, to }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.from - b.from);
  // Slivers are dropped: borders this coarse cannot support a claim about a year or two.
  const long = joined(here, 2).filter((h) => h.to - h.from >= 6 || h.to >= TODAY);
  return joined(
    long.sort((a, b) => a.from - b.from),
    Number.POSITIVE_INFINITY,
  );
}
