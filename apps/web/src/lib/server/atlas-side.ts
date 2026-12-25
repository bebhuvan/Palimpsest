import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  DossierSchema,
  EntitySummariesSchema,
  HistoricalBeliefSitesSchema,
  HistoricalConflictsSchema,
  HistoricalDiscoveriesSchema,
} from "@palimpsest/schema";
import type { AtlasSide, Happening, Reign } from "#lib/atlas-side.ts";
import { findApiFile } from "./entries.ts";
import { listMaps } from "./page-notes.ts";

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

/** A story's line of people holds more than rulers, so a throne is told by the words of the role. */
const RULES =
  /emperor|empress|king\b|queen|sultan|caliph|shah|pharaoh|khan|tsar|raja|mansa|\boba\b|shogun|doge|negus|asantehene|president|sapa inca|tlatoani|lugal|ruler|pope|amir|emir|nizam|nawab|prime minister|chancellor|premier|chairman/i;
const SERVES =
  /princess|chronicler|wife|mother of|minister of|vizier|historian|envoy|architect|poet|daughter|general under|advis|secretary to|grand /i;

export function atlasSide(): AtlasSide {
  const api = dirname(findApiFile("atlas-index.json"));
  const folder = (name: string) =>
    readdirSync(join(api, name)).map((file) => readJson(join(api, name, file)));
  const stories = folder("dossiers").map((raw) => DossierSchema.parse(raw));
  const faces = new Map(
    EntitySummariesSchema.parse(readJson(join(api, "entities-index.json"))).flatMap((e) =>
      e.thumbUrl ? [[e.slug, e.thumbUrl] as const] : [],
    ),
  );

  const reigns = stories.flatMap((s) =>
    s.dynastyTree.flatMap((r): Reign[] => {
      const picture = r.entitySlug && faces.get(r.entitySlug);
      if (!r.entitySlug || !picture || !RULES.test(r.role) || SERVES.test(r.role)) return [];
      return [
        {
          name: r.name.replace(/\s*\(.*\)$/, ""),
          slug: r.entitySlug,
          picture,
          from: r.startYear,
          to: r.endYear,
          label: r.reignLabel.replace(/^r\. /, ""),
        },
      ];
    }),
  );

  const dated = (
    lens: Happening["lens"],
    list: readonly { year: Happening["year"]; name: string }[],
  ) => list.map(({ year, name }): Happening => ({ lens, year, name }));
  return {
    realms: listMaps().largest,
    reigns: [...new Map(reigns.map((r) => [r.slug, r])).values()],
    happenings: [
      ...dated(
        "shocks",
        folder("conflicts").flatMap((f) => HistoricalConflictsSchema.parse(f)),
      ),
      ...dated(
        "craft",
        folder("discoveries").flatMap((f) => HistoricalDiscoveriesSchema.parse(f)),
      ),
      ...dated("beliefs", HistoricalBeliefSitesSchema.parse(readJson(join(api, "beliefs.json")))),
    ],
    pictures: Object.fromEntries(
      stories.flatMap((s) => {
        const picture = s.entities.find((e) => e.media)?.media?.url;
        return picture ? [[s.slug, picture] as const] : [];
      }),
    ),
  };
}
