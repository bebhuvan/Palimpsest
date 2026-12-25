import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import {
  type Coords,
  type Dossier,
  DossierSchema,
  HistoricalCitiesSchema,
  type HistoricalCity,
  isComparisonArc,
  type MapSheet,
  PolitiesIndexSchema,
  type PolityIndexEntry,
  type StorySheets,
  StorySheetsSchema,
  temperOf,
  titleParts,
  washFor,
} from "@palimpsest/schema";
import { type CliopatriaBorder, readCliopatriaBorders } from "../../sources/index.ts";
import type { Drawing, Land } from "./draw.ts";
import type { SheetJob } from "./draw-worker.ts";
import { groundOf } from "./ground.ts";
import { letter, type Place, placeName } from "./lettering.ts";
import { drawWay, project, spaced, type View, viewsOf } from "./projection.ts";
import { wayBetween } from "./sea-lane.ts";
import { loadTextures } from "./textures.ts";
import { turnsOf } from "./turns.ts";

/** Raise this when the drawing itself changes, so that every sheet is drawn again. */
const DRAWING = 1;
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

interface World {
  realms: ReadonlyMap<string, PolityIndexEntry>;
  slugOf: ReadonlyMap<string, string>;
  cities: readonly HistoricalCity[];
  borders: readonly CliopatriaBorder[];
}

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

const thin = (land: Land): Land => {
  const round = (ring: Land[number][number]) => {
    const out: [number, number][] = [];
    for (const [lon, lat] of ring) {
      const at: [number, number] = [Math.round(lon * 10) / 10, Math.round(lat * 10) / 10];
      const last = out.at(-1);
      if (last?.[0] !== at[0] || last[1] !== at[1]) out.push(at);
    }
    return out;
  };
  return land.map((p) => p.map(round).filter((r) => r.length > 3)).filter((p) => p.length > 0);
};

interface Way {
  ends: readonly [Coords, Coords];
  path: Coords[];
}

interface Planned {
  sheet: MapSheet;
  job: { drawing: Drawing; files: { name: string; width: number }[] };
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
  const id = createHash("sha256")
    .update(JSON.stringify([DRAWING, drawing]))
    .digest("hex")
    .slice(0, 16);
  const files = WIDTHS[tall ? "tall" : "wide"].map((width) => ({
    name: `${id}-${width}.avif`,
    width,
  }));
  const first = routes[0];
  return {
    job: { drawing, files },
    sheet: {
      w: view.w,
      h: view.h,
      files: files.map(({ name, width }) => ({ src: `/sheets/${name}`, width })),
      routes: told
        ? []
        : routes.map(
            ({ line }) => `M${line.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}`,
          ),
      ...(told && first
        ? {
            lives: spaced(first.line, told).map(([x, y]): [number, number] => [
              Math.round(x),
              Math.round(y),
            ]),
          }
        : {}),
      marks: letter(view, tall, places, routes),
    },
  };
}

function planStory(dossier: Dossier, world: World) {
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
        path: wayBetween(c.from.coords, c.to.coords),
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
  return { sheets, jobs: [wide.job, tall.job] };
}

/** Draws on every core but one, each thread taking the next sheet as it finishes the last. */
async function drawAll(jobs: readonly SheetJob[], rawDir: string, cacheDir: string) {
  if (jobs.length === 0) return;
  const textures = await loadTextures(rawDir, cacheDir);
  const waiting = [...jobs];
  const threads = Math.min(jobs.length, Math.max(1, availableParallelism() - 1), 12);
  await Promise.all(
    Array.from(
      { length: threads },
      () =>
        new Promise<void>((resolve, reject) => {
          const worker = new Worker(new URL("./draw-worker.ts", import.meta.url), {
            workerData: textures,
          });
          const next = () => {
            const job = waiting.pop();
            if (job) worker.postMessage(job);
            else worker.terminate().then(() => resolve(), reject);
          };
          worker.on("message", next);
          worker.on("error", reject);
          next();
        }),
    ),
  );
}

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

/**
 * Draws every story's two maps and works out what is lettered on them. Reads only files already on
 * this machine; a sheet already drawn is kept, so a second run takes seconds.
 */
export async function buildStorySheets(root: string): Promise<{ stories: number; drawn: number }> {
  const api = join(root, "data/api/v1");
  const raw = join(root, "data/raw");
  const kept = join(root, "data/sheets");
  const web = join(root, "apps/web/static");
  const realms = PolitiesIndexSchema.parse(readJson(join(api, "polities-index.json")));
  const world: World = {
    realms: new Map(realms.flatMap((r) => (r.slug ? [[r.slug, r] as const] : []))),
    slugOf: new Map(realms.flatMap((r) => (r.slug ? [[r.name, r.slug] as const] : []))),
    cities: HistoricalCitiesSchema.parse(readJson(join(api, "cities.json"))),
    borders: readCliopatriaBorders(
      new Uint8Array(readFileSync(join(raw, "cliopatria-v0.2.0.zip"))),
    ),
  };
  const stories = readdirSync(join(api, "dossiers")).map((file) =>
    planStory(DossierSchema.parse(readJson(join(api, "dossiers", file))), world),
  );
  for (const dir of [kept, join(web, "sheets"), join(api, "sheets"), join(web, "api/v1/sheets")])
    mkdirSync(dir, { recursive: true });

  const wanted = new Map(
    stories.flatMap((s) => s.jobs).map((job) => [job.files[0]?.name ?? "", job] as const),
  );
  const missing = [...wanted.values()].filter((job) =>
    job.files.some((f) => !existsSync(join(kept, f.name))),
  );
  await drawAll(
    missing.map(({ drawing, files }) => ({
      drawing,
      files: files.map((f) => ({ path: join(kept, f.name), width: f.width })),
    })),
    raw,
    join(kept, "world"),
  );

  const names = new Set([...wanted.values()].flatMap((job) => job.files.map((f) => f.name)));
  for (const name of names)
    if (!existsSync(join(web, "sheets", name)))
      copyFileSync(join(kept, name), join(web, "sheets", name));
  // Only the drawings in use are published.
  for (const old of readdirSync(join(web, "sheets")))
    if (!names.has(old)) rmSync(join(web, "sheets", old));
  for (const { sheets } of stories)
    for (const dir of [api, join(web, "api/v1")])
      writeFileSync(join(dir, "sheets", `${sheets.slug}.json`), JSON.stringify(sheets));
  return { stories: stories.length, drawn: missing.length };
}
