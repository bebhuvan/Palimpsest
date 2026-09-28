import { describe, expect, test } from "bun:test";
import { partContains, prepareGeometry } from "../src/graph";
import type { CountryGeometry, Position } from "../src/sources";

function box(west: number, south: number, east: number, north: number): Position[] {
  return [
    [west, south],
    [east, south],
    [east, north],
    [west, north],
    [west, south],
  ];
}

function contains(geometry: CountryGeometry, lat: number, lon: number): boolean {
  return prepareGeometry(geometry).some((part) => partContains(part, lat, lon));
}

describe("prepareGeometry / partContains", () => {
  test("contains a point inside a polygon and rejects one outside", () => {
    const geometry: CountryGeometry = { type: "Polygon", coordinates: [box(0, 0, 10, 10)] };
    expect(contains(geometry, 5, 5)).toBe(true);
    expect(contains(geometry, 15, 5)).toBe(false);
  });

  test("rejects a point inside a hole", () => {
    const geometry: CountryGeometry = {
      type: "Polygon",
      coordinates: [box(0, 0, 20, 20), box(5, 5, 15, 15)],
    };
    expect(contains(geometry, 10, 10)).toBe(false);
    expect(contains(geometry, 2, 2)).toBe(true);
  });

  test("tests every part of a MultiPolygon", () => {
    const geometry: CountryGeometry = {
      type: "MultiPolygon",
      coordinates: [[box(0, 0, 5, 5)], [box(20, 0, 25, 5)]],
    };
    expect(contains(geometry, 2.5, 2.5)).toBe(true);
    expect(contains(geometry, 2.5, 22.5)).toBe(true);
    expect(contains(geometry, 2.5, 12.5)).toBe(false);
  });

  test("handles a polygon crossing the antimeridian", () => {
    const geometry: CountryGeometry = {
      type: "Polygon",
      coordinates: [
        [
          [170, 0],
          [-175, 0],
          [-175, 10],
          [170, 10],
          [170, 0],
        ],
      ],
    };
    expect(contains(geometry, 5, 178)).toBe(true);
    expect(contains(geometry, 5, -178)).toBe(true);
    expect(contains(geometry, 5, 160)).toBe(false);
  });

  test("handles a hole in a polygon crossing the antimeridian", () => {
    const geometry: CountryGeometry = {
      type: "Polygon",
      coordinates: [
        [
          [170, 0],
          [-175, 0],
          [-175, 10],
          [170, 10],
          [170, 0],
        ],
        [
          [178, 3],
          [-178, 3],
          [-178, 7],
          [178, 7],
          [178, 3],
        ],
      ],
    };
    expect(contains(geometry, 5, 0)).toBe(false);
    expect(contains(geometry, 5, 180)).toBe(false);
    expect(contains(geometry, 5, 175)).toBe(true);
  });
});
