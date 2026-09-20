// Fusion audit assembly tests (I8): the audit consumes a lane run output,
// pairs every gradeable sentence with the exact evidence its cell was written
// from, re-verifies the evidence binding fail-closed, grades a deterministic
// sample through the provider, and reports the tripwire verdict.
import { describe, expect, test } from "bun:test";
import { bindEvidence, type ChatRequest, type FusionVerdict } from "@palimpsest/llm";
import {
  auditBlurbRun,
  auditLaneRun,
  auditPlaceLedeRun,
  flaggedDoorIds,
  type LaneRunFile,
} from "../src/prose/audit";
import type { BlurbRun } from "../src/prose/blurb";
import type { PlaceSentenceRun } from "../src/prose/place";

const EVIDENCE_TEXT = "EVIDENCE BYTES OF THE YEAR";

const RUN: LaneRunFile = {
  year: 1543,
  pack: {
    lede: {
      text: "Two publications moved the ground in 1543. Copernicus put the Earth in motion around the Sun, and the heavens were redrawn in print while war continued at sea.",
      subjects: [{ door: "nicolaus-copernicus", name: "Nicolaus Copernicus" }],
    },
    throughlines: [
      {
        id: "printing-the-heavens",
        lens: "knowledge-ideas",
        title: "Printing the heavens",
        text: "Copernicus published De revolutionibus in Nuremberg in 1543. The book moved the Earth out of the centre of the printed heavens.",
        cites: [{ door: "nicolaus-copernicus", name: "Nicolaus Copernicus" }],
      },
    ],
    register: [
      {
        door: "ottoman-fleet-at-toulon",
        title: "Ottoman fleet at Toulon",
        lens: "power-conflict",
        text: "The Ottoman fleet wintered at Toulon in 1543.",
        whyHere: "The wintering shows the war reaching the west.",
      },
    ],
  },
  provenance: {
    model: "glm-5.3-flash",
    promptVersion: "year-prose-v1",
    promptSha256: "a".repeat(64),
    evidenceChecksumSha256: "b".repeat(64),
    providerResponseId: "resp-1",
    generatedAt: "2026-08-29T00:00:00Z",
    attemptsUsed: 1,
  },
  usage: { promptTokens: 1200, completionTokens: 900 },
  attemptsUsed: 1,
  evidence: { text: EVIDENCE_TEXT, checksum: bindEvidence(EVIDENCE_TEXT) },
};

function scriptedGrader(verdicts: FusionVerdict[]) {
  let call = 0;
  return (request: ChatRequest) => {
    void request;
    const verdict = verdicts[Math.min(call, verdicts.length - 1)];
    call++;
    return Promise.resolve(
      new Response(
        JSON.stringify({
          id: `grade-${call}`,
          choices: [{ message: { role: "assistant", content: JSON.stringify(verdict) } }],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
        }),
        { status: 200 },
      ),
    );
  };
}

describe("auditLaneRun", () => {
  test("grades a sample spread and reports the tripwire", async () => {
    const long = {
      ...RUN,
      pack: {
        ...RUN.pack,
        register: Array.from({ length: 20 }, (_, i) => ({
          door: `line-${i}`,
          title: `Line ${i}`,
          lens: "power-conflict" as const,
          text: `Sentence number ${i} carries a full claim with enough words to grade. A second sentence adds a further claim worth grading too.`,
          whyHere: "It belongs on the page this year.",
        })),
      },
    };
    const { dispatcher } = {
      dispatcher: scriptedGrader([{ grade: "supported", reason: "in evidence" }]),
    };
    const report = await auditLaneRun(long, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher,
      sample: 10,
    });
    expect(report.sampled).toBe(10);
    expect(report.counts.supported).toBe(10);
    expect(report.halt).toBe(false);
  });

  test("fused grades past the tripwire halt the lane", async () => {
    const long = {
      ...RUN,
      pack: {
        ...RUN.pack,
        register: Array.from({ length: 20 }, (_, i) => ({
          door: `line-${i}`,
          title: `Line ${i}`,
          lens: "power-conflict" as const,
          text: `Sentence number ${i} carries a full claim with enough words to grade. A second sentence adds a further claim worth grading too.`,
          whyHere: "It belongs on the page this year.",
        })),
      },
    };
    const dispatcher = scriptedGrader([{ grade: "fused", reason: "joined two facts" }]);
    const report = await auditLaneRun(long, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher,
      sample: 10,
    });
    expect(report.counts.fused).toBe(10);
    expect(report.halt).toBe(true);
  });

  test("drifted evidence retires the run fail-closed before any grading", async () => {
    const drifted = {
      ...RUN,
      evidence: { text: "DRIFTED BYTES", checksum: "b".repeat(64) },
    };
    const run = auditLaneRun(drifted, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher: scriptedGrader([]),
      sample: 5,
    });
    expect(run).rejects.toThrow(/checksum|retire/i);
  });
});

describe("auditBlurbRun", () => {
  const BLURB_EVIDENCE = "BLURB PACKET BYTES FOR ONE RECORD";
  const BLURB_RUN: BlurbRun = {
    format: "palimpsest-blurb-run-v1",
    promptVersion: "blurb-prose-v1",
    model: "glm-5.3-flash",
    generatedAt: "2026-09-01T00:00:00Z",
    cells: [
      {
        door: "constantinople",
        text: "Constantinople was the capital of the Byzantine Empire from 330. It fell in 1453.",
        revision: "1300000001",
        evidenceChecksum: bindEvidence(BLURB_EVIDENCE),
        evidence: BLURB_EVIDENCE,
        attemptsUsed: 1,
      },
    ],
    skipped: [],
    usage: { promptTokens: 1000, completionTokens: 40 },
    attemptsUsed: 1,
  };

  test("grades blurb cells against their own packets and reports the tripwire", async () => {
    const dispatcher = scriptedGrader([{ grade: "supported", reason: "in evidence" }]);
    const report = await auditBlurbRun(BLURB_RUN, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher,
      sample: 5,
    });
    expect(report.sampled).toBeGreaterThan(0);
    expect(report.counts.supported).toBe(report.sampled);
    expect(report.halt).toBe(false);
  });

  test("grades EVERY blurb cell — the sample argument does not subsample this lane", async () => {
    const run: BlurbRun = {
      ...BLURB_RUN,
      cells: [BLURB_RUN.cells[0]!, { ...BLURB_RUN.cells[0]!, door: "mehmed-ii" }],
    };
    const report = await auditBlurbRun(run, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher: scriptedGrader([
        { grade: "supported", reason: "a" },
        { grade: "supported", reason: "b" },
      ]),
      sample: 1,
    });
    // 377 shipped cells would otherwise grade ~40 and leave the rest unseen.
    expect(report.sampled).toBe(2);
  });

  test("a cell below the grader's sentence floor counts as unsupported, never absent", async () => {
    const tiny: BlurbRun = {
      ...BLURB_RUN,
      cells: [
        {
          ...BLURB_RUN.cells[0]!,
          text: "Anastacia sings. Anastacia tours.", // two 3-word fragments
        },
      ],
    };
    const report = await auditBlurbRun(tiny, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher: scriptedGrader([]),
      sample: 5,
    });
    expect(report.sampled).toBe(1);
    expect(report.counts.unsupported).toBe(1);
    expect(report.verdicts[0]?.reason).toMatch(/word floor/);
  });

  test("a drifted cell retires the whole run fail-closed before any grading", async () => {
    const drifted: BlurbRun = {
      ...BLURB_RUN,
      cells: [{ ...BLURB_RUN.cells[0]!, evidence: "DRIFTED PACKET" }],
    };
    const run = auditBlurbRun(drifted, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher: scriptedGrader([]),
      sample: 5,
    });
    expect(run).rejects.toThrow(/checksum|retire/i);
  });

  test("a run of only skipped cells grades nothing, honestly", async () => {
    const empty: BlurbRun = { ...BLURB_RUN, cells: [], skipped: [{ door: "x", reason: "gone" }] };
    const report = await auditBlurbRun(empty, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher: scriptedGrader([]),
      sample: 5,
    });
    expect(report.sampled).toBe(0);
  });
});

describe("flaggedDoorIds (SP3 adopt safety)", () => {
  test("one non-supported sentence flags the whole door, whatever the order", () => {
    const report = {
      sampled: 2,
      counts: { supported: 1, fused: 1, hedge_dropped: 0, unsupported: 0 },
      fusedPer100: 50,
      halt: true,
      verdicts: [
        { cellId: "door-a", sentence: "bad one", grade: "fused", reason: "x" },
        { cellId: "door-a", sentence: "fine one", grade: "supported", reason: "ok" },
        { cellId: "door-b", sentence: "fine", grade: "supported", reason: "ok" },
      ],
    };
    const flagged = flaggedDoorIds(report);
    expect([...flagged]).toEqual(["door-a"]);
  });
});

describe("auditPlaceLedeRun", () => {
  const SENTENCE_EVIDENCE = "SENTENCE PACKET BYTES FOR ONE PLACE";
  const RUN: PlaceSentenceRun = {
    format: "palimpsest-place-sentence-run-v1",
    promptVersion: "place-lede-sentences-v6",
    model: "glm-5.3-flash",
    generatedAt: "2026-09-06T00:00:00Z",
    cells: [
      {
        slug: "toulon",
        qid: "Q44160",
        rowKind: "lead",
        rowIndex: 0,
        text: "The Ottoman fleet used the harbour at Toulon in the winter of 1543.",
        revision: "1300000001",
        evidenceChecksum: bindEvidence(SENTENCE_EVIDENCE),
        evidence: SENTENCE_EVIDENCE,
        attemptsUsed: 1,
      },
    ],
    skipped: [],
    usage: { promptTokens: 1000, completionTokens: 40 },
    attemptsUsed: 1,
  };

  test("grades sentence cells under row-scoped cell ids", async () => {
    const dispatcher = scriptedGrader([{ grade: "supported", reason: "in evidence" }]);
    const report = await auditPlaceLedeRun(RUN, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher,
      sample: 5,
    });
    expect(report.sampled).toBe(1);
    expect(report.counts.supported).toBe(1);
    expect(report.verdicts[0]?.cellId).toBe("toulon:lead0");
    expect(report.halt).toBe(false);
  });

  test("grades EVERY sentence cell — the sample argument does not subsample this lane", async () => {
    const multi: PlaceSentenceRun = {
      ...RUN,
      cells: [
        { ...RUN.cells[0]!, slug: "toulon", rowKind: "lead" as const, rowIndex: 0 },
        { ...RUN.cells[0]!, slug: "toulon", rowKind: "person" as const, rowIndex: 0 },
        { ...RUN.cells[0]!, slug: "singapore", rowKind: "lead" as const, rowIndex: 0 },
      ],
    };
    const dispatcher = scriptedGrader([{ grade: "supported", reason: "in evidence" }]);
    const report = await auditPlaceLedeRun(multi, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher,
      sample: 1,
    });
    expect(report.sampled).toBe(3);
    expect(report.verdicts.map((v) => v.cellId)).toEqual([
      "toulon:lead0",
      "toulon:person0",
      "singapore:lead0",
    ]);
  });

  test("a drifted cell retires the whole run fail-closed before any grading", async () => {
    const drifted: PlaceSentenceRun = {
      ...RUN,
      cells: [{ ...RUN.cells[0]!, evidence: "DRIFTED PACKET" }],
    };
    const run = auditPlaceLedeRun(drifted, {
      config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
      dispatcher: scriptedGrader([]),
      sample: 5,
    });
    expect(run).rejects.toThrow(/checksum|retire/i);
  });
});

describe("grader robustness (a refused row is recorded, never a report failure)", () => {
  test("a row the grader errors on twice grades unsupported with the cause", async () => {
    const { auditPlaceLedeRun } = await import("../src/prose/audit");
    const { bindEvidence } = await import("@palimpsest/llm");
    const evidence = "A closed packet.";
    const run = {
      format: "palimpsest-place-sentence-run-v1" as const,
      promptVersion: "x",
      model: "m",
      generatedAt: "2026-09-20T00:00:00Z",
      skipped: [],
      usage: { promptTokens: 1, completionTokens: 1 },
      attemptsUsed: 1,
      cells: [
        {
          slug: "constantinople",
          qid: "Q16869",
          rowKind: "lead" as const,
          rowIndex: 0,
          text: "The city fell to Mehmed II after a long siege of fifty-three days.",
          revision: "1",
          evidenceChecksum: bindEvidence(evidence),
          evidence,
          attemptsUsed: 1,
        },
      ],
    };
    const failing = {
      dispatcher: () => Promise.resolve(new Response('{"error":"contentFilter"}', { status: 400 })),
    };
    const report = await auditPlaceLedeRun(run, {
      config: { baseUrl: "https://x", model: "grader", apiKey: "k" },
      dispatcher: failing.dispatcher as never,
      sample: 30,
    });
    expect(report.sampled).toBe(1);
    expect(report.counts.unsupported).toBe(1);
    expect(report.verdicts[0]?.reason).toContain("grader refused twice");
    expect(report.halt).toBe(false);
  });
});
