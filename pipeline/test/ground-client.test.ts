// Ground lookup math (P4 ㉘): pure client-side ranking over the checksum-verified
// ground index. No network, no library; the haversine here must agree with the
// pipeline's great-circle math (the test pins the two together), and the seat
// ordering must be deterministic for the same fix.
import { describe, expect, it } from "bun:test";
import type { GroundSeat } from "@palimpsest/contracts";
import {
  distanceKm,
  GROUND_RADIUS_KM,
  GROUND_SEAT_CAP,
  rankSeats,
} from "../../apps/web/src/lib/ground";
import { greatCircleKm } from "../src/compose/place";

function seat(slug: string, lon: number, lat: number): GroundSeat {
  return {
    slug,
    name: slug,
    lon,
    lat,
    moment: 1600,
    era: "early-modern",
    door: slug,
    href: `/record/${slug}`,
    evidence: [],
  };
}

const BERLIN = seat("berlin", 13.383, 52.517);
const PRAGUE = seat("prague", 14.421, 50.087);
const VIENNA = seat("vienna", 16.372, 48.208);
const LONDON = seat("london", -0.128, 51.507);
const SEATS = [BERLIN, PRAGUE, VIENNA, LONDON];

describe("distanceKm", () => {
  it("matches the pipeline's great-circle math", () => {
    const pairs: Array<[{ lon: number; lat: number }, { lon: number; lat: number }]> = [
      [
        { lon: 13.383, lat: 52.517 },
        { lon: 14.421, lat: 50.087 },
      ],
      [
        { lon: -0.128, lat: 51.507 },
        { lon: 2.352, lat: 48.857 },
      ],
      [
        { lon: 23.728, lat: 37.984 },
        { lon: 28.976, lat: 41.012 },
      ],
      [
        { lon: 13.383, lat: 52.517 },
        { lon: 13.383, lat: 52.517 },
      ],
    ];
    for (const [a, b] of pairs) {
      expect(distanceKm(a, b)).toBeCloseTo(greatCircleKm(a, b), 9);
    }
  });

  it("is zero for the same point and symmetric between two", () => {
    expect(distanceKm({ lon: 10, lat: 50 }, { lon: 10, lat: 50 })).toBe(0);
    const a = { lon: -74.006, lat: 40.713 };
    const b = { lon: 13.383, lat: 52.517 };
    expect(distanceKm(a, b)).toBeCloseTo(distanceKm(b, a), 9);
  });
});

describe("rankSeats", () => {
  it("orders seats by distance from the visitor", () => {
    const { within } = rankSeats(SEATS, { lon: 13.4, lat: 52.52 });
    expect(within.map((m) => m.seat.slug)).toEqual(["berlin", "prague"]);
  });

  it("drops seats beyond the radius but keeps the nearest as the honest fallback", () => {
    const { within, nearest } = rankSeats(SEATS, { lon: 139.692, lat: 35.689 });
    expect(within).toEqual([]);
    expect(nearest?.seat.slug).toBe("berlin");
    expect(nearest?.km).toBeGreaterThan(GROUND_RADIUS_KM);
  });

  it("caps the within list at the seat cap", () => {
    const { within } = rankSeats(SEATS, { lon: 14.0, lat: 51.0 });
    expect(within.length).toBe(GROUND_SEAT_CAP);
  });

  it("includes a seat exactly on the radius boundary (the circle is closed)", () => {
    const position = { lon: 13.383, lat: 52.517 };
    const boundary = distanceKm(position, { lon: PRAGUE.lon, lat: PRAGUE.lat });
    const { within } = rankSeats([PRAGUE], position, { radiusKm: boundary });
    expect(within.map((m) => m.seat.slug)).toEqual(["prague"]);
  });

  it("returns no nearest for an empty index instead of inventing one", () => {
    expect(rankSeats([], { lon: 0, lat: 0 }).nearest).toBeNull();
  });

  it("is deterministic on an exact distance tie (codepoint order)", () => {
    const a = seat("a-place", 10, 50);
    const b = seat("b-place", 10, 50);
    const { within } = rankSeats([b, a], { lon: 10, lat: 50 });
    expect(within.map((m) => m.seat.slug)).toEqual(["a-place", "b-place"]);
  });
});
