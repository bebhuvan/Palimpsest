import { describe, expect, test } from "bun:test";
import { strToU8, zipSync } from "fflate";
import { type GlottologLanguage, parseGlottolog } from "../src/sources";

const HEADER = [
  "ID",
  "Name",
  "Macroarea",
  "Latitude",
  "Longitude",
  "Glottocode",
  "ISO639P3code",
  "Family_ID",
  "Level",
  "Is_Isolate",
  "First_Year_Of_Documentation",
  "Last_Year_Of_Documentation",
];

function zipWithHeader(header: string[], rows: string[][]): Uint8Array {
  const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
  return zipSync({ "glottolog/cldf/languages.csv": strToU8(csv) });
}

function zipWith(rows: string[][]): Uint8Array {
  return zipWithHeader(HEADER, rows);
}

const FAMILY = [
  "indo1319",
  "Indo-European",
  "",
  "",
  "",
  "indo1319",
  "",
  "",
  "family",
  "false",
  "",
  "",
];

const SPANISH = [
  "stan1288",
  "Spanish",
  "Eurasia",
  "43.5",
  "-8.4",
  "stan1288",
  "spa",
  "indo1319",
  "language",
  "false",
  "1200",
  "2000",
];

const TEST_LANGUAGE = [
  "lang2",
  '"Test, language"',
  "",
  "",
  "",
  "lang2",
  "",
  "",
  "language",
  "false",
  "-4000",
  "",
];

const realPath = "data/downloads/glottolog-cldf-v5.3.zip";
const hasReal = await Bun.file(realPath).exists();

describe("parseGlottolog", () => {
  test("keeps languages, drops families, and leaves empty cells undefined", () => {
    const languages: GlottologLanguage[] = parseGlottolog(
      zipWith([FAMILY, SPANISH, TEST_LANGUAGE]),
    );

    expect(languages).toHaveLength(2);
    expect(languages[0]).toMatchObject({
      glottocode: "stan1288",
      name: "Spanish",
      macroarea: "Eurasia",
      lat: 43.5,
      lon: -8.4,
      iso: "spa",
      familyId: "indo1319",
      firstDocumented: 1200,
      lastDocumented: 2000,
      isolate: false,
    });
    expect(languages[1]).toMatchObject({ glottocode: "lang2", name: "Test, language" });
    expect(languages[1]?.lat).toBeUndefined();
    expect(languages[1]?.lon).toBeUndefined();
    expect(languages[1]?.iso).toBeUndefined();
    expect(languages[1]?.firstDocumented).toBeUndefined();
  });

  test("drops a documentation year outside the history span rather than clamping it", () => {
    const languages = parseGlottolog(zipWith([TEST_LANGUAGE]));
    expect(languages[0]?.firstDocumented).toBeUndefined();
  });

  test("throws on a non-numeric latitude", () => {
    const broken = [...SPANISH];
    broken[3] = "north";
    expect(() => parseGlottolog(zipWith([broken]))).toThrow(/latitude/);
  });

  test("throws when a language row has no name", () => {
    const nameless = [...SPANISH];
    nameless[1] = "";
    expect(() => parseGlottolog(zipWith([nameless]))).toThrow(/name/);
  });

  test("throws when the Glottocode column is missing instead of falling back to ID", () => {
    const withoutGlottocode = HEADER.filter((column) => column !== "Glottocode");
    expect(() => parseGlottolog(zipWithHeader(withoutGlottocode, [SPANISH]))).toThrow(/Glottocode/);
  });

  test("throws naming a missing required column", () => {
    const withoutName = HEADER.filter((column) => column !== "Name");
    expect(() => parseGlottolog(zipWithHeader(withoutName, [SPANISH]))).toThrow(/Name/);
  });

  test("compares the Level column case-insensitively", () => {
    const upperLevel = [...SPANISH];
    upperLevel[HEADER.indexOf("Level")] = "Language";
    const languages = parseGlottolog(zipWith([upperLevel]));

    expect(languages).toHaveLength(1);
    expect(languages[0]?.glottocode).toBe("stan1288");
  });

  test("throws when the zip has no CLDF languages table", () => {
    const archive = zipSync({ "glottolog/other.csv": strToU8("ID,Name") });
    expect(() => parseGlottolog(archive)).toThrow(/languages\.csv/);
  });

  test.skipIf(!hasReal)("parses the pinned release into 8,618 languages", async () => {
    const bytes = new Uint8Array(await Bun.file(realPath).arrayBuffer());
    expect(parseGlottolog(bytes)).toHaveLength(8618);
  });
});
