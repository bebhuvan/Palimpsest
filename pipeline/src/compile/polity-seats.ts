import type { WorldRegion } from "@palimpsest/schema";

/**
 * A realm is filed under the part of the world it was ruled from. Its largest piece of land usually
 * says where that is, but not for a country with colonies, or for one on the edge of a region's box.
 * These are the ones it gets wrong, by name.
 */
const RULED_FROM: Partial<Record<WorldRegion, readonly string[]>> = {
  europe: [
    "Minoan civilization",
    "Greek Dark Ages",
    "Greek City-States",
    "Novgorod Republic",
    "Grand Principality of Moscow",
    "Tsardom of Russia",
    "Russian Empire",
    "Russian Republic",
    "Republics of the Soviet Union",
    "Union of Soviet Socialist Republics",
    "Russian Federation",
    "Kingdom of France",
    "French First Republic",
    "French Directory",
    "French Consulate",
    "Bourbon Kingdom of France",
    "Second French Empire",
    "French Fifth Republic",
    "First French colonial empire",
    "Kingdom of Portugal",
    "Portuguese Empire",
    "Portuguese Republic",
    "Estado Novo",
    "Crown of Castile",
    "Spanish Empire",
    "Second Spanish Republic",
    "Francoist Spain",
    "Kingdom of Great Britain",
    "British Empire",
    "British Colonial Empire",
    "English Colonial Empire",
    "Dutch Republic",
    "Batavian Republic",
    "Napoleonic Batavia Republic",
    "Kingdom of Italy",
    "Cretan State",
    "Denmark",
    "Malta",
  ],
  "west-asia-north-africa": ["Carthage", "Vandal Kingdom", "French Algiers"],
  africa: [
    "Kingdom of Axum",
    "Zagwe dynasty",
    "French Equatorial Africa",
    "Italian Africa",
    "State of Eritrea",
    "Mauritania",
    "Mauritius",
    "Seychelles",
    "Republic of Cabo Verde",
  ],
  americas: ["United States of America", "New France"],
  "south-asia": ["Danish India", "French India", "Chandra Dynasty"],
  "east-asia": ["Tang Dynasty"],
  "southeast-asia-oceania": ["Pyu City-States", "Sagaing Kingdom", "Shan States", "Maynila"],
};

const SEATS = new Map(
  (Object.entries(RULED_FROM) as [WorldRegion, readonly string[]][]).flatMap(([region, names]) =>
    names.map((name) => [name, region] as const),
  ),
);

/** The part of the world a realm was ruled from, where its land would say otherwise. */
export function seatRegion(name: string): WorldRegion | undefined {
  return SEATS.get(name);
}
