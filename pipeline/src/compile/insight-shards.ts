import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  type Dossier,
  type EnrichmentDomain,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type EntityRecord,
  formatYear,
  type HistoricalBeliefSite,
  type HistoricalConflict,
  type HistoricalDiscovery,
  type HistoricalVoice,
  type ModelAttribution,
  type Qid,
  REGION_LABELS,
  type SourceCitation,
  THEMATIC_INSIGHT_META,
  THEMATIC_INSIGHT_THEMES,
  type ThematicInsightEntry,
  ThematicInsightPayloadSchema,
  type ThematicInsightShard,
  ThematicInsightShardSchema,
  type ThematicInsightTheme,
  verifyEnrichmentPassRecord,
  type WorldRegion,
} from "@palimpsest/schema";
import { trimCleanSentences } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { CORE_DOSSIER_SPECS } from "./catalogs/core/core-catalog.ts";
import { BELIEF_CATALOG } from "./catalogs/layers/belief-catalog.ts";
import { CONFLICT_CATALOG } from "./catalogs/layers/conflict-catalog.ts";
import { DISCOVERY_CATALOG } from "./catalogs/layers/discovery-catalog.ts";
import {
  buildMultiArticleEvidencePacket,
  formatEvidencePacketPrompt,
  type MultiArticleEvidencePacket,
} from "./evidence-packet.ts";
import { extractAttestedYears } from "./grounding-gate.ts";
import {
  type BatchPassOptions,
  checkProseStringsHygiene,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  runBoundedConcurrency,
  runTwoStageAnthropicBatch,
  selectBalancedBatch,
} from "./llm-batch.ts";

const INSIGHT_PROMPT_VERSION = "insight-v1.0";
const DEFAULT_INSIGHT_MODEL = "anthropic/claude-haiku-5-5";
const INSIGHT_MAX_BYTES = 245 * 1024;
const MULTILINGUAL_LANGS = ["zh", "ar", "es", "fr", "hi", "ta", "fa"] as const;

interface ThemeSpec {
  passId: string;
  domain: EnrichmentDomain;
  promptFocus: string;
}

const INSIGHT_THEME_CONFIG: Readonly<Record<ThematicInsightTheme, ThemeSpec>> = {
  "multilingual-contrasts": {
    passId: "insights.multilingual-contrasts",
    domain: "critique",
    promptFocus:
      "Compare how non-English Wikipedia traditions in BLOCK C differ in periodization, moral emphasis, terminology, heroes, or blind spots versus English historiography in BLOCK A.",
  },
  "blood-wars-shocks": {
    passId: "insights.blood-wars-shocks",
    domain: "society",
    promptFocus:
      "Examine the structural shock: logistics, disease vectors, ecological collapses, coerced labor, civilian costs, or institutional aftermath—never romanticizing war or ranking cruelty.",
  },
  "money-economics": {
    passId: "insights.money-economics",
    domain: "exchange",
    promptFocus:
      "Focus on tangible economic plumbing: mint alloys, credit instruments, taxes, peasant/artisan livelihoods, irrigation commons, prices, or contraband circuits.",
  },
  "mind-science-folklore": {
    passId: "insights.mind-science-folklore",
    domain: "mind",
    promptFocus:
      "Highlight intellectual breakthroughs, astronomical/mathematical instruments, medical or philosophical disputes, heterodox critiques, scripts, or folk epics grounded in the evidence.",
  },
};

export interface InsightPassRegistrySpec {
  theme: ThematicInsightTheme;
  passId: string;
  targetKind: EnrichmentTargetKind;
  domain: EnrichmentDomain;
  promptVersion: string;
  description: string;
}

export const INSIGHT_PASS_SPECS: readonly InsightPassRegistrySpec[] = THEMATIC_INSIGHT_THEMES.map(
  (theme) => ({
    theme,
    passId: INSIGHT_THEME_CONFIG[theme].passId,
    targetKind:
      theme === "blood-wars-shocks"
        ? "conflict"
        : theme === "mind-science-folklore"
          ? "discovery"
          : "dossier",
    domain: INSIGHT_THEME_CONFIG[theme].domain,
    promptVersion: INSIGHT_PROMPT_VERSION,
    description: THEMATIC_INSIGHT_META[theme].subtitle,
  }),
);

interface InsightTarget {
  theme: ThematicInsightTheme;
  targetKind: ThematicInsightEntry["targetKind"];
  slug: string;
  title: string;
  region: WorldRegion;
  year: number;
  qid?: Qid | undefined;
  wpTitle?: string | undefined;
  relatedWpTitles?: readonly string[] | undefined;
  dossierSlug?: string | undefined;
  entitySlug?: string | undefined;
  politySlug?: string | undefined;
  langs: readonly string[];
  seedSummary: string;
  score: number;
}

interface PreparedInsightItem {
  target: InsightTarget;
  packet: MultiArticleEvidencePacket;
  allowedSourceIds: ReadonlySet<string>;
  attestedYears: ReadonlySet<number>;
  evidenceSha256: string;
  userPrompt: string;
}

const INSIGHT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["angle", "insight", "citations"],
  properties: {
    angle: { type: "string" },
    insight: { type: "string" },
    primaryHook: { type: "string" },
    contrastLangs: { type: "array", items: { type: "string" } },
    citations: { type: "array", items: { type: "string" } },
  },
};

const INSIGHT_BASE_SYSTEM_PROMPT = `You write razor-sharp, concrete, non-euphemistic thematic historical briefs for Palimpsest.
Use ONLY facts, mechanisms, quotes, scripts, institutions, and years explicitly attested in the evidence packet.
Guardrails:
- Zero AI clichés ("tapestry", "testament", "beacon", "vibrant", "complex interplay", "pivotal", "not just", "not only", "not merely", "more brutally than").
- Zero meta-prompt phrases ("evidence packet", "the dossier", "supplied notes", "Wikipedia article says", "the notes show").
- Zero parenthetical citations like "Smith (2012)".
- Cite ONLY exact IDs copied verbatim from ALLOWED CITATION IDS.`;

function buildThemeContextBlock(theme: ThematicInsightTheme): string {
  const spec = INSIGHT_THEME_CONFIG[theme];
  const meta = THEMATIC_INSIGHT_META[theme];
  return [
    `THEME: ${meta.label}`,
    `FOCUS: ${spec.promptFocus}`,
    `OUTPUT JSON SHAPE:`,
    `- "angle": 8-150 chars sharp thematic thesis title naming specific actors, institutions, or contrasting traditions.`,
    `- "insight": 60-850 chars (2-4 lucid sentences) explaining concrete mechanics, evidence, or cross-language divergence.`,
    `- "primaryHook": OPTIONAL 15-260 chars naming an attested primary text, inscription, artifact, tax roll, or chronicler.`,
    `- "contrastLangs": OPTIONAL array of 2-letter language codes ONLY if BLOCK C has concrete non-English insights you actually used.`,
    `- "citations": array of >=1 exact string IDs copied from ALLOWED CITATION IDS.`,
  ].join("\n");
}

function digestSha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function resolveSlugRef(
  targetKind: InsightTarget["targetKind"],
  slug: string,
  dossierSlugs: ReadonlySet<string>,
  entitySlugs: ReadonlySet<string>,
): Pick<InsightTarget, "dossierSlug" | "entitySlug"> {
  if (targetKind === "dossier" && dossierSlugs.has(slug)) return { dossierSlug: slug };
  if (targetKind === "entity" && entitySlugs.has(slug)) return { entitySlug: slug };
  if (dossierSlugs.has(slug)) return { dossierSlug: slug };
  if (entitySlugs.has(slug)) return { entitySlug: slug };
  return {};
}

function collectDossierTargets(
  theme: ThematicInsightTheme,
  langs: readonly string[],
  filter: (d: (typeof CORE_DOSSIER_SPECS)[number]) => boolean,
  scoreFn: (d: (typeof CORE_DOSSIER_SPECS)[number]) => number,
): InsightTarget[] {
  return CORE_DOSSIER_SPECS.filter(filter).map((d) => ({
    theme,
    targetKind: "dossier" as const,
    slug: d.slug,
    title: d.title,
    region: d.region,
    year: d.focalYear,
    qid: d.primaryQid,
    wpTitle: d.wpTitle,
    relatedWpTitles: d.entities.map((e) => e.wpTitle),
    dossierSlug: d.slug,
    politySlug: d.hostPolitySlug,
    langs,
    seedSummary: d.headline,
    score: scoreFn(d),
  }));
}

function collectSeedTargets(theme: ThematicInsightTheme): InsightTarget[] {
  const coreSlugs = new Set(CORE_DOSSIER_SPECS.map((d) => d.slug));
  const entitySlugs = new Set(CORE_DOSSIER_SPECS.flatMap((d) => d.entities.map((e) => e.slug)));
  if (theme === "multilingual-contrasts") {
    return collectDossierTargets(
      theme,
      MULTILINGUAL_LANGS,
      () => true,
      (d) => 10 + d.entities.length + (d.voice ? 3 : 0),
    );
  }
  if (theme === "blood-wars-shocks") {
    const conflicts: InsightTarget[] = CONFLICT_CATALOG.map((c) => ({
      theme,
      targetKind: "conflict" as const,
      slug: c.slug,
      title: c.name,
      region: c.region,
      year: c.year,
      wpTitle: c.wikiTitle,
      ...resolveSlugRef("conflict", c.slug, coreSlugs, entitySlugs),
      langs: ["es", "fr", "ar", "zh"],
      seedSummary: `${c.fallbackBelligerents} — ${c.fallbackOutcome}`,
      score: c.wikiTitle ? 16 : 8,
    }));
    const shockDossiers = collectDossierTargets(
      theme,
      ["fr", "es", "ar", "zh"],
      (d) => d.beacons.some((b) => b.lenses.includes("shocks")),
      () => 14,
    );
    return [...conflicts, ...shockDossiers];
  }
  if (theme === "money-economics") {
    const econFacets = new Set(["exchange", "craft", "daily-life"]);
    const entities: InsightTarget[] = CORE_DOSSIER_SPECS.flatMap((d) =>
      d.entities
        .filter((e) => econFacets.has(e.facet))
        .map((e) => ({
          theme,
          targetKind: "entity" as const,
          slug: e.slug,
          title: e.name,
          region: e.region ?? d.region,
          year: d.focalYear,
          qid: e.qid,
          wpTitle: e.wpTitle,
          relatedWpTitles: [d.wpTitle],
          dossierSlug: d.slug,
          entitySlug: e.slug,
          politySlug: d.hostPolitySlug,
          langs: ["fr", "es", "zh", "ar"],
          seedSummary: `${e.subtitle}: ${e.shortBlurb}`,
          score: e.facet === "exchange" ? 18 : 13,
        })),
    );
    const routeDossiers = collectDossierTargets(
      theme,
      ["fr", "es", "zh", "ar"],
      (d) => d.beacons.some((b) => b.lenses.includes("routes")),
      () => 15,
    );
    return [...entities, ...routeDossiers];
  }
  const discoveries: InsightTarget[] = DISCOVERY_CATALOG.map((d) => ({
    theme,
    targetKind: "discovery" as const,
    slug: d.slug,
    title: d.name,
    region: d.region,
    year: d.year,
    wpTitle: d.wikiTitle,
    ...resolveSlugRef("discovery", d.slug, coreSlugs, entitySlugs),
    langs: ["fr", "es", "zh", "ar"],
    seedSummary: `${d.fallbackCreator}: ${d.fallbackBreakthrough}`,
    score: d.wikiTitle ? 18 : 9,
  }));
  const beliefs: InsightTarget[] = BELIEF_CATALOG.map((b) => ({
    theme,
    targetKind: "belief" as const,
    slug: b.slug,
    title: b.name,
    region: b.region,
    year: b.year,
    wpTitle: b.wikiTitle,
    ...resolveSlugRef("belief", b.slug, coreSlugs, entitySlugs),
    langs: ["fr", "es", "zh", "ar", "hi"],
    seedSummary: `${b.fallbackTradition}: ${b.fallbackLegacy}`,
    score: b.wikiTitle ? 16 : 8,
  }));
  return [...discoveries, ...beliefs];
}

function dedupeTargetsBySlug(targets: readonly InsightTarget[]): InsightTarget[] {
  const seen = new Map<string, InsightTarget>();
  for (const t of targets) {
    const prev = seen.get(t.slug);
    if (!prev || t.score > prev.score) seen.set(t.slug, t);
  }
  return [...seen.values()];
}

async function prepareCandidateItem(
  vault: Vault,
  target: InsightTarget,
): Promise<PreparedInsightItem | undefined> {
  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: target.qid,
    primaryWpTitle: target.wpTitle,
    relatedWpTitles: target.relatedWpTitles,
    langs: target.langs,
    maxArticleChars: 2100,
    minWords: 90,
    minSources: 1,
  });
  if (!packet.blockF.ok && packet.citationIds.length === 0) return undefined;
  if (target.theme === "multilingual-contrasts" && packet.blockC.length === 0) {
    return undefined;
  }
  const packetText = formatEvidencePacketPrompt(packet);
  const attestedTexts = [target.title, formatYear(target.year), target.seedSummary, packetText];
  const attestedYears = extractAttestedYears(attestedTexts);
  attestedYears.add(target.year);
  const userPrompt = [
    `TOPIC: ${target.title} (${REGION_LABELS[target.region]}, ${formatYear(target.year)})`,
    `ANCHOR SUMMARY: ${target.seedSummary}`,
    "",
    packetText,
  ].join("\n");
  return {
    target,
    packet,
    allowedSourceIds: new Set(packet.citationIds),
    attestedYears,
    evidenceSha256: digestSha256(userPrompt),
    userPrompt,
  };
}

function toWikiCitation(id: string, title: string, url: string, lang: string): SourceCitation {
  return {
    id,
    source: "wikipedia",
    title: `${lang.toUpperCase()} Wikipedia — ${title}`,
    url,
    license: "CC BY-SA 4.0",
    pdBasis: "cc-by-sa",
  };
}

function toWikiFallbackUrl(lang: string, wpTitle: string): string {
  const slug = encodeURIComponent(wpTitle.trim().replace(/ /g, "_"));
  return `https://${lang}.wikipedia.org/wiki/${slug}`;
}

function addDotWikiSources(
  dots: ReadonlyArray<HistoricalConflict | HistoricalBeliefSite | HistoricalDiscovery>,
  map: Map<string, SourceCitation>,
): void {
  for (const dot of dots) {
    if (!dot.wikipediaUrl) continue;
    const titleMatch = /\/wiki\/(.+)$/.exec(dot.wikipediaUrl)?.[1];
    if (!titleMatch) continue;
    const title = decodeURIComponent(titleMatch).replace(/_/g, " ");
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const cid = `wp-en-${slug || "article"}`;
    if (!map.has(cid)) map.set(cid, toWikiCitation(cid, title, dot.wikipediaUrl, "en"));
  }
}

function addTargetSources(
  targets: readonly InsightTarget[],
  map: Map<string, SourceCitation>,
): void {
  for (const t of targets) {
    if (t.qid) {
      const wdId = `wd-${t.qid.toLowerCase()}`;
      if (!map.has(wdId)) {
        map.set(wdId, {
          id: wdId,
          source: "wikidata",
          title: `Wikidata — ${t.title} (${t.qid})`,
          url: `https://www.wikidata.org/wiki/${t.qid}`,
          license: "CC0 1.0 Public Domain",
          pdBasis: "cc0",
        });
      }
    }
    if (!t.wpTitle?.trim()) continue;
    const slug = t.wpTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const enId = `wp-en-${slug || "article"}`;
    if (!map.has(enId)) {
      map.set(enId, toWikiCitation(enId, t.wpTitle, toWikiFallbackUrl("en", t.wpTitle), "en"));
    }
  }
}

function collectCandidateSourcesMap(
  targets: readonly InsightTarget[],
  dossiers: readonly Dossier[],
  entities: readonly EntityRecord[],
  dots: ReadonlyArray<HistoricalConflict | HistoricalBeliefSite | HistoricalDiscovery>,
): Map<string, SourceCitation> {
  const map = new Map<string, SourceCitation>();
  for (const d of dossiers) for (const s of d.sources) map.set(s.id, s);
  for (const e of entities) for (const s of e.sources) map.set(s.id, s);
  addDotWikiSources(dots, map);
  addTargetSources(targets, map);
  return map;
}

async function resolvePacketSourcesIntoMap(
  vault: Vault,
  target: InsightTarget,
  missingIds: ReadonlySet<string>,
  sourceMap: Map<string, SourceCitation>,
): Promise<void> {
  if (missingIds.size === 0) return;
  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: target.qid,
    primaryWpTitle: target.wpTitle,
    relatedWpTitles: target.relatedWpTitles,
    langs: target.langs,
    maxArticleChars: 400,
    minWords: 20,
    minSources: 1,
  });
  const addWiki = (lang: string, title: string, url: string) => {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const cid = `wp-${lang}-${slug || "article"}`;
    if (missingIds.has(cid) && !sourceMap.has(cid)) {
      sourceMap.set(cid, toWikiCitation(cid, title, url, lang));
    }
  };
  if (packet.blockA.wpTitle && packet.blockA.url) {
    addWiki("en", packet.blockA.wpTitle, packet.blockA.url);
  }
  for (const rel of packet.blockB) addWiki("en", rel.title, rel.url);
  for (const ml of packet.blockC) addWiki(ml.lang, ml.title, ml.url);
}

function buildModelAttribution(modelSpec: string, generatedAt: string): ModelAttribution {
  return {
    model: modelSpec,
    promptVersion: INSIGHT_PROMPT_VERSION,
    synthesizedAt: generatedAt.slice(0, 10),
  };
}

function validateInsightRecordDraft(
  item: PreparedInsightItem,
  theme: ThematicInsightTheme,
  rawParsed: unknown,
  modelSpec: string,
) {
  const cfg = INSIGHT_THEME_CONFIG[theme];
  const parsed = ThematicInsightPayloadSchema.safeParse(rawParsed);
  const rawCites =
    typeof rawParsed === "object" &&
    rawParsed !== null &&
    "citations" in rawParsed &&
    Array.isArray((rawParsed as { citations?: unknown }).citations)
      ? (rawParsed as { citations: unknown[] }).citations.filter(
          (c): c is string => typeof c === "string" && item.allowedSourceIds.has(c),
        )
      : [];
  const citations =
    rawCites.length > 0 ? [...new Set(rawCites)] : item.packet.citationIds.slice(0, 3);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const hygiene: string[] = [];
  checkProseStringsHygiene(
    [
      parsed.data.angle,
      parsed.data.insight,
      ...(parsed.data.primaryHook ? [parsed.data.primaryHook] : []),
    ],
    hygiene,
  );
  if (hygiene.length > 0) return { ok: false as const, error: hygiene.join("; ") };

  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: item.target.targetKind,
    slug: item.target.slug,
    passId: cfg.passId,
    domain: cfg.domain,
    promptVersion: INSIGHT_PROMPT_VERSION,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: item.evidenceSha256,
    evidenceTier: item.packet.blockF.ok ? "rich" : "medium",
    citations,
    payload: parsed.data,
  });
  const checked = verifyEnrichmentPassRecord(record, item.allowedSourceIds);
  if (!checked.ok) return { ok: false as const, error: checked.errors.join("; ") };
  return { ok: true as const, record };
}

async function preparePendingInsightItems(
  vault: Vault,
  selected: readonly InsightTarget[],
  passId: string,
  force?: boolean,
): Promise<{ prepared: PreparedInsightItem[]; skipped: number }> {
  const prepared: PreparedInsightItem[] = [];
  let skipped = 0;
  for (const target of selected) {
    if (!force) {
      const existing = await vault.getEnrichmentPass(target.targetKind, target.slug, passId);
      if (existing?.promptVersion === INSIGHT_PROMPT_VERSION) {
        skipped += 1;
        continue;
      }
    }
    const item = await prepareCandidateItem(vault, target);
    if (item) prepared.push(item);
  }
  return { prepared, skipped };
}

async function runInsightAnthropicBatch(
  vault: Vault,
  theme: ThematicInsightTheme,
  passId: string,
  prepared: readonly PreparedInsightItem[],
  skipped: number,
  modelSpec: string,
  opts: BatchPassOptions,
): Promise<void> {
  const outcome = await runTwoStageAnthropicBatch({
    label: passId,
    modelSpec,
    maxUsd: opts.maxUsd ?? 0.65,
    systemPrompt: INSIGHT_BASE_SYSTEM_PROMPT,
    cachedContextBlock: buildThemeContextBlock(theme),
    outputSchema: INSIGHT_JSON_SCHEMA,
    maxTokens: 900,
    items: prepared,
    skipped,
    temperature: 0.3,
    repairTemperature: 0.2,
    batchId: opts.batchId,
    submitOnly: opts.batchSubmitOnly,
    getSlug: (item) => item.target.slug,
    getUserPrompt: (item) => item.userPrompt,
    buildRepairPrompt: (item, prev, err) =>
      `${item.userPrompt}\n\nPREVIOUS OUTPUT FAILED:\n${err}\nPREVIOUS DRAFT:\n${JSON.stringify(prev ?? null)}\nReturn strict valid JSON matching the schema with zero AI clichés or meta-leaks.`,
    validateAndCommit: async (item, rawParsed, activeModel) => {
      const v = validateInsightRecordDraft(item, theme, rawParsed, activeModel);
      if (!v.ok) return { ok: false, error: v.error };
      await vault.putEnrichmentPass(v.record);
      console.log(`  + [${theme}] ${item.target.slug}`);
      return { ok: true };
    },
  });
  if (outcome.failed.length > 0) {
    console.warn(`! [${passId}] unresolved failures (${outcome.failed.length}):`);
    for (const msg of outcome.failed) console.warn(`  - ${msg}`);
  }
}

/** Synthesize one thematic insight shard pass (`insights.<theme>`) and pin verified records in Vault. */
export async function runSynthesizeInsightTheme(
  theme: ThematicInsightTheme,
  opts: BatchPassOptions = {},
): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  const cfg = INSIGHT_THEME_CONFIG[theme];
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const rawTargets = dedupeTargetsBySlug(collectSeedTargets(theme));
    const selected = selectBalancedBatch(rawTargets, opts, {
      getSlug: (t) => t.slug,
      score: (t) => t.score,
      getBucket: (t) => t.region,
      label: cfg.passId,
    });
    const { prepared, skipped } = await preparePendingInsightItems(
      vault,
      selected,
      cfg.passId,
      opts.force,
    );
    if (opts.dryRun) {
      console.log(
        `Pass "${cfg.passId}" (dry-run): prepared=${prepared.length}, skipped=${skipped}, model=${opts.modelSpec ?? DEFAULT_INSIGHT_MODEL}`,
      );
      return;
    }

    const selector = createModelSelector(opts, DEFAULT_INSIGHT_MODEL);
    if (opts.batch) {
      await runInsightAnthropicBatch(
        vault,
        theme,
        cfg.passId,
        prepared,
        skipped,
        selector.primaryModels[0] ?? DEFAULT_INSIGHT_MODEL,
        opts,
      );
      return;
    }

    const state = createTelemetryState();
    const concurrency = opts.concurrency ?? 4;
    const maxUsd = opts.maxUsd ?? 2.0;
    const combinedSystemPrompt = `${INSIGHT_BASE_SYSTEM_PROMPT}\n\n${buildThemeContextBlock(theme)}`;
    console.log(
      `Pass "${cfg.passId}" [${INSIGHT_PROMPT_VERSION}] -> ${selector.summary}: running ${prepared.length} (skipped=${skipped}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      prepared,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const { modelSpec, fallbackModels } = selector.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.target.slug,
          targetKind: item.target.targetKind,
          passId: cfg.passId,
          domain: cfg.domain,
          promptVersion: INSIGHT_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: item.packet.blockF.ok ? "rich" : "medium",
          allowedSourceIds: item.allowedSourceIds,
          attestedYears: item.attestedYears,
          payloadSchema: ThematicInsightPayloadSchema,
          systemPrompt: combinedSystemPrompt,
          userPrompt: item.userPrompt,
          repairHint:
            "Return strict JSON {angle, insight, primaryHook?, contrastLangs?, citations} with zero clichés or meta-leaks.",
          modelSpec,
          fallbackModels,
          reasoningEffort: opts.reasoningEffort ?? "low",
          maxTokens: modelSpec.startsWith("moonshot/") ? 4096 : 1200,
          temperature: 0.3,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.target.slug,
    );
    finishPassBatch(cfg.passId, skipped, state);
  } finally {
    vault.close();
  }
}

async function compileSingleInsightEntry(
  vault: Vault,
  theme: ThematicInsightTheme,
  passId: string,
  target: InsightTarget,
  sourceMap: Map<string, SourceCitation>,
): Promise<ThematicInsightEntry | undefined> {
  const pass = await vault.getEnrichmentPass(target.targetKind, target.slug, passId);
  if (!pass) return undefined;
  const parsed = ThematicInsightPayloadSchema.safeParse(pass.payload);
  if (!parsed.success) return undefined;
  const missing = new Set(pass.citations.filter((c) => !sourceMap.has(c)));
  await resolvePacketSourcesIntoMap(vault, target, missing, sourceMap);
  const resolvedCitations = pass.citations.filter((c) => sourceMap.has(c));
  if (resolvedCitations.length === 0) return undefined;
  return {
    id: `${theme}:${target.slug}`,
    theme,
    targetKind: target.targetKind,
    slug: target.slug,
    title: trimCleanSentences(target.title, 155),
    region: target.region,
    year: target.year,
    dateLabel: formatYear(target.year),
    angle: trimCleanSentences(parsed.data.angle, 155),
    insight: trimCleanSentences(parsed.data.insight, 880),
    ...(parsed.data.primaryHook
      ? { primaryHook: trimCleanSentences(parsed.data.primaryHook, 270) }
      : {}),
    ...(parsed.data.contrastLangs?.length ? { contrastLangs: parsed.data.contrastLangs } : {}),
    ...(target.dossierSlug ? { dossierSlug: target.dossierSlug } : {}),
    ...(target.entitySlug ? { entitySlug: target.entitySlug } : {}),
    ...(target.politySlug ? { politySlug: target.politySlug } : {}),
    citations: resolvedCitations,
    modelMeta: buildModelAttribution(pass.model, pass.synthesizedAt),
  };
}

/** Compile `/api/v1/insights/<theme>.json` shards from Vault-pinned `insights.*` passes, strictly <= 260 KB each. */
export async function compileAllThematicInsightShards(input: {
  vault: Vault | null;
  generatedAt: string;
  sourceMode: "live-local-archives" | "pinned-fallback";
  dossiers: readonly Dossier[];
  entities: readonly EntityRecord[];
  conflicts: readonly HistoricalConflict[];
  beliefs: readonly HistoricalBeliefSite[];
  discoveries: readonly HistoricalDiscovery[];
  voices: readonly HistoricalVoice[];
}): Promise<Map<ThematicInsightTheme, ThematicInsightShard>> {
  const shards = new Map<ThematicInsightTheme, ThematicInsightShard>();
  const allTargets = THEMATIC_INSIGHT_THEMES.flatMap((t) => collectSeedTargets(t));
  const sourceMap = collectCandidateSourcesMap(allTargets, input.dossiers, input.entities, [
    ...input.conflicts,
    ...input.beliefs,
    ...input.discoveries,
  ]);
  void input.voices;

  for (const theme of THEMATIC_INSIGHT_THEMES) {
    const cfg = INSIGHT_THEME_CONFIG[theme];
    const meta = THEMATIC_INSIGHT_META[theme];
    const entries: ThematicInsightEntry[] = [];
    if (input.vault) {
      for (const target of dedupeTargetsBySlug(collectSeedTargets(theme))) {
        const entry = await compileSingleInsightEntry(
          input.vault,
          theme,
          cfg.passId,
          target,
          sourceMap,
        );
        if (entry) entries.push(entry);
      }
    }
    entries.sort((a, b) => a.year - b.year || a.slug.localeCompare(b.slug));
    const pruned = pruneEntriesToByteCap(theme, meta, input, entries, sourceMap);
    shards.set(theme, ThematicInsightShardSchema.parse(pruned));
  }
  return shards;
}

function pruneEntriesToByteCap(
  theme: ThematicInsightTheme,
  meta: { label: string; subtitle: string },
  ctx: { generatedAt: string; sourceMode: "live-local-archives" | "pinned-fallback" },
  entries: readonly ThematicInsightEntry[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): ThematicInsightShard {
  let kept = [...entries];
  while (kept.length > 0) {
    const shard = assembleShard(theme, meta, ctx, kept, sourceMap);
    if (Buffer.byteLength(JSON.stringify(shard), "utf8") <= INSIGHT_MAX_BYTES) return shard;
    kept = kept.slice(0, Math.max(0, kept.length - 4));
  }
  return assembleShard(theme, meta, ctx, [], sourceMap);
}

function assembleShard(
  theme: ThematicInsightTheme,
  meta: { label: string; subtitle: string },
  ctx: { generatedAt: string; sourceMode: "live-local-archives" | "pinned-fallback" },
  entries: readonly ThematicInsightEntry[],
  sourceMap: ReadonlyMap<string, SourceCitation>,
): ThematicInsightShard {
  const usedIds = new Set(entries.flatMap((e) => e.citations));
  const sources = [...usedIds]
    .map((id) => sourceMap.get(id))
    .filter((s): s is SourceCitation => s !== undefined);
  return {
    schemaVersion: 1,
    generatedAt: ctx.generatedAt,
    theme,
    label: meta.label,
    subtitle: meta.subtitle,
    sourceMode: ctx.sourceMode,
    totals: {
      entries: entries.length,
      regions: new Set(entries.map((e) => e.region)).size,
    },
    entries: [...entries],
    sources,
  };
}
