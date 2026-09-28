import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseDossier, readDossiers } from "../src/lib/fixtures.server";

describe("dossier fixtures", () => {
  test("the 1543 preview says it is unaudited", () => {
    const dossier = readDossiers().find(
      (candidate) => candidate.unit.kind === "year" && candidate.unit.year === 1543,
    );
    expect(dossier?.disclosure.audit).toBeNull();
  });

  test("the en:1543 pin carries the digest of the fixture it names", () => {
    const dossier = readDossiers().find(
      (candidate) => candidate.unit.kind === "year" && candidate.unit.year === 1543,
    );
    const pin = dossier?.sources.find((source) => source.key === "en:1543");
    const bytes = readFileSync(
      new URL("../../../fixtures/wikipedia/year-1543-en.json", import.meta.url),
    );
    expect(pin?.sha256).toBe(createHash("sha256").update(bytes).digest("hex"));
    expect(pin?.revision).toBe("1374166627");
  });

  test("a schema failure names the file and the Zod path", () => {
    const raw = JSON.stringify({ unit: { kind: "year", year: 1543 } });
    expect(() => parseDossier("broken.json", raw)).toThrow(/broken\.json/);
    expect(() => parseDossier("broken.json", raw)).toThrow(/chapters/);
  });

  test("malformed JSON names the file", () => {
    expect(() => parseDossier("broken.json", "{")).toThrow(/broken\.json/);
  });
});
