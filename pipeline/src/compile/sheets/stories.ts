import {
  type Coords,
  type Dossier,
  isComparisonArc,
  type MapSheet,
  type StorySheets,
  StorySheetsSchema,
  temperOf,
  titleParts,
  washFor,
} from "@palimpsest/schema";
import type { Drawing } from "./draw.ts";
import { groundOf } from "./ground.ts";
import { letter, type Place, placeName } from "./lettering.ts";
import { drawWay, pathOf, project, spaced, type View, viewsOf } from "./projection.ts";
import { type Job, jobFor, publishedAs, thin } from "./publish.ts";
import { wayBetween } from "./sea-lane.ts";
import { turnsOf } from "./turns.ts";
import type { World } from "./world.ts";

const WIDTHS = { wide: [1440, 2400], tall: [1080] } as const;

/** Stories whose title does not simply name the place their point stands on. */
const STANDS_ON: Readonly<Record<string, string>> = {
  "amazonia-terra-preta-moxos-1000": "Llanos de Moxos",
  "an-lushan-du-fu-tang-755": "Suiyang",
  "baghdad-house-of-wisdom-830": "Baghdad",
  "bali-subak-temples-1071": "Ubud",
  "bandung-decolonization-1955": "Bandung",
  "beijing-jesuit-observatory-1674": "Beijing",
  "bronze-age-collapse-1177bce": "Ugarit",
  "cairo-1919-revolution-1919": "Cairo",
  "cairo-mamluk-1450": "Cairo",
  "cambridge-1692": "Cambridge",
  "carthage-etruria-iberians-500bce": "Caere",
  "carthage-phoenicia-800bce": "Carthage",
  "changan-silk-road-126bce": "Chang'an",
  "changan-sogdiana-750": "Chang'an",
  "cocoliztli-epidemics-mexico-1545": "Tlatelolco",
  "darwin-pasteur-science-1859": "London",
  "deccan-surat-1665": "Surat",
  "einstein-quantum-1927": "Brussels",
  "gondishapur-sasanians-panchatantra-550": "Gondishapur",
  "goryeo-ganghwa-1234": "Ganghwa",
  "haudenosaunee-great-law-1450": "Onondaga",
  "hokulea-pacific-revival-1976": "Honolulu",
  "iceland-althing-sagas-1000": "Thingvellir",
  "india-partition-1947": "New Delhi",
  "isfahan-silk-1615": "Isfahan",
  "kaifeng-song-1080": "Kaifeng",
  "kashmir-kalhana-lal-ded-1148": "Srinagar",
  "komnene-pantokrator-byzantium-1140": "Constantinople",
  "lapita-oceanic-voyaging-1000bce": "Reef Islands",
  "majapahit-trowulan-1365": "Trowulan",
  "makuria-dongola-baqt-750": "Old Dongola",
  "maragheh-observatory-1261": "Maragheh",
  "novgorod-birchbark-onfim-1250": "Novgorod",
  "polynesia-wayfinding-900": "Tahiti",
  "samanid-bukhara-950": "Bukhara",
  "silicon-internet-1991": "Silicon Valley",
  "silla-gyeongju-seondeok-640": "Gyeongju",
  "smallpox-eradication-1977": "Bhola",
  "space-age-apollo-1969": "Cape Canaveral",
  "tibetan-empire-samye-780": "Lhasa",
  "world-1918-influenza": "Oxford",
  "world-war-two-1942": "Stalingrad",
  "xiongnu-modu-steppe-198bce": "Orkhon steppe",
  "year-1453": "Constantinople",
};
/** A story of the whole world: its point in the data is only a middle, so nothing is marked there. */
const NOWHERE = new Set(["year-1543"]);
/** A crossing drawn as one point for each person killed on it, never as a line. */
const LIVES: Readonly<Record<string, number>> = { "zong-abolition-reckoning-1783": 132 };

/** A title that names an event, not a place: its point is named by the nearest end of a route. */
const EVENT = /^(The|How|A) |death|plague|war|revolution/i;

function placesOf(dossier: Dossier, cities: World["cities"]): Place[] {
  const contacts = dossier.connections.filter((c) => !isComparisonArc(c));
  const apart = (a: readonly number[], b: readonly number[]) =>
    Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0)) >= 1.6;
  const ends = dossier.connections.flatMap((c) => [c.from, c.to]);
  const title = titleParts(dossier.title).place;
  const beside = ends.find((e) => !apart(e.coords, dossier.coords));
  const own =
    STANDS_ON[dossier.slug] ??
    (EVENT.test(title)
      ? placeName(beside?.name ?? "", dossier.coords, cities)
      : (title.split(/,| on | & | and | at |\(/)[0] ?? "").trim());
  const places: Place[] = [{ name: own, at: dossier.coords, here: true }];
  for (const { coords, name } of contacts.flatMap((c) => [c.from, c.to])) {
    if (places.every((p) => apart(coords, p.at)))
      places.push({
        name: placeName(
          name,
          coords,
          cities,
          places.map((p) => p.name),
        ),
        at: coords,
        here: false,
      });
  }
  return NOWHERE.has(dossier.slug) ? places.slice(1) : places;
}

interface Way {
  ends: readonly [Coords, Coords];
  path: Coords[];
}

interface Planned {
  sheet: MapSheet;
  job: Job;
}

function planSheet(
  dossier: Dossier,
  view: View,
  tall: boolean,
  places: readonly Place[],
  ways: readonly Way[],
  realm: Drawing["realm"],
): Planned {
  const flat = project(view);
  const told = LIVES[dossier.slug];
  const routes = (told ? ways.slice(0, 1) : ways).map(({ ends, path }) => ({
    ends,
    line: drawWay(flat, path),
  }));
  const drawing: Drawing = {
    view,
    night: temperOf(dossier.slug, dossier.connections) === "night",
    realm,
  };
  const job = jobFor(drawing, WIDTHS[tall ? "tall" : "wide"]);
  const first = routes[0];
  return {
    job,
    sheet: {
      w: view.w,
      h: view.h,
      files: publishedAs(job),
      routes: told ? [] : routes.map(({ line }) => pathOf(line)),
      ...(told && first
        ? {
            lives: spaced(first.line, told).map(([x, y]): [number, number] => [
              Math.round(x),
              Math.round(y),
            ]),
          }
        : {}),
      marks: letter(view, tall ? "tall" : "wide", places, routes),
    },
  };
}

/** A story's two maps, and what is lettered on them. */
export function planStory(
  dossier: Dossier,
  world: World,
): { sheets: StorySheets; jobs: Job[]; realm: Drawing["realm"] } {
  const host = dossier.hostPolitySlug ? world.realms.get(dossier.hostPolitySlug) : undefined;
  const then = world.borders.find(
    (b) => b.name === host?.name && b.from <= dossier.focalYear && b.to >= dossier.focalYear,
  );
  const realm =
    host && then ? { wash: washFor(host.name, host.peakYear), land: thin(then.land) } : null;
  const places = placesOf(dossier, world.cities);
  const ways = dossier.connections
    .filter((c) => !isComparisonArc(c))
    .map(
      (c): Way => ({
        ends: [c.from.coords, c.to.coords],
        path: wayBetween(c.from.coords, c.to.coords, c.yearSpan[0]),
      }),
    );
  const views = viewsOf(
    dossier.coords,
    places.map((p) => p.at),
  );
  const wide = planSheet(dossier, views.wide, false, places, ways, realm);
  const tall = planSheet(dossier, views.tall, true, places, ways, realm);
  const sheets: StorySheets = StorySheetsSchema.parse({
    schemaVersion: 1,
    slug: dossier.slug,
    wide: wide.sheet,
    tall: tall.sheet,
    realm: realm && host ? host.name : null,
    ground: groundOf(dossier.coords, world.borders, world.slugOf),
    turns: turnsOf(dossier.slug, dossier.causalChain ?? [], dossier.yearSpan),
  });
  return { sheets, jobs: [wide.job, tall.job], realm };
}
