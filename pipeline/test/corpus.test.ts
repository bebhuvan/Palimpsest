import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { EnrichmentPassRecord } from "@palimpsest/schema";
import { expect, it } from "vitest";
import { restoreCorpus, saveCorpus } from "../src/compile/corpus.ts";
import { Vault } from "../src/vault/index.ts";

const profile = (blurb: string): EnrichmentPassRecord => ({
  schemaVersion: 1,
  targetKind: "entity",
  slug: "skanderbeg",
  passId: "people.core",
  domain: "core",
  promptVersion: "people-v1.1",
  model: "test/model",
  synthesizedAt: "2026-12-13T00:00:00.000Z",
  evidenceSha256: "a".repeat(64),
  evidenceTier: "rich",
  citations: ["wp"],
  payload: { blurb },
});

const FILES = [
  "research/vision-guides-ember.jsonl",
  "research/short-histories-ember.jsonl",
  "research/library-descriptions-ember.jsonl",
  "research/page-dates.json",
  "research/people-selection.tsv",
  "raw/wikidata-people/manifest.json",
  "raw/wikidata-people/labels.tsv",
  "raw/wikidata-people/pool.tsv",
];

it("gives a lost text back, and never writes over a newer one", async () => {
  const root = mkdtempSync(join(tmpdir(), "corpus-"));
  try {
    for (const file of FILES) {
      mkdirSync(dirname(join(root, "data", file)), { recursive: true });
      writeFileSync(join(root, "data", file), `contents of ${file}`);
    }
    const vault = new Vault(join(root, "data/vault"));
    await vault.putEnrichmentPass(profile("as saved"));
    vault.close();
    await saveCorpus(root);

    rmSync(join(root, "data"), { recursive: true });
    expect(await restoreCorpus(root)).toEqual({ texts: 1, files: 8, kept: 0 });
    expect(readFileSync(join(root, "data/raw/wikidata-people/pool.tsv"), "utf8")).toBe(
      "contents of raw/wikidata-people/pool.tsv",
    );

    const later = new Vault(join(root, "data/vault"));
    await later.putEnrichmentPass(profile("corrected since"));
    later.close();
    expect((await restoreCorpus(root)).texts).toBe(0);
    const after = new Vault(join(root, "data/vault"));
    const kept = await after.getEnrichmentPass("entity", "skanderbeg", "people.core");
    after.close();
    expect(kept?.payload).toEqual({ blurb: "corrected since" });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
