// The closed-world gate is the truth half of I7: every name and number a cell
// states must exist in that cell's evidence. These tests pin both directions —
// prose drawn from its evidence passes, and each class of invention is named.
import { describe, expect, test } from "bun:test";
import { closedWorldReport, hedgeCensus } from "../src/index";

const EVIDENCE = [
  "In 1543 Suleiman the Magnificent led his fleet to Toulon for the winter.",
  "The town of Nice withstood a bombardment before falling on 22 August.",
  "Hjortensjön freezes each winter, as the legend of the lake claims.",
  "The Roman empire coined its last solidus under a Thracian emperor.",
].join("\n");

describe("closedWorldReport", () => {
  test("prose drawn from its evidence stays inside the closed world", () => {
    const out = "Suleiman wintered his fleet at Toulon in 1543; Nice fell on 22 August.";
    const report = closedWorldReport(out, EVIDENCE);
    expect(report.unsupportedNumbers).toEqual([]);
    expect(report.unsupportedNames).toEqual([]);
    expect(report.longerThanSource).toBe(false);
  });

  test("a number the evidence does not contain is named as unsupported", () => {
    const report = closedWorldReport("Suleiman brought 8,500 sailors to Toulon.", EVIDENCE);
    expect(report.unsupportedNumbers.length).toBeGreaterThan(0);
  });

  test("a capitalized name absent from the evidence is unsupported", () => {
    const report = closedWorldReport("Roxelana accompanied the fleet to Toulon.", EVIDENCE);
    expect(report.unsupportedNames).toContain("Roxelana");
  });

  test("a sentence-initial common word is grammar, not a name", () => {
    const report = closedWorldReport(
      "The fleet wintered at Toulon in 1543. But the town held out.",
      EVIDENCE,
    );
    expect(report.unsupportedNames).toEqual([]);
  });

  test("sentence-initial words from the corpus lexicon are exempt, not just function words", () => {
    // "despite"/"shows" sit in common-words.txt but not in the small function-word set.
    const report = closedWorldReport(
      "Despite the winter, the fleet stayed. Shows how the town supplied it.",
      EVIDENCE,
    );
    expect(report.unsupportedNames).toEqual([]);
  });

  test("diacritic-folded spellings of evidence names stay inside", () => {
    const report = closedWorldReport("Lake Hjortensjon freezes each winter.", EVIDENCE);
    expect(report.unsupportedNames).toEqual([]);
  });

  test("possessives and plurals of evidence words stay inside", () => {
    const report = closedWorldReport(
      "Suleiman's fleet and the fleets of Nice wintered apart.",
      EVIDENCE,
    );
    expect(report.unsupportedNames).toEqual([]);
  });

  test("a demonym built on an evidence stem stays inside", () => {
    const report = closedWorldReport("A Thracian emperor coined the last solidus.", EVIDENCE);
    expect(report.unsupportedNames).toEqual([]);
  });

  test("the reverse rename is rejected: Rome from Roman", () => {
    const report = closedWorldReport("Rome coined its last solidus.", EVIDENCE);
    expect(report.unsupportedNames).toContain("Rome");
  });

  test("output longer than its evidence is flagged", () => {
    const report = closedWorldReport(`${EVIDENCE} ${EVIDENCE}`, EVIDENCE);
    expect(report.longerThanSource).toBe(true);
  });
});

describe("hedge census", () => {
  test("counts hedge vocabulary in evidence and prose", () => {
    expect(
      hedgeCensus("as the legend of the lake claims, probably falsely"),
    ).toBeGreaterThanOrEqual(2);
    expect(hedgeCensus("The fleet wintered at Toulon.")).toBe(0);
  });
});
