import { describe, expect, test } from "bun:test";
import type { CountryGeometry, NaturalEarthCountry } from "../src/sources";
import { parseNaturalEarthCountries } from "../src/sources";

const realPath = "data/downloads/ne50.geojson";
const hasReal = await Bun.file(realPath).exists();

const RING: [number, number][] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0, 0],
];

function collectionBytes(features: unknown[]): Uint8Array {
  return new TextEncoder().encode(JSON.stringify({ type: "FeatureCollection", features }));
}

function feature(properties: unknown, geometry: unknown): unknown {
  return { type: "Feature", properties, geometry };
}

const PROPS = {
  ADM0_A3: "TST",
  NAME: "Testland",
  SUBREGION: "Western Asia",
  WIKIDATAID: "Q42",
};

describe("parseNaturalEarthCountries", () => {
  test("reads ADM0_A3, NAME and SUBREGION and keeps the geometry", () => {
    const bytes = collectionBytes([feature(PROPS, { type: "Polygon", coordinates: [RING] })]);

    const countries = parseNaturalEarthCountries(bytes);

    expect(countries).toHaveLength(1);
    expect(countries[0]).toEqual({
      adm0: "TST",
      name: "Testland",
      subregion: "Western Asia",
      wikidata: "Q42",
      geometry: { type: "Polygon", coordinates: [RING] },
    });
  });

  test("keeps every part of a MultiPolygon", () => {
    const geometry: CountryGeometry = {
      type: "MultiPolygon",
      coordinates: [
        [RING],
        [
          [
            [2, 0],
            [3, 0],
            [3, 1],
            [2, 1],
            [2, 0],
          ],
        ],
      ],
    };
    const countries = parseNaturalEarthCountries(collectionBytes([feature(PROPS, geometry)]));

    expect(countries[0]?.geometry).toEqual(geometry);
  });

  test("throws when a feature has no ADM0_A3", () => {
    const bytes = collectionBytes([
      feature(
        { NAME: "Testland", SUBREGION: "Western Asia" },
        { type: "Polygon", coordinates: [RING] },
      ),
    ]);
    expect(() => parseNaturalEarthCountries(bytes)).toThrow(/ADM0_A3/);
  });

  test("throws when a ring has fewer than four positions", () => {
    const shortRing = [
      [0, 0],
      [1, 0],
      [0, 0],
    ];
    const bytes = collectionBytes([feature(PROPS, { type: "Polygon", coordinates: [shortRing] })]);
    expect(() => parseNaturalEarthCountries(bytes)).toThrow();
  });

  test("throws when the top level is not a FeatureCollection", () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ type: "Feature", features: [] }));
    expect(() => parseNaturalEarthCountries(bytes)).toThrow();
  });

  test("throws when bytes are not JSON", () => {
    expect(() => parseNaturalEarthCountries(new TextEncoder().encode("not json"))).toThrow();
  });
});

describe("pinned Natural Earth file", () => {
  test.skipIf(!hasReal)("parses the pinned release into 242 countries", async () => {
    const bytes = new Uint8Array(await Bun.file(realPath).arrayBuffer());

    const countries: NaturalEarthCountry[] = parseNaturalEarthCountries(bytes);

    expect(countries).toHaveLength(242);
    const russia = countries.find((country) => country.adm0 === "RUS");
    expect(russia?.geometry.type).toBe("MultiPolygon");
    expect(russia?.wikidata).toBe("Q159");
    const iran = countries.find((country) => country.adm0 === "IRN");
    expect(iran?.name).toBe("Iran");
    expect(iran?.subregion).toBe("Southern Asia");
  });
});
