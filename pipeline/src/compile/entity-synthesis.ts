import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EntityCorePayloadSchema,
  type EntityRecord,
  EntityRecordSchema,
  type EvidenceTier,
  REGION_LABELS,
} from "@palimpsest/schema";
import type { ParsedWikipediaArticle } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import {
  type BatchPassOptions,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  formatWikiPromptLines,
  generateAndRepairPassRecord,
  isBannedModel,
  measureWikiEvidenceTier,
  resolveCleanWikiArticle,
  runBoundedConcurrency,
  selectBalancedBatch,
} from "./llm-batch.ts";
import { extractEnWikiTitleFromUrl } from "./rabbit-holes.ts";

export const ENTITY_PASS_ID = "entity.core";
export const ENTITY_PROMPT_VERSION = "entity-v1.0";
const DEFAULT_ENTITY_MODEL = "openai/gpt-6-luna";

interface EntityWorkItem {
  entity: EntityRecord;
  wp?: ParsedWikipediaArticle | undefined;
  slices: Array<{ heading: string; body: string }>;
  allowedSourceIds: Set<string>;
  evidenceTier: EvidenceTier;
  evidenceSha256: string;
}

/**
 * Static system prompt (>1,350 tokens) to qualify for provider prompt caching across calls 2..N.
 */
const ENTITY_SYSTEM_PROMPT = `You write vivid, humane, unsanitized portraits of historical people, events, monuments, treatises, and works for curious non-specialists in Palimpsest.

AUDIENCE & PROSE CRAFT:
- Write for smart, curious laypeople—NOT for academic journals. Skip textbook throat-clearing, stiff Latinate abstractions, and staccato bullet prose. Let sentences breathe, vary their rhythm, and carry real weight and feeling.
- Bring out what actually makes history gripping: love, grief, ambition, stubbornness, pettiness, luck, coins and debt, technical obsession, cruelty, exile, irony, and physical survival. A mathematician also argued about coinage or buried children; an empress also ran tax registries and feared palace mutinies; a treatise survived only because someone copied it into an unrelated household notebook.
- Never talk down or oversimplify complex trade-offs, legal fights, scientific methods, or religious splits—simply explain them in plain, concrete English with sharp nouns and active verbs.
- Use ONLY facts supported by the historical evidence below (facts table, relations, primary quote, dossier links, and encyclopedic excerpts). Never fabricate dates, family ties, quotations, numbers, or scenes from outside memory.

OUTPUT FIELDS:
- "shortBlurb": 45-235 chars. One magnetic opening hook explaining who or what this is and why a reader on a globe should care right now.
- "paragraphs": 1 to 3 flowing paragraphs (each 70-720 chars).
  * For rich articles with multiple historical sections: write 2 or 3 substantial, well-paced paragraphs tracing origin/context, the core achievement/conflict/human cost (including money, labor, politics, heartbreak, or ideas where attested), and afterlife or surprising trace.
  * For records backed by museum curatorial notes, connected dossier context, or related entities without rich encyclopedia excerpts: write 2 or 3 substantial factual paragraphs totaling at least 1,450 chars across shortBlurb + paragraphs, weaving every verified museum medium/culture/provenance detail, connected historical episode, and archival trace—never pad with empty filler.
- "weirdFact": OPTIONAL 30-260 chars. One genuinely surprising, verifiable concrete detail from the historical evidence below (a strange coin, a surviving nickname, a bitter rivalry, a weird material survival, a household cost, a museum medium/accession/provenance detail, or an unintended consequence). On tier=SPARSE records, include a concrete, verifiable weirdFact drawn directly from Structured facts (such as medium, repository, or accession), Connected atlas dossiers, or Primary quotation whenever any concrete detail is present; omit ONLY if zero concrete detail exists. Never invent or speculate.
- "citations": array of exact string IDs copied verbatim from "Allowed citation IDs".

STRICT HONESTY & STYLE GUARDRAILS:
- ZERO AI clichés: never write "testament to", "rich tapestry", "beacon of", "vibrant hub", "complex web", "pivotal role", "double-edged sword", "enduring legacy", or "in conclusion".
- ZERO AI contrast tics: avoid formulas like "not merely X, it was Y" or "X gained ..., while Y bore the burden".
- ZERO meta-prompt leaks: never say "the packet", "evidence packet", "source dossier", "the archive records", "according to the supplied sources", "the notes", "these notes", "in the notes", "supplied notes", or drop parenthetical academic references like "Kim (2015)" or "et al.".
- End every sentence cleanly on words and punctuation (never end on "c." or "ca.").
- Return ONLY a valid raw JSON object—no markdown fences, no commentary.

EXEMPLAR 1 (RICH PERSON PORTRAIT):
{
  "shortBlurb": "Born in Baghdad and blinded young, a court physician rebuilt optics from pinholes, burning mirrors, and feigned madness under house arrest in Cairo.",
  "paragraphs": [
    "Born in Basra around 965 CE, Ibn al-Haytham abandoned comfortable posts in Abbasid civic administration to wrestle with Greek geometry and Persian medicine. When Fatimid Caliph al-Hakim summoned him to Cairo to tame the Nile's annual flood, al-Haytham surveyed the cataract south of Aswan, realized no pre-industrial dam could hold that volume of water, and reportedly feigned mental illness to avoid execution for failure.",
    "Confined for years inside a darkened room near al-Azhar Mosque until al-Hakim died, he earned a living copying mathematical manuscripts and watching narrow beams of sunlight cross the dust onto opposite walls. Those quiet prison experiments wrecked the classical claim that eyes shoot invisible rays outward, proving instead that light enters the eye point by point from lit surfaces and flips inside the lens.",
    "His seven-volume Book of Optics barely rippled in Cairo at first, yet traveled west through al-Andalus into Latin workshops where Roger Bacon, Kepler, and Renaissance painters quarried his diagrams. What began as a desperate scheme to dodge a caliph's temper gave Europe both pinhole camera geometry and the demand to test a theory against wood, glass, and shadow."
  ],
  "weirdFact": "To escape al-Hakim's wrath after admitting he could not dam the Nile, al-Haytham spent nearly a decade under house arrest feigning madness before walking back to teaching the day the caliph vanished.",
  "citations": ["wp-en-ibn-al-haytham"]
}

EXEMPLAR 2 (MEDIUM WORK / OBJECT PORTRAIT):
{
  "shortBlurb": "A small fourth-century iron column near Delhi built by Gupta foundry smiths that has weathered sixteen hundred monsoons almost untouched by rust.",
  "paragraphs": [
    "Raised under Chandragupta II to honor Vishnu and commemorate military victories in Vanga and across the Indus tributaries, the Delhi Iron Pillar weighs over six tonnes and stands more than seven meters tall. Gupta smiths forge-welded dozens of pancake-like blooms of high-phosphorus wrought iron in open charcoal fires before finishing the shaft by cold hammering.",
    "Moved to Mehrauli centuries later by medieval rulers reclaiming imperial prestige, the pillar defeated rain and salt humidity without stainless steel. Its unusually high phosphorus content blocked slag removal during smelting yet reacted with atmospheric moisture to form a razor-thin crystalline phosphate film that sealed the surface against deep corrosion."
  ],
  "weirdFact": "Modern metallurgists found the pillar's famous rust resistance came not from a lost alchemy but from high phosphorus left in charcoal-smelted ore forming a thin protective crust.",
  "citations": ["wp-en-iron-pillar-of-delhi"]
}`;

function loadEntityRecords(rootDir: string): EntityRecord[] {
  const dir = join(rootDir, "data/api/v1/entities");
  if (!existsSync(dir)) {
    throw new Error(`Missing ${dir}. Run "npm run seed" first.`);
  }
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  return files.map((f) => EntityRecordSchema.parse(JSON.parse(readFileSync(join(dir, f), "utf8"))));
}

function scoreEntityPriority(item: EntityWorkItem): number {
  const { entity, wp, slices } = item;
  const currentChars = entity.paragraphs.join(" ").length;
  const thinBonus = currentChars < 340 || entity.shortBlurb.length < 75 ? 24 : 0;
  const wikiBonus = wp ? Math.min(20, slices.length * 4) : 0;
  const quoteBonus = entity.primaryQuote ? 8 : 0;
  return thinBonus + wikiBonus + quoteBonus + entity.dossierLinks.length * 4;
}

interface MuseumBriefContext {
  creatorOrCulture?: string | undefined;
  dateLabel?: string | undefined;
  medium?: string | undefined;
  repository?: string | undefined;
  description: string;
}

interface DossierBriefContext {
  subtitle: string;
  introParagraph?: string | undefined;
}

interface EntityEvidenceContext {
  museumByObjectId: Map<string, MuseumBriefContext>;
  museumByTitleLower: Map<string, MuseumBriefContext>;
  dossierBySlug: Map<string, DossierBriefContext>;
}

function loadMuseumContextMaps(rootDir: string): {
  museumByObjectId: Map<string, MuseumBriefContext>;
  museumByTitleLower: Map<string, MuseumBriefContext>;
} {
  const museumByObjectId = new Map<string, MuseumBriefContext>();
  const museumByTitleLower = new Map<string, MuseumBriefContext>();
  const museumPath = join(rootDir, "data/api/v1/archives/museum.json");
  if (!existsSync(museumPath)) return { museumByObjectId, museumByTitleLower };

  const parsed = JSON.parse(readFileSync(museumPath, "utf8")) as {
    museumArtifacts?: Array<{
      objectId?: string;
      title?: string;
      creatorOrCulture?: string;
      dateLabel?: string;
      medium?: string;
      repository?: string;
      description?: string;
    }>;
  };
  for (const art of parsed.museumArtifacts ?? []) {
    if (!art.description) continue;
    const ctx: MuseumBriefContext = {
      creatorOrCulture: art.creatorOrCulture,
      dateLabel: art.dateLabel,
      medium: art.medium,
      repository: art.repository,
      description: art.description,
    };
    if (art.objectId) museumByObjectId.set(art.objectId, ctx);
    if (art.title) museumByTitleLower.set(art.title.toLowerCase(), ctx);
  }
  return { museumByObjectId, museumByTitleLower };
}

function loadDossierContextMap(rootDir: string): Map<string, DossierBriefContext> {
  const dossierBySlug = new Map<string, DossierBriefContext>();
  const dossierDir = join(rootDir, "data/api/v1/dossiers");
  if (!existsSync(dossierDir)) return dossierBySlug;

  for (const file of readdirSync(dossierDir)) {
    if (!file.endsWith(".json")) continue;
    const slug = file.slice(0, -5);
    const d = JSON.parse(readFileSync(join(dossierDir, file), "utf8")) as {
      subtitle?: string;
      historianIntro?: { paragraphs?: string[] };
    };
    if (!d.subtitle) continue;
    dossierBySlug.set(slug, {
      subtitle: d.subtitle,
      introParagraph: d.historianIntro?.paragraphs?.[0]?.slice(0, 450),
    });
  }
  return dossierBySlug;
}

function loadEntityEvidenceContext(rootDir: string): EntityEvidenceContext {
  return {
    ...loadMuseumContextMaps(rootDir),
    dossierBySlug: loadDossierContextMap(rootDir),
  };
}

function findMatchingMuseumContext(
  entity: EntityRecord,
  ctx: EntityEvidenceContext,
): MuseumBriefContext | undefined {
  for (const fact of entity.facts) {
    if (fact.label.toLowerCase().includes("accession")) {
      const hit = ctx.museumByObjectId.get(fact.value.trim());
      if (hit) return hit;
    }
  }
  return ctx.museumByTitleLower.get(entity.name.toLowerCase());
}

function buildMuseumPromptLines(entity: EntityRecord, ctx: EntityEvidenceContext): string[] {
  const museum = findMatchingMuseumContext(entity, ctx);
  if (!museum) return [];
  const lines = ["Curatorial museum record:", `- Description: ${museum.description}`];
  if (museum.creatorOrCulture) lines.push(`- Maker/Culture: ${museum.creatorOrCulture}`);
  if (museum.dateLabel) lines.push(`- Dated: ${museum.dateLabel}`);
  if (museum.medium) lines.push(`- Medium: ${museum.medium}`);
  if (museum.repository) lines.push(`- Repository: ${museum.repository}`);
  return lines;
}

function formatImmutableEntityEvidence(item: EntityWorkItem, ctx: EntityEvidenceContext): string {
  const { entity, wp, slices, allowedSourceIds, evidenceTier } = item;
  const facts = entity.facts.slice(0, 10).map((f) => `- ${f.label}: ${f.value}`);
  const rels = (entity.relations ?? []).slice(0, 4).map(
    (g) =>
      `- ${g.label}: ${g.items
        .slice(0, 5)
        .map((i) => i.name)
        .join(", ")}`,
  );
  const related = entity.relatedEntities
    .slice(0, 4)
    .map((r) => `- ${r.name} (${r.kind}): ${r.subtitle}`);
  const dossiers = entity.dossierLinks.slice(0, 4).map((d) => {
    const dCtx = ctx.dossierBySlug.get(d.slug);
    const introPart = dCtx?.introParagraph ? ` | Context: ${dCtx.introParagraph}` : "";
    const extra = dCtx ? ` | Dossier subtitle: ${dCtx.subtitle}${introPart}` : "";
    return `- ${d.title} (${d.eraLabel}): ${d.roleInStory}${extra}`;
  });
  const museumLines = buildMuseumPromptLines(entity, ctx);
  const wikiLines = formatWikiPromptLines(wp, slices, {
    titlePrefix: "Encyclopedia entry",
    missingLine:
      "Encyclopedia excerpt: unavailable (ground every sentence strictly in structured facts, curatorial museum record, related entities, and connected dossier context below).",
  });

  const sparseGuidance =
    evidenceTier === "sparse"
      ? " — write 2-3 substantial factual paragraphs (totaling >= 1,450 chars across shortBlurb + paragraphs when backed by the curatorial, dossier, and related-entity context below; zero filler) plus a concrete verifiable weirdFact from Structured facts, Curatorial museum record, Connected atlas dossiers, or Primary quotation whenever attested"
      : "";
  return [
    `HISTORICAL EVIDENCE (tier=${evidenceTier.toUpperCase()}${sparseGuidance}):`,
    `Name: ${entity.name}`,
    `Kind: ${entity.kind} · Subtitle: ${entity.subtitle}`,
    `Region: ${REGION_LABELS[entity.region]} · Date: ${entity.dateLabel}`,
    ...(facts.length ? ["Structured facts:", ...facts] : []),
    ...museumLines,
    ...(rels.length ? ["Connections:", ...rels] : []),
    ...(related.length ? ["Related entities:", ...related] : []),
    ...(dossiers.length ? ["Connected atlas dossiers:", ...dossiers] : []),
    ...(entity.primaryQuote
      ? [`Primary quotation: "${entity.primaryQuote.text}" (${entity.primaryQuote.sourceTitle})`]
      : []),
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

async function prepareEntityItem(entity: EntityRecord, vault: Vault): Promise<EntityWorkItem> {
  const wpTitle = extractEnWikiTitleFromUrl(entity.wikipediaUrl);
  const wp = wpTitle ? await resolveCleanWikiArticle(vault, wpTitle) : undefined;
  const slices = collectArticleSectionSlices(wp, 28_000);
  const allowedSourceIds = new Set(entity.sources.map((s) => s.id));
  const evidenceTier = measureWikiEvidenceTier(wp, slices, 2600, 2);
  // Hash ONLY immutable English/core factual sources & Vault article headings so multilingual harvests stay 100% idempotent.
  const coreSourceIds = [...allowedSourceIds].filter((id) => !/^wp-(?!en-)/.test(id)).sort();
  const evidenceSha256 = createHash("sha256")
    .update(
      JSON.stringify({
        v: ENTITY_PROMPT_VERSION,
        slug: entity.slug,
        qid: entity.qid ?? null,
        facts: entity.facts,
        relations: entity.relations ?? [],
        quote: entity.primaryQuote?.text ?? null,
        sources: coreSourceIds,
        wpTitle: wp?.title ?? null,
        sliceHeadings: slices.map((s) => s.heading),
      }),
    )
    .digest("hex");
  return { entity, wp, slices, allowedSourceIds, evidenceTier, evidenceSha256 };
}

async function filterReplaceBannedEntities(
  vault: Vault,
  entities: readonly EntityRecord[],
  opts: BatchPassOptions,
): Promise<{ eligible: EntityRecord[]; preSkipped: number }> {
  if (!opts.replaceBanned || opts.force) return { eligible: [...entities], preSkipped: 0 };
  const eligible: EntityRecord[] = [];
  let preSkipped = 0;
  for (const e of entities) {
    const existing = await vault.getEnrichmentPass("entity", e.slug, ENTITY_PASS_ID);
    const keep =
      existing &&
      existing.promptVersion === ENTITY_PROMPT_VERSION &&
      !isBannedModel(existing.model);
    if (keep) preSkipped += 1;
    else eligible.push(e);
  }
  return { eligible, preSkipped };
}

async function buildEntityQueue(
  vault: Vault,
  entities: readonly EntityRecord[],
  opts: BatchPassOptions,
): Promise<{ queue: EntityWorkItem[]; skipped: number }> {
  const { eligible, preSkipped } = await filterReplaceBannedEntities(vault, entities, opts);
  const prepared = await Promise.all(eligible.map((e) => prepareEntityItem(e, vault)));
  const selected = selectBalancedBatch(prepared, opts, {
    getSlug: (item) => item.entity.slug,
    score: scoreEntityPriority,
    getBucket: (item) => item.entity.region,
    label: "entity",
  });
  const queue: EntityWorkItem[] = [];
  let skipped = preSkipped;
  for (const item of selected) {
    const existing = await vault.getEnrichmentPass("entity", item.entity.slug, ENTITY_PASS_ID);
    const banned = Boolean(opts.replaceBanned && existing && isBannedModel(existing.model));
    const fresh =
      !opts.force &&
      !banned &&
      existing?.promptVersion === ENTITY_PROMPT_VERSION &&
      (opts.replaceBanned || existing.evidenceSha256 === item.evidenceSha256);
    if (fresh) skipped += 1;
    else queue.push(item);
  }
  return { queue, skipped };
}

/** Run `entity.core` fluent biography/monument/work synthesis from immutable pinned evidence. */
export async function runSynthesizeEntities(opts: BatchPassOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const models = createModelSelector(opts, DEFAULT_ENTITY_MODEL);
  const reasoningEffort = opts.reasoningEffort ?? "medium";
  const concurrency = Math.max(1, Math.min(16, opts.concurrency ?? 3));
  const maxUsd = opts.maxUsd ?? 0.65;
  const entities = loadEntityRecords(rootDir);
  const evidenceCtx = loadEntityEvidenceContext(rootDir);
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const { queue, skipped } = await buildEntityQueue(vault, entities, opts);

    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Pass "${ENTITY_PASS_ID}"${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped}, model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${ENTITY_PASS_ID}" [${ENTITY_PROMPT_VERSION}] -> ${models.summary} (reasoning=${reasoningEffort}): running ${queue.length} (skipped=${skipped}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const picked = models.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.entity.slug,
          targetKind: "entity",
          passId: ENTITY_PASS_ID,
          domain: "core",
          promptVersion: ENTITY_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: item.evidenceTier,
          allowedSourceIds: item.allowedSourceIds,
          payloadSchema: EntityCorePayloadSchema,
          systemPrompt: ENTITY_SYSTEM_PROMPT,
          userPrompt: formatImmutableEntityEvidence(item, evidenceCtx),
          repairHint:
            "Return valid raw JSON matching {shortBlurb (40-240 chars), paragraphs (1-3 items of 60-750 chars each), optional weirdFact (30-260 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
          ...picked,
          reasoningEffort,
          maxTokens: 2400,
          temperature: 0.48,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.entity.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(ENTITY_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}
