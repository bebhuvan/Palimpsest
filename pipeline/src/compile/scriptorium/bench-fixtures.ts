import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Dossier } from "@palimpsest/schema";
import { loadLocalArchivesCorpus } from "../../sources/index.ts";
import { Vault } from "../../vault/index.ts";
import { buildSeedContent } from "../catalogs/dossiers/seed-dossiers.ts";
import { buildEvidencePack, type EvidencePack } from "../synthesis.ts";
import { buildScriptoriumPacket, type ScriptoriumPacket } from "./packet.ts";

/**
 * The frozen bench set: six dossiers across five regions, two of them about atrocity or
 * coercion and one with thin ancient evidence. Fixtures live in gitignored `data/research`
 * because they carry CC BY-SA Wikipedia text; anyone with the vault can re-freeze them, and
 * the hash printed by `freeze` shows whether two machines are scoring the same input.
 */
export const BENCH_SLUGS = [
  "congo-rubber-casement-1899",
  "makuria-dongola-baqt-750",
  "dholavira-lothal-indus-2200bce",
  "an-lushan-du-fu-tang-755",
  "cahokia-mississippi-1150",
  "ghazna-nandana-al-biruni-1030",
] as const;

export interface BenchFixture {
  slug: string;
  frozenAt: string;
  dossier: Dossier;
  pack: EvidencePack;
  evidenceSha256: string;
  attestedYears: number[];
  baseBytes: number;
  /** K1 evidence (full sections, a source per article); absent on fixtures frozen before K1. */
  scriptorium?: ScriptoriumPacket | undefined;
}

export function benchDir(rootDir: string): string {
  return join(rootDir, "data/research/bench");
}

export async function freezeBenchFixtures(
  rootDir: string,
  slugs: readonly string[],
): Promise<void> {
  const vault = new Vault(join(rootDir, "data/vault"));
  // Glossary articles go to a bench-only store: freezing never writes the shared vault.
  const glossaryStore = new Vault(join(benchDir(rootDir), "glossary-vault"));
  try {
    const { dossiers } = await buildSeedContent(vault, loadLocalArchivesCorpus().excerpts, {
      applySynthesis: false,
    });
    const dir = join(benchDir(rootDir), "fixtures");
    mkdirSync(dir, { recursive: true });
    for (const slug of slugs) {
      const dossier = dossiers.find((d) => d.slug === slug);
      if (!dossier) throw new Error(`Bench slug "${slug}" is not in the seed catalog.`);
      const { pack, evidenceSha256, attestedYears } = await buildEvidencePack(dossier, vault);
      const fixture: BenchFixture = {
        slug,
        frozenAt: new Date().toISOString(),
        dossier,
        pack,
        evidenceSha256,
        attestedYears: [...attestedYears].sort((a, b) => a - b),
        baseBytes: Buffer.byteLength(JSON.stringify(dossier), "utf8"),
        scriptorium: await buildScriptoriumPacket(vault, dossier, pack, glossaryStore),
      };
      const body = JSON.stringify(fixture);
      writeFileSync(join(dir, `${slug}.json`), body);
      const hash = createHash("sha256").update(JSON.stringify(pack)).digest("hex").slice(0, 12);
      console.log(`froze ${slug} (packet ${hash}, ${Math.round(body.length / 1024)} KB)`);
    }
  } finally {
    vault.close();
    glossaryStore.close();
  }
}

export function loadBenchFixture(rootDir: string, slug: string): BenchFixture {
  const path = join(benchDir(rootDir), "fixtures", `${slug}.json`);
  if (!existsSync(path)) {
    throw new Error(`Missing bench fixture ${path}. Run: npm run knowledge:bench -- freeze`);
  }
  return JSON.parse(readFileSync(path, "utf8")) as BenchFixture;
}
