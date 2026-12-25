import type { Coords } from "@palimpsest/schema";
import { distanceKm, EARTH_KM } from "./globe.ts";

/**
 * The air wave's lap of the earth: the mean of the 36 h 57 m westward and 35 h 17 m eastward that
 * Richard Strachey worked out from the barographs in December 1883.
 */
const LAP_HOURS = 36.12;
const LAP_KM = 2 * Math.PI * EARTH_KM;
const WAVE_KMH = LAP_KM / LAP_HOURS;
/** 10.02 by Krakatoa's sun, which is within a minute of 03.00 at Greenwich. */
const EXPLOSION_UTC = Date.UTC(1883, 7, 27, 3, 0);

/** Hours after the explosion when the wave crossed a place: going out, and coming round the far side. */
export function passages(origin: Coords, place: Coords): { out: number; back: number } {
  const out = distanceKm(origin, place) / WAVE_KMH;
  return { out, back: LAP_HOURS - out };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Greenwich clock time to the nearest five minutes, which is finer than the wave can be known. */
export function greenwich(hours: number): string {
  const five = 5 * 60_000;
  const at = new Date(Math.round((EXPLOSION_UTC + hours * 3_600_000) / five) * five);
  return `${pad(at.getUTCHours())}.${pad(at.getUTCMinutes())} on ${at.getUTCDate()} August`;
}
