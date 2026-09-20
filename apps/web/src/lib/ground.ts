// Ground lookup (P4 ㉘): pure client-side math over the checksum-verified ground
// index — great-circle distance, seat ranking, and the evidence's year span.
// The haversine here must agree with the pipeline's great-circle math (a test
// pins the two together); no library, small enough for the shell budget (I9).
import type { GroundSeat } from "@palimpsest/contracts";

/** Seats within this radius count as the ground under the visitor; farther ones
 * appear only as the honest nearest fallback. Measured against the 50 seats. */
export const GROUND_RADIUS_KM = 500;
/** Serendipity, not a query result: at most this many seats render. */
export const GROUND_SEAT_CAP = 3;

export interface GroundPosition {
  lon: number;
  lat: number;
}

export interface GroundMatch {
  seat: GroundSeat;
  km: number;
}

/** Great-circle distance in km (haversine; deterministic, no locale). */
export function distanceKm(a: GroundPosition, b: GroundPosition): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Rank every seat by distance from the visitor: the seats within the radius
 * (capped, nearest first) and the single nearest seat whatever its distance —
 * the honest fallback when the archive has no ground under this visitor. */
export function rankSeats(
  seats: readonly GroundSeat[],
  pos: GroundPosition,
  opts?: { radiusKm?: number; cap?: number },
): { within: GroundMatch[]; nearest: GroundMatch | null } {
  const radiusKm = opts?.radiusKm ?? GROUND_RADIUS_KM;
  const cap = opts?.cap ?? GROUND_SEAT_CAP;
  const matches = seats
    .map((seat) => ({ seat, km: distanceKm(pos, { lon: seat.lon, lat: seat.lat }) }))
    .sort((a, b) => a.km - b.km || (a.seat.slug < b.seat.slug ? -1 : 1));
  return {
    within: matches.filter((m) => m.km <= radiusKm).slice(0, cap),
    nearest: matches[0] ?? null,
  };
}
