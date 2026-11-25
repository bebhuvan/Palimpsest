import { join } from "node:path";
import {
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type PolityDeepLensItem,
  PolityDeepLensItemSchema,
  verifyEnrichmentPassRecord,
} from "@palimpsest/schema";
import { z } from "zod";
import { Vault } from "../vault/index.ts";
import {
  checkProseStringsHygiene,
  completeOverlayJson,
  createTelemetryState,
  logCallCost,
  recordUsage,
  runBoundedConcurrency,
  type TelemetryState,
} from "./llm-batch.ts";
import {
  collectNonSparsePolityPassQueue,
  formatPolityHeader,
  formatPolityLinksSummary,
  formatWikiExcerpts,
  measurePolityEvidenceTier,
  type SynthesisWorkItem,
  type SynthesizePolitiesOptions,
} from "./polity-synthesis.ts";

export const LENS_PASS_ID = "lens.deep";
export const LENS_PROMPT_VERSION = "lens-v1.1";
const DEFAULT_LENS_MODEL = "openai/gpt-6-luna";

const LensResponseSchema = z.object({
  lenses: z.array(PolityDeepLensItemSchema).min(1).max(4),
  citations: z.array(z.string().min(1)).min(1),
});

/**
 * Static system prompt (>1,150 tokens) so OpenAI prompt caching activates automatically on calls 2..N.
 */
const LENS_SYSTEM_PROMPT = `You extract focused thematic historical lenses for enriched polities in Palimpsest.

MISSION:
Do NOT summarize the general political timeline already covered by a polity overview. Instead, mine the supplied HISTORICAL SOURCE NOTES for concrete, unsanitized, structural insights across up to four specialist domains—ONLY where the supplied sources contain specific grounded facts:
1. "society": lived labor and coercion—bonded cultivators, chattel slavery, slave soldiers, military conscription, corvée quotas, hereditary caste exclusion, marriage/property gender rules, ethnic assimilation, religious policing, famine relief or extraction.
2. "exchange": fiscal and commercial plumbing—coin metals and debasement, grain/land taxes, tax-farming or fief levies, port customs, caravan weights, guilds, temples acting as banks, staple crops, weapons/horse trade corridors.
3. "material": archaeology and physical traces—irrigation channels, city walls, fortification sizes, shipwrecks, copper-plate charters, buried jade/metal offerings, ceramic kilns, tomb layouts, monumental inscriptions, mints, architectural labor estimates.
4. "mind": thought, jurisprudence, and mental worlds—written law codes, court protocols, scripts and literary translation movements, calendar systems, heretical inquisitions, travel diaries, ideological claims tested against daily practice.

STRICT RULES:
- Emit between 1 and 4 entries in "lenses". NEVER duplicate a domain—at most one entry per domain.
- OMIT any domain lacking specific concrete detail in the supplied sources. Two deeply grounded lenses beat four thin or padded ones.
- STRICT NON-REPETITION: never repeat the same fact, tax, building, or war across two different domains in one polity. Each lens must deliver fresh concrete details.
- NEVER break the historian voice or refer to prompt scaffolding: NEVER write "the packet", "evidence packet", "source packet", "source dossier", "nearby archive", "the archive records", "provides physical evidence", or "supports the account of". State what inscriptions, chronicles, coins, surveys, or archaeology establish directly (e.g., "At Samarra...", "Surviving dies from Damascus...", "Copper-plate charters record...").
- NEVER fall into canned balanced-verdict formulas such as "X gained ..., while Y bore the cost/coercion". Vary every sentence opening and let concrete actions, tax rates, laws, weights, buildings, and human stakes carry the meaning in sharp, vivid historical prose.
- Zero AI clichés ("tapestry", "testament", "beacon", "vibrant", "complex web", "pivotal", "double-edged sword"), zero comparative apologia ("more brutal than"), zero anachronistic labels ("state socialism"), and zero parenthetical author-year citations like "Kim (2015)".
- End every sentence cleanly; never end any field with "c." or "ca.".
- "title": 6-120 chars crisp mechanism-focused title (NOT generic like "Society and Culture").
- "summary": 60-680 chars unpacking concrete mechanics—tools, coin metals, grain levies, legal statutes, household authority, religious tribunals, siege logistics, or archaeological strata—in clean, readable prose.
- "detail": OPTIONAL 40-340 chars capturing one arresting quantitative measurement, tax rule, traveler's eyewitness observation, dated inscription, or excavated artifact from the sources.
- Every citation ID in every lens and in "citations" MUST appear verbatim in "Allowed citation IDs".
- Output raw JSON only—no markdown fences or commentary.

EXEMPLAR 1 (ABBASID CALIPHATE — RICH):
{
  "lenses": [
    {
      "domain": "society",
      "title": "Household Slavery, Female Seclusion, and Mamluk Regiments",
      "summary": "Conquest wealth entrenched sharp domestic hierarchies: ordinary cavalrymen kept up to ten enslaved servants while senior grandees held hundreds drawn from defeated agrarian and Persian households. Elite women faced tighter urban seclusion than the early Arabian garrison generation, while post-civil-war caliphs in Samarra replaced Syrian Arab levies with Central Asian Turkic slave-soldiers whose commanders repeatedly deposed their sovereigns.",
      "detail": "In 861 CE, Turkic palace guards at Samarra assassinated Caliph al-Mutawakkil inside his own banquet hall.",
      "citations": ["wp-abbasid-caliphate"]
    },
    {
      "domain": "exchange",
      "title": "Gulf Shipping, Gold Dinars, and Baltic Silver Hoards",
      "summary": "Standardized gold dinars and silver dirhams tied Iraqi agrarian taxes to Indian Ocean and Eurasian fur corridors. Merchants sailed from Basra and Siraf carrying Iraqi textiles and glassware toward Canton and Java, returning with Chinese stoneware preserved in the Belitung wreck while northern steppe routes drained millions of Baghdad silver coins into Volga and Scandinavian hoards.",
      "detail": "Die engravers imitated Abbasid gold beyond Islamic borders, including an English mancus struck for King Offa of Mercia bearing Arabic calligraphy.",
      "citations": ["wp-abbasid-caliphate", "cliopatria"]
    },
    {
      "domain": "mind",
      "title": "Translation Bureaus and the Mihna Inquisition",
      "summary": "Baghdad scholars backed by court stipends rendered Greek geometry, Pahlavi statecraft, and Sanskrit mathematical tables onto Samarkand-style linen paper. Yet patronage ran alongside theological coercion: Caliph al-Ma'mun's Mihna tribunal imprisoned and whipped judges who refused to endorse a created Quran until Caliph al-Mutawakkil reversed doctrine and enforced Sunni orthodoxy.",
      "citations": ["wp-abbasid-caliphate"]
    }
  ],
  "citations": ["wp-abbasid-caliphate", "cliopatria"]
}

EXEMPLAR 2 (AU LAC — ARCHAEOLOGY-HEAVY MEDIUM):
{
  "lenses": [
    {
      "domain": "society",
      "title": "Corvée Labor Conscription and Matrilineal Households",
      "summary": "Building the spiral outer ramparts of Cổ Loa moved roughly two million cubic meters of earth—between three and five million person-days of peasant corvée requisitioned across Red River Delta villages. Lạc communities preserved matrilineal inheritance and visible female authority, customs incoming Han magistrates later disparaged as disorder needing patriarchal reform.",
      "citations": ["wp-au-lac"]
    },
    {
      "domain": "material",
      "title": "Moated Cổ Loa Ramparts and Đông Sơn Metallurgy",
      "summary": "Concentric earthen walls watered by river canals enclosed six hundred hectares at Cổ Loa, the largest fortified prehistoric complex known in Southeast Asia. Ceramic roof tiles appear solely inside the inner citadel, marking sumptuary rank while bronze plowshares, socketed axes, and war drums connected upland copper and tin ores with delta wet-rice paddies.",
      "detail": "Excavated bronze crossbow trigger mechanisms explain why court legends hinged King An Dương's downfall on theft of the royal trigger.",
      "citations": ["wp-au-lac"]
    }
  ],
  "citations": ["wp-au-lac"]
}`;

function formatLensUserPrompt(item: SynthesisWorkItem, tierLabel: string): string {
  const { ctx } = item;
  const factsLines = ctx.facts.map((f) => `- ${f.label}: ${f.value}`);
  const linksLines = formatPolityLinksSummary(ctx);
  return [
    `HISTORICAL SOURCE NOTES (tier=${tierLabel.toUpperCase()} — omit any domain lacking specific facts; write directly without mentioning packets or archives):`,
    ...formatPolityHeader(ctx),
    "",
    "Structured facts:",
    ...factsLines,
    ...(linksLines.length ? ["", ...linksLines] : []),
    "",
    ...formatWikiExcerpts(ctx),
  ].join("\n");
}

function validateLensDraft(
  rawParsed: unknown,
  item: SynthesisWorkItem,
  modelSpec: string,
  tierLabel: "medium" | "rich",
): { ok: true; record: EnrichmentPassRecord } | { ok: false; error: string } {
  const parsedResp = LensResponseSchema.safeParse(rawParsed);
  if (!parsedResp.success) {
    return {
      ok: false,
      error: parsedResp.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const seenDomains = new Set<string>();
  const dedupedLenses: PolityDeepLensItem[] = [];
  for (const lens of parsedResp.data.lenses) {
    if (seenDomains.has(lens.domain)) {
      return { ok: false, error: `Duplicate lens domain "${lens.domain}".` };
    }
    seenDomains.add(lens.domain);
    dedupedLenses.push(lens);
  }

  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: "polity",
    slug: item.ctx.seed.slug,
    passId: LENS_PASS_ID,
    domain: "mind",
    promptVersion: LENS_PROMPT_VERSION,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: item.evidenceSha256,
    evidenceTier: tierLabel,
    citations: parsedResp.data.citations,
    payload: { lenses: dedupedLenses },
  });
  const checked = verifyEnrichmentPassRecord(record, item.ctx.allowedSourceIds);
  if (!checked.ok) return { ok: false, error: checked.errors.join("; ") };

  const texts = dedupedLenses.flatMap((l) => [l.title, l.summary, ...(l.detail ? [l.detail] : [])]);
  const hygiene: string[] = [];
  checkProseStringsHygiene(texts, hygiene);
  if (hygiene.length > 0) return { ok: false, error: hygiene.join("; ") };
  return { ok: true, record };
}

async function generateAndRepairLensRecord(
  item: SynthesisWorkItem,
  modelSpec: string,
  state: TelemetryState,
  reasoningEffort: "low" | "medium" | "high" | "max",
  fallbackModelSpec?: string,
): Promise<EnrichmentPassRecord> {
  const tierSpec = measurePolityEvidenceTier(item.ctx);
  const tierLabel: "medium" | "rich" = tierSpec.tier === "rich" ? "rich" : "medium";
  const userPrompt = formatLensUserPrompt(item, tierLabel);

  const first = await completeOverlayJson(
    {
      modelSpec,
      systemPrompt: LENS_SYSTEM_PROMPT,
      userPrompt,
      temperature: 0.45,
      maxTokens: 2800,
      reasoningEffort,
      retries: 3,
      retryDelayMs: 1200,
      timeoutMs: 90_000,
    },
    item.ctx.seed.slug,
    fallbackModelSpec,
  );
  let callUsd = recordUsage(state, first.usage, first.modelSpec);
  const v1 = validateLensDraft(first.parsed, item, first.modelSpec, tierLabel);
  if (v1.ok) {
    logCallCost(item.ctx.seed.slug, first.usage, callUsd);
    return v1.record;
  }

  const repairPrompt = `${userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${v1.error}\n\nPREVIOUS DRAFT:\n${JSON.stringify(first.parsed ?? null)}\n\nFix ALL validation issues (strictly obey domain uniqueness, 60-680 char summaries, 40-340 char optional details, allowed citation IDs, zero meta-prompt words like "the packet"/"archive records", zero formulaic "gained...while...bore the cost", zero slop/apologia/parenthetical citations) and return valid JSON.`;
  const second = await completeOverlayJson(
    {
      modelSpec,
      systemPrompt: LENS_SYSTEM_PROMPT,
      userPrompt: repairPrompt,
      temperature: 0.3,
      maxTokens: 2800,
      reasoningEffort,
      retries: 2,
      retryDelayMs: 1200,
      timeoutMs: 90_000,
    },
    item.ctx.seed.slug,
    fallbackModelSpec,
  );
  callUsd += recordUsage(state, second.usage, second.modelSpec);
  const v2 = validateLensDraft(second.parsed, item, second.modelSpec, tierLabel);
  logCallCost(item.ctx.seed.slug, second.usage, callUsd, true);
  if (!v2.ok) throw new Error(`Validation failed after repair: ${v2.error}`);
  return v2.record;
}

/**
 * Run Pass 3 Deep Thematic Lenses (`lens.deep`: `society`, `exchange`, `material`, `mind`) strictly
 * gated to `medium` / `rich` polity evidence tiers so `sparse` polities cost $0.
 */
export async function runSynthesizeDeepLenses(opts: SynthesizePolitiesOptions = {}): Promise<{
  synthesized: number;
  skipped: number;
  failed: string[];
  estimatedUsd: number;
}> {
  const rootDir = opts.rootDir ?? process.cwd();
  const modelSpec = opts.modelSpec ?? DEFAULT_LENS_MODEL;
  const fallbackModelSpec = opts.fallbackModelSpec ?? "opencode-go/hy4-flash-free";
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(10, opts.concurrency ?? 6));
  const maxUsd = opts.maxUsd ?? 1.5;
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const { queue, skipped, skippedSparse } = await collectNonSparsePolityPassQueue(
      rootDir,
      vault,
      opts,
      LENS_PASS_ID,
      LENS_PROMPT_VERSION,
    );

    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Deep lenses${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped} (sparse=${skippedSparse}), model=${modelSpec}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${LENS_PASS_ID}" [${LENS_PROMPT_VERSION}] -> ${modelSpec} (reasoning=${reasoningEffort}): running ${queue.length} (skipped=${skipped}, sparse=${skippedSparse}), warmup #1 solo then concurrency=${concurrency}, budget cap=$${maxUsd.toFixed(2)}`,
    );
    await runBoundedConcurrency(queue, concurrency, maxUsd, state, async (item) => {
      const record = await generateAndRepairLensRecord(
        item,
        modelSpec,
        state,
        reasoningEffort,
        fallbackModelSpec,
      );
      await vault.putEnrichmentPass(record);
    });

    const cachePct =
      state.promptTokens > 0 ? ((state.cachedTokens / state.promptTokens) * 100).toFixed(1) : "0.0";
    console.log(
      `Pass "${LENS_PASS_ID}" complete: synthesized=${state.synthesized}, skipped=${skipped} (sparse=${skippedSparse}), failed=${state.failed.length}, promptTokens=${state.promptTokens} (cached=${state.cachedTokens}, ${cachePct}%), completionTokens=${state.completionTokens}, estUsd=$${state.totalUsd.toFixed(4)}`,
    );
    return {
      synthesized: state.synthesized,
      skipped,
      failed: state.failed,
      estimatedUsd: state.totalUsd,
    };
  } finally {
    vault.close();
  }
}
