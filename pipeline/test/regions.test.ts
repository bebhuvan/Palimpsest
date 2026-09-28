import { describe, expect, test } from "bun:test";
import type { Region } from "@palimpsest/contracts";
import { createRegionLocator, SUBREGION_REGION } from "../src/graph";
import type { CountryGeometry, NaturalEarthCountry, Position } from "../src/sources";
import { parseNaturalEarthCountries } from "../src/sources";

const realPath = "data/downloads/ne50.geojson";
const hasReal = await Bun.file(realPath).exists();
const realCountries = hasReal
  ? parseNaturalEarthCountries(new Uint8Array(await Bun.file(realPath).arrayBuffer()))
  : [];
const realLocator = createRegionLocator(realCountries);

function box(west: number, south: number, east: number, north: number): Position[] {
  return [
    [west, south],
    [east, south],
    [east, north],
    [west, north],
    [west, south],
  ];
}

function polygon(...rings: Position[][]): CountryGeometry {
  return { type: "Polygon", coordinates: rings };
}

function country(adm0: string, subregion: string, geometry: CountryGeometry): NaturalEarthCountry {
  return { adm0, name: adm0, subregion, geometry };
}

describe("createRegionLocator", () => {
  test("maps a point inside a country by its subregion", () => {
    const locator = createRegionLocator([
      country("TST", "Western Asia", polygon(box(0, 0, 10, 10))),
    ]);
    expect(locator.regionOf(5, 5)).toBe("west-asia-north-africa");
  });

  test("respects a hole: a point in the hole is not inside the country", () => {
    const locator = createRegionLocator([
      country("TST", "Western Asia", polygon(box(0, 0, 20, 20), box(5, 5, 15, 15))),
    ]);
    // The hole centre is ~556 km from its rim, beyond the 300 km coastal fallback.
    expect(locator.regionOf(10, 10)).toBeUndefined();
    expect(locator.regionOf(2, 2)).toBe("west-asia-north-africa");
  });

  test("tests every part of a MultiPolygon", () => {
    const geometry: CountryGeometry = {
      type: "MultiPolygon",
      coordinates: [[box(0, 0, 5, 5)], [box(20, 0, 25, 5)]],
    };
    const locator = createRegionLocator([country("TST", "Melanesia", geometry)]);
    expect(locator.regionOf(2.5, 2.5)).toBe("southeast-asia-oceania");
    expect(locator.regionOf(2.5, 22.5)).toBe("southeast-asia-oceania");
    expect(locator.regionOf(2.5, 12.5)).toBeUndefined();
  });

  test("handles a polygon crossing the antimeridian", () => {
    const locator = createRegionLocator([
      country(
        "TST",
        "Melanesia",
        polygon([
          [170, 0],
          [-175, 0],
          [-175, 10],
          [170, 10],
          [170, 0],
        ]),
      ),
    ]);
    expect(locator.regionOf(5, 178)).toBe("southeast-asia-oceania");
    expect(locator.regionOf(5, -178)).toBe("southeast-asia-oceania");
    expect(locator.regionOf(5, 160)).toBeUndefined();
  });

  test("falls back to the nearest coast within 300 km, and not beyond", () => {
    const locator = createRegionLocator([
      country("TST", "Western Asia", polygon(box(0, 0, 10, 10))),
    ]);
    // 2.5° north of the 10°N edge, about 278 km.
    expect(locator.regionOf(12.5, 5)).toBe("west-asia-north-africa");
    // 3.2° north, about 356 km, past the fallback limit.
    expect(locator.regionOf(13.2, 5)).toBeUndefined();
  });

  test("measures a query at the pole of an edge's great circle as 90° away, not zero", () => {
    // The box's southern edge lies on the equator, whose pole is the North Pole.
    const locator = createRegionLocator([
      country("TST", "Western Asia", polygon(box(0, -5, 10, 0))),
    ]);
    expect(locator.regionOf(90, 0)).toBeUndefined();
  });

  test("takes the nearest coast, not the first one within range", () => {
    const locator = createRegionLocator([
      country("FAR", "Western Asia", polygon(box(0, 0, 10, 10))),
      country("NEAR", "Eastern Asia", polygon(box(0, 14, 10, 20))),
    ]);
    // 2.8° from FAR's northern edge, 1.2° from NEAR's southern edge: both within 300 km.
    expect(locator.regionOf(12.8, 5)).toBe("east-asia");
  });

  test("overrides the UN subregion with the historian's mapping", () => {
    const locator = createRegionLocator([
      country("IRN", "Southern Asia", polygon(box(0, 0, 5, 5))),
      country("AFG", "Southern Asia", polygon(box(10, 0, 15, 5))),
      country("MNG", "Eastern Asia", polygon(box(20, 0, 25, 5))),
      country("SDN", "Northern Africa", polygon(box(30, 0, 35, 5))),
      country("MDV", "Southern Asia", polygon(box(40, 0, 45, 5))),
      country("IND", "Southern Asia", polygon(box(50, 0, 55, 5))),
    ]);
    expect(locator.regionOf(2.5, 2.5)).toBe("west-asia-north-africa");
    expect(locator.regionOf(2.5, 12.5)).toBe("central-asia-steppe");
    expect(locator.regionOf(2.5, 22.5)).toBe("central-asia-steppe");
    expect(locator.regionOf(2.5, 32.5)).toBe("sub-saharan-africa");
    expect(locator.regionOf(2.5, 42.5)).toBe("south-asia");
    expect(locator.regionOf(2.5, 52.5)).toBe("south-asia");
  });

  test("splits Russia at 60°E, including across the antimeridian", () => {
    const geometry: CountryGeometry = {
      type: "MultiPolygon",
      coordinates: [
        [box(20, 50, 100, 60)],
        [
          [
            [170, 60],
            [-175, 60],
            [-175, 68],
            [170, 68],
            [170, 60],
          ],
        ],
      ],
    };
    const locator = createRegionLocator([country("RUS", "Eastern Europe", geometry)]);
    expect(locator.regionOf(55, 37)).toBe("europe");
    expect(locator.regionOf(55, 82)).toBe("central-asia-steppe");
    expect(locator.regionOf(64, 175)).toBe("central-asia-steppe");
    expect(locator.regionOf(64, -175)).toBe("central-asia-steppe");
  });

  test("files Hawaii with Polynesia and the rest of the USA with the Americas", () => {
    const geometry: CountryGeometry = {
      type: "MultiPolygon",
      coordinates: [[box(-125, 30, -70, 48)], [box(-160, 18, -154, 23)], [box(-170, 52, -140, 70)]],
    };
    const locator = createRegionLocator([country("USA", "Northern America", geometry)]);
    expect(locator.regionOf(40, -100)).toBe("americas");
    expect(locator.regionOf(21, -157)).toBe("southeast-asia-oceania");
    expect(locator.regionOf(60, -150)).toBe("americas");
  });

  test("throws loudly for an unmapped subregion", () => {
    const locator = createRegionLocator([country("TST", "Atlantis", polygon(box(0, 0, 5, 5)))]);
    expect(() => locator.regionOf(2.5, 2.5)).toThrow(/Atlantis/);
  });
});

describe("regionOf against the pinned Natural Earth file", () => {
  test.skipIf(!hasReal)("maps every subregion in the file, or knows it is regionless", () => {
    const subregions = new Set(realCountries.map((country) => country.subregion));
    const regionless = new Set(["Antarctica", "Seven seas (open ocean)"]);
    for (const subregion of subregions) {
      expect(Object.hasOwn(SUBREGION_REGION, subregion)).toBe(true);
      if (!regionless.has(subregion)) expect(SUBREGION_REGION[subregion]).toBeDefined();
    }
  });

  const cases: readonly [string, number, number, Region | undefined][] = [
    ["Timbuktu", 16.77, -3.0, "sub-saharan-africa"],
    ["Istanbul", 41.01, 28.98, "west-asia-north-africa"],
    ["Tehran", 35.69, 51.39, "west-asia-north-africa"],
    ["Kabul", 34.53, 69.17, "central-asia-steppe"],
    ["Ulaanbaatar", 47.92, 106.92, "central-asia-steppe"],
    ["Novosibirsk", 55.03, 82.92, "central-asia-steppe"],
    ["Moscow", 55.76, 37.62, "europe"],
    ["Delhi", 28.61, 77.21, "south-asia"],
    ["Kyoto", 35.01, 135.77, "east-asia"],
    ["Jakarta", -6.21, 106.85, "southeast-asia-oceania"],
    ["Sydney", -33.87, 151.21, "southeast-asia-oceania"],
    ["Cusco", -13.53, -71.97, "americas"],
    ["Cairo", 30.04, 31.24, "west-asia-north-africa"],
    ["Merowe", 16.94, 33.75, "sub-saharan-africa"],
    ["Nairobi", -1.29, 36.82, "sub-saharan-africa"],
    ["Salamis strait", 37.95, 23.56, "europe"],
    ["mid-Pacific", 0, -140, undefined],
    ["Antarctica", -80, 0, undefined],
    ["Honolulu", 21.31, -157.86, "southeast-asia-oceania"],
    ["Anchorage", 61.22, -149.9, "americas"],
    ["Arabian Sea at the pole of a meridian edge", 0, 51, undefined],
  ];

  for (const [name, lat, lon, expected] of cases) {
    test.skipIf(!hasReal)(`${name} → ${expected ?? "unregioned"}`, () => {
      expect(realLocator.regionOf(lat, lon)).toBe(expected);
    });
  }
});
