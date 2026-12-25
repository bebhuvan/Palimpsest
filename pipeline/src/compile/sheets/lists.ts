import {
  type Dossier,
  LARGEST_SHOWN,
  type ListMaps,
  largestRealms,
  type MapSheet,
  type OriginTrail,
  type PolityIndexEntry,
  type RealmSheet,
  type TrailWays,
  type Year,
} from "@palimpsest/schema";
import { pointMap } from "./points.ts";
import type { View } from "./projection.ts";
import { type Job, jobFor, publishedAs } from "./publish.ts";
import { layWay, wayOf } from "./trails.ts";
import type { World } from "./world.ts";

/** Realms drawn in outline at the head of each part of the world. */
const OUTLINED = 10;
/** The world every trail is laid over in turn. Set for a map two thirds of a desk wide. */
const WORLD: View = { at: [11, 0], rad: 361, w: 1920, h: 1000, off: [0, 30], world: true };

interface Listed {
  realms: readonly {
    slug: string;
    sheet: Pick<RealmSheet, "wash">;
    shape: string;
    small: string;
  }[];
  stories: readonly Dossier[];
  trails: readonly { trail: OriginTrail; tall: MapSheet }[];
}

/** The largest realms of each part of the world that have an outline to show. */
function outlined(realms: Listed["realms"], world: World): ListMaps["realms"] {
  const shapes = new Map(realms.map((r) => [r.slug, r] as const));
  const bySize = [...world.realms.values()].toSorted((a, b) => b.maxAreaKm2 - a.maxAreaKm2);
  const seen = new Map<PolityIndexEntry["region"], number>();
  return Object.fromEntries(
    bySize.flatMap(({ slug, region }) => {
      const drawn = slug ? shapes.get(slug) : undefined;
      const count = seen.get(region) ?? 0;
      if (!drawn?.shape || count >= OUTLINED) return [];
      seen.set(region, count + 1);
      return [[drawn.slug, { d: drawn.shape, wash: drawn.sheet.wash }] as const];
    }),
  );
}

/** Every realm that stands among the largest in some year. The order only changes when one begins or ends. */
function everLargest(realms: Listed["realms"], world: World): ListMaps["largest"] {
  const all = [...world.realms.values()];
  const years = new Set(all.flatMap((r) => [r.from, r.to === -1 ? 1 : r.to + 1]));
  const slugs = new Set(
    [...years].flatMap((y) => largestRealms(all, y as Year, LARGEST_SHOWN).map((r) => r.slug)),
  );
  return Object.fromEntries(
    realms.flatMap((r) => (slugs.has(r.slug) && r.small ? [[r.slug, r.small] as const] : [])),
  );
}

/** What the pages that list everything draw: outlines, places without a picture, and every trail. */
export function planLists(
  { realms, stories, trails }: Listed,
  world: World,
): { maps: ListMaps; ways: TrailWays; jobs: Job[] } {
  const bare = stories
    .filter((s) => !s.entities.some((e) => e.media))
    .map((s) => ({ slug: s.slug, ...pointMap(s.coords) }));
  const ground = jobFor({ view: WORLD, night: false, realm: null }, [WORLD.w]);
  return {
    jobs: [ground, ...bare.map((b) => b.job)],
    maps: {
      realms: outlined(realms, world),
      largest: everLargest(realms, world),
      stories: Object.fromEntries(bare.map((b) => [b.slug, b.map])),
      trails: {
        ground: { w: WORLD.w, h: WORLD.h, src: publishedAs(ground)[0]?.src ?? "" },
        tall: Object.fromEntries(trails.map(({ trail, tall }) => [trail.slug, tall])),
      },
    },
    ways: Object.fromEntries(
      trails.map(({ trail }) => [trail.slug, layWay(wayOf(trail, world), WORLD, "wide")]),
    ),
  };
}
