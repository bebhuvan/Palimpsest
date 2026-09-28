import { describe, expect, test } from "bun:test";
import { type ChandlerCity, parseChandler } from "../src/sources";

async function fixture(name: string): Promise<Uint8Array> {
  const url = new URL(`../../fixtures/datasets/${name}`, import.meta.url);
  return new Uint8Array(await Bun.file(url).arrayBuffer());
}

const realPath = "data/downloads/chandlerV2.csv";
const hasReal = await Bun.file(realPath).exists();

describe("parseChandler", () => {
  test("decodes the Windows-1252 file and splits alternate names on commas", async () => {
    const cities: ChandlerCity[] = parseChandler(await fixture("chandler-sample.csv"));
    const coruna = cities.find((city) => city.city === "A Coruna");

    expect(coruna).toBeDefined();
    expect(coruna?.otherNames).toEqual(["La Coruña", "A Coruña"]);
    expect(coruna?.country).toBe("Spain");
    expect(coruna?.lat).toBeCloseTo(43.3623);
    expect(coruna?.certainty).toBe(1);
  });

  test("returns each populated year in ascending order and skips empty cells", async () => {
    const cities = parseChandler(await fixture("chandler-sample.csv"));
    const aachen = cities.find((city) => city.city === "Aachen");

    expect(aachen?.populations).toEqual([
      { year: 1000, population: 15000 },
      { year: 1300, population: 21000 },
    ]);
  });

  test("maps a BC column to a negative historical year", async () => {
    const cities = parseChandler(await fixture("chandler-sample.csv"));
    const testopolis = cities.find((city) => city.city === "Testopolis");

    expect(testopolis?.populations).toEqual([{ year: -500, population: 5000 }]);
  });

  test("throws on an unterminated quote at end of file", () => {
    const csv =
      'City,OtherName,Country,Latitude,Longitude,Certainty,AD_1000\n"Broken,Nowhere,Nowhere,1,2,1,100';
    expect(() => parseChandler(new TextEncoder().encode(csv))).toThrow(/quote/);
  });

  test("sorts populations by year even when the header's year columns are out of order", () => {
    const csv = [
      "City,OtherName,Country,Latitude,Longitude,Certainty,AD_1300,AD_1000",
      "Teston,Testopolis,Nowhere,1,2,1,21000,15000",
    ].join("\n");
    const cities = parseChandler(new TextEncoder().encode(csv));

    expect(cities[0]?.populations).toEqual([
      { year: 1000, population: 15000 },
      { year: 1300, population: 21000 },
    ]);
  });

  test("throws naming a missing required column", () => {
    const csv = [
      "OtherName,Country,Latitude,Longitude,Certainty,AD_1000",
      "Testopolis,Nowhere,1,2,1,15000",
    ].join("\n");
    expect(() => parseChandler(new TextEncoder().encode(csv))).toThrow(/City/);
  });

  test("keeps a city that has no populations", async () => {
    const cities = parseChandler(await fixture("chandler-sample.csv"));
    const empty = cities.find((city) => city.city === "Emptyville");

    expect(empty).toBeDefined();
    expect(empty?.populations).toEqual([]);
    expect(empty?.certainty).toBe(2);
  });

  test.skipIf(!hasReal)("parses the pinned release into at least 1,500 cities", async () => {
    const bytes = new Uint8Array(await Bun.file(realPath).arrayBuffer());
    expect(parseChandler(bytes).length).toBeGreaterThanOrEqual(1500);
  });
});
