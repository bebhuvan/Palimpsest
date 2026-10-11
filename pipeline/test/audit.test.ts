// The audit and repair loop (I8): every sentence is graded by a model other
// than the writer, flagged sentences are rewritten against the grader's own
// reason and re-gated, and the batch's fused rate decides the halt. Scripted
// clients pin each branch: the writer is never called for supported prose, a
// no-op repair is refused, a repair that leaves the closed world is refused,
// and an ungraded sentence is recorded rather than silently absent.
import { describe, expect, test } from "bun:test";
import { type ChatArgs, type ChatClient, type ChatOutcome, InvalidOutput } from "@palimpsest/llm";
import {
  type AuditResult,
  type AuditUnit,
  auditAndRepair,
  auditOutage,
  type SentenceVerdict,
} from "../src/prose";

interface Call {
  system: string;
  user: string;
}

type Responder = (user: string, callIndex: number) => unknown;

/** A client whose reply is decided from the prompt, so a test can grade and
 * re-grade the same sentence differently without counting calls by hand. */
class FakeClient implements ChatClient {
  readonly calls: Call[] = [];
  inFlight = 0;
  maxInFlight = 0;

  constructor(
    readonly model: string,
    private readonly respond: Responder,
  ) {}

  async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
    const callIndex = this.calls.length;
    this.calls.push({ system: args.system, user: args.user });
    this.inFlight++;
    this.maxInFlight = Math.max(this.maxInFlight, this.inFlight);
    try {
      await Bun.sleep(0);
      return {
        value: args.schema.parse(this.respond(args.user, callIndex)),
        usage: { promptTokens: 1, completionTokens: 1, costUsd: null, latencyMs: 1 },
        responseId: `fake-${callIndex}`,
        model: this.model,
      };
    } finally {
      this.inFlight--;
    }
  }
}

const EVIDENCE: Record<string, string> = {
  copernicus:
    "According to legend, Copernicus is presented a copy of the book on his deathbed shortly before dying on May 24 in Frombork at the age of 70.",
  facts: "The evidence records each claim one fact at a time.",
};

const evidenceText = (label: string): string => EVIDENCE[label] ?? "";

const deps = (grader: ChatClient, writer: ChatClient) => ({ grader, writer, evidenceText });

function unit(id: string, text: string, evidence: string[] = ["copernicus"]): AuditUnit {
  return { id, paragraphs: [{ text, evidence }] };
}

const supported = () => ({ grade: "supported", reason: "stated by the evidence" });
const fused = () => ({
  grade: "fused",
  reason: "the evidence does not order the death and the book",
});

/** The sentence under grade, without the paragraph the prompt adds as context. */
function gradedSentence(user: string): string {
  return /SENTENCE:\n(.*)/.exec(user)?.[1] ?? "";
}

/** A grader reply to a paragraph prompt: one verdict per numbered sentence, in order. */
function paragraphReply(user: string, verdict: (sentence: string) => unknown): unknown {
  if (!user.includes("SENTENCES:")) return verdict(gradedSentence(user));
  const block = user.slice(user.indexOf("SENTENCES:"), user.indexOf("EVIDENCE:"));
  const sentences = [...block.matchAll(/^(\d+)\. (.*)$/gm)];
  return {
    grades: sentences.map(([, index, sentence]) => ({
      sentence: Number(index),
      ...(verdict(sentence ?? "") as object),
    })),
  };
}

describe("auditAndRepair", () => {
  test("all supported: no writer calls and the prose is untouched", async () => {
    const grader = new FakeClient("grader-a", supported);
    const writer = new FakeClient("writer-a", () => ({ text: "never used" }));
    const original = "Copernicus died in 1543. He was aged 70.";

    const result: AuditResult = await auditAndRepair(deps(grader, writer), [unit("u1", original)]);

    expect(writer.calls).toHaveLength(0);
    expect(result.report).toMatchObject({
      sentences: 2,
      supported: 2,
      repaired: 0,
      dropped: 0,
      halt: false,
    });
    expect(result.units[0]?.paragraphs[0]?.text).toBe(original);
    expect(result.verdicts.every((verdict) => verdict.outcome === "supported")).toBe(true);
  });

  test("a fused sentence is repaired on the first try and re-graded supported", async () => {
    const original = "Copernicus died shortly before the book appeared.";
    const replacement = "Copernicus died on May 24 in Frombork.";
    const grader = new FakeClient("grader-b", (user) =>
      gradedSentence(user).includes(original) ? fused() : supported(),
    );
    const writer = new FakeClient("writer-b", () => ({ text: replacement }));

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", original)]);

    expect(result.report).toMatchObject({
      sentences: 1,
      fused: 1,
      repaired: 1,
      dropped: 0,
      fusedPer100: 100,
      halt: true,
    });
    expect(result.units[0]?.paragraphs[0]?.text).toBe(replacement);
    const verdict = result.verdicts[0];
    expect(verdict?.grade).toBe("fused");
    expect(verdict?.outcome).toBe("repaired");
    expect(verdict?.replacement).toBe(replacement);
    expect(writer.calls).toHaveLength(1);
    expect(writer.calls[0]?.user).toContain("the evidence does not order the death and the book");
    expect(writer.calls[0]?.user).toContain(original);
    expect(writer.calls[0]?.user).toContain("According to legend");
  });

  test("a no-op repair is refused and the sentence is dropped", async () => {
    const original = "Copernicus died shortly before the book appeared.";
    const grader = new FakeClient("grader-c", fused);
    const writer = new FakeClient("writer-c", () => ({ text: original }));

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", original)]);

    expect(result.report).toMatchObject({ fused: 1, repaired: 0, dropped: 1 });
    expect(result.units[0]?.paragraphs).toEqual([]);
    expect(result.verdicts[0]?.outcome).toBe("dropped");
    expect(result.verdicts[0]?.replacement).toBeNull();
    // The no-op is caught before the re-grade: only the first-pass grade ran.
    expect(grader.calls).toHaveLength(1);
  });

  test("a repair that introduces a name outside the evidence is refused", async () => {
    const original = "Copernicus died shortly before the book appeared.";
    const grader = new FakeClient("grader-d", fused);
    const writer = new FakeClient("writer-d", () => ({ text: "Galileo died on May 24." }));

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", original)]);

    expect(result.report).toMatchObject({ fused: 1, repaired: 0, dropped: 1 });
    expect(result.units[0]?.paragraphs).toEqual([]);
    expect(grader.calls).toHaveLength(1);
  });

  test("a sentence the grader fails on twice is recorded ungraded, never supported", async () => {
    const original = "Copernicus died shortly before the book appeared.";
    const reporter = (): never => {
      throw new Error("grader unavailable");
    };
    const grader = new FakeClient("grader-e", reporter);
    const writer = new FakeClient("writer-e", () => ({ text: "Copernicus died on May 24." }));

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", original)]);

    expect(result.report).toMatchObject({ sentences: 1, ungraded: 1, supported: 0, dropped: 1 });
    const verdict: SentenceVerdict | undefined = result.verdicts[0];
    expect(verdict?.grade).toBe("ungraded");
    expect(verdict?.flag).toBe("ungraded");
    expect(verdict?.outcome).toBe("dropped");
    expect(verdict?.reason).toContain("grader unavailable");
    // An ungraded sentence is never counted supported and is dropped fail-closed.
    expect(writer.calls).toHaveLength(0);
    expect(result.units[0]?.paragraphs).toEqual([]);
    expect(grader.calls).toHaveLength(2);
    // Nothing graded is no measurement: the batch halts.
    expect(result.report.halt).toBe(true);
  });

  test("a writer outage during repair is named in the verdict, not passed off as a refusal", async () => {
    const grader = new FakeClient("grader-f", fused);
    const writer = new FakeClient("writer-f", (): never => {
      throw new Error("writer unreachable");
    });
    const result = await auditAndRepair(deps(grader, writer), [
      unit("u1", "Copernicus died shortly before the book appeared."),
    ]);
    expect(result.verdicts[0]?.outcome).toBe("dropped");
    expect(result.verdicts[0]?.reason).toContain("repair failed: writer unreachable");
    expect(result.verdicts[0]?.flag).toBe("repair-lost");
    expect(result.report.repairsLost).toBe(1);
  });

  test("a writer reply that fails its schema is a refused rewrite, not an outage", async () => {
    const grader = new FakeClient("grader-s", fused);
    const writer = new FakeClient("writer-s", (): never => {
      throw new InvalidOutput("{}", "failed schema validation (text: required)");
    });
    const result = await auditAndRepair(deps(grader, writer), [
      unit("u1", "Copernicus died shortly before the book appeared."),
    ]);
    expect(result.verdicts[0]?.outcome).toBe("dropped");
    expect(result.verdicts[0]?.reason).toContain("failed schema validation");
    expect(result.verdicts[0]?.flag).toBeUndefined();
    expect(result.report.repairsLost).toBe(0);
  });

  test("a repair whose re-grade the grader cannot give is lost to the outage, not refused", async () => {
    const original = "Copernicus died shortly before the book appeared.";
    const grader = new FakeClient("grader-r", (user) => {
      if (gradedSentence(user).includes(original)) return fused();
      throw new Error("HTTP 402 insufficient funds");
    });
    const writer = new FakeClient("writer-r", () => ({ text: "Copernicus died on May 24." }));
    const result = await auditAndRepair(deps(grader, writer), [unit("u1", original)]);
    expect(result.verdicts[0]?.outcome).toBe("dropped");
    expect(result.verdicts[0]?.reason).toContain("re-grade failed");
    expect(result.verdicts[0]?.flag).toBe("repair-lost");
    expect(result.report.repairsLost).toBe(1);
  });

  test("an evidence label with no text fails loud instead of erasing the paragraph", async () => {
    const grader = new FakeClient("grader-g", supported);
    const writer = new FakeClient("writer-g", () => ({ text: "x" }));
    await expect(
      auditAndRepair(deps(grader, writer), [unit("u1", "A fact.", ["typo"])]),
    ).rejects.toThrow(/cites evidence "typo"/);
  });

  test("5 fused of 100 graded sentences trips the halt", async () => {
    const fusedSentences = Array.from(
      { length: 5 },
      (_, index) => `Fused claim ${index + 1} joined two facts.`,
    );
    const supportedSentences = Array.from(
      { length: 95 },
      (_, index) => `Supported claim ${index + 1} states one fact.`,
    );
    const paragraph = [...fusedSentences, ...supportedSentences].join(" ");
    const marker = "joined two facts";
    const grader = new FakeClient("grader-f", (user) =>
      gradedSentence(user).includes(marker) ? fused() : supported(),
    );
    const writer = new FakeClient("writer-f", () => ({
      text: "The evidence records one fact at a time.",
    }));

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", paragraph, ["facts"])]);

    expect(result.report).toMatchObject({
      sentences: 100,
      fused: 5,
      repaired: 5,
      dropped: 0,
      fusedPer100: 5,
      halt: true,
    });
  });

  test("the grader and writer must be different models", async () => {
    const grader = new FakeClient("same-model", supported);
    const writer = new FakeClient("same-model", () => ({ text: "x" }));

    await expect(auditAndRepair(deps(grader, writer), [unit("u1", "One fact.")])).rejects.toThrow(
      /different models/,
    );
    expect(grader.calls).toHaveLength(0);
  });

  test("grades at most four paragraphs at once, each in one call", async () => {
    const grader = new FakeClient("grader-g", (user) => paragraphReply(user, () => supported()));
    const writer = new FakeClient("writer-g", () => ({ text: "never used" }));
    const units = Array.from({ length: 10 }, (_, index) =>
      unit(`u${index}`, `Fact ${index} is in the evidence. So is fact ${index} again.`, ["facts"]),
    );

    await auditAndRepair(deps(grader, writer), units);

    expect(grader.calls).toHaveLength(10);
    expect(grader.maxInFlight).toBe(4);
  });

  test("a paragraph is graded in one call, with one verdict per sentence", async () => {
    const grader = new FakeClient("grader-p", (user) =>
      paragraphReply(user, (sentence) => (sentence.includes("joined") ? fused() : supported())),
    );
    const writer = new FakeClient("writer-p", () => ({ text: "The evidence records one fact." }));
    const text = "Fact one is stated. Fact two joined two facts. Fact three is stated.";

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", text, ["facts"])]);

    const paragraphCalls = grader.calls.filter((call) => call.user.includes("SENTENCES:"));
    expect(paragraphCalls).toHaveLength(1);
    expect(result.report).toMatchObject({ sentences: 3, supported: 2, fused: 1 });
  });

  test("a reply that misses a sentence falls back to grading each sentence", async () => {
    const grader = new FakeClient("grader-m", (user) =>
      user.includes("SENTENCES:")
        ? { grades: [{ sentence: 1, grade: "supported", reason: "only one" }] }
        : supported(),
    );
    const writer = new FakeClient("writer-m", () => ({ text: "never used" }));
    const text = "Fact one is stated. Fact two is stated. Fact three is stated.";

    const result = await auditAndRepair(deps(grader, writer), [unit("u1", text, ["facts"])]);

    expect(result.report).toMatchObject({ sentences: 3, supported: 3, ungraded: 0 });
    // Two paragraph attempts, then three single-sentence calls.
    expect(grader.calls).toHaveLength(5);
  });
});

describe("auditOutage", () => {
  const report = (overrides: Partial<AuditResult["report"]>): AuditResult["report"] => ({
    sentences: 600,
    supported: 520,
    fused: 30,
    hedgeDropped: 20,
    unsupported: 30,
    ungraded: 0,
    repaired: 70,
    dropped: 10,
    repairsLost: 0,
    fusedPer100: 5,
    halt: true,
    ...overrides,
  });

  test("a healthy audit is no outage", () => {
    expect(auditOutage(report({}))).toBe(false);
  });

  test("a grader down for a fifth of the sentences is an outage", () => {
    expect(auditOutage(report({ ungraded: 121 }))).toBe(true);
  });

  test("a repair route that loses every repair is an outage, however few sentences it touches", () => {
    // 1543, 2026-10-11: the writer's model was withdrawn (HTTP 404), all 82 repairs were lost,
    // and 82 of 633 sentences stayed under the sentence share, so the dossier compiled thinned.
    expect(auditOutage(report({ sentences: 633, repaired: 0, dropped: 82, repairsLost: 82 }))).toBe(
      true,
    );
  });

  test("one repair lost among many is the price of a flaky call, not an outage", () => {
    expect(auditOutage(report({ repaired: 69, repairsLost: 1 }))).toBe(false);
  });

  test("the repair share counts every flagged sentence, refused rewrites included", () => {
    // 3 repaired, 1 refused, 1 lost of 5 flagged: a flaky call, not a dead route.
    const small = { sentences: 60, supported: 55, fused: 3, hedgeDropped: 1, unsupported: 1 };
    expect(auditOutage(report({ ...small, repaired: 3, dropped: 2, repairsLost: 1 }))).toBe(false);
  });

  test("a small unit stops when its few repairs are all lost", () => {
    const small = { sentences: 60, supported: 55, fused: 3, hedgeDropped: 1, unsupported: 1 };
    expect(auditOutage(report({ ...small, repaired: 0, dropped: 5, repairsLost: 5 }))).toBe(true);
  });

  test("an empty audit is no outage", () => {
    const empty = { sentences: 0, supported: 0, fused: 0, hedgeDropped: 0, unsupported: 0 };
    expect(auditOutage(report({ ...empty, repaired: 0, dropped: 0, repairsLost: 0 }))).toBe(false);
  });
});
