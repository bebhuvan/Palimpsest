import { createHash } from "node:crypto";
import { join } from "node:path";
import { ConflictCorePayloadSchema, formatYear, REGION_LABELS } from "@palimpsest/schema";
import {
  type CliopatriaPolitySeed,
  fetchWikipediaTitlesIntoVault,
  type ParsedWikipediaArticle,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { CONFLICT_CATALOG, type ConflictCatalogEntry } from "./catalogs/layers/conflict-catalog.ts";
import { extractCoordsStrata, loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  type BatchPassOptions,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  formatWikiPromptLines,
  generateAndRepairPassRecord,
  measureWikiEvidenceTier,
  resolveCleanWikiArticle,
  runBoundedConcurrency,
  selectBalancedBatch,
} from "./llm-batch.ts";

export const CONFLICT_PASS_ID = "conflict.core";
export const CONFLICT_PROMPT_VERSION = "conflict-v1.0";
const DEFAULT_CONFLICT_MODEL = "opencode-go/hy4-flash-free";

interface ConflictWorkItem {
  entry: ConflictCatalogEntry;
  wp?: ParsedWikipediaArticle | undefined;
  slices: Array<{ heading: string; body: string }>;
  strata: string[];
  allowedSourceIds: Set<string>;
  evidenceSha256: string;
}

/**
 * Static system prompt (>1,250 tokens) to activate OpenAI prompt caching on calls 2..N.
 */
const CONFLICT_SYSTEM_PROMPT = `You write lucid, unsanitized, non-glorifying historical summaries of battles, sieges, wars, rebellions, plagues, famines, and earth disasters for curious non-specialists in Palimpsest.

EDITORIAL APPROACH:
- Do NOT write hero-worship or armchair-general "flank maneuvering" jargon. Write for smart everyday readers who want to know why a shock erupted, what physically drove it—steel, logistics, pathogens, volcanic ash, drought, trade routes, taxation, or finance—and how ordinary life and politics shifted afterward.
- Include the full human cost and concrete mechanisms: unpaid soldiers mutinying, city starvation under blockade, plague spreading along grain ships or troop trains, bronze cannon cracking stone walls, tax systems breaking under crop failure, or treaties and public-health rules forged in exhaustion.
- Ground every claim strictly in the supplied HISTORICAL SOURCE NOTES (Wikipedia article excerpts, sovereignty layers at those coordinates, and catalog anchor facts). Never invent casualty counts, commander quotes, weather events, or troop numbers not stated in the supplied notes.
- Explain any technical military, medical, geophysical, or fiscal term in plain everyday English.

OUTPUT FIELDS:
- "belligerents": 10-150 chars. For armed conflicts: concise "Side A vs. Side B". For plagues, famines, or earth disasters: concise "Hazard / pathogen & affected societies or regions" (e.g., "Yersinia pestis spreading across Eurasian trade corridors").
- "outcome": 15-175 chars. One crisp summary phrase capturing how the shock ended and the immediate structural result.
- "blurb": 45-280 chars. Two vivid sentences capturing what broke out, what physically or politically turned it, and what world changed on the ground afterward.
- "detail": OPTIONAL 30-285 chars. One concrete verified detail from the supplied notes—a weapon technology, supply breakdown, disease toll, atmospheric effect, betrayal, artillery count, or unintended aftermath. OMIT on sparse notes lacking specific extra detail.
- "citations": array of exact string IDs copied verbatim from "Allowed citation IDs".

STRICT HONESTY & STYLE GUARDRAILS:
- ZERO AI clichés ("testament", "tapestry", "beacon", "vibrant", "complex web", "pivotal moment", "turned the tide of history", "forever changed").
- ZERO meta-prompt leaks ("the packet", "evidence packet", "supplied notes", "according to sources") and zero academic citations like "Smith (2012)" or "et al.".
- Never rank cruelties against each other ("more brutal than"), and end every sentence cleanly on words and punctuation (never trail off on "c." or "ca.").
- Return ONLY raw JSON matching {"belligerents": "...", "outcome": "...", "blurb": "...", "detail": "...", "citations": [...]}.

EXEMPLAR 1 (SIEGE / EMPIRES):
{
  "belligerents": "Ottoman army under Mehmed II vs. Byzantine defenders and Genoese-Venetian sailors",
  "outcome": "Ottoman breach of the Theodosian Walls ending the Byzantine state and shifting eastern Mediterranean trade.",
  "blurb": "In 1453 Mehmed II encircled Constantinople with heavy bronze bombards and hauled ships overland on greased rollers to bypass the Golden Horn chain. After fifty-three days of starvation and bombardment, Janissaries poured through a breached gate, sacked the shrunken city, and turned an ancient imperial capital into the seat of Ottoman expansion.",
  "detail": "Hungarian gunfounder Orban cast massive bronze cannon—one nearly nine meters long—that battered thousand-year-old stone ramparts day after day while Venice's relief squadron arrived too late.",
  "citations": ["wp-fall-of-constantinople", "cliopatria"]
}

EXEMPLAR 2 (REBELLION / COLONIAL EXTRACTION):
{
  "belligerents": "Confederated Pueblo nations led by Popé vs. Spanish settlers and Franciscan friars in New Mexico",
  "outcome": "Spanish expulsion for twelve years and permanent curtailment of forced mission labor after Spain returned.",
  "blurb": "Driven by years of drought, livestock raids, and Spanish friars whipping and jailing ritual leaders, Pueblo runners carried knotted cords across desert towns to rise on a single morning in 1680. They besieged Santa Fe, cut its water ditch, and drove survivors south to El Paso.",
  "detail": "When Spanish columns retook Santa Fe twelve years later, they dropped the forced labor-tribute system and tolerated Pueblo ceremonial chambers to prevent another uprising.",
  "citations": ["wp-pueblo-revolt-1680"]
}

EXEMPLAR 3 (NAVAL / FISCAL WAR):
{
  "belligerents": "Qing dynasty vs. British Crown and East India Company forces",
  "outcome": "Treaty of Nanking ceded Hong Kong Island, opened five treaty ports, and set British tariffs by treaty.",
  "blurb": "After Qing commissioner Lin Zexu confiscated and destroyed chests of smuggled British opium at Canton in 1839, iron steamships shattered coastal forts and cut the Grand Canal grain artery to Beijing. Forced under the guns of Nanjing, the Qing court surrendered tariff autonomy and opened treaty ports.",
  "detail": "The shallow-draft iron steamer Nemesis destroyed dozens of wooden war junks in rivers where traditional sailing frigates could not maneuver.",
  "citations": ["wp-first-opium-war", "cliopatria"]
}`;

async function harvestMissingConflictWikis(
  vault: Vault,
  entries: readonly ConflictCatalogEntry[],
): Promise<void> {
  const missing: string[] = [];
  for (const e of entries) {
    const hit = await vault.get("wikipedia", `en:${e.wikiTitle}`);
    if (hit.status !== "hit") missing.push(e.wikiTitle);
  }
  if (missing.length === 0) return;
  const res = await fetchWikipediaTitlesIntoVault(vault, [...new Set(missing)], "en");
  console.log(
    `Conflict Wikipedia harvest: pinned=${res.pinned}, skipped=${res.skipped}, misses=${res.failed.length}`,
  );
}

function formatConflictPrompt(item: ConflictWorkItem): string {
  const { entry, wp, slices, strata, allowedSourceIds } = item;
  const wikiLines = formatWikiPromptLines(wp, slices, {
    missingLine:
      "Wikipedia excerpt: unavailable (stick strictly to catalog summary and regional states below).",
  });
  return [
    `CONFLICT RECORD:`,
    `Event: ${entry.name} (${entry.kind} · ${formatYear(entry.year)})`,
    `Region: ${REGION_LABELS[entry.region]} · Coordinates: (${entry.coords[0].toFixed(2)}, ${entry.coords[1].toFixed(2)})`,
    `Known sides: ${entry.fallbackBelligerents}`,
    `Known result: ${entry.fallbackOutcome}`,
    ...(strata.length ? [`Sovereignty strata nearby: ${strata.join("; ")}`] : []),
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

async function prepareConflictItem(
  entry: ConflictCatalogEntry,
  vault: Vault,
  cells: ReadonlyMap<number, number[]>,
  politiesById: ReadonlyMap<number, CliopatriaPolitySeed>,
): Promise<ConflictWorkItem> {
  const wp = await resolveCleanWikiArticle(vault, entry.wikiTitle);
  const slices = collectArticleSectionSlices(wp, 7200);
  const strata = extractCoordsStrata(entry.coords, cells, politiesById, 10);
  const allowedSourceIds = new Set<string>([
    ...(strata.length ? ["cliopatria"] : []),
    ...(wp ? [`wp-${entry.slug}`] : ["catalog"]),
  ]);
  const evidenceSha256 = createHash("sha256")
    .update(
      JSON.stringify({
        v: CONFLICT_PROMPT_VERSION,
        slug: entry.slug,
        strata,
        wpTitle: wp?.title ?? null,
        sliceHeadings: slices.map((s) => s.heading),
      }),
    )
    .digest("hex");
  return { entry, wp, slices, strata, allowedSourceIds, evidenceSha256 };
}

async function collectConflictQueue(
  batch: readonly ConflictCatalogEntry[],
  vault: Vault,
  cells: ReadonlyMap<number, number[]>,
  politiesById: ReadonlyMap<number, CliopatriaPolitySeed>,
  force: boolean,
): Promise<{ queue: ConflictWorkItem[]; skipped: number }> {
  const queue: ConflictWorkItem[] = [];
  let skipped = 0;
  for (const entry of batch) {
    const item = await prepareConflictItem(entry, vault, cells, politiesById);
    const existing = await vault.getEnrichmentPass("conflict", entry.slug, CONFLICT_PASS_ID);
    const fresh =
      !force &&
      existing?.evidenceSha256 === item.evidenceSha256 &&
      existing.promptVersion === CONFLICT_PROMPT_VERSION;
    if (fresh) skipped += 1;
    else queue.push(item);
  }
  return { queue, skipped };
}

/** Synthesize landmark wars, battles, sieges & rebellions (`conflict.core`) for the `shocks` lens. */
export async function runSynthesizeConflicts(opts: BatchPassOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const models = createModelSelector(opts, DEFAULT_CONFLICT_MODEL);
  const reasoningEffort = opts.reasoningEffort ?? "medium";
  const concurrency = Math.max(1, Math.min(16, opts.concurrency ?? 6));
  const maxUsd = opts.maxUsd ?? 0.45;
  const batch = selectBalancedBatch(CONFLICT_CATALOG, opts, {
    getSlug: (e) => e.slug,
    score: (e) => (e.year < 1800 ? 20 : 10),
    getBucket: (e) => e.region,
    label: "conflict",
  });
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    if (!opts.dryRun) await harvestMissingConflictWikis(vault, batch);
    const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
    const politiesById = new Map(strat.polities.map((p) => [p.id, p]));
    const { queue, skipped } = await collectConflictQueue(
      batch,
      vault,
      strat.cells,
      politiesById,
      Boolean(opts.force),
    );

    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Pass "${CONFLICT_PASS_ID}"${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped}, model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${CONFLICT_PASS_ID}" [${CONFLICT_PROMPT_VERSION}] -> ${models.summary} (reasoning=${reasoningEffort}): running ${queue.length} (skipped=${skipped}), ${models.isOpencodePool ? `concurrency=${concurrency}` : `warmup #1 solo then concurrency=${concurrency}`}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const picked = models.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.entry.slug,
          targetKind: "conflict",
          passId: CONFLICT_PASS_ID,
          domain: "core",
          promptVersion: CONFLICT_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: measureWikiEvidenceTier(item.wp, item.slices, 2400, 2),
          allowedSourceIds: item.allowedSourceIds,
          payloadSchema: ConflictCorePayloadSchema,
          systemPrompt: CONFLICT_SYSTEM_PROMPT,
          userPrompt: formatConflictPrompt(item),
          repairHint:
            "Return valid raw JSON matching {belligerents (6-160 chars), outcome (12-180 chars), blurb (40-310 chars), optional detail (25-295 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
          ...picked,
          reasoningEffort,
          maxTokens: 1300,
          temperature: 0.4,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.entry.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(CONFLICT_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
