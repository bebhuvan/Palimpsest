import { describe, expect, test } from "bun:test";
import { strToU8, zipSync } from "fflate";
import { type CliopatriaRow, parseCliopatria } from "../src/sources";

const GEOMETRY = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ],
  ],
};

function feature(properties: Record<string, unknown>): Record<string, unknown> {
  return { type: "Feature", properties, geometry: GEOMETRY };
}

function zip(features: unknown[]): Uint8Array {
  const collection = { type: "FeatureCollection", features };
  // The macOS member comes first on purpose: without the __MACOSX guard the parser would
  // pick it up as the polity file and fail to parse its resource-fork bytes.
  return zipSync({
    "__MACOSX/._cliopatria_polities_only.geojson": strToU8("resource fork"),
    "cliopatria_polities_only.geojson": strToU8(JSON.stringify(collection)),
  });
}

const POLITY_A = feature({
  Type: "POLITY",
  Name: "Polity A",
  FromYear: -500,
  ToYear: 0,
  Wikidata: "Q42",
  Wikipedia: "https://en.wikipedia.org/wiki/Polity_A",
  Area: 123.5,
});

const RELATION = feature({
  Type: "RELATION",
  Name: "Succession",
  FromYear: -500,
  ToYear: 1,
  Area: 1,
});

const POLITY_B = {
  type: "Feature",
  properties: {
    Type: "POLITY",
    Name: "Polity B",
    FromYear: 1,
    ToYear: 500,
    Wikidata: "",
    Wikipedia: "",
    AreaKm2: 7,
  },
  geometry: {
    type: "MultiPolygon",
    coordinates: [
      [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    ],
  },
};

const realPath = "data/downloads/cliopatria-v0.2.0.zip";
const hasReal = await Bun.file(realPath).exists();

describe("parseCliopatria", () => {
  test("keeps POLITY features, drops RELATION and macOS members, and maps the BCE year", () => {
    const rows: CliopatriaRow[] = parseCliopatria(zip([POLITY_A, RELATION, POLITY_B]));

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      name: "Polity A",
      from: -500,
      to: -1,
      areaKm2: 123.5,
      wikidata: "Q42",
      wikipedia: "https://en.wikipedia.org/wiki/Polity_A",
    });
    expect(rows[0]?.geometry.type).toBe("Polygon");
    expect(rows[1]).toMatchObject({ name: "Polity B", from: 1, to: 500, areaKm2: 7 });
    expect(rows[1]?.geometry.type).toBe("MultiPolygon");
    expect(rows[1]?.wikidata).toBeUndefined();
    expect(rows[1]?.wikipedia).toBeUndefined();
  });

  test("throws when a FromYear of 0 signals the year numbering changed", () => {
    const bad = feature({ Type: "POLITY", Name: "Bad", FromYear: 0, ToYear: 100, Area: 1 });
    expect(() => parseCliopatria(zip([bad]))).toThrow(/FromYear 0/);
  });

  test("throws on a feature whose properties have no Type", () => {
    const untyped = feature({ Name: "Untyped", FromYear: 1, ToYear: 100, Area: 1 });
    expect(() => parseCliopatria(zip([untyped]))).toThrow(/Type/);
  });

  test("throws on a Wikidata value that is not a QID", () => {
    const bad = feature({
      Type: "POLITY",
      Name: "Bad",
      FromYear: 1,
      ToYear: 100,
      Area: 1,
      Wikidata: "https://www.wikidata.org/wiki/Q42",
    });
    expect(() => parseCliopatria(zip([bad]))).toThrow();
  });

  test("throws naming the polity when its geometry is not a polygon", () => {
    const line = {
      type: "Feature",
      properties: { Type: "POLITY", Name: "Bad geometry", FromYear: 1, ToYear: 100, Area: 1 },
      geometry: {
        type: "LineString",
        coordinates: [
          [0, 0],
          [1, 1],
        ],
      },
    };
    expect(() => parseCliopatria(zip([line]))).toThrow(/Bad geometry/);
  });

  test("throws when the zip has no polity GeoJSON member", () => {
    const archive = zipSync({ "other.geojson": strToU8("{}") });
    expect(() => parseCliopatria(archive)).toThrow(/cliopatria_polities_only/);
  });

  test.skipIf(!hasReal)("parses the pinned release into 13,380 polities", async () => {
    const bytes = new Uint8Array(await Bun.file(realPath).arrayBuffer());
    expect(parseCliopatria(bytes)).toHaveLength(13380);
  });
});
