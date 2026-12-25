import type { Coords, MapSheet, OriginTrail, TrailSheets, Year } from "@palimpsest/schema";
import { letter, type Place, placeName } from "./lettering.ts";
import { pointMap } from "./points.ts";
import { drawWay, pathOf, project, unbroken, type View, viewOfLand } from "./projection.ts";
import { type Job, jobFor, publishedAs } from "./publish.ts";
import { apart, wayBetween } from "./sea-lane.ts";
import type { World } from "./world.ts";

const WIDE = { w: 2880, h: 1560, half: [900, 520], min: 40, round: 1.6 } as const;
const TALL = { w: 1200, h: 1500, half: [400, 540], min: 28, round: 1.6 } as const;
/** A trail round the whole world is a strip on a phone, not a tall sheet mostly of sea. */
const STRIP = { ...TALL, h: 650 } as const;

/** Stops recorded under several names, with one point: the name that is true of the point. */
const STANDS_AT = new Map([
  ["Chapultepec & Huaxtepec, Mexico", "Chapultepec"],
  ["Ur & Upper Euphrates", "Upper Euphrates"],
  ["Valentia & Suez Cable Stations", "Suez"],
  ["Topkapi Kitchens & Hirado Kilns", "Hirado"],
  ["Qing China & Europe (1815)", "Sumbawa"],
  ["Pisa & Murano Glass Furnaces", "Murano"],
  ["Anuradhapura & Jundishapur", "Jundishapur"],
  ["Faridpur & Santiniketan, Bengal", "Bengal"],
  ["Satawal & Hawaiʻi", "Hawaiʻi"],
  ["Arezzo & Norman Sicily", "Sicily"],
  ["Pasargadae to Sardis, Royal Road", "Pasargadae"],
  ["Prussian Plains & West Ireland", "West Ireland"],
  ["Tang Chang'an, China", "Chang'an"],
  ["Chang'an Pear Garden & Nara", "Chang'an"],
  ["Alexandria & Nalanda Book Towers", "Nalanda"],
  ["Pelusium & Constantinople, Eastern Mediterranean", "Constantinople"],
  ["Singapore, Suez & Bombay", "Suez"],
  ["Taghaza & Djenné-jeno", "Djenné-jeno"],
  ["Nalanda & Dunhuang Oasis", "Dunhuang"],
  ["Geneva & Silicon Valley", "Silicon Valley"],
  ["Assam, Darjeeling & Calcutta", "Darjeeling"],
  ["Kaffa & Solomonic Highlands, Ethiopia", "Ethiopian Highlands"],
  ["Seville, Rhine & Pomerania", "Pomerania"],
  ["Bahia & Riverside, California", "Riverside"],
  ["Ayutthaya, Banten & Istanbul", "Banten"],
  ["Northern Europe & China", "China"],
]);

interface Call {
  name: string;
  at: Coords;
  year: Year;
}

/** Every place on the way: the stops, and where a recorded leg put in far from the next of them. */
function callsOf(trail: OriginTrail): Call[] {
  return trail.stops.flatMap((stop, i) => {
    const next = trail.stops[i + 1];
    const { coords: at, year, placeName: name, arcToNext: leg } = stop;
    const by = leg && next && apart(leg.to.coords, next.coords) > 8 ? [leg.to] : [];
    return [{ name, at, year }, ...by.map((to) => ({ name: to.name, at: to.coords, year }))];
  });
}

function placesOf(calls: readonly Call[], cities: World["cities"]): Place[] {
  const places: Place[] = [];
  for (const [i, { name, at }] of calls.entries()) {
    const same = places.find((p) => Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) < 0.6);
    const here = i === calls.length - 1;
    const taken = places.map((p) => p.name);
    if (same) same.here ||= here;
    else places.push({ name: STANDS_AT.get(name) ?? placeName(name, at, cities, taken), at, here });
  }
  return places;
}

interface Way {
  places: Place[];
  legs: { ends: readonly [Coords, Coords]; way: Coords[] }[];
}

/** A trail's places, and the way between each and the next. */
export function wayOf(trail: OriginTrail, world: World): Way {
  const calls = callsOf(trail);
  const places = placesOf(calls, world.cities);
  const legs = calls.slice(1).map((to, i) => {
    const from = calls[i] ?? to;
    return { ends: [from.at, to.at] as const, way: wayBetween(from.at, to.at, to.year) };
  });
  return { places, legs };
}

/** A way and its names, set out for one sheet. */
export function layWay(
  { places, legs }: Way,
  view: View,
  shown: "wide" | "tall" | "strip",
): Pick<MapSheet, "routes" | "marks"> {
  const flat = project(view);
  const routes = legs.flatMap(({ ends, way }) =>
    (view.world ? unbroken(flat, way, view.w) : [way]).map((piece) => ({
      ends,
      line: drawWay(flat, piece),
    })),
  );
  return {
    routes: routes.map((r) => pathOf(r.line)),
    marks: letter(view, shown, places, routes),
  };
}

/** A trail's route from its first stop to its last, and the land round each. */
export function planTrail(trail: OriginTrail, world: World): { sheets: TrailSheets; jobs: Job[] } {
  const way = wayOf(trail, world);
  const all = way.legs.flatMap((l) => [...l.ends, ...l.way]);
  const draw = (view: View, width: number, shown: "wide" | "tall" | "strip") => {
    const job = jobFor({ view, night: false, realm: null }, [width]);
    const sheet: MapSheet = {
      w: view.w,
      h: view.h,
      files: publishedAs(job),
      ...layWay(way, view, shown),
    };
    return { job, sheet };
  };
  const wideView = viewOfLand(all, WIDE);
  const round = wideView.world ?? false;
  const wide = draw(wideView, 1920, "wide");
  const tall = draw(viewOfLand(all, round ? STRIP : TALL), 1080, round ? "strip" : "tall");
  const near = trail.stops.map((s) => pointMap(s.coords));
  return {
    sheets: { world: round, wide: wide.sheet, tall: tall.sheet, stops: near.map((n) => n.map.src) },
    jobs: [wide.job, tall.job, ...near.map((n) => n.job)],
  };
}
