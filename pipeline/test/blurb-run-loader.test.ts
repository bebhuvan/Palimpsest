// The blurb run-loader tests (SP3): `prose adopt` may consume only a run whose
// audit passed the I8 tripwire AND whose format + prompt version match the
// current lane. Newest-first and fail-closed — a halted run is recorded and
// walked past, a stale-prompt run is never adopted silently.
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadLatestPassingBlurbRun } from "../src/cli";
import { BLURB_PROMPT_VERSION } from "../src/prose/blurb";

const FORMAT = "palimpsest-blurb-run-v1";

function seedRun(
  dir: string,
  name: string,
  opts: { fused: number; sampled: number; promptVersion?: string; format?: string; door?: string },
): void {
  const run = {
    format: opts.format ?? FORMAT,
    promptVersion: opts.promptVersion ?? BLURB_PROMPT_VERSION,
    cells: opts.door
      ? [{ door: opts.door, text: "A cell.", revision: "1", evidenceChecksum: "x", evidence: "y" }]
      : [],
    skipped: [],
  };
  writeFileSync(join(dir, `${name}.prose.json`), JSON.stringify(run));
  writeFileSync(
    join(dir, `${name}.audit.json`),
    JSON.stringify({ sampled: opts.sampled, counts: { fused: opts.fused } }),
  );
}

function seedDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "blurb-run-loader-"));
  mkdirSync(dir, { recursive: true });
  return dir;
}

describe("loadLatestPassingBlurbRun", () => {
  test("returns the newest passing run with its audit rate and file name", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "blurbs-2026-09-19T00-00-00-000Z", { fused: 4, sampled: 100, door: "old" });
      seedRun(dir, "blurbs-2026-09-19T01-00-00-000Z", { fused: 2, sampled: 100, door: "new" });
      const { run, fusedPer100, runFile } = await loadLatestPassingBlurbRun(dir);
      expect(run.cells[0]?.door).toBe("new");
      expect(fusedPer100).toBe(2);
      expect(runFile).toBe("blurbs-2026-09-19T01-00-00-000Z.prose.json");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("walks past a halted run to the last passing one", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "blurbs-2026-09-19T00-00-00-000Z", { fused: 1, sampled: 100, door: "good" });
      seedRun(dir, "blurbs-2026-09-19T01-00-00-000Z", { fused: 30, sampled: 100 });
      const { run, halted } = await loadLatestPassingBlurbRun(dir);
      expect(run.cells[0]?.door).toBe("good");
      expect(halted[0]).toContain("blurbs-2026-09-19T01");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("refuses a passing-audit run written by a stale prompt, and an unaudited run", async () => {
    const dir = seedDir();
    try {
      writeFileSync(
        join(dir, "blurbs-2026-09-19T02-00-00-000Z.prose.json"),
        JSON.stringify({ format: FORMAT, promptVersion: BLURB_PROMPT_VERSION }),
      );
      seedRun(dir, "blurbs-2026-09-19T01-00-00-000Z", {
        fused: 0,
        sampled: 100,
        promptVersion: "blurb-prose-v0",
      });
      await expect(loadLatestPassingBlurbRun(dir)).rejects.toThrow(/stale format.*blurb-prose-v0/s);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
