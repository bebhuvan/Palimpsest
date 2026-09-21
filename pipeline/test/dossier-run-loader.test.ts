// The dossier run-loader tests (SP4): `places compile` may consume only a run
// whose audit passed the I8 tripwire, whose format + prompt version match the
// current lane, and whose every cell's evidence binding still hashes (I6).
// A halted, stale or drifted run is recorded, never adopted.
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bindEvidence } from "@palimpsest/llm";
import { loadLatestPassingDossierRun } from "../src/cli";
import { DOSSIER_PROMPT_VERSION } from "../src/prose/dossier";

const FORMAT = "palimpsest-place-dossier-run-v1";

function seedRun(
  dir: string,
  name: string,
  opts: {
    fused: number;
    sampled: number;
    promptVersion?: string;
    format?: string;
    evidence?: string;
    storedChecksum?: string;
  },
): void {
  const evidence = opts.evidence ?? "A closed packet.";
  const run = {
    format: opts.format ?? FORMAT,
    promptVersion: opts.promptVersion ?? DOSSIER_PROMPT_VERSION,
    cells: [
      {
        slug: "constantinople",
        chapterId: "people",
        overview: "A cell.",
        shortAnswer: "A cell.",
        paragraphs: ["A cell.", "A cell."],
        evidence,
        evidenceChecksum: opts.storedChecksum ?? bindEvidence(evidence),
      },
    ],
    skipped: [],
  };
  writeFileSync(join(dir, `${name}.prose.json`), JSON.stringify(run));
  writeFileSync(
    join(dir, `${name}.audit.json`),
    JSON.stringify({ sampled: opts.sampled, counts: { fused: opts.fused } }),
  );
}

function seedDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "dossier-run-loader-"));
  mkdirSync(dir, { recursive: true });
  return dir;
}

describe("loadLatestPassingDossierRun", () => {
  test("returns the newest passing run with its audit report", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "dossiers-2026-09-20T00-00-00-000Z", { fused: 5, sampled: 215 });
      seedRun(dir, "dossiers-2026-09-21T00-00-00-000Z", { fused: 2, sampled: 100 });
      const { run, fusedPer100, report } = await loadLatestPassingDossierRun(dir);
      expect(fusedPer100).toBe(2);
      expect(report.sampled).toBe(100);
      expect(run.cells[0]?.chapterId).toBe("people");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("walks past a halted run to the last passing one", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "dossiers-2026-09-20T00-00-00-000Z", { fused: 5, sampled: 215 });
      seedRun(dir, "dossiers-2026-09-21T00-00-00-000Z", { fused: 30, sampled: 100 });
      const { run, halted } = await loadLatestPassingDossierRun(dir);
      expect(run.cells.length).toBe(1);
      expect(halted[0]).toContain("dossiers-2026-09-21");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("refuses a passing-audit run written by a stale prompt", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "dossiers-2026-09-21T00-00-00-000Z", {
        fused: 0,
        sampled: 100,
        promptVersion: "place-dossier-v0",
      });
      await expect(loadLatestPassingDossierRun(dir)).rejects.toThrow(/stale format/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("refuses a run whose evidence no longer hashes to its binding (I6)", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "dossiers-2026-09-21T00-00-00-000Z", {
        fused: 0,
        sampled: 100,
        storedChecksum: "a".repeat(64),
      });
      await expect(loadLatestPassingDossierRun(dir)).rejects.toThrow(/checksum drift/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("auditDossierRun (full-sample, per chapter, fail-closed)", () => {
  test("grades every sentence with its chapter's evidence and maps cell ids", async () => {
    const { auditDossierRun } = await import("../src/prose/audit");
    const { bindEvidence } = await import("@palimpsest/llm");
    const evidence = "Constantinople was the capital of the Roman empire.";
    const first = "Constantinople was the capital of the Roman empire.";
    const second = "Mehmed II took the city on 29 May 1453 after a long siege.";
    const run = {
      format: "palimpsest-place-dossier-run-v1" as const,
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
          chapterId: "people" as const,
          moment: 1453,
          overview: first,
          shortAnswer: second,
          paragraphs: ["A third sentence about the city and its long history."],
          revision: "1",
          evidenceChecksum: bindEvidence(evidence),
          evidence,
          attemptsUsed: 1,
          sentencesRepaired: 0,
        },
      ],
    };
    const seen: string[] = [];
    const dispatcher = (request: { body: { messages: Array<{ content: string }> } }) => {
      seen.push(request.body.messages.at(-1)?.content ?? "");
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: "r",
            model: "grader",
            choices: [
              {
                message: {
                  role: "assistant",
                  content: JSON.stringify({
                    grade: "supported",
                    reason: "stated by the evidence.",
                  }),
                },
              },
            ],
            usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
          }),
          { status: 200 },
        ),
      );
    };
    const report = await auditDossierRun(run, {
      config: { baseUrl: "https://x", model: "grader", apiKey: "k" },
      dispatcher: dispatcher as never,
      sample: 1,
    });
    expect(report.sampled).toBe(3); // full sample, not the passed sample
    expect(report.counts.supported).toBe(3);
    expect(report.halt).toBe(false);
    expect(seen.every((prompt) => prompt.includes(evidence))).toBe(true);
  });

  test("refuses a run whose evidence no longer hashes to its binding (I6)", async () => {
    const { auditDossierRun } = await import("../src/prose/audit");
    const dir = seedDir();
    try {
      seedRun(dir, "dossiers-2026-09-21T00-00-00-000Z", {
        fused: 0,
        sampled: 1,
        storedChecksum: "b".repeat(64),
      });
      const run = JSON.parse(
        await Bun.file(join(dir, "dossiers-2026-09-21T00-00-00-000Z.prose.json")).text(),
      );
      await expect(
        auditDossierRun(run, {
          config: { baseUrl: "https://x", model: "grader", apiKey: "k" },
          dispatcher: (() => Promise.resolve(new Response("{}", { status: 200 }))) as never,
          sample: 1,
        }),
      ).rejects.toThrow(/retire this run/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("loader edge cases", () => {
  test("an unaudited run is walked past and a run with no audit at all refuses", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "dossiers-2026-09-20T00-00-00-000Z", { fused: 0, sampled: 10 });
      rmSync(join(dir, "dossiers-2026-09-20T00-00-00-000Z.audit.json"));
      rmSync(join(dir, "dossiers-2026-09-20T00-00-00-000Z.prose.json"));
      writeFileSync(
        join(dir, "dossiers-2026-09-21T00-00-00-000Z.prose.json"),
        await Bun.file(join(dir, "dossiers-2026-09-20T00-00-00-000Z.prose.json"))
          .text()
          .catch(() => "{}"),
      );
      await expect(loadLatestPassingDossierRun(dir)).rejects.toThrow(
        /no dossier run with a passing audit/,
      );
      // the unaudited newest run is named in the refusal, never silently used
      seedRun(dir, "dossiers-2026-09-22T00-00-00-000Z", { fused: 0, sampled: 10 });
      rmSync(join(dir, "dossiers-2026-09-22T00-00-00-000Z.audit.json"));
      await expect(loadLatestPassingDossierRun(dir)).rejects.toThrow(/unaudited/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
