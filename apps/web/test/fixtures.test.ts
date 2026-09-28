import { describe, expect, test } from "bun:test";
import type { Dossier, Paragraph } from "@palimpsest/contracts";
import { parseDossier, readDossiers } from "../src/lib/fixtures.server";

function allParagraphs(dossier: Dossier): Paragraph[] {
  return [
    ...dossier.inView,
    ...dossier.flowedIn.map((entry) => entry.text),
    ...dossier.chapters.flatMap((chapter) => [
      ...chapter.paragraphs,
      ...chapter.figures.map((figure) => figure.caption),
      ...(chapter.timeline ?? []).map((entry) => entry.text),
    ]),
    ...dossier.born.map((figure) => figure.caption),
    ...dossier.died.map((figure) => figure.caption),
    ...dossier.echoes.map((echo) => echo.note),
    ...dossier.curiosities,
  ];
}

describe("dossier fixtures", () => {
  test("the sample is contract-valid and hand-curated", () => {
    const dossier = readDossiers().find(
      (candidate) => candidate.unit.kind === "year" && candidate.unit.year === 1543,
    );
    expect(dossier).toBeDefined();
    if (!dossier) return;
    expect(allParagraphs(dossier).every((paragraph) => paragraph.origin === "curated")).toBe(true);
    expect(dossier.disclosure.writer).toBe(
      "fixture: hand-assembled from the 2026-09-28 writer trial",
    );
    expect(dossier.disclosure.auditor).toBe("none (fixture)");
    expect(dossier.disclosure.licences.length).toBeGreaterThan(0);
  });

  test("the wikipedia pin names en:1543 at revision 1374166627 with the fixture's digest", () => {
    const dossier = readDossiers().find(
      (candidate) => candidate.unit.kind === "year" && candidate.unit.year === 1543,
    );
    expect(dossier).toBeDefined();
    if (!dossier) return;
    const pin = dossier.sources.find((source) => source.source === "wikipedia");
    expect(pin).toEqual({
      source: "wikipedia",
      key: "en:1543",
      revision: "1374166627",
      retrieved: "2026-09-28",
      sha256: "fb42c14d9d5cb4447889624cd92f128cf11d3f1ce8e000634f1c8c37b4671395",
      licence: "CC-BY-SA-4.0",
    });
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
