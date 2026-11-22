import type { Coords } from "@atlas/schema";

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
