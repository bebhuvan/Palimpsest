import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { type PolityDeepLensItem, PolityDeepLensItemSchema } from "@palimpsest/schema";
import { z } from "zod";
import { Vault } from "../vault/index.ts";
import {
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  runBoundedConcurrency,
} from "./llm-batch.ts";
import { scrubMetaLeakProse } from "./polity-briefs.ts";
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

type PolityDeepLensDomain = PolityDeepLensItem["domain"];
const ALL_POLITY_LENS_DOMAINS: readonly PolityDeepLensDomain[] = [
  "society",
  "exchange",
  "material",
  "mind",
];
const POLITY_BRIEF_SAFE_BYTES = 55_600;
const ESTIMATED_LENS_BYTES = 1_150;

/** @internal exported for tests */
export function computeMissingLensDomains(
  existing: readonly PolityDeepLensItem[],
): PolityDeepLensDomain[] {
  const present = new Set(existing.map((l) => l.domain));
  return ALL_POLITY_LENS_DOMAINS.filter((domain) => !present.has(domain));
}

/** @internal exported for tests */
export function fitsPolityBriefByteBudget(
  currentBytes: number | null,
  missingCount: number,
): boolean {
  if (currentBytes === null) return true;
  return currentBytes + missingCount * ESTIMATED_LENS_BYTES <= POLITY_BRIEF_SAFE_BYTES;
}

/** @internal exported for tests */
export function mergeDeepLenses(
  existing: readonly PolityDeepLensItem[],
  added: readonly PolityDeepLensItem[],
): PolityDeepLensItem[] {
  const merged: PolityDeepLensItem[] = [];
  const seen = new Set<string>();
  for (const lens of [...existing, ...added]) {
    if (seen.has(lens.domain)) continue;
    seen.add(lens.domain);
    merged.push({
      ...lens,
      title: scrubMetaLeakProse(lens.title),
      summary: scrubMetaLeakProse(lens.summary),
      ...(lens.detail ? { detail: scrubMetaLeakProse(lens.detail) } : {}),
    });
    if (merged.length >= 4) break;
  }
  return merged;
}

/** @internal exported for tests */
export function makeFillMissingLensSchema(missingDomains: readonly PolityDeepLensDomain[]) {
  const allowed = new Set<string>(missingDomains);
  return z
    .object({
      lenses: z.array(PolityDeepLensItemSchema).min(1).max(missingDomains.length),
      citations: z.array(z.string().min(1)).min(1),
    })
    .superRefine((data, ctx) => {
      const seen = new Set<string>();
      for (const [i, lens] of data.lenses.entries()) {
        if (!allowed.has(lens.domain)) {
          ctx.addIssue({
            code: "custom",
            path: ["lenses", i, "domain"],
            message: `Domain "${lens.domain}" is already covered; emit ONLY missing domains (${missingDomains.join(", ")}).`,
          });
        } else if (seen.has(lens.domain)) {
          ctx.addIssue({
            code: "custom",
            path: ["lenses", i, "domain"],
            message: `Duplicate lens domain "${lens.domain}".`,
          });
        }
        seen.add(lens.domain);
      }
    });
}

const LensResponseSchema = makeFillMissingLensSchema(ALL_POLITY_LENS_DOMAINS);

/**
 * Static system prompt (>1,150 tokens) so OpenAI prompt caching activates automatically on calls 2..N.
 */
const LENS_SYSTEM_PROMPT = `You extract focused thematic historical lenses for enriched polities in Palimpsest.

MISSION:
Do NOT summarize the general political timeline already covered by a polity overview. Instead, mine the historical record for concrete, unsanitized, structural insights across up to four specialist domains—ONLY where primary and encyclopedic sources establish specific grounded facts:
1. "society": lived labor and coercion—bonded cultivators, chattel slavery, slave soldiers, military conscription, corvée quotas, hereditary caste exclusion, marriage/property gender rules, ethnic assimilation, religious policing, famine relief or extraction.
2. "exchange": fiscal and commercial plumbing—coin metals and debasement, grain/land taxes, tax-farming or fief levies, port customs, caravan weights, guilds, temples acting as banks, staple crops, weapons/horse trade corridors.
3. "material": archaeology and physical traces—irrigation channels, city walls, fortification sizes, shipwrecks, copper-plate charters, buried jade/metal offerings, ceramic kilns, tomb layouts, monumental inscriptions, mints, architectural labor estimates.
4. "mind": thought, jurisprudence, and mental worlds—written law codes, court protocols, scripts and literary translation movements, calendar systems, heretical inquisitions, travel diaries, ideological claims tested against daily practice.

STRICT RULES:
- Emit between 1 and 4 entries in "lenses". NEVER duplicate a domain—at most one entry per domain.
- OMIT any domain lacking specific concrete detail in the historical sources. Two deeply grounded lenses beat four thin or padded ones.
- STRICT NON-REPETITION: never repeat the same fact, tax, building, or war across two different domains in one polity. Each lens must deliver fresh concrete details.
- NEVER break the historian voice or refer to prompt scaffolding: NEVER write "the packet", "evidence packet", "source packet", "source dossier", "nearby archive", "the archive records", "provides physical evidence", "supports the account of", "the notes", "these notes", "in the notes", or "supplied notes". State what inscriptions, chronicles, coins, surveys, or archaeology establish directly (e.g., "At Samarra...", "Surviving dies from Damascus...", "Copper-plate charters record...").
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

function formatLensUserPrompt(
  item: SynthesisWorkItem,
  tierLabel: string,
  existing: readonly PolityDeepLensItem[] = [],
  missingDomains?: readonly PolityDeepLensDomain[],
): string {
  const { ctx } = item;
  const factsLines = ctx.facts.map((f) => `- ${f.label}: ${f.value}`);
  const linksLines = formatPolityLinksSummary(ctx);
  const missingGuidance =
    missingDomains && missingDomains.length > 0
      ? [
          ...(existing.length > 0
            ? [
                "EXISTING LENSES ALREADY COVERED (DO NOT repeat these domains or duplicate their facts/topics):",
                ...existing.map((l) => `- [${l.domain}] ${l.title}: ${l.summary}`),
                "",
              ]
            : []),
          `MISSING DOMAINS TO FILL NOW (emit 1 to ${missingDomains.length} new lenses strictly from this list, ONLY where concrete source-cited facts exist): ${missingDomains.join(", ")}`,
          "",
        ]
      : [];
  return [
    `HISTORICAL EVIDENCE (tier=${tierLabel.toUpperCase()} — omit any domain lacking specific facts; write directly without mentioning packets, notes, or archives):`,
    ...formatPolityHeader(ctx),
    "",
    ...missingGuidance,
    "Structured facts:",
    ...factsLines,
    ...(linksLines.length ? ["", ...linksLines] : []),
    "",
    ...formatWikiExcerpts(ctx),
  ].join("\n");
}

function readCompiledBriefBytes(rootDir: string, slug: string): number | null {
  const briefPath = join(rootDir, "data/api/v1/polities", `${slug}.json`);
  return existsSync(briefPath) ? statSync(briefPath).size : null;
}

async function resolveValidExistingLenses(
  vault: Vault,
  slug: string,
  allowedSourceIds: ReadonlySet<string>,
): Promise<{ lenses: PolityDeepLensItem[]; citations: string[] }> {
  const pass = await vault.getEnrichmentPass("polity", slug, LENS_PASS_ID);
  const rawLenses = pass?.payload?.lenses;
  if (!pass || !Array.isArray(rawLenses)) return { lenses: [], citations: [] };
  const valid: PolityDeepLensItem[] = [];
  const seen = new Set<string>();
  for (const item of rawLenses) {
    const parsed = PolityDeepLensItemSchema.safeParse(item);
    if (!parsed.success || seen.has(parsed.data.domain)) continue;
    if (parsed.data.citations.some((c) => !allowedSourceIds.has(c))) continue;
    seen.add(parsed.data.domain);
    valid.push(parsed.data);
  }
  const citations = pass.citations.filter((c) => allowedSourceIds.has(c));
  return { lenses: valid, citations };
}

interface LensWorkEntry {
  item: SynthesisWorkItem;
  existing: PolityDeepLensItem[];
  existingCitations: string[];
  missingDomains?: PolityDeepLensDomain[];
}

async function prepareLensWorkEntries(
  rootDir: string,
  vault: Vault,
  opts: SynthesizePolitiesOptions,
): Promise<{
  workEntries: LensWorkEntry[];
  skipped: number;
  skippedSparse: number;
}> {
  const queueOpts = opts.fillMissing ? { ...opts, force: true, limit: undefined } : opts;
  const { queue, skipped, skippedSparse } = await collectNonSparsePolityPassQueue(
    rootDir,
    vault,
    queueOpts,
    LENS_PASS_ID,
    LENS_PROMPT_VERSION,
  );
  if (!opts.fillMissing) {
    return {
      workEntries: queue.map((item) => ({ item, existing: [], existingCitations: [] })),
      skipped,
      skippedSparse,
    };
  }
  const filtered: LensWorkEntry[] = [];
  let extraSkipped = 0;
  for (const item of queue) {
    const slug = item.ctx.seed.slug;
    const { lenses: existing, citations: existingCitations } = await resolveValidExistingLenses(
      vault,
      slug,
      item.ctx.allowedSourceIds,
    );
    const missingDomains = computeMissingLensDomains(existing);
    if (
      missingDomains.length === 0 ||
      !fitsPolityBriefByteBudget(readCompiledBriefBytes(rootDir, slug), missingDomains.length)
    ) {
      extraSkipped += 1;
      continue;
    }
    filtered.push({ item, existing, existingCitations, missingDomains });
  }
  const workEntries = opts.limit !== undefined ? filtered.slice(0, opts.limit) : filtered;
  return { workEntries, skipped: skipped + extraSkipped, skippedSparse };
}

async function processLensWorkEntry(
  entry: LensWorkEntry,
  vault: Vault,
  selector: ReturnType<typeof createModelSelector>,
  opts: SynthesizePolitiesOptions,
  reasoningEffort: "low" | "medium" | "high" | "max",
  state: ReturnType<typeof createTelemetryState>,
): Promise<void> {
  const { item, existing, existingCitations, missingDomains } = entry;
  const tierSpec = measurePolityEvidenceTier(item.ctx);
  const tierLabel: "medium" | "rich" = tierSpec.tier === "rich" ? "rich" : "medium";
  const picked = selector.pick();
  const payloadSchema = missingDomains
    ? makeFillMissingLensSchema(missingDomains)
    : LensResponseSchema;
  const record = await generateAndRepairPassRecord({
    slug: item.ctx.seed.slug,
    targetKind: "polity",
    passId: LENS_PASS_ID,
    domain: "mind",
    promptVersion: LENS_PROMPT_VERSION,
    evidenceSha256: item.evidenceSha256,
    evidenceTier: tierLabel,
    allowedSourceIds: item.ctx.allowedSourceIds,
    payloadSchema,
    systemPrompt: LENS_SYSTEM_PROMPT,
    userPrompt: formatLensUserPrompt(item, tierLabel, existing, missingDomains),
    repairHint:
      'Fix ALL validation issues (strictly obey allowed/missing domain uniqueness, 60-680 char summaries, 40-340 char optional details, allowed citation IDs, zero meta-prompt words like "the packet"/"archive records", zero formulaic "gained...while...bore the cost", zero slop/apologia/parenthetical citations) and return valid JSON.',
    ...picked,
    fallbackModelSpec: opts.fallbackModelSpec ?? "opencode-go/hy4-flash-free",
    reasoningEffort,
    maxTokens: 2800,
    temperature: 0.45,
    state,
  });
  const generated = record.payload.lenses as PolityDeepLensItem[];
  const mergedLenses = missingDomains ? mergeDeepLenses(existing, generated) : generated;
  if (mergedLenses.length > 4) {
    throw new Error(`Merged lens count ${mergedLenses.length} exceeds 4`);
  }
  if (missingDomains && mergedLenses.length <= existing.length) {
    throw new Error(`Fill-missing added no new domains for ${item.ctx.seed.slug}`);
  }
  const mergedCitations = [
    ...new Set([
      ...existingCitations,
      ...record.citations,
      ...mergedLenses.flatMap((l) => l.citations),
    ]),
  ].filter((c) => item.ctx.allowedSourceIds.has(c));
  await vault.putEnrichmentPass({
    ...record,
    citations: mergedCitations.length > 0 ? mergedCitations : record.citations,
    payload: { lenses: mergedLenses },
  });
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
  const selector = createModelSelector(
    { ...opts, fallbackModelSpec: opts.fallbackModelSpec ?? "opencode-go/hy4-flash-free" },
    DEFAULT_LENS_MODEL,
  );
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(10, opts.concurrency ?? 6));
  const maxUsd = opts.maxUsd ?? 1.5;
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const { workEntries, skipped, skippedSparse } = await prepareLensWorkEntries(
      rootDir,
      vault,
      opts,
    );
    if (opts.dryRun || workEntries.length === 0) {
      const modeLabel = `${opts.fillMissing ? " (fill-missing)" : ""}${opts.dryRun ? " (dry-run)" : ""}`;
      console.log(
        `Deep lenses${modeLabel}: pending=${workEntries.length}, skipped=${skipped} (sparse=${skippedSparse}), model=${selector.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    const warmupNote = selector.isOpencodePool ? "" : "warmup #1 solo then ";
    const fillTag = opts.fillMissing ? " [fill-missing]" : "";
    console.log(
      `Pass "${LENS_PASS_ID}" [${LENS_PROMPT_VERSION}]${fillTag} -> ${selector.summary} (reasoning=${reasoningEffort}): running ${workEntries.length} (skipped=${skipped}, sparse=${skippedSparse}), ${warmupNote}concurrency=${concurrency}, budget cap=$${maxUsd.toFixed(2)}`,
    );
    await runBoundedConcurrency(
      workEntries,
      concurrency,
      maxUsd,
      state,
      (entry) => processLensWorkEntry(entry, vault, selector, opts, reasoningEffort, state),
      (entry) => entry.item.ctx.seed.slug,
      selector.isOpencodePool,
    );

    return finishPassBatch(LENS_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
