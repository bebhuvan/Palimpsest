import type { ArcKind, OriginTrailTheme } from "./atlas.ts";
import type { WorldRegion } from "./lenses.ts";

/**
 * A story's temper: the one flat colour its sea takes, on the home globe and on its cover
 * (BUILD_PLAN §13.10). Land is always white, except at night, which is kept for the few stories
 * that should not be coloured in.
 */
export type Temper = "trade" | "voyage" | "making" | "letters" | "war" | "plague" | "night";

export const TEMPER_SEA: Record<Temper, string> = {
  trade: "#ffd06f",
  voyage: "#7cc6ec",
  making: "#a6dcc6",
  letters: "#f5bab4",
  war: "#f59c80",
  plague: "#b9afc6",
  night: "#15181c",
};

const BY_KIND: Record<ArcKind, Temper> = {
  trade: "trade",
  finance: "trade",
  crop: "trade",
  migration: "voyage",
  pilgrimage: "voyage",
  ecology: "voyage",
  science: "making",
  craft: "making",
  script: "letters",
  etymology: "letters",
  letter: "letters",
  diplomacy: "letters",
  conflict: "war",
  plague: "plague",
};

/** Stories whose first connection says less than their subject does, set by hand. */
const BY_HAND: Readonly<Record<string, Temper>> = {
  "zong-abolition-reckoning-1783": "night",
  "congo-rubber-casement-1899": "night",
  "world-war-one-1914": "night",
  "world-war-two-1942": "night",
  "india-partition-1947": "night",
  "black-death-1348": "night",
  "caffa-black-sea-1345": "night",
  "justinian-plague-541": "night",
  "cocoliztli-epidemics-mexico-1545": "night",
  "world-1918-influenza": "night",
  "bronze-age-collapse-1177bce": "night",
  "tambora-1815": "night",
  "kongo-atlantic-1526": "war",
  "mysore-malabar-1792": "war",
  "year-1453": "war",
  "smallpox-eradication-1977": "making",
  "hatshepsut-punt-1470bce": "voyage",
  "carthage-phoenicia-800bce": "voyage",
  "srivijaya-chola-1025": "voyage",
  "nan-madol-pohnpei-1250": "voyage",
  "rapa-nui-rongorongo-1450": "voyage",
  "calicut-muscat-kamal-1495": "voyage",
  "manila-acapulco-galleons-1680": "voyage",
  "lamu-mombasa-swahili-1700": "voyage",
  "budj-bim-eel-aquaculture-1500bce": "making",
  "amazonia-terra-preta-moxos-1000": "making",
  "bali-subak-temples-1071": "making",
  "palenque-maya-science-680": "making",
  "angkor-khmer-1190": "making",
  "goryeo-ganghwa-1234": "making",
  "chan-chan-chimor-1400": "making",
  "benin-west-africa-1515": "making",
  "tenochtitlan-1519": "making",
  "cambridge-1692": "making",
  "manchester-steam-1785": "making",
  "ugarit-hurrian-hymn-1250bce": "letters",
  "fustat-maimonides-geniza-1190": "letters",
  "tahlequah-cherokee-press-1828": "letters",
  "tehran-constitutional-revolution-1906": "letters",
  "buenos-aires-mexico-arts-1944": "letters",
  "kumasi-asante-gold-1815": "trade",
};

export function temperOf(slug: string, connections: readonly { kind: ArcKind }[]): Temper {
  const first = connections[0];
  return BY_HAND[slug] ?? (first ? BY_KIND[first.kind] : "voyage");
}

/** A realm, a person or a place has no temper of its own: it takes its region's sea. */
export const REGION_TEMPER: Record<WorldRegion, Exclude<Temper, "night">> = {
  "south-asia": "trade",
  "east-asia": "war",
  "southeast-asia-oceania": "making",
  "west-asia-north-africa": "letters",
  africa: "trade",
  "central-asia-steppe": "plague",
  europe: "voyage",
  americas: "making",
};

/** An origin trail takes the sea of its kind of thing. */
export const TRAIL_TEMPER: Record<OriginTrailTheme, Exclude<Temper, "night">> = {
  "kitchen-crops": "trade",
  "words-scripts": "letters",
  "numbers-money": "voyage",
  "science-medicine": "making",
  "craft-music-games": "war",
  "faiths-ideas": "plague",
};
