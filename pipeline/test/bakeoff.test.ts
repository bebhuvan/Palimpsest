// The bake-off's numbers are what the architect reads to pick a writer, so the row that
// flattens a result into columns is pinned exactly: every field, and the rounding of the
// rates and wall times. runBakeoff itself is exercised by a live run, not faked here.
import { describe, expect, test } from "bun:test";
import { type BakeoffResult, bakeoffRow } from "../src/compile";

function result(overrides: Partial<BakeoffResult> = {}): BakeoffResult {
  return {
    writer: "opencode-go/space-bunny",
    grader: "opencode-go/deepseek-v4-pro",
    unit: { kind: "year", year: 1543 },
    removed: 3,
    audit: {
      sentences: 633,
      supported: 500,
      fused: 30,
      hedgeDropped: 20,
      unsupported: 5,
      ungraded: 2,
      repaired: 40,
      dropped: 12,
      repairsLost: 1,
      fusedPer100: 5.12,
      halt: true,
    },
    flagged: [],
    words: { narrative: 1234, register: 567 },
    wallMs: { write: 120_000, audit: 60_000 },
    usage: {
      writer: {
        calls: 42,
        failures: 1,
        promptTokens: 1000,
        completionTokens: 500,
        latencyMs: 9000,
        costUsd: null,
      },
      grader: {
        calls: 80,
        failures: 0,
        promptTokens: 2000,
        completionTokens: 800,
        latencyMs: 4000,
        costUsd: 0.5,
      },
    },
    drafts: { chapters: [], inView: [], register: [], evidence: {} },
    ...overrides,
  };
}

describe("bakeoffRow", () => {
  test("flattens a result into one comparison row", () => {
    expect(bakeoffRow(result())).toEqual({
      writer: "opencode-go/space-bunny",
      sentences: 633,
      fusedPer100: 5.1,
      unsupported: 5,
      hedgeDropped: 20,
      repaired: 40,
      dropped: 12,
      repairsLost: 1,
      ungraded: 2,
      narrativeWords: 1234,
      registerWords: 567,
      writeMin: 2,
      auditMin: 1,
      writerTokens: 1500,
      writerCalls: 42,
      writerFailures: 1,
    });
  });
});
