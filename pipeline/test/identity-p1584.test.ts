// P1584 identity (P1 ⑭, ported from V1's pleiades_wikidata.py): the Wikidata
// Pleiades-ID property is a strong ancient-place identity claim. The snapshot
// is acquired once (live WDQS, acquisition-time only) and every later read is
// checksum-verified and offline. Decisions: auto_accept (one item asserts the
// id), propose (two or more — the queue owns it), none.
import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  canonicalPairsBytes,
  digestOf,
  loadP1584Snapshot,
  P1584_SNAPSHOT_FORMAT,
  resolvePleiadesId,
} from "../src/identity/p1584";

function envelopeFor(pairs: Array<{ pleiades_id: string; wikidata_id: string }>) {
  return {
    format: P1584_SNAPSHOT_FORMAT,
    description: "test snapshot",
    acquired_at: "2026-08-30T00:00:00Z",
    pair_count: pairs.length,
    pairs,
    sha256: undefined as string | undefined,
  };
}

async function writeSnapshot(pairs: Array<{ pleiades_id: string; wikidata_id: string }>) {
  const dir = mkdtempSync(join(tmpdir(), "p1584-"));
  const path = join(dir, "p1584.json");
  // The envelope pins the WELL-FORMED pairs only — what acquire produces and
  // what the loader digests after dropping malformed rows.
  const wellFormed = pairs.filter(
    (p) => /^\d+$/.test(p.pleiades_id) && /^Q\d+$/.test(p.wikidata_id),
  );
  const envelope = envelopeFor(pairs);
  envelope.sha256 = digestOf(canonicalPairsBytes(wellFormed));
  await Bun.write(path, JSON.stringify(envelope));
  return { path, dir, envelope };
}

const PAIRS = [
  { pleiades_id: "640044", wikidata_id: "Q106999" }, // Byzantion/Constantinople
  { pleiades_id: "207936", wikidata_id: "Q2269" }, // Byzantium-region case
  { pleiades_id: "207936", wikidata_id: "Q192109" }, // …two items claim it
  { bad: true, pleiades_id: "xx", wikidata_id: "Q1" },
  { bad: true, pleiades_id: "123", wikidata_id: "nope" },
];

describe("loadP1584Snapshot", () => {
  it("groups well-formed pairs pleiades id → sorted QIDs, dropping malformed ones", async () => {
    const { path, dir } = await writeSnapshot(PAIRS);
    try {
      const snapshot = await loadP1584Snapshot(path);
      expect(snapshot.get("640044")).toEqual(["Q106999"]);
      expect(snapshot.get("207936")).toEqual(["Q192109", "Q2269"]);
      expect(snapshot.has("123")).toBe(false); // malformed wikidata id dropped
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a snapshot whose recorded digest does not match its pairs (fail-closed)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "p1584-"));
    const path = join(dir, "p1584.json");
    try {
      const envelope = envelopeFor([{ pleiades_id: "1", wikidata_id: "Q2" }]);
      envelope.sha256 = "0".repeat(64);
      await Bun.write(path, JSON.stringify(envelope));
      await expect(loadP1584Snapshot(path)).rejects.toThrow(/digest/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a file that is not a P1584 snapshot envelope", async () => {
    const dir = mkdtempSync(join(tmpdir(), "p1584-"));
    const path = join(dir, "nope.json");
    try {
      await Bun.write(path, JSON.stringify({ pairs: "not an envelope" }));
      await expect(loadP1584Snapshot(path)).rejects.toThrow(/snapshot/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("resolvePleiadesId", () => {
  const snapshot = new Map<string, string[]>([
    ["640044", ["Q106999"]],
    ["207936", ["Q192109", "Q2269"]],
  ]);

  it("auto-accepts when exactly one Wikidata item asserts the id", () => {
    const d = resolvePleiadesId("640044", snapshot);
    expect(d.decision).toBe("auto_accept");
    expect(d.qids).toEqual(["Q106999"]);
  });

  it("proposes when two items assert the id (the queue disambiguates)", () => {
    const d = resolvePleiadesId("207936", snapshot);
    expect(d.decision).toBe("propose");
    expect(d.qids).toHaveLength(2);
  });

  it("returns none for unknown and malformed ids", () => {
    expect(resolvePleiadesId("999999", snapshot).decision).toBe("none");
    expect(resolvePleiadesId("byzantium", snapshot).decision).toBe("none");
  });
});
