import { createHash } from "node:crypto";
import { join } from "node:path";
import type {
  Coords,
  EnrichmentDomain,
  EnrichmentTargetKind,
  WorldRegion,
} from "@palimpsest/schema";
import type { z } from "zod";
import {
  type CliopatriaPolitySeed,
  fetchWikipediaTitlesIntoVault,
  type ParsedWikipediaArticle,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { extractCoordsStrata, loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  type BatchPassOptions,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  measureWikiEvidenceTier,
  resolveCleanWikiArticle,
  runAnthropicVerifiedBatch,
  runBoundedConcurrency,
  selectBalancedBatch,
} from "./llm-batch.ts";

export interface CatalogDotBaseEntry {
  slug: string;
  name: string;
  kind: string;
  year: number;
  coords: Coords;
  region: WorldRegion;
  wikiTitle: string;
}

export interface CatalogDotWorkItem<E extends CatalogDotBaseEntry> {
  entry: E;
  wp?: ParsedWikipediaArticle | undefined;
  slices: Array<{ heading: string; body: string }>;
  strata: string[];
  allowedSourceIds: Set<string>;
  evidenceSha256: string;
}

export interface CatalogDotPassConfig<
  E extends CatalogDotBaseEntry,
  P extends Record<string, unknown>,
> {
  passId: string;
  targetKind: EnrichmentTargetKind;
  domain: EnrichmentDomain;
  promptVersion: string;
  defaultModel: string;
  label: string;
  unitNoun: string;
  catalog: readonly E[];
  payloadSchema: z.ZodType<P>;
  systemPrompt: string;
  repairHint: string;
  score: (entry: E) => number;
  buildUserPrompt: (item: CatalogDotWorkItem<E>) => string;
}

async function harvestMissingCatalogWikis<E extends CatalogDotBaseEntry>(
  vault: Vault,
  entries: readonly E[],
  label: string,
): Promise<void> {
  const missing: string[] = [];
  for (const entry of entries) {
    const hit = await vault.get("wikipedia", `en:${entry.wikiTitle}`);
    if (hit.status !== "hit") missing.push(entry.wikiTitle);
  }
  if (missing.length === 0) return;
  const res = await fetchWikipediaTitlesIntoVault(vault, [...new Set(missing)], "en");
  console.log(
    `${label} Wikipedia harvest: pinned=${res.pinned}, skipped=${res.skipped}, misses=${res.failed.length}`,
  );
}

async function prepareCatalogDotQueue<E extends CatalogDotBaseEntry>(
  batch: readonly E[],
  vault: Vault,
  cells: ReadonlyMap<number, number[]>,
  politiesById: ReadonlyMap<number, CliopatriaPolitySeed>,
  targetKind: EnrichmentTargetKind,
  passId: string,
  promptVersion: string,
  force: boolean,
): Promise<{ queue: CatalogDotWorkItem<E>[]; skipped: number }> {
  const queue: CatalogDotWorkItem<E>[] = [];
  let skipped = 0;
  for (const entry of batch) {
    const wp = await resolveCleanWikiArticle(vault, entry.wikiTitle);
    const slices = collectArticleSectionSlices(wp, 6400);
    const strata = extractCoordsStrata(entry.coords, cells, politiesById, 8);
    const allowedSourceIds = new Set<string>(["wdSpine"]);
    if (wp) allowedSourceIds.add(`wp-${entry.slug}`);
    if (strata.length > 0) allowedSourceIds.add("cliopatria");
    const evidenceSha256 = createHash("sha256")
      .update(
        JSON.stringify({
          slug: entry.slug,
          kind: entry.kind,
          year: entry.year,
          wpRev: wp?.revision ?? null,
          strata,
        }),
      )
      .digest("hex");
    if (!force) {
      const existing = await vault.getEnrichmentPass(targetKind, entry.slug, passId);
      if (
        existing &&
        existing.evidenceSha256 === evidenceSha256 &&
        existing.promptVersion === promptVersion
      ) {
        skipped += 1;
        continue;
      }
    }
    queue.push({ entry, wp, slices, strata, allowedSourceIds, evidenceSha256 });
  }
  return { queue, skipped };
}

/** Shared runner for curated globe-dot synthesis passes (e.g. `belief.core`, `voice.core`). */
export async function runCatalogDotSynthesis<
  E extends CatalogDotBaseEntry,
  P extends Record<string, unknown>,
>(cfg: CatalogDotPassConfig<E, P>, opts: BatchPassOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const models = createModelSelector(opts, cfg.defaultModel);
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(16, opts.concurrency ?? 6));
  const maxUsd = opts.maxUsd ?? 0.45;
  const batch = selectBalancedBatch(cfg.catalog, opts, {
    getSlug: (e) => e.slug,
    score: cfg.score,
    getBucket: (e) => e.region,
    label: cfg.label,
  });
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    if (!opts.dryRun) await harvestMissingCatalogWikis(vault, batch, cfg.label);
    const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
    const politiesById = new Map(strat.polities.map((p) => [p.id, p]));
    const { queue, skipped } = await prepareCatalogDotQueue(
      batch,
      vault,
      strat.cells,
      politiesById,
      cfg.targetKind,
      cfg.passId,
      cfg.promptVersion,
      Boolean(opts.force),
    );

    if (opts.dryRun || queue.length === 0) {
      const mode = opts.dryRun ? "dry-run" : "up-to-date";
      console.log(
        `${cfg.passId} (${mode}): ${queue.length} queued, ${skipped} pinned, model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    const toCall = (item: CatalogDotWorkItem<E>) => ({
      slug: item.entry.slug,
      targetKind: cfg.targetKind,
      passId: cfg.passId,
      domain: cfg.domain,
      promptVersion: cfg.promptVersion,
      evidenceSha256: item.evidenceSha256,
      evidenceTier: measureWikiEvidenceTier(item.wp, item.slices, 2400, 2),
      allowedSourceIds: item.allowedSourceIds,
      payloadSchema: cfg.payloadSchema,
      systemPrompt: cfg.systemPrompt,
      userPrompt: cfg.buildUserPrompt(item),
      repairHint: cfg.repairHint,
      ...models.pick(),
      reasoningEffort,
      maxTokens: 1300,
      temperature: 0.4,
      state,
    });
    if (opts.batch && models.primaryModels[0]?.startsWith("anthropic/")) {
      console.log(
        `Running ${cfg.passId} [${cfg.promptVersion}] via Anthropic Batches on ${models.summary}: ${queue.length} ${cfg.unitNoun} (${skipped} pinned)`,
      );
      await runAnthropicVerifiedBatch(
        queue.map(toCall),
        maxUsd,
        state,
        (record) => vault.putEnrichmentPass(record),
        { batchId: opts.batchId, submitOnly: opts.batchSubmitOnly },
      );
      return finishPassBatch(cfg.passId, skipped, state);
    }

    console.log(
      `Running ${cfg.passId} [${cfg.promptVersion}] on ${models.summary}: ${queue.length} ${cfg.unitNoun} (${skipped} pinned), workers=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const record = await generateAndRepairPassRecord(toCall(item));
        await vault.putEnrichmentPass(record);
      },
      (item) => item.entry.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(cfg.passId, skipped, state);
  } finally {
    vault.close();
  }
}
