// Per-sentence place-lede lane tests (ship pass v5, owner decision
// 2026-09-05): one evidence row per gated call, deterministic assembly, the
// I2 floor checked on the assembled whole. The batch writes from a closed
// packet only, gates refuse invention and thin prose, the stop rule stops
// asking once the floor is met, and every cell carries its evidence binding
// for the audit (I6/I7).
import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ChatDispatcher, ChatResult } from "@palimpsest/llm";
import { SnapshotCache } from "../src/cache";
import {
  assembleLede,
  buildPlaceLedeEvidence,
  generatePlaceSentenceBatch,
  type PlaceLedeSpec,
  sentenceRows,
} from "../src/prose/place";

const SPEC: PlaceLedeSpec = {
  slug: "toulon",
  qid: "Q44160",
  name: "Toulon",
  moment: 1543,
  wikipediaTitle: "Toulon",
  people: [
    { name: "Barbarossa", door: "barbarossa", dates: "?–1546", relations: ["worked"] },
    { name: "Francis I", door: "francis-i", dates: "1494–1547", relations: [] },
  ],
  conflicts: [{ name: "Italian War of 1542–46", window: "1542–1546" }],
};

/** Fifteen lead sentences so a batch can clear the 150-word floor with the
 * fake's 14-word sentences (11 sentences) and still owe two person cells. */
const LEAD_SENTENCES = Array.from(
  { length: 15 },
  (_, i) => `Toulon record ${i}: the Ottoman fleet used the harbour in 1543.`,
);
const LEAD = `${LEAD_SENTENCES.join(" ")}\n`;

function wikiFetch(body: string): import("../src/sources/wikipedia").FetchLike {
  return async (input) => {
    if (input.includes("api.php")) {
      return new Response(
        JSON.stringify({
          query: { pages: [{ pageid: 1, title: "Toulon", revisions: [{ revid: 1300000001 }] }] },
        }),
        { status: 200 },
      );
    }
    return new Response(body, { status: 200 });
  };
}

function fakeDispatcher(
  reply: string | ((call: number) => string),
  calls: { count: number },
): ChatDispatcher {
  return async () => {
    calls.count += 1;
    const text = typeof reply === "function" ? reply(calls.count) : reply;
    return new Response(
      JSON.stringify({
        id: `resp-${calls.count}`,
        model: "glm-5.3-flash",
        choices: [{ index: 0, message: { role: "assistant", content: text } }],
        usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
      }),
      { status: 200 },
    );
  };
}

/** One compliant gated sentence: in-world, 27 words, exactly one sentence, no
 * moment-year anchoring of a standing fact. Six cells clear the 150-word floor. */
// One distinct, single-fact sentence per call: two identical cells would be
// refused by the assembly's duplicate-sentence gate (the ship-pass dedup).
const VARIANTS = [
  "The harbour at Toulon held the fleet through the winter of 1543 under the king's invitation.",
  "The fleet arrived at the Mediterranean coast at the king's invitation and stayed the season.",
  "The alliance behind the winter was one contemporaries called scandalous.",
  "The town fed the sailors at the king's expense through the cold months of the stay.",
  "The ships lay in the roads of the Provencal coast for the whole of that season.",
  "The stay ran from the autumn into the new year, by the account this page pins.",
  "The fleet's officers kept to the shore town through the cold season of the stay.",
  "The arrangement scandalised contemporaries and fed the harbour town besides.",
  "The king's letter to his cousin arranged the winter, and the letter is the packet's anchor for it.",
  "The harbour's defences watched the roads while the sailors kept to the town's taverns and lodgings.",
  "The season's cost was charged to the French crown, and the town's accounts carried the burden with it.",
  "The fleet's carpenters and the town's shipwrights traded work through the winter at the harbour's yards.",
];
const VARIANTS_CALL = (call: number): string =>
  JSON.stringify({ text: VARIANTS[(call - 1) % VARIANTS.length] });

const CONFIG = { baseUrl: "http://x", apiKey: "k", model: "test-model" };

describe("per-sentence place-lede lane (ship pass v5)", () => {
  it("builds a closed, checksummed packet whose structure lines are the rows", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const evidence = await buildPlaceLedeEvidence(SPEC, new SnapshotCache(root), wikiFetch(LEAD));
      expect(evidence.text).toContain("Wikipedia lead: Toulon");
      expect(evidence.lead.startsWith("Toulon record 0:")).toBe(true);
      expect(evidence.text).toContain("Barbarossa — ?–1546 — worked here (pinned join)");
      expect(evidence.text).toContain("Francis I — 1494–1547 — recorded here (pinned join)");
      expect(evidence.text).toContain("conflict: Italian War of 1542–46 (1542–1546)");
      // The door slug is routing data, never packet prose the model may restate.
      expect(evidence.text).not.toContain("[barbarossa]");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("derives rows deterministically: lead first (capped), then people, then conflicts", () => {
    const rows = sentenceRows(SPEC, LEAD_SENTENCES.join(" "));
    expect(rows.filter((r) => r.kind === "lead").map((r) => r.index)).toEqual([0, 1, 2, 3]);
    expect(rows.filter((r) => r.kind === "lead")).toHaveLength(4);
    const people = rows.filter((r) => r.kind === "person");
    expect(people.map((r) => r.text)).toEqual([
      "Barbarossa — ?–1546 — worked here (pinned join)",
      "Francis I — 1494–1547 — recorded here (pinned join)",
    ]);
    expect(rows.filter((r) => r.kind === "conflict").map((r) => r.text)).toEqual([
      "conflict: Italian War of 1542–46 (1542–1546)",
    ]);
    // Order is lead → person → conflict; assembly order and generation order agree.
    expect(rows.map((r) => r.kind)).toEqual([
      "lead",
      "lead",
      "lead",
      "lead",
      "person",
      "person",
      "conflict",
    ]);
  });

  it("skips an over-long lead sentence rather than truncating a fact mid-way", () => {
    const long = `Toulon begins ${"a very long harbour sentence ".repeat(90)}end.`;
    const rows = sentenceRows(SPEC, `Short opening sentence here. ${long} Next short sentence.`);
    expect(rows.filter((r) => r.kind === "lead").map((r) => r.text)).toEqual([
      "Short opening sentence here.",
      "Next short sentence.",
    ]);
  });

  it("splits lead rows with the one-sentence rule the cell contract enforces", () => {
    const lead =
      "Los Angeles is a city in the U.S. state of California. It is the county seat of the county.";
    const rows = sentenceRows(SPEC, lead).filter((r) => r.kind === "lead");
    expect(rows.map((r) => r.text)).toEqual([
      "Los Angeles is a city in the U.S. state of California.",
      "It is the county seat of the county.",
    ]);
  });

  it("assembles the lede in row order regardless of cell order", () => {
    const lede = assembleLede([
      { rowKind: "conflict", rowIndex: 0, text: "C." },
      { rowKind: "person", rowIndex: 1, text: "P2." },
      { rowKind: "lead", rowIndex: 0, text: "L1." },
      { rowKind: "person", rowIndex: 0, text: "P1." },
      { rowKind: "lead", rowIndex: 1, text: "L2." },
    ]);
    expect(lede).toBe("L1. L2. P1. P2. C.");
  });

  it("ships gated sentences, honors the stop rule, and asks for nothing more", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const calls = { count: 0 };
      const run = await generatePlaceSentenceBatch([SPEC], root, {
        config: CONFIG,
        dispatcher: fakeDispatcher((call) => VARIANTS_CALL(call), calls),
        fetchImpl: wikiFetch(LEAD),
        politenessMs: 0,
      });
      // 4 lead + 2 person cells clear the floor and the two-subject bar; the
      // conflict row is never requested because the stop rule fired first.
      expect(run.cells).toHaveLength(6);
      expect(run.cells[0]?.rowKind).toBe("lead");
      expect(run.cells.at(-1)?.rowKind).toBe("person");
      expect(run.cells.at(-1)?.rowIndex).toBe(1);
      expect(run.skipped).toHaveLength(0);
      expect(calls.count).toBe(6);
      expect(run.usage.promptTokens).toBeGreaterThan(0);
      expect(run.cells[0]?.evidenceChecksum).toBe(run.cells[1]?.evidenceChecksum);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("moves past a rejected row — retries bill, the place still assembles from the rest", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const calls = { count: 0 };
      const run = await generatePlaceSentenceBatch([SPEC], root, {
        config: CONFIG,
        dispatcher: fakeDispatcher(
          (call) =>
            call === 1
              ? JSON.stringify({ text: "short" })
              : JSON.stringify({
                  text: `Row ${call} of the pinned record states its single fact about the place with its own date, plainly, hedged exactly where the packet hedges, and joined to nothing else in this sentence ${call}.`,
                }),
          calls,
        ),
        fetchImpl: wikiFetch(LEAD),
        politenessMs: 0,
      });
      expect(run.cells).toHaveLength(6);
      expect(calls.count).toBe(7);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("skips the place honestly when the gates never pass a row", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const calls = { count: 0 };
      const run = await generatePlaceSentenceBatch([SPEC], root, {
        config: CONFIG,
        dispatcher: fakeDispatcher(JSON.stringify({ text: "too short" }), calls),
        fetchImpl: wikiFetch(LEAD),
        attempts: 2,
        politenessMs: 0,
      });
      expect(run.cells).toHaveLength(0);
      expect(run.skipped).toHaveLength(1);
      expect(run.skipped[0]?.slug).toBe("toulon");
      expect(run.skipped[0]?.reason).toMatch(/floor/);
      expect(run.skipped[0]?.reason).toMatch(/7 of 7 rows failed their gates/);
      expect(run.skipped[0]?.reason).toMatch(/outside 8-45/);
      expect(calls.count).toBe(14);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses a moment-year standing fact and says why in the skip reason", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const run = await generatePlaceSentenceBatch([SPEC], root, {
        config: CONFIG,
        dispatcher: fakeDispatcher(
          JSON.stringify({ text: "In 1543, the city is the capital of the kingdom." }),
          { count: 0 },
        ),
        fetchImpl: wikiFetch(LEAD),
        attempts: 1,
        politenessMs: 0,
      });
      expect(run.cells).toHaveLength(0);
      expect(run.skipped[0]?.reason).toMatch(/moment-year anchoring/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("enforces the one-sentence cell contract mechanically", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const run = await generatePlaceSentenceBatch([SPEC], root, {
        config: CONFIG,
        dispatcher: fakeDispatcher(
          JSON.stringify({ text: "One sentence arrives here. A second sentence follows it." }),
          { count: 0 },
        ),
        fetchImpl: wikiFetch(LEAD),
        attempts: 1,
        politenessMs: 0,
      });
      expect(run.cells).toHaveLength(0);
      expect(run.skipped[0]?.reason).toMatch(/exactly one sentence/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("skips a place whose rows cannot reach the assembled floor", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    const thinLead =
      "Toulon is a harbour town. The Ottoman fleet used the harbour in 1543 at the king's invitation.";
    try {
      const calls = { count: 0 };
      const run = await generatePlaceSentenceBatch([SPEC], root, {
        config: CONFIG,
        dispatcher: fakeDispatcher(
          (call) =>
            JSON.stringify({
              text: `Thin ${call}: a harbour town on this coast.`,
            }),
          calls,
        ),
        fetchImpl: wikiFetch(thinLead),
        politenessMs: 0,
      });
      expect(run.cells).toHaveLength(0);
      expect(run.skipped).toHaveLength(1);
      expect(run.skipped[0]?.reason).toMatch(/floor/);
      expect(run.skipped[0]?.reason).toMatch(/0 of 5 rows failed/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
