import {
  type Coords,
  type PointMap,
  type ShortHistorySummary,
  type StorySheets,
  washFor,
} from "@palimpsest/schema";
import { groundOf } from "./ground.ts";
import { letter } from "./lettering.ts";
import type { View } from "./projection.ts";
import { type Job, jobFor, publishedAs, thin } from "./publish.ts";
import { inYear, type World } from "./world.ts";

const RAD = Math.PI / 180;
const centred = (at: Coords, w: number, h: number, degrees: number): View => ({
  at,
  rad: Math.round(w / (degrees * RAD)),
  w,
  h,
  off: [0, 0],
});

/** The land round one point. The page marks the point itself, in the middle. */
export function pointMap(at: Coords): { map: PointMap; job: Job } {
  const view = centred(at, 1100, 1100, 34);
  const job = jobFor({ view, night: false, realm: null }, [960]);
  return { map: { src: publishedAs(job)[0]?.src ?? "", w: view.w, h: view.h }, job };
}

/** A short history's map: its place, with whoever held that ground in its year. */
export function planShort(
  story: ShortHistorySummary,
  world: World,
): { sheets: Pick<StorySheets, "wide" | "tall">; job: Job } {
  const holder = groundOf(story.coords, world.borders, world.slugOf).find(
    (g) => g.from <= story.year && g.to >= story.year,
  );
  const land = inYear(world.borders, story.year).find((b) => b.name === holder?.name)?.land;
  const view = centred(story.coords, 2880, 1560, 56);
  const job = jobFor(
    {
      view,
      night: false,
      realm: holder && land ? { wash: washFor(holder.name, story.year), land: thin(land) } : null,
    },
    [1920],
  );
  const name = story.placeLabel.split(/,| & | and | to |\(/)[0]?.trim() ?? story.placeLabel;
  const base = { w: view.w, h: view.h, files: publishedAs(job), routes: [] };
  const here = [{ name, at: story.coords, here: true }];
  return {
    job,
    sheets: {
      wide: { ...base, marks: letter(view, "wide", here, []) },
      tall: { ...base, marks: letter(view, "square", here, []) },
    },
  };
}
