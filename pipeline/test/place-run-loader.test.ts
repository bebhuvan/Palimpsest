// The run-loader tests (ship pass): `places compile` may consume only a run
// whose audit passed the I8 tripwire AND whose format + prompt version match
// the current lane. The walk is newest-first and fail-closed — a halted run
// is recorded and walked past, never shipped; a stale-prompt run is never
// consumed silently just because its audit passed.
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadLatestPassingPlaceLedeRun } from "../src/cli";
import { PLACE_SENTENCE_PROMPT_VERSION } from "../src/prose/place";

const FORMAT = "palimpsest-place-sentence-run-v1";

function seedRun(
  dir: string,
  name: string,
  opts: {
    fused: number;
    sampled: number;
    promptVersion?: string;
    format?: string;
    cellSlug?: string;
  },
): void {
  const run = {
    format: opts.format ?? FORMAT,
    promptVersion: opts.promptVersion ?? PLACE_SENTENCE_PROMPT_VERSION,
    cells: opts.cellSlug
      ? [{ slug: opts.cellSlug, rowKind: "lead", rowIndex: 0, text: "A cell." }]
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
  const dir = mkdtempSync(join(tmpdir(), "place-run-loader-"));
  mkdirSync(dir, { recursive: true });
  return dir;
}

describe("loadLatestPassingPlaceLedeRun", () => {
  test("returns the newest passing run and reports the audit rate", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "place-ledes-2026-09-05T00-00-00-000Z", { fused: 5, sampled: 215 });
      seedRun(dir, "place-ledes-2026-09-06T00-00-00-000Z", {
        fused: 2,
        sampled: 100,
        cellSlug: "vienna",
      });
      const { run, fusedPer100 } = await loadLatestPassingPlaceLedeRun(dir);
      expect(run.cells[0]?.slug).toBe("vienna");
      expect(fusedPer100).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("walks past a halted run to the last passing one", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "place-ledes-2026-09-05T00-00-00-000Z", {
        fused: 5,
        sampled: 215,
        cellSlug: "athens",
      });
      seedRun(dir, "place-ledes-2026-09-06T00-00-00-000Z", { fused: 30, sampled: 100 });
      const { run, halted } = await loadLatestPassingPlaceLedeRun(dir);
      expect(run.cells[0]?.slug).toBe("athens");
      expect(halted[0]).toContain("place-ledes-2026-09-06");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("refuses a passing-audit run written by a stale prompt", async () => {
    const dir = seedDir();
    try {
      seedRun(dir, "place-ledes-2026-09-06T00-00-00-000Z", {
        fused: 0,
        sampled: 100,
        promptVersion: "place-lede-sentences-v5",
      });
      await expect(loadLatestPassingPlaceLedeRun(dir)).rejects.toThrow(
        /stale format.*place-lede-sentences-v5/s,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("refuses an unaudited run and a stale lane format, naming both", async () => {
    const dir = seedDir();
    try {
      writeFileSync(
        join(dir, "place-ledes-2026-09-06T00-00-00-000Z.prose.json"),
        JSON.stringify({ format: FORMAT, promptVersion: PLACE_SENTENCE_PROMPT_VERSION }),
      );
      seedRun(dir, "place-ledes-2026-09-05T00-00-00-000Z", {
        fused: 0,
        sampled: 100,
        format: "palimpsest-place-lede-run-v1",
      });
      await expect(loadLatestPassingPlaceLedeRun(dir)).rejects.toThrow(
        /stale format.*palimpsest-place-lede-run-v1/s,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
