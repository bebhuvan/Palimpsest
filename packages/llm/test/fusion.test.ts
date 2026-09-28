// The fusion rubric (I8): a second model grades each sentence, and the
// tripwire turns those grades into the batch's halt decision. The rubric text
// is pinned here because it is the calibrated instrument — a rewording changes
// the measured rate. The LIVE smoke is the only test that touches a provider.
import { describe, expect, test } from "bun:test";
import {
  buildGradePrompt,
  createChatClient,
  FUSION_GRADES,
  FusionGradeSchema,
  tripwire,
} from "../src/index";

describe("buildGradePrompt", () => {
  test("names all four grades", () => {
    const prompt = buildGradePrompt("A sentence.", "the evidence");
    for (const grade of FUSION_GRADES) expect(prompt).toContain(grade);
  });

  test("carries the strict tie-breaker sentence", () => {
    const prompt = buildGradePrompt("A sentence.", "the evidence");
    expect(prompt).toContain("Be strict; when unsure between supported and fused, answer fused.");
  });

  test("defines fused as an asserted relation, not facts listed together or paraphrased", () => {
    const prompt = buildGradePrompt("A sentence.", "the evidence");
    expect(prompt).toContain("asserts a relation between facts");
    expect(prompt).toContain('listed in one sentence with commas or "and", are supported');
    expect(prompt).toContain("close paraphrase that keeps the meaning");
  });

  test("pairs the sentence with its evidence", () => {
    const prompt = buildGradePrompt("Copernicus died in 1543.", "May 24, 1543, Frombork.");
    expect(prompt).toContain("Copernicus died in 1543.");
    expect(prompt).toContain("May 24, 1543, Frombork.");
  });

  test("gives the paragraph as context only, and omits it when it is the sentence itself", () => {
    const paragraph = "Copernicus finished the book. He died in 1543.";
    const prompt = buildGradePrompt("He died in 1543.", "May 24, 1543, Frombork.", paragraph);
    expect(prompt).toContain(
      `context only, to resolve pronouns and references; not evidence):\n${paragraph}`,
    );
    expect(prompt.indexOf(paragraph)).toBeLessThan(prompt.indexOf("EVIDENCE:"));
    const alone = buildGradePrompt("He died in 1543.", "May 24, 1543.", "He died in 1543.");
    expect(alone).not.toContain("PARAGRAPH");
  });
});

describe("tripwire", () => {
  test("halts above 4 fused per 100", () => {
    expect(tripwire(5, 100)).toEqual({ fusedPer100: 5, halt: true });
  });

  test("does not halt at exactly 4 per 100", () => {
    expect(tripwire(4, 100)).toEqual({ fusedPer100: 4, halt: false });
  });

  test("an empty batch is not a halt", () => {
    expect(tripwire(0, 0)).toEqual({ fusedPer100: 0, halt: false });
  });
});

describe("FusionGradeSchema", () => {
  test("accepts every grade with a reason and rejects anything else", () => {
    for (const grade of FUSION_GRADES) {
      expect(FusionGradeSchema.parse({ grade, reason: "why" }).grade).toBe(grade);
    }
    expect(FusionGradeSchema.safeParse({ grade: "maybe", reason: "why" }).success).toBe(false);
  });
});

describe.skipIf(!process.env.LIVE)("live fusion grade", () => {
  test("the 2026-09-28 trial sentence is not supported against its year-article line", async () => {
    const trial =
      "Copernicus died at Frombork on May 24, aged 70, shortly before the book appeared.";
    const evidence =
      "According to legend, Copernicus, who had a stroke in December, is presented a copy of the book on his deathbed shortly before dying on May 24 in Frombork at the age of 70.";
    const grader = createChatClient({
      model: "opencode-go/deepseek-v4-pro",
      session: "r3-6-audit-smoke",
      env: process.env,
      fetch: globalThis.fetch,
    });

    const outcome = await grader.chatJson({
      system: "You audit machine-written history sentences. Return only the JSON object requested.",
      user: buildGradePrompt(trial, evidence),
      maxTokens: 8_000,
      reasoningEffort: "low",
      schema: FusionGradeSchema,
    });

    expect(outcome.value.grade).not.toBe("supported");
  }, 300_000);
});
