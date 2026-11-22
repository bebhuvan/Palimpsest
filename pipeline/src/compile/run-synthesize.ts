import { join } from "node:path";
import { loadLocalArchivesCorpus } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { buildSeedContent } from "./seed-dossiers.ts";
import { PROMPT_VERSION, synthesizeDossiers } from "./synthesis.ts";

export async function runSynthesize(
  opts: {
    rootDir?: string | undefined;
    modelSpec?: string | undefined;
    critiqueModelSpec?: string | undefined;
    noCritique?: boolean | undefined;
    slugs?: readonly string[] | undefined;
    concurrency?: number | undefined;
    force?: boolean | undefined;
    dryRun?: boolean | undefined;
  } = {},
): Promise<{ synthesized: number; skipped: number; failed: string[] }> {
  const rootDir = opts.rootDir ?? process.cwd();
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const localCorpus = loadLocalArchivesCorpus();
    const seedContent = await buildSeedContent(vault, localCorpus.excerpts, {
      applySynthesis: false,
    });
    const result = await synthesizeDossiers(vault, seedContent.dossiers, {
      ...(opts.modelSpec !== undefined ? { modelSpec: opts.modelSpec } : {}),
      ...(opts.critiqueModelSpec !== undefined
        ? { critiqueModelSpec: opts.critiqueModelSpec }
        : {}),
      ...(opts.noCritique !== undefined ? { noCritique: opts.noCritique } : {}),
      ...(opts.slugs !== undefined ? { slugs: opts.slugs } : {}),
      ...(opts.concurrency !== undefined ? { concurrency: opts.concurrency } : {}),
      ...(opts.force !== undefined ? { force: opts.force } : {}),
      ...(opts.dryRun !== undefined ? { dryRun: opts.dryRun } : {}),
    });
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
