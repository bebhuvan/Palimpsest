import { type Coords, haversineKm } from "@palimpsest/schema";

export interface SeaBasin {
  name: string;
  note: string;
  trailSlugs: readonly string[];
  distanceKm: number;
}

const SEA_BASIN_CONTEXT: Record<string, { note: string; trailSlugs: readonly string[] }> = {
  "Atlantic Ocean": {
    note: "Crossings after 1492 braided West Africa, the Americas, and Atlantic Europe through silver, sugar, crops, and enslaved voyages.",
    trailSlugs: ["columbian-kitchen", "coffee-and-sugar", "chili-pepper-plot"],
  },
  "Pacific Ocean": {
    note: "Wayfound across thousands of miles by Polynesian star-compasses, then crisscrossed by Manila Galleons linking Mexico and Luzon.",
    trailSlugs: ["silver-tea-and-opium", "columbian-kitchen", "words-on-the-wind"],
  },
  "Indian Ocean": {
    note: "Reversing seasonal monsoons carried dhows and junks predictably between East Africa, Arabia, India, and the spice islands.",
    trailSlugs: ["spices-and-compass", "monsoon-mosque-and-script", "cotton-and-indigo"],
  },
  "Southern Ocean": {
    note: "Fierce westerlies accelerated Cape voyages between Atlantic shipyards and Indian Ocean ports.",
    trailSlugs: ["spices-and-compass", "coffee-and-sugar", "silver-tea-and-opium"],
  },
  "Arctic Ocean": {
    note: "Circumpolar coastlines connected Indigenous whale and ivory worlds with early modern northern passage expeditions.",
    trailSlugs: ["quarantine-and-medicine", "words-on-the-wind", "paper-and-print"],
  },
  "Arabian Sea": {
    note: "Bound Yemen, Hormuz, Gujarat, and Malabar in an annual rhythm of horses, pepper, cotton cloth, pearls, and astronomy.",
    trailSlugs: ["monsoon-mosque-and-script", "coffee-and-sugar", "cotton-and-indigo"],
  },
  "Bay of Bengal": {
    note: "Linked Bengal and Coromandel ports with Burma, Lanka, and Southeast Asia in muslin, rice, Buddhism, and temple architecture.",
    trailSlugs: ["cotton-and-indigo", "how-zero-reached-you", "spices-and-compass"],
  },
  "South China Sea": {
    note: "Channelled porcelain, silk, tin, camphor, and spices between southern China, Champa, Ayutthaya, Malacca, and Manila.",
    trailSlugs: ["spices-and-compass", "silver-tea-and-opium", "paper-and-print"],
  },
  "East China Sea": {
    note: "Carried diplomats, Buddhist texts, celadon ceramics, copper coin, and silver between Ningbo, Ryukyu, Korea, and Nagasaki.",
    trailSlugs: ["paper-and-print", "silk-road-of-faiths", "silver-tea-and-opium"],
  },
  "Sea of Japan": {
    note: "Linked coastal kilns, northern fisheries, and diplomatic embassies across Honshu, Korea, and the northeast Asian mainland.",
    trailSlugs: ["paper-and-print", "gunpowder-and-walls", "silk-road-of-faiths"],
  },
  "Java Sea": {
    note: "Archipelago crossroads where Gujarati weavers, Chinese merchants, and Javanese captains bartered textiles for cloves and nutmeg.",
    trailSlugs: ["spices-and-compass", "monsoon-mosque-and-script", "cotton-and-indigo"],
  },
  "Mediterranean Sea": {
    note: "Shared basin where Phoenician alphabets, Greek mathematics, Arabic medicine, and maritime quarantine treaties converged.",
    trailSlugs: ["quarantine-and-medicine", "paper-and-print", "how-zero-reached-you"],
  },
  "Red Sea": {
    note: "Funnelled Yemeni Mocha coffee, Malabar pepper, and Indian cottons northward from Aden and Aksum toward Cairo.",
    trailSlugs: ["coffee-and-sugar", "monsoon-mosque-and-script", "spices-and-compass"],
  },
  "Persian Gulf": {
    note: "Connected Baghdad, Basra, Siraf, and Hormuz directly to Sind, Oman, and East Africa via dates, pearls, and silver.",
    trailSlugs: ["monsoon-mosque-and-script", "how-zero-reached-you", "cotton-and-indigo"],
  },
  "Black Sea": {
    note: "Joined steppe caravan terminals in Crimea with Anatolian timber, grain fleets, and plague-era maritime shipping.",
    trailSlugs: ["quarantine-and-medicine", "gunpowder-and-walls", "words-on-the-wind"],
  },
  "Caspian Sea": {
    note: "Inland corridor linking Iranian plateaus, Baku naphtha seeps, Astrakhan fur fairs, and Central Asian oasis roads.",
    trailSlugs: ["silk-road-of-faiths", "gunpowder-and-walls", "paper-and-print"],
  },
  "Baltic Sea": {
    note: "Circulated Novgorod furs, Baltic amber, timber, salted herring, and bills of credit across northern port towns.",
    trailSlugs: ["promissory-note-credit", "paper-and-print", "words-on-the-wind"],
  },
  "North Sea": {
    note: "Connected wool looms, Dutch and English bourses, printing houses, and transoceanic shipbuilding yards.",
    trailSlugs: ["promissory-note-credit", "wire-rail-and-chip", "cotton-and-indigo"],
  },
  "Gulf of Mexico": {
    note: "Linked Veracruz, Havana, and Mississippi river mouths into circum-Caribbean circuits of cacao, cochineal, sugar, and silver.",
    trailSlugs: ["chili-pepper-plot", "columbian-kitchen", "coffee-and-sugar"],
  },
  "Caribbean Sea": {
    note: "Became an archipelago laboratory of plantation sugar, African-Indigenous-European creolization, and Atlantic trade winds.",
    trailSlugs: ["coffee-and-sugar", "columbian-kitchen", "quarantine-and-medicine"],
  },
  "Gulf of Guinea": {
    note: "Connected West African lagoon ports and forest kingdoms with trans-Saharan gold circuits and Atlantic maritime routes.",
    trailSlugs: ["columbian-kitchen", "coffee-and-sugar", "cotton-and-indigo"],
  },
  "Coral Sea": {
    note: "Crossed for centuries by Melanesian and Lapita-descended navigators before Pacific submarine cables redrew the ocean.",
    trailSlugs: ["spices-and-compass", "words-on-the-wind", "wire-rail-and-chip"],
  },
  "Tasman Sea": {
    note: "Windswept southern strait crossed by Aotearoa navigators, whalers, pastoral ships, and Pacific telegraph lines.",
    trailSlugs: ["words-on-the-wind", "wire-rail-and-chip", "cotton-and-indigo"],
  },
};

/**
 * Names of the major seas for the map, with an approximate point to set each name at. Plain modern
 * geography used as map lettering only; no historical claim rests on it.
 */
export const SEAS: readonly { name: string; at: Coords; ocean?: boolean }[] = [
  { name: "Atlantic Ocean", at: [-38, 22], ocean: true },
  { name: "Pacific Ocean", at: [-145, 8], ocean: true },
  { name: "Pacific Ocean", at: [168, 18], ocean: true },
  { name: "Indian Ocean", at: [78, -22], ocean: true },
  { name: "Southern Ocean", at: [60, -58], ocean: true },
  { name: "Arctic Ocean", at: [10, 80], ocean: true },
  { name: "Arabian Sea", at: [64, 14] },
  { name: "Bay of Bengal", at: [88.5, 14] },
  { name: "South China Sea", at: [114, 13] },
  { name: "East China Sea", at: [126, 29] },
  { name: "Sea of Japan", at: [135, 40] },
  { name: "Java Sea", at: [111, -5] },
  { name: "Mediterranean Sea", at: [17, 34.5] },
  { name: "Red Sea", at: [38.5, 20] },
  { name: "Persian Gulf", at: [51.5, 27] },
  { name: "Black Sea", at: [34, 43.3] },
  { name: "Caspian Sea", at: [50.6, 42] },
  { name: "Baltic Sea", at: [19.5, 57.5] },
  { name: "North Sea", at: [3, 56] },
  { name: "Gulf of Mexico", at: [-90, 25] },
  { name: "Caribbean Sea", at: [-75, 15] },
  { name: "Gulf of Guinea", at: [2, 1.5] },
  { name: "Coral Sea", at: [155, -17] },
  { name: "Tasman Sea", at: [160, -38] },
];

interface LabelBox {
  x: number;
  y: number;
  w: number;
  h?: number;
}

/** A sea name as set on screen: centred on (x, y). */
export interface SeaLabel {
  name: string;
  x: number;
  y: number;
  ocean: boolean;
}

export const SEA_LABEL_H = 20;
const SEA_LABEL_MARGIN = 6;

/** Rough set width of a sea name: 14px italic, wide-spaced for oceans. */
export function seaLabelWidth(name: string, ocean: boolean): number {
  return name.length * (ocean ? 12 : 8.6);
}

function boxesOverlap(a: LabelBox, b: LabelBox): boolean {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < (a.h ?? 18) + (b.h ?? 18);
}

/**
 * Choose which sea names to set: each must fit wholly inside the map and clear every name already
 * placed (polity names in `taken`, then earlier seas). On a phone a centre-point test let long names
 * hang off the edge and neighbours such as the Black and Caspian Seas run into each other.
 */
export function placeSeaLabels(
  candidates: readonly SeaLabel[],
  taken: readonly LabelBox[],
  view: { width: number; height: number },
): SeaLabel[] {
  const out: SeaLabel[] = [];
  const boxes: LabelBox[] = [];
  for (const c of candidates) {
    const w = seaLabelWidth(c.name, c.ocean);
    const box = { x: c.x, y: c.y, w: w + SEA_LABEL_MARGIN * 2, h: SEA_LABEL_H };
    if (c.x - w / 2 < SEA_LABEL_MARGIN || c.x + w / 2 > view.width - SEA_LABEL_MARGIN) continue;
    if (
      c.y - SEA_LABEL_H / 2 < SEA_LABEL_MARGIN ||
      c.y + SEA_LABEL_H / 2 > view.height - SEA_LABEL_MARGIN
    )
      continue;
    if (taken.some((t) => boxesOverlap(t, box)) || boxes.some((b) => boxesOverlap(b, box)))
      continue;
    out.push(c);
    boxes.push(box);
  }
  return out;
}

/** Whether a point is inside an odd number of the outline's rings, so lakes and enclaves stay out. */
function insideRings([x, y]: Coords, rings: readonly (readonly [number, number][])[]): boolean {
  let inside = false;
  for (const ring of rings) {
    ring.forEach(([ax, ay], i) => {
      const [bx, by] = ring[(i + 1) % ring.length] ?? [ax, ay];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    });
  }
  return inside;
}

/** The outline is simplified to a degree and leaves slivers along borders, so its neighbours vote too. */
export function isOnLand([x, y]: Coords, rings: readonly (readonly [number, number][])[]): boolean {
  if (insideRings([x, y], rings)) return true;
  const around: Coords[] = [
    [x - 0.4, y],
    [x + 0.4, y],
    [x, y - 0.4],
    [x, y + 0.4],
  ];
  return around.filter((p) => insideRings(p, rings)).length >= 3;
}

/** Match an ocean or open-water click to the nearest named basin and curated maritime trail slugs. */
export function findNearestSeaBasin(coords: Coords): SeaBasin {
  let best = SEAS[0] ?? { name: "Atlantic Ocean", at: [-38, 22] as Coords };
  let bestKm = Number.POSITIVE_INFINITY;
  for (const sea of SEAS) {
    const km = haversineKm(coords, sea.at);
    if (km < bestKm) {
      bestKm = km;
      best = sea;
    }
  }
  const ctx = SEA_BASIN_CONTEXT[best.name] ?? {
    note: "Cross-ocean currents and seasonal winds braided continents long before modern borders.",
    trailSlugs: ["spices-and-compass", "columbian-kitchen"],
  };
  return {
    name: best.name,
    note: ctx.note,
    trailSlugs: ctx.trailSlugs,
    distanceKm: Math.round(bestKm),
  };
}
