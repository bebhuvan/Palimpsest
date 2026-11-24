import { join } from "node:path";
import { loadLocalArchivesCorpus } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { buildSeedContent } from "./catalogs/dossiers/seed-dossiers.ts";
import { PROMPT_VERSION, type SynthesizeDossiersOptions, synthesizeDossiers } from "./synthesis.ts";

export async function runSynthesize(
  opts: SynthesizeDossiersOptions & { rootDir?: string | undefined } = {},
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const { rootDir = process.cwd(), ...synthOpts } = opts;
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const localCorpus = loadLocalArchivesCorpus();
    const seedContent = await buildSeedContent(vault, localCorpus.excerpts, {
      applySynthesis: false,
    });
    const result = await synthesizeDossiers(vault, seedContent.dossiers, synthOpts);
    const modeTag = opts.dryRun ? " (dry-run)" : "";
    console.log(
      `Synthesis${modeTag} [${PROMPT_VERSION}]: synthesized=${result.synthesized}, skipped=${result.skipped}, failed=${result.failed.length}`,
    );
    if (result.failed.length > 0) {
      throw new Error(
        `Synthesis failed for ${result.failed.length} dossier(s):\n${result.failed.join("\n")}`,
      );
    }
    return result;
  } finally {
    vault.close();
  }
}
