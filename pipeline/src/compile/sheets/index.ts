import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  DossierSchema,
  EntityMapsSchema,
  EntitySummariesSchema,
  type EntitySummary,
  HistoricalCitiesSchema,
  type HistoricalConflict,
  HistoricalConflictsSchema,
  OpeningMapsSchema,
  OriginTrailSchema,
  PolitiesIndexSchema,
  type PolityBrief,
  PolityBriefSchema,
  type RealmNotes,
  ShortHistoriesIndexSchema,
  segmentTextWithDoors,
  WORLD_YEARS,
  warsNaming,
} from "@palimpsest/schema";
import { readCliopatriaBorders } from "../../sources/index.ts";
import { drawGlobe, GLOBE_FILES, GLOBE_PICTURES, onGlobe } from "./globe.ts";
import { planLists } from "./lists.ts";
import { planShort, pointMap } from "./points.ts";
import { type Job, layStandIns, publishSheets } from "./publish.ts";
import { planRealm } from "./realms.ts";
import { planStory } from "./stories.ts";
import { planTrail } from "./trails.ts";
import type { World } from "./world.ts";
import { planYear } from "./years.ts";

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path: string, data: unknown) => writeFileSync(path, JSON.stringify(data));

const BORDERS = "cliopatria-v0.2.0.zip";

/**
 * Whether to build with stand-ins for the maps, as GitHub's check does: it has the code but not the
 * map data. Asked for by name, so that a real build missing its data still stops, and refused where
 * the data is present, so that no stand-in can end up among the real maps.
 * @internal exported for tests
 */
export function wantsStandIns(setting: string | undefined, hasData: boolean): boolean {
  if (setting !== "1") return false;
  if (hasData)
    throw new Error("PALIMPSEST_STAND_IN_MAPS is set, but the map data is here: unset it");
  return true;
}

function readWorld(api: string, raw: string, standIns: boolean): World {
  const realms = PolitiesIndexSchema.parse(readJson(join(api, "polities-index.json")));
  return {
    realms: new Map(realms.flatMap((r) => (r.slug ? [[r.slug, r] as const] : []))),
    slugOf: new Map(realms.flatMap((r) => (r.slug ? [[r.name, r.slug] as const] : []))),
    cities: HistoricalCitiesSchema.parse(readJson(join(api, "cities.json"))),
    borders: standIns
      ? []
      : readCliopatriaBorders(new Uint8Array(readFileSync(join(raw, BORDERS)))),
  };
}

/** Whom and what a realm's text names, so that no reader downloads everybody to read of one realm. */
function namedIn(brief: PolityBrief, entities: readonly EntitySummary[]): EntitySummary[] {
  const text = [...brief.overview, ...(brief.almanac?.historyExpansion ?? [])].join("\n");
  const named = new Set([
    ...segmentTextWithDoors(text, entities).flatMap((s) => (s.kind === "door" ? [s.slug] : [])),
    ...(brief.almanac?.rulerProfiles ?? []).flatMap((r) => r.entitySlug ?? []),
  ]);
  return entities.filter((e) => named.has(e.slug));
}

function planRealms(
  api: string,
  world: World,
  entities: readonly EntitySummary[],
  conflicts: readonly HistoricalConflict[],
) {
  return [...world.realms.values()].flatMap((r) => {
    const file = join(api, "polities", `${r.slug}.json`);
    if (!existsSync(file)) return [];
    const brief = PolityBriefSchema.parse(readJson(file));
    const { sheet, job, shape, small } = planRealm(
      brief,
      world.borders.filter((b) => b.name === r.name),
    );
    const notes: RealmNotes = {
      sheet,
      doors: namedIn(brief, entities),
      wars: warsNaming(brief, conflicts).map((c) => ({ name: c.name, year: c.year })),
    };
    return [{ slug: brief.slug, notes, job, sheet, shape, small }];
  });
}

/** What stands for a person, place or thing with no picture: its realm's own map, or the land round it. */
function planEntities(entities: readonly EntitySummary[], world: World) {
  const byQid = new Map([...world.realms.values()].map((r) => [r.qid ?? r.slug, r.slug]));
  const byEntity = new Map([...world.realms.values()].map((r) => [r.entitySlug, r.slug]));
  const realms: Record<string, string> = {};
  const points: Record<string, ReturnType<typeof pointMap>["map"]> = {};
  const jobs: Job[] = [];
  for (const e of entities) {
    const realm =
      e.kind === "person"
        ? undefined
        : (world.realms.get(e.slug)?.slug ??
          byEntity.get(e.slug) ??
          (e.kind === "polity" && e.qid ? byQid.get(e.qid) : undefined));
    if (realm) realms[e.slug] = realm;
    else if (!e.thumbUrl && e.coords) {
      const { map, job } = pointMap(e.coords);
      points[e.slug] = map;
      jobs.push(job);
    }
  }
  return { maps: EntityMapsSchema.parse({ realms, points }), jobs };
}

/**
 * Plans every map on the site's own pages and draws the ones not yet drawn. Reads only files already
 * on this machine; a sheet already drawn is kept, so a second run takes seconds. What a page needs to
 * letter its maps goes into the page's own published file, or into `data/pages`, which only the build
 * reads: the host allows a limited number of files, and a separate one for each page would pass it.
 */
export async function buildSheets(root: string): Promise<{ pages: number; drawn: number }> {
  const api = join(root, "data/api/v1");
  const raw = join(root, "data/raw");
  const pages = join(root, "data/pages");
  const site = join(root, "apps/web/static");
  const standIns = wantsStandIns(
    process.env.PALIMPSEST_STAND_IN_MAPS,
    existsSync(join(raw, BORDERS)),
  );
  const world = readWorld(api, raw, standIns);
  const entities = EntitySummariesSchema.parse(readJson(join(api, "entities-index.json")));
  const conflicts = readdirSync(join(api, "conflicts")).flatMap((file) =>
    HistoricalConflictsSchema.parse(readJson(join(api, "conflicts", file))),
  );

  const dossiers = readdirSync(join(api, "dossiers")).map((file) =>
    DossierSchema.parse(readJson(join(api, "dossiers", file))),
  );
  const stories = dossiers.map((d) => planStory(d, world));
  const realms = planRealms(api, world, entities, conflicts);
  const trails = readdirSync(join(api, "trails")).map((file) => {
    const trail = OriginTrailSchema.parse(readJson(join(api, "trails", file)));
    return { slug: trail.slug, trail, ...planTrail(trail, world) };
  });
  // The people in the second list stay out of the realms' texts above: only their maps are wanted.
  const profiles = EntitySummariesSchema.parse(readJson(join(api, "people-index.json")));
  const things = planEntities([...entities, ...profiles], world);
  const shorts = ShortHistoriesIndexSchema.parse(
    readJson(join(api, "stories-index.json")),
  ).stories.map((s) => ({ slug: s.slug, ...planShort(s, world) }));
  const years = WORLD_YEARS.map((year) => ({ year, ...planYear(year, world) }));

  const lists = planLists(
    {
      realms,
      stories: dossiers,
      trails: trails.map(({ trail, sheets }) => ({ trail, tall: sheets.tall })),
    },
    world,
  );

  const kept = join(root, "data/sheets");
  for (const dir of [kept, join(site, "sheets"), join(pages, "stories")])
    mkdirSync(dir, { recursive: true });
  const jobs = [
    ...[...stories, ...trails, ...years, things, lists].flatMap((p) => p.jobs),
    ...[...realms, ...shorts].map((p) => p.job),
  ];
  if (standIns)
    await layStandIns(kept, [...GLOBE_FILES, ...jobs.flatMap((j) => j.files.map((f) => f.name))]);
  else await drawGlobe(raw, kept);
  const drawn = await publishSheets(
    jobs,
    { raw, kept, published: join(site, "sheets") },
    GLOBE_FILES,
  );

  for (const { sheets } of stories)
    writeJson(join(pages, "stories", `${sheets.slug}.json`), sheets);
  writeJson(join(pages, "entities.json"), things.maps);
  writeJson(join(pages, "lists.json"), lists.maps);
  const opening = OpeningMapsSchema.parse({
    globe: GLOBE_PICTURES,
    realms: Object.fromEntries(
      stories.flatMap(({ sheets, realm }) =>
        realm ? [[sheets.slug, { wash: realm.wash, land: onGlobe(realm.land) }] as const] : [],
      ),
    ),
  });
  writeJson(join(pages, "opening.json"), opening);
  writeJson(join(pages, "shorts.json"), Object.fromEntries(shorts.map((s) => [s.slug, s.sheets])));
  writeJson(join(pages, "years.json"), Object.fromEntries(years.map((y) => [y.year, y.sheet])));
  writeJson(join(site, "api/v1/trail-ways.json"), lists.ways);
  const annotate = (path: string, page: unknown) =>
    writeJson(join(site, "api/v1", path), {
      ...(readJson(join(api, path)) as Record<string, unknown>),
      page,
    });
  for (const { slug, notes } of realms) annotate(`polities/${slug}.json`, notes);
  for (const { slug, sheets } of trails) annotate(`trails/${slug}.json`, sheets);
  return {
    pages: [stories, realms, trails, shorts, years].reduce((sum, l) => sum + l.length, 0),
    drawn,
  };
}
