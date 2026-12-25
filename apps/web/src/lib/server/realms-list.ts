import { readFileSync } from "node:fs";
import {
  ownName,
  PolitiesIndexSchema,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import { findApiFile } from "./entries.ts";
import { listMaps } from "./page-notes.ts";

/** Three to pick out in each part of the world, chosen by hand: size alone gives Africa three colonial empires. */
const PICKED: Record<WorldRegion, readonly string[]> = {
  "south-asia": ["Indus Valley Civilization", "Anurādhapura", "Mughal Empire"],
  "east-asia": ["Shang Dynasty", "Goguryeo", "Ming Dynasty"],
  "southeast-asia-oceania": ["Chámpa", "Khmer Empire", "Tuʻi Tonga Empire"],
  "west-asia-north-africa": ["Elam", "Abbasid Caliphate", "Ottoman Empire"],
  africa: ["Nok culture", "Kingdom of Benin", "Ethiopian Empire"],
  "central-asia-steppe": ["Wusun", "Volga Bulgaria", "Golden Horde"],
  europe: ["Roman Empire", "Republic of Venice", "Kingdom of Sweden"],
  americas: ["Zapotec Civilization", "Mayan City-States", "Inca Empire"],
};

interface ListedRealm {
  slug: string;
  name: string;
  /** What its people called it, where we know. */
  own?: string;
  from: Year;
  to: Year;
}

/** Every realm with a page of its own, by part of the world, the largest first. */
export function listRealms() {
  const index = PolitiesIndexSchema.parse(
    JSON.parse(readFileSync(findApiFile("polities-index.json"), "utf8")),
  ).toSorted((a, b) => b.maxAreaKm2 - a.maxAreaKm2);
  return WORLD_REGIONS.map((region) => {
    const realms = index.flatMap((p): ListedRealm[] => {
      if (!p.slug || p.region !== region) return [];
      const own = ownName({ name: p.name, nativeLabel: p.nativeLabel, region });
      return [{ slug: p.slug, name: p.name, ...(own ? { own } : {}), from: p.from, to: p.to }];
    });
    const lost = PICKED[region].find((name) => !realms.some((r) => r.name === name));
    // GitHub's check builds without the map data, which is where realms come from.
    if (lost && process.env.PALIMPSEST_STAND_IN_MAPS !== "1")
      throw new Error(`No realm called ${lost} in ${region}`);
    const { realms: shapes } = listMaps();
    return {
      region,
      realms,
      picked: lost ? [] : PICKED[region],
      shapes: Object.fromEntries(
        realms.flatMap((r) => (shapes[r.slug] ? [[r.slug, shapes[r.slug]] as const] : [])),
      ),
    };
  });
}
