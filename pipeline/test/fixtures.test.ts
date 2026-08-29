// Fixture harness gate (I11): golden chronicles and prose cells load; the
// differential runner catches any deviation from committed baselines.
import { describe, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { diffJson, formatDiffs, loadGoldenChronicles, loadProseCells } from "../src/fixtures";

const GOLDEN = fileURLToPath(new URL("../../fixtures/golden", import.meta.url));
const DREAM = fileURLToPath(new URL("../../fixtures/dream", import.meta.url));

describe("loadGoldenChronicles", () => {
  it("loads the three golden chronicles with revision pins", async () => {
    const chronicles = await loadGoldenChronicles(`${GOLDEN}/chronicles`);
    expect(chronicles.map((c) => c.year).sort((a, b) => a - b)).toEqual([-600, 1066, 1543]);
    for (const c of chronicles) {
      expect(c.chronicleId).toMatch(/^chronicle:-?\d+:en$/);
      expect(c.revisionId).toBeGreaterThan(0);
      expect(c.contentChecksum).toMatch(/^[0-9a-f]{64}$/);
      expect(c.entries.length).toBeGreaterThan(20);
      for (const e of c.entries.slice(0, 10)) {
        expect(e.entryId).toBeTruthy();
        expect(["birth", "death", "event", "incumbent"]).toContain(e.kind);
        expect(e.text.length).toBeGreaterThan(0);
        expect(typeof e.sitelinkCount).toBe("number");
        expect(e.datePrecision).toBeTruthy();
      }
    }
  });

  it("entries carry entity links and lens tags through the loader", async () => {
    const chronicles = await loadGoldenChronicles(`${GOLDEN}/chronicles`);
    const withQids = chronicles
      .flatMap((c) => c.entries)
      .filter((e) => e.subjectWikidataId !== null);
    expect(withQids.length).toBeGreaterThan(50);
    expect(withQids.some((e) => e.linkedTitles.length > 0)).toBe(true);
    expect(chronicles.flatMap((c) => c.entries).some((e) => e.lens !== "")).toBe(true);
  });

  it("declared revision pins are internally consistent (loader throws otherwise)", async () => {
    const chronicles = await loadGoldenChronicles(`${GOLDEN}/chronicles`);
    expect(chronicles).toHaveLength(3);
    for (const c of chronicles) {
      expect(c.revisionTimestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
  });

  it("rejects a chronicle whose revision pins disagree", async () => {
    const scratch = await mkdtemp(join(tmpdir(), "palimpsest-tamper-"));
    const real = await Bun.file(`${GOLDEN}/chronicles/1066.json`).text();
    const tampered = JSON.parse(real);
    tampered.revision_id = 1;
    await Bun.write(`${scratch}/1066.json`, JSON.stringify(tampered));
    try {
      await expect(loadGoldenChronicles(scratch)).rejects.toThrow(/revision_id/);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });
});

describe("loadProseCells", () => {
  it("loads exactly the 8 reference prose-cell files", async () => {
    const files = await loadProseCells(`${GOLDEN}/prose-cells`);
    expect(files).toHaveLength(8);
    for (const record of files) {
      expect(record.subjectEntityId).toBeTruthy();
      expect(record.cells.length).toBeGreaterThan(0);
      for (const cell of record.cells) {
        expect(cell.evidenceChecksum).toMatch(/^[0-9a-f]{64}$/);
        expect(cell.paragraphs.length).toBeGreaterThan(0);
        expect(cell.overview.length).toBeGreaterThan(0);
        expect(cell.model).toBeTruthy();
        expect(typeof cell.checks).toBe("object");
      }
    }
  });
});

describe("diffJson (differential runner)", () => {
  it("reports green for identical values", () => {
    const value = { a: 1, b: { c: [1, 2, 3] } };
    expect(diffJson(value, value)).toEqual([]);
  });

  it("localizes a changed leaf by path", () => {
    const diffs = diffJson(
      { lede: { text: "changed" }, year: 1543 },
      { lede: { text: "original" }, year: 1543 },
    );
    expect(diffs).toEqual([
      { kind: "changed", path: "$.lede.text", actual: "changed", expected: "original" },
    ]);
  });

  it("reports added and removed keys", () => {
    const diffs = diffJson({ a: 1, c: 3 }, { a: 1, b: 2 });
    expect(diffs).toContainEqual({ kind: "added", path: "$.c", actual: 3 });
    expect(diffs).toContainEqual({ kind: "removed", path: "$.b", expected: 2 });
  });

  it("catches array length and element drift", () => {
    const diffs = diffJson(
      { entries: [{ id: "x" }, { id: "z" }] },
      { entries: [{ id: "x" }, { id: "y" }] },
    );
    expect(diffs).toEqual([
      { kind: "changed", path: "$.entries[1].id", actual: "z", expected: "y" },
    ]);
  });

  it("formatDiffs renders a reviewable report", () => {
    const report = formatDiffs([{ kind: "changed", path: "$.year", actual: 1, expected: 2 }]);
    expect(report).toContain("$.year");
    expect(report).toContain("expected 2");
    expect(report).toContain("actual 1");
  });
});

describe("dream fixtures as differential baselines", () => {
  it("diffing the year-1543 dream page against itself is green", async () => {
    const baseline = await Bun.file(`${DREAM}/year-1543.json`).json();
    expect(diffJson(baseline, baseline)).toEqual([]);
  });

  it("a one-word mutation of the lede is caught", async () => {
    const baseline = await Bun.file(`${DREAM}/year-1543.json`).json();
    const mutated = structuredClone(baseline);
    mutated.lede.text = mutated.lede.text.replace(/\bthe\b/, "teh");
    const diffs = diffJson(mutated, baseline);
    expect(diffs).toHaveLength(1);
    expect(diffs[0]?.path).toBe("$.lede.text");
  });
});
