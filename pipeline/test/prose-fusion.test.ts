// Fusion audit core (I8): the mechanical scaffolding around the graded sample.
// Fusion itself is not mechanically detectable — the audit makes it measurable:
// sentence/evidence rows, a deterministic spread sample, the second-model grade
// prompt, and the tripwire arithmetic (>4 fused per 100 sampled halts the lane).
import { describe, expect, test } from "bun:test";
import {
  buildGradePrompt,
  FUSION_GRADES,
  fusionRowsFromCells,
  sampleSpread,
  splitSentences,
  tripwire,
} from "@palimpsest/llm";

describe("splitSentences", () => {
  test("splits on sentence ends before a capital", () => {
    const sentences = splitSentences(
      "Copernicus moved the Earth. Vesalius cut bodies! What a year?",
    );
    expect(sentences).toEqual([
      "Copernicus moved the Earth.",
      "Vesalius cut bodies!",
      "What a year?",
    ]);
  });

  test("fragments too short to grade are dropped when rows are built", () => {
    const rows = fusionRowsFromCells([
      {
        cellId: "x",
        text: "No. This sentence is long enough to grade on its own merits.",
        evidence: "E",
      },
    ]);
    expect(rows.map((r) => r.sentence)).toEqual([
      "This sentence is long enough to grade on its own merits.",
    ]);
  });
});

describe("sampleSpread", () => {
  test("takes a deterministic spread across the batch, not the first N", () => {
    const rows = Array.from({ length: 100 }, (_, i) => `row-${i}`);
    const sample = sampleSpread(rows, 10);
    expect(sample.length).toBe(10);
    expect(sample[0]).toBe("row-0");
    expect(sample).toContain("row-50");
    expect(sample).toContain("row-90");
    expect(sample).not.toEqual(rows.slice(0, 10));
    // deterministic
    expect(sampleSpread(rows, 10)).toEqual(sample);
  });

  test("a sample larger than the batch takes everything", () => {
    expect(sampleSpread(["a", "b"], 5)).toEqual(["a", "b"]);
  });
});

describe("tripwire (I8: >4 fused per 100 sampled sentences halts the lane)", () => {
  test("under the threshold passes", () => {
    expect(tripwire(1, 30)).toMatchObject({ halt: false });
    expect(tripwire(1, 25)).toMatchObject({ halt: false }); // exactly 4.0 per 100
  });

  test("over the threshold halts", () => {
    expect(tripwire(2, 30)).toMatchObject({ halt: true });
    expect(tripwire(5, 100).fusedPer100).toBe(5);
  });
});

describe("fusionRowsFromCells + grade prompt", () => {
  test("rows pair each sentence with the cell's evidence", () => {
    const rows = fusionRowsFromCells([
      {
        cellId: "lede",
        text: "Copernicus moved the Earth out of the centre. The finished book appeared in 1543.",
        evidence: "EVIDENCE BYTES",
      },
    ]);
    expect(rows.length).toBe(2);
    expect(rows[0]?.cellId).toBe("lede");
    expect(rows[0]?.evidence).toBe("EVIDENCE BYTES");
    expect(rows[0]?.sentence).toContain("Copernicus");
  });

  test("the grade prompt demands a strict closed-set verdict", () => {
    expect([...FUSION_GRADES].sort()).toEqual([
      "fused",
      "hedge_dropped",
      "supported",
      "unsupported",
    ]);
    const prompt = buildGradePrompt("Some sentence.", "Some evidence.");
    for (const grade of FUSION_GRADES) expect(prompt).toContain(grade);
    expect(prompt).toContain("fused");
  });
});
