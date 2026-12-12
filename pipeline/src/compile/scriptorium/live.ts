import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Dossier, type SynthesisOverlay, verifySynthesisOverlay } from "@palimpsest/schema";
import { loadLocalArchivesCorpus, parseProviderModel } from "../../sources/index.ts";
import { Vault } from "../../vault/index.ts";
import { buildSeedContent } from "../catalogs/dossiers/seed-dossiers.ts";
import { isBannedModel } from "../llm-batch.ts";
import { buildAllowedSets, buildEvidencePack, collectOverlayCitationIds } from "../synthesis.ts";
import { DOSSIER_PROMPT_VERSION } from "./dossier-recipe.ts";
import { buildScriptoriumPacket, FULL_PACKET_BUDGET, STANDARD_PACKET_BUDGET } from "./packet.ts";
import {
  type PreparedScriptoriumDossier,
  prepareScriptoriumDossier,
  type ScriptoriumRunOutcome,
  writeAndCheckScriptoriumDossier,
} from "./run-one.ts";

/**
 * Live Scriptorium dossier writer (BUILD_PLAN §10.2–10.3, slice K2): drafts or rewrites
 * dossiers using numbered-passage packets and the bounded check loop, publishing to
 * `data/vault` only when both schema/citation gates and the two-pass loop approve.
 */

/** @internal exported for tests */
export interface ScriptoriumWriteOptions {
  rootDir?: string | undefined;
  modelSpec: string;
  judgeSpec: string;
  fullContext?: boolean | undefined;
  slugs?: readonly string[] | undefined;
  replaceBanned?: boolean | undefined;
  force?: boolean | undefined;
  dryRun?: boolean | undefined;
  limit?: number | undefined;
  concurrency?: number | undefined;
}

export interface ScriptoriumWriteResult {
  attempted: number;
  published: number;
  review: number;
  wait: number;
  failed: string[];
  pendingSlugs: string[];
}

/** @internal exported for tests */
export interface ScriptoriumWriteDeps {
  glossaryStore?: Vault | undefined;
  reviewLogPath?: string | undefined;
  runOne?:
    | ((
        prep: PreparedScriptoriumDossier,
        opts: {
          model: string;
          judge: string;
          evidenceSha256: string;
          promptVersion: string;
        },
      ) => Promise<ScriptoriumRunOutcome>)
    | undefined;
}

function modelFamily(spec: string): string {
  return spec.split("/")[1] ?? spec;
}

function resolveTargetList(dossiers: readonly Dossier[], slugs?: readonly string[]): Dossier[] {
  if (!slugs || slugs.length === 0) return [...dossiers];
  const bySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const selected: Dossier[] = [];
  const seen = new Set<string>();
  for (const raw of slugs) {
    const slug = raw.trim();
    if (!slug) continue;
    const hit = bySlug.get(slug);
    if (!hit) throw new Error(`Unknown dossier slug "${slug}"`);
    if (!seen.has(slug)) {
      seen.add(slug);
      selected.push(hit);
    }
  }
  return selected;
}

async function selectPendingDossiers(
  vault: Vault,
  targets: readonly Dossier[],
  opts: Pick<ScriptoriumWriteOptions, "force" | "replaceBanned" | "limit">,
): Promise<{ pending: Dossier[]; skipped: number }> {
  const pending: Dossier[] = [];
  let skipped = 0;
  for (const dossier of targets) {
    const existing = await vault.getSynthesis(dossier.slug);
    const include =
      Boolean(opts.force) ||
      !existing ||
      (Boolean(opts.replaceBanned) && isBannedModel(existing.model));
    if (include) pending.push(dossier);
    else skipped += 1;
  }
  const capped =
    opts.limit !== undefined && opts.limit > 0 ? pending.slice(0, opts.limit) : pending;
  return { pending: capped, skipped };
}

function attachUsedAddedSources(
  overlay: SynthesisOverlay,
  baseDossier: Dossier,
  addedSources: readonly Dossier["sources"][number][],
): SynthesisOverlay {
  const cited = collectOverlayCitationIds(overlay);
  const baseIds = new Set(baseDossier.sources.map((s) => s.id));
  const used = addedSources.filter((s) => cited.has(s.id) && !baseIds.has(s.id));
  return used.length > 0 ? { ...overlay, addedSources: used } : overlay;
}

function appendReviewEntry(path: string, entry: Record<string, unknown>): void {
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, `${JSON.stringify(entry)}\n`);
}

function resolveConcurrency(modelSpec: string, requested?: number): number {
  const fallback = modelSpec.startsWith("subq/") ? 1 : 2;
  const raw = requested !== undefined && Number.isFinite(requested) ? requested : fallback;
  return Math.max(1, Math.min(10, Math.trunc(raw)));
}

async function processOneDossier(
  vault: Vault,
  glossaryStore: Vault,
  dossier: Dossier,
  opts: ScriptoriumWriteOptions,
  reviewLogPath: string,
  runOne: NonNullable<ScriptoriumWriteDeps["runOne"]>,
): Promise<"published" | "review" | "wait"> {
  const { pack, evidenceSha256, attestedYears } = await buildEvidencePack(dossier, vault);
  const useFull = opts.fullContext ?? true;
  const budget = useFull ? FULL_PACKET_BUDGET : STANDARD_PACKET_BUDGET;
  const scriptorium = await buildScriptoriumPacket(vault, dossier, pack, glossaryStore, budget);
  const prep = prepareScriptoriumDossier(dossier, pack, scriptorium, attestedYears);
  const outcome = await runOne(prep, {
    model: opts.modelSpec,
    judge: opts.judgeSpec,
    evidenceSha256,
    promptVersion: DOSSIER_PROMPT_VERSION,
  });

  if (outcome.verdict.ok && outcome.loop?.status === "publish") {
    const finalOverlay = attachUsedAddedSources(
      outcome.verdict.overlay,
      dossier,
      scriptorium.addedSources,
    );
    const verified = verifySynthesisOverlay(finalOverlay, buildAllowedSets(dossier));
    if (verified.ok) {
      await vault.putSynthesis(finalOverlay);
      console.log(
        `  + ${dossier.slug} (${opts.modelSpec}, addedSources=${finalOverlay.addedSources?.length ?? 0})`,
      );
      return "published";
    }
    appendReviewEntry(reviewLogPath, {
      slug: dossier.slug,
      status: "wait",
      model: opts.modelSpec,
      judge: opts.judgeSpec,
      errors: verified.errors,
      at: new Date().toISOString(),
    });
    return "wait";
  }

  const status = outcome.loop?.status === "review" ? "review" : "wait";
  appendReviewEntry(reviewLogPath, {
    slug: dossier.slug,
    status,
    model: opts.modelSpec,
    judge: opts.judgeSpec,
    errors: outcome.verdict.ok ? [] : outcome.verdict.errors,
    review: outcome.loop?.review ?? [],
    dropped: outcome.loop?.dropped ?? [],
    at: new Date().toISOString(),
  });
  console.log(`  ~ ${dossier.slug} -> ${status} (not committed)`);
  return status;
}

/** @internal exported for tests */
export async function runScriptoriumDossiers(
  vault: Vault,
  dossiers: readonly Dossier[],
  opts: ScriptoriumWriteOptions,
  deps?: ScriptoriumWriteDeps,
): Promise<ScriptoriumWriteResult> {
  parseProviderModel(opts.modelSpec);
  parseProviderModel(opts.judgeSpec);
  if (isBannedModel(opts.modelSpec)) {
    throw new Error(`Writer model "${opts.modelSpec}" is banned from live publishing.`);
  }
  if (modelFamily(opts.modelSpec) === modelFamily(opts.judgeSpec)) {
    throw new Error("Writer and judge must be different model families (BUILD_PLAN §10.2).");
  }

  const rootDir = opts.rootDir ?? process.cwd();
  const targets = resolveTargetList(dossiers, opts.slugs);
  const { pending, skipped } = await selectPendingDossiers(vault, targets, opts);
  const pendingSlugs = pending.map((d) => d.slug);

  if (opts.dryRun || pending.length === 0) {
    console.log(
      `[dry-run=${Boolean(opts.dryRun)}] knowledge-write model=${opts.modelSpec} judge=${opts.judgeSpec} full=${opts.fullContext ?? true} pending=${pending.length} (${pendingSlugs.join(", ") || "none"}) skipped=${skipped}`,
    );
    return { attempted: 0, published: 0, review: 0, wait: 0, failed: [], pendingSlugs };
  }

  const ownGlossary = !deps?.glossaryStore;
  const glossaryStore =
    deps?.glossaryStore ?? new Vault(join(rootDir, "data/research/scriptorium-glossary"));
  const reviewLogPath =
    deps?.reviewLogPath ?? join(rootDir, "data/research/scriptorium-review.jsonl");
  const runOne =
    deps?.runOne ??
    ((prep, runOpts) =>
      writeAndCheckScriptoriumDossier(prep, { ...runOpts, requireAllSections: false }));
  const concurrency = resolveConcurrency(opts.modelSpec, opts.concurrency);
  console.log(
    `Scriptorium [${DOSSIER_PROMPT_VERSION}] -> ${opts.modelSpec} (judge=${opts.judgeSpec}, full=${opts.fullContext ?? true}, concurrency=${concurrency}): running ${pending.length} (skipped=${skipped})`,
  );

  const counts = { published: 0, review: 0, wait: 0 };
  const failed: string[] = [];
  let cursor = 0;

  const runNext = async (dossier: Dossier): Promise<void> => {
    try {
      const outcome = await processOneDossier(
        vault,
        glossaryStore,
        dossier,
        opts,
        reviewLogPath,
        runOne,
      );
      counts[outcome] += 1;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      failed.push(`${dossier.slug}: ${msg}`);
      console.error(`  ! ${dossier.slug} failed: ${msg}`);
    }
  };

  try {
    await Promise.all(
      Array.from({ length: Math.min(concurrency, pending.length) }, async () => {
        while (cursor < pending.length) {
          const dossier = pending[cursor++];
          if (dossier) await runNext(dossier);
        }
      }),
    );
  } finally {
    if (ownGlossary) glossaryStore.close();
  }

  console.log(
    `Scriptorium complete: published=${counts.published}, review=${counts.review}, wait=${counts.wait}, failed=${failed.length}`,
  );
  return {
    attempted: pending.length,
    published: counts.published,
    review: counts.review,
    wait: counts.wait,
    failed,
    pendingSlugs,
  };
}

function readFlag(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function parseKnowledgeWriteArgs(args: readonly string[]): ScriptoriumWriteOptions {
  const modelSpec = readFlag(args, "--model");
  const judgeSpec = readFlag(args, "--judge");
  if (!modelSpec) throw new Error("knowledge-write requires --model <route/model>");
  if (!judgeSpec) throw new Error("knowledge-write requires --judge <route/model>");
  const slugsRaw = readFlag(args, "--slugs");
  const limitRaw = readFlag(args, "--limit");
  const concRaw = readFlag(args, "--concurrency");
  return {
    modelSpec,
    judgeSpec,
    fullContext: !args.includes("--compact-context"),
    replaceBanned: args.includes("--replace-banned"),
    force: args.includes("--force"),
    dryRun: args.includes("--dry-run"),
    slugs: slugsRaw
      ? slugsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined,
    limit: limitRaw ? Number(limitRaw) : undefined,
    concurrency: concRaw ? Number(concRaw) : undefined,
  };
}

export async function runKnowledgeWriteCommand(
  args: readonly string[],
  rootDir = process.cwd(),
): Promise<ScriptoriumWriteResult> {
  const opts = parseKnowledgeWriteArgs(args);
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const seedContent = await buildSeedContent(vault, loadLocalArchivesCorpus().excerpts, {
      applySynthesis: false,
    });
    const result = await runScriptoriumDossiers(vault, seedContent.dossiers, {
      ...opts,
      rootDir,
    });
    if (result.failed.length > 0) {
      throw new Error(
        `Scriptorium had ${result.failed.length} failure(s):\n${result.failed.join("\n")}`,
      );
    }
    return result;
  } finally {
    vault.close();
  }
}
