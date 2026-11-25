import {
  checkProse,
  type EnrichmentDomain,
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type EvidenceTier,
  type LanguagePoint,
  type SynthesisOverlay,
  verifyEnrichmentPassRecord,
} from "@palimpsest/schema";
import { z } from "zod";
import {
  completeJsonObject,
  DEFAULT_SYNTHESIS_MODEL,
  type LlmUsage,
  type ParsedWikipediaArticle,
  parseWikipediaBundle,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

export interface BatchPassOptions {
  rootDir?: string | undefined;
  slugs?: readonly string[] | undefined;
  limit?: number | undefined;
  balanced?: boolean | undefined;
  dryRun?: boolean | undefined;
  modelSpec?: string | undefined;
  modelPool?: readonly string[] | undefined;
  fallbackModelSpec?: string | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  concurrency?: number | undefined;
  force?: boolean | undefined;
  maxUsd?: number | undefined;
}

/**
 * Build a round-robin model selector and deduplicated fallback chain from `--models`, `--model`, and `--fallback-model`.
 */
export function createModelSelector(
  opts: Pick<BatchPassOptions, "modelSpec" | "modelPool" | "fallbackModelSpec">,
  defaultModel: string,
): {
  primaryModels: readonly string[];
  isOpencodePool: boolean;
  summary: string;
  pick: () => { modelSpec: string; fallbackModels: readonly string[] };
} {
  const pool = [...new Set((opts.modelPool ?? []).map((m) => m.trim()).filter(Boolean))];
  const primaryModels = pool.length > 0 ? pool : [opts.modelSpec ?? defaultModel];
  const extraFallback =
    opts.fallbackModelSpec && opts.fallbackModelSpec !== "none"
      ? opts.fallbackModelSpec.trim()
      : undefined;
  const isOpencodePool = primaryModels.every(
    (m) => m.startsWith("opencode-go/") || m.startsWith("opencode/"),
  );
  const summary =
    primaryModels.length > 1
      ? `pool[${primaryModels.join(", ")}]`
      : (primaryModels[0] ?? defaultModel);
  let cursor = 0;

  return {
    primaryModels,
    isOpencodePool,
    summary,
    pick: () => {
      const idx = cursor % primaryModels.length;
      cursor += 1;
      const modelSpec = primaryModels[idx] ?? defaultModel;
      const rotatedRest = [...primaryModels.slice(idx + 1), ...primaryModels.slice(0, idx)];
      const fallbackModels = [
        ...new Set(
          [...rotatedRest, ...(extraFallback ? [extraFallback] : [])].filter(
            (m) => m.length > 0 && m !== modelSpec,
          ),
        ),
      ];
      return { modelSpec, fallbackModels };
    },
  };
}

const SKIP_SECTION_RE =
  /^(?:etymology|names?|nomenclature|terminology|see also|references|bibliography|further reading|external links|notes|citations|sources|gallery)$/i;
const CRITICAL_SECTION_RE =
  /\b(?:declin|fall|collapse|crisis|war|conquest|rebell|revolt|famine|slaver|servitud|caste|persecut|massacr|purg|atrocity|tax|labor|labour|peasants?|women|gender|law|justice)\b/i;
const CORE_SECTION_RE =
  /\b(?:econom|trade|commerc|administrat|govern|politic|societ|social|relig|cult|militar|army|navy|origin|histor|found|dynast|state|institution|diplomac|cultur|art|architect|scienc|literat|educat|language|script)\b/i;

const BEAT_SHORTHAND_RE = /\b(?:Trigger|Mechanism|Shockwave|Echo):/i;
const AI_CONTRAST_TIC_RE =
  /\bnot (?:merely|just|only)\b[^.!?\n]{2,90}[;,]\s*(?:it|they|this|that|but)\b/i;

/** Reject speculative hedging or vague proximity claims in attested cross-polity links. */
export const SPECULATIVE_LINK_RE =
  /\b(?:(?:likely|probably|possibly|presumably)\s+(?:traded|had|maintained|shared|exchanged|interacted|clashed|contacted|influenced)|(?:may|might|could)\s+have\s+(?:traded|influenced|exchanged|interacted|clashed|had\s+contact)|shared\s+the\s+(?:same\s+)?region(?:\s+with)?|indirectly\s+connected)\b/i;

const COMPARATIVE_APOLOGIA_RE =
  /\b(?:far\s+)?(?:more|less)\s+(?:oppressiv\w*|brutal\w*|ruinous\w*|cruel\w*|harsh\w*|benign\w*|humane\w*|merciful\w*)\s+than\b/i;
const ACADEMIC_PAREN_CITE_RE =
  /\b[A-Z][a-zà-ÿ'-]+(?:\s+(?:&|and)\s+[A-Z][a-zà-ÿ'-]+)?\s*\((?:19|20)\d{2}[a-z]?\)(?:\s*,\s*pp?\.\s*\d+|\s+(?:argues?|reads?|notes?|writes?|estimates?|suggests?|claims?|observes?|contends?|calculates?|maintains?|describes?|found|shows?))/;
const ET_AL_RE = /\bet\s+al\.?\b/i;
const ANACHRONISTIC_SLOGAN_RE = /\b(?:state socialism|first welfare state)\b/i;
const META_LEAK_RE =
  /\b(?:evidence\s+packet|source\s+packet|source\s+dossier|the\s+dossier|this\s+dossier|the\s+packet|nearby\s+archive|the\s+archive\s+records|provides\s+physical\s+evidence|supports\s+the\s+account\s+of)\b/i;
const PROMPT_ECHO_RE =
  /\bgained\b[^.\n]{1,100},\s*while\b[^.\n]{1,70}\bbore\s+the\s+(?:cost|coercion|burden|brunt)\b/i;
const CONTENT_FILTER_RE = /contentFilter|"code"\s*:\s*"1301"|unsafe or sensitive content/i;

function resolveModelRates(modelSpec: string): readonly [number, number, number] {
  if (modelSpec.endsWith("-free") || modelSpec.startsWith("opencode-go/")) return [0, 0, 0];
  if (modelSpec === "openai/gpt-6-luna") return [0.1, 0.01, 0.5];
  if (modelSpec === "openai/gpt-5.6-luna") return [0.2, 0.02, 1.2];
  return [0.15, 0.03, 0.5];
}

/** Reject comparative apologia, academic parenthetical citations, meta-leaks, and formulaic echoes. */
export function checkProseStringsHygiene(texts: readonly string[], errors: string[]): void {
  const joined = texts.join("\n");
  const compMatch = joined.match(COMPARATIVE_APOLOGIA_RE);
  if (compMatch) {
    errors.push(
      `prose hygiene: remove comparative apologia "${compMatch[0]}" — describe each regime's concrete actions directly without ranking cruelty.`,
    );
  }
  const citeMatch = joined.match(ACADEMIC_PAREN_CITE_RE) ?? joined.match(ET_AL_RE);
  if (citeMatch) {
    errors.push(
      `prose hygiene: remove academic parenthetical citation "${citeMatch[0]}" — attribute naturally (e.g. "archaeologists estimate", "excavations indicate").`,
    );
  }
  const sloganMatch = joined.match(ANACHRONISTIC_SLOGAN_RE);
  if (sloganMatch) {
    errors.push(
      `prose hygiene: replace anachronistic textbook label "${sloganMatch[0]}" with a concrete description of royal land, grain, or tribute administration.`,
    );
  }
  const metaMatch = joined.match(META_LEAK_RE);
  if (metaMatch) {
    errors.push(
      `prose hygiene: remove meta-prompt reference "${metaMatch[0]}" — state the historical evidence directly without referring to packets or archives as prompt containers.`,
    );
  }
  const echoMatch = joined.match(PROMPT_ECHO_RE);
  if (echoMatch) {
    errors.push(
      `prose hygiene: rewrite formulaic phrasing "${echoMatch[0]}" with specific social mechanisms.`,
    );
  }
}

function collectOverlayProseStrings(overlay: SynthesisOverlay): string[] {
  return [
    overlay.historianIntro.headline,
    ...overlay.historianIntro.paragraphs,
    ...overlay.historianIntro.watchFor,
    ...(overlay.historiographicalNote ? [overlay.historiographicalNote] : []),
    ...(overlay.archivalSilences ? [overlay.archivalSilences] : []),
    ...(overlay.multilingualContrasts ?? []).map((m) => m.englishContrast),
    ...(overlay.facetBriefings ?? []).flatMap((f) => [f.headline, f.summary]),
    ...(overlay.causalChain ?? []).flatMap((s) => [s.title, s.detail]),
    ...(overlay.deepInsights ?? []).flatMap((d) => [d.headline, d.mechanism, d.insight]),
    ...(overlay.mythVsEvidence ?? []).flatMap((m) => [m.myth, m.evidence]),
    ...overlay.connectionInsights.map((c) => c.summary),
    ...overlay.entityBlurbs.flatMap((e) => [e.shortBlurb, e.longBlurb]),
  ];
}

/** Enforce v5.0 fluent-prose hygiene: zero beat shorthand, zero AI-contrast tics or clichés. */
export function checkDossierV5Prose(overlay: SynthesisOverlay): string[] {
  const errors: string[] = [];
  const texts = collectOverlayProseStrings(overlay);
  checkProse(texts, "v5-prose", errors, true);
  checkProseStringsHygiene(texts, errors);

  for (const step of overlay.causalChain ?? []) {
    const hit = BEAT_SHORTHAND_RE.exec(step.detail);
    if (hit) {
      errors.push(
        `causalChain[${step.step}]: write flowing sentences instead of shorthand label "${hit[0]}".`,
      );
    }
  }
  for (const text of texts) {
    const contrast = AI_CONTRAST_TIC_RE.exec(text);
    if (contrast) {
      errors.push(
        `v5-prose: replace formulaic AI contrast "${contrast[0]}" with direct, natural phrasing.`,
      );
    }
  }
  return errors;
}

export interface TelemetryState {
  synthesized: number;
  failed: string[];
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  totalUsd: number;
  budgetHalted: boolean;
}

/** Initialize a fresh pass telemetry accumulator for bounded LLM batches. */
export function createTelemetryState(): TelemetryState {
  return {
    synthesized: 0,
    failed: [],
    promptTokens: 0,
    cachedTokens: 0,
    completionTokens: 0,
    totalUsd: 0,
    budgetHalted: false,
  };
}

export function recordUsage(
  state: TelemetryState,
  usage: LlmUsage | undefined,
  modelSpec = DEFAULT_SYNTHESIS_MODEL,
): number {
  if (!usage) return 0;
  const cached = usage.cachedTokens ?? 0;
  const fresh = Math.max(0, usage.promptTokens - cached);
  const [freshRate, cachedRate, outRate] = resolveModelRates(modelSpec);
  const callUsd =
    (fresh * freshRate + cached * cachedRate + usage.completionTokens * outRate) / 1_000_000;
  state.promptTokens += usage.promptTokens;
  state.cachedTokens += cached;
  state.completionTokens += usage.completionTokens;
  state.totalUsd += callUsd;
  return callUsd;
}

export function logCallCost(
  slug: string,
  usage: LlmUsage | undefined,
  callUsd: number,
  repaired = false,
): void {
  const cached = usage?.cachedTokens ?? 0;
  const fresh = usage ? Math.max(0, usage.promptTokens - cached) : 0;
  const out = usage?.completionTokens ?? 0;
  const tag = repaired ? " [repaired]" : "";
  console.log(
    `  + ${slug}${tag} · in=${fresh} fresh + ${cached} cached, out=${out} · $${callUsd.toFixed(5)}`,
  );
}

function isContentFilterError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return CONTENT_FILTER_RE.test(msg);
}

function normalizeFallbackList(
  primaryModel: string | undefined,
  fallback?: string | readonly string[],
): { models: string[]; failoverOnAnyError: boolean } {
  if (!fallback) return { models: [], failoverOnAnyError: false };
  const raw = Array.isArray(fallback) ? fallback : [fallback];
  const seen = new Set<string>();
  for (const entry of raw) {
    const trimmed = entry.trim();
    if (trimmed && trimmed !== "none" && trimmed !== primaryModel) seen.add(trimmed);
  }
  return { models: [...seen], failoverOnAnyError: Array.isArray(fallback) };
}

async function tryFallbackModels(
  opts: Parameters<typeof completeJsonObject>[0],
  slug: string,
  models: readonly string[],
  primaryErr: unknown,
) {
  let lastErr: unknown = primaryErr;
  const tag = isContentFilterError(primaryErr) ? "content filter" : "error";
  for (const fb of models) {
    console.log(`  ~ ${slug}: ${tag} -> fallback ${fb}`);
    try {
      return await completeJsonObject({ ...opts, modelSpec: fb });
    } catch (fbErr) {
      lastErr = fbErr;
    }
  }
  throw lastErr;
}

export async function completeOverlayJson(
  opts: Parameters<typeof completeJsonObject>[0],
  slug: string,
  fallbackModelSpec?: string | readonly string[],
) {
  try {
    return await completeJsonObject(opts);
  } catch (err) {
    const { models, failoverOnAnyError } = normalizeFallbackList(opts.modelSpec, fallbackModelSpec);
    if (models.length === 0 || (!failoverOnAnyError && !isContentFilterError(err))) {
      throw err;
    }
    return await tryFallbackModels(opts, slug, models, err);
  }
}

function resolveDefaultItemLabel(item: unknown): string {
  if (typeof item === "object" && item !== null && "ctx" in item) {
    const ctx = (item as { ctx?: { seed?: { slug?: string } } }).ctx;
    if (ctx?.seed?.slug) return ctx.seed.slug;
  }
  return "item";
}

async function runSafeItem<T>(
  item: T,
  label: string,
  state: TelemetryState,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  try {
    await worker(item);
    state.synthesized += 1;
  } catch (err) {
    const msg = `${label}: ${err instanceof Error ? err.message : String(err)}`;
    state.failed.push(msg);
    console.error(`  ! ${msg}`);
  }
}

/** Run warmup item solo (to prime provider prompt cache) then process remaining items up to USD cap. */
export async function runBoundedConcurrency<T>(
  queue: readonly T[],
  concurrency: number,
  maxUsd: number,
  state: TelemetryState,
  worker: (item: T) => Promise<void>,
  getLabel: (item: T) => string = resolveDefaultItemLabel,
  skipWarmup = false,
): Promise<void> {
  const rest = skipWarmup ? [...queue] : queue.slice(1);
  if (!skipWarmup) {
    const firstItem = queue[0];
    if (firstItem && state.totalUsd < maxUsd) {
      await runSafeItem(firstItem, getLabel(firstItem), state, worker);
    }
  }
  let cursor = 0;
  const workerCount = Math.min(concurrency, rest.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < rest.length && !state.budgetHalted) {
        const next = rest[cursor];
        cursor += 1;
        if (!next) continue;
        if (state.totalUsd >= maxUsd) {
          state.budgetHalted = true;
          return;
        }
        await runSafeItem(next, getLabel(next), state, worker);
      }
    }),
  );
}

function scoreWikiSectionHeading(heading: string): number {
  const clean = heading.trim();
  if (!clean || SKIP_SECTION_RE.test(clean)) return -1;
  if (CRITICAL_SECTION_RE.test(clean)) return 3;
  if (CORE_SECTION_RE.test(clean)) return 2;
  return 1;
}

/** Sort Wikipedia sections by historical signal density, skipping bibliographies and galleries. */
export function selectPriorityWikiSections(wp: ParsedWikipediaArticle | undefined) {
  const sections = wp?.sections ?? [];
  return sections
    .map((sec, idx) => ({ sec, idx, score: scoreWikiSectionHeading(sec.heading) }))
    .filter((entry) => entry.score >= 0 && entry.sec.paragraphs.length > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .map((entry) => entry.sec);
}

/** Extract priority-ranked Wikipedia section excerpts capped to a character budget. */
export function collectArticleSectionSlices(
  wp: ParsedWikipediaArticle | undefined,
  maxBudget = 9600,
): Array<{ heading: string; body: string }> {
  if (!wp) return [];
  const slices: Array<{ heading: string; body: string }> = [];
  let budget = maxBudget;
  for (const sec of selectPriorityWikiSections(wp)) {
    if (budget <= 140) break;
    const body = sec.paragraphs.join(" ").slice(0, Math.min(budget, 1400)).trim();
    if (!body) continue;
    slices.push({ heading: sec.heading, body });
    budget -= body.length;
  }
  return slices;
}

/** Format pinned Wikipedia lead paragraphs and priority sections for synthesis prompts. */
export function formatWikiPromptLines(
  wp: ParsedWikipediaArticle | undefined,
  slices: readonly { heading: string; body: string }[],
  opts: { titlePrefix?: string; missingLine: string; leadCount?: number },
): string[] {
  if (!wp) return [opts.missingLine];
  const prefix = opts.titlePrefix ?? "Wikipedia article";
  const leads = wp.leadParagraphs.slice(0, opts.leadCount ?? 3);
  return [
    `${prefix}: ${wp.title}`,
    ...(wp.leadSummary ? [`Summary: ${wp.leadSummary}`] : []),
    ...leads.map((p, i) => `Lead ${i + 1}: ${p.text}`),
    ...slices.map((s) => `Section "${s.heading}": ${s.body}`),
  ];
}

/** Read a pinned English Wikipedia article from Vault, skipping disambiguation stubs. */
export async function resolveCleanWikiArticle(
  vault: Vault,
  title: string,
): Promise<ParsedWikipediaArticle | undefined> {
  const clean = title.trim();
  if (!clean) return undefined;
  const hit = await vault.get("wikipedia", `en:${clean}`);
  if (hit.status !== "hit") return undefined;
  const article = parseWikipediaBundle(hit.bytes, "en");
  if (/\bmay refer to\b/i.test(article.leadSummary)) return undefined;
  return article;
}

const LINGUISTIC_ARTICLE_RE =
  /\b(?:language|dialect|speakers|lingua|alphabet|script|orthography|language family|spoken in|agglutinative|ergative|tonal)\b/i;

/** Resolve a verified linguistic Wikipedia article in Vault for a language or family homeland. */
export async function resolveLanguageWikiArticle(
  vault: Vault,
  lang: LanguagePoint,
): Promise<ParsedWikipediaArticle | undefined> {
  const candidates = lang.isFamilyHomeland
    ? [`${lang.family} languages`, `${lang.family} language`, lang.family]
    : [`${lang.name} language`, `${lang.name} languages`, lang.name];
  for (const title of candidates) {
    const article = await resolveCleanWikiArticle(vault, title);
    if (!article) continue;
    const sample = `${article.title} ${article.leadSummary} ${article.leadParagraphs[0]?.text ?? ""}`;
    if (LINGUISTIC_ARTICLE_RE.test(sample)) return article;
  }
  return undefined;
}

function interleaveBuckets<T>(
  ranked: readonly T[],
  getBucket: (item: T) => string,
  limit: number,
): T[] {
  const buckets = new Map<string, T[]>();
  for (const item of ranked) {
    const bucket = getBucket(item);
    const list = buckets.get(bucket) ?? [];
    list.push(item);
    buckets.set(bucket, list);
  }
  const queues = [...buckets.values()];
  const out: T[] = [];
  for (let idx = 0; out.length < limit; idx += 1) {
    const picks = queues.flatMap((q) => {
      const item = q[idx];
      return item !== undefined ? [item] : [];
    });
    if (picks.length === 0) break;
    out.push(...picks.slice(0, limit - out.length));
  }
  return out;
}

/** Log final telemetry and return standardized batch result summary. */
export function finishPassBatch(
  passId: string,
  skipped: number,
  state: TelemetryState,
): { synthesized: number; skipped: number; failed: string[]; estimatedUsd: number } {
  console.log(
    `Pass "${passId}" complete: synthesized=${state.synthesized}, skipped=${skipped}, failed=${state.failed.length}, estUsd=$${state.totalUsd.toFixed(4)}`,
  );
  return {
    synthesized: state.synthesized,
    skipped,
    failed: state.failed,
    estimatedUsd: state.totalUsd,
  };
}

/** Classify Wikipedia article richness into EvidenceTier using character and section thresholds. */
export function measureWikiEvidenceTier(
  wp: ParsedWikipediaArticle | undefined,
  slices: readonly { heading: string; body: string }[],
  richChars = 2600,
  minRichSections = 1,
): EvidenceTier {
  if (!wp) return "sparse";
  const wikiChars = wp.leadSummary.length + slices.reduce((acc, s) => acc + s.body.length, 0);
  if (wikiChars < 800) return "sparse";
  return wikiChars >= richChars && slices.length >= minRichSections ? "rich" : "medium";
}

/** Select a batch by explicit slug list, descending score, or balanced bucket round-robin. */
export function selectBalancedBatch<T>(
  items: readonly T[],
  opts: Pick<BatchPassOptions, "slugs" | "limit" | "balanced">,
  cfg: {
    getSlug: (item: T) => string;
    score: (item: T) => number;
    getBucket: (item: T) => string;
    label: string;
  },
): T[] {
  if (opts.slugs && opts.slugs.length > 0) {
    const bySlug = new Map(items.map((item) => [cfg.getSlug(item), item]));
    return opts.slugs.map((slug) => {
      const hit = bySlug.get(slug);
      if (!hit) throw new Error(`Unknown ${cfg.label} slug "${slug}".`);
      return hit;
    });
  }
  const ranked = [...items].sort(
    (a, b) => cfg.score(b) - cfg.score(a) || cfg.getSlug(a).localeCompare(cfg.getSlug(b)),
  );
  const limit = opts.limit ?? ranked.length;
  return opts.balanced ? interleaveBuckets(ranked, cfg.getBucket, limit) : ranked.slice(0, limit);
}

const CitationsEnvelopeSchema = z.object({
  citations: z.array(z.string().min(1)).min(1),
});

function collectPayloadLeaves(value: unknown, out: string[], depth = 0): void {
  if (depth > 6 || value === null || value === undefined) return;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) out.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPayloadLeaves(item, out, depth + 1);
    return;
  }
  if (typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectPayloadLeaves(v, out, depth + 1);
    }
  }
}

function validatePassDraft<T extends Record<string, unknown>>(
  rawParsed: unknown,
  payloadSchema: z.ZodType<T>,
  meta: {
    slug: string;
    targetKind: EnrichmentTargetKind;
    passId: string;
    domain: EnrichmentDomain;
    promptVersion: string;
    modelSpec: string;
    evidenceSha256: string;
    evidenceTier: EvidenceTier;
    allowedSourceIds: ReadonlySet<string>;
  },
): { ok: true; record: EnrichmentPassRecord } | { ok: false; error: string } {
  const cites = CitationsEnvelopeSchema.safeParse(rawParsed);
  const payload = payloadSchema.safeParse(rawParsed);
  if (!cites.success || !payload.success) {
    const issues = [
      ...(cites.success ? [] : cites.error.issues),
      ...(payload.success ? [] : payload.error.issues),
    ];
    return { ok: false, error: issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: meta.targetKind,
    slug: meta.slug,
    passId: meta.passId,
    domain: meta.domain,
    promptVersion: meta.promptVersion,
    model: meta.modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: meta.evidenceSha256,
    evidenceTier: meta.evidenceTier,
    citations: cites.data.citations,
    payload: payload.data,
  });
  const checked = verifyEnrichmentPassRecord(record, meta.allowedSourceIds);
  if (!checked.ok) return { ok: false, error: checked.errors.join("; ") };

  const hygiene: string[] = [];
  const leaves: string[] = [];
  collectPayloadLeaves(payload.data, leaves);
  checkProseStringsHygiene(leaves, hygiene);
  if (hygiene.length > 0) return { ok: false, error: hygiene.join("; ") };
  return { ok: true, record };
}

export interface VerifiedPassCall<T extends Record<string, unknown>> {
  slug: string;
  targetKind: EnrichmentTargetKind;
  passId: string;
  domain: EnrichmentDomain;
  promptVersion: string;
  evidenceSha256: string;
  evidenceTier: EvidenceTier;
  allowedSourceIds: ReadonlySet<string>;
  payloadSchema: z.ZodType<T>;
  systemPrompt: string;
  userPrompt: string;
  repairHint: string;
  modelSpec: string;
  fallbackModelSpec?: string | undefined;
  fallbackModels?: readonly string[] | undefined;
  reasoningEffort: "low" | "medium" | "high" | "max";
  maxTokens: number;
  temperature: number;
  state: TelemetryState;
}

function resolveRepairFallback(
  call: Pick<
    VerifiedPassCall<Record<string, unknown>>,
    "modelSpec" | "fallbackModelSpec" | "fallbackModels"
  >,
  activeModel: string,
): string | readonly string[] | undefined {
  if (!call.fallbackModels || call.fallbackModels.length === 0) return call.fallbackModelSpec;
  const list = [call.modelSpec, ...call.fallbackModels].filter((m) => m !== activeModel);
  return [...new Set(list)];
}

/** Generate, schema/hygiene/citation-validate, and auto-repair an EnrichmentPassRecord once on error. */
export async function generateAndRepairPassRecord<T extends Record<string, unknown>>(
  call: VerifiedPassCall<T>,
): Promise<EnrichmentPassRecord> {
  const isPool = Boolean(call.fallbackModels && call.fallbackModels.length > 0);
  const firstFallback = isPool ? call.fallbackModels : call.fallbackModelSpec;
  const retryOpts = isPool
    ? { retries: 0, retryDelayMs: 0, timeoutMs: 150_000 }
    : { retries: 3, retryDelayMs: 1500, timeoutMs: 120_000 };
  const repairRetryOpts = isPool
    ? retryOpts
    : { retries: 2, retryDelayMs: 1500, timeoutMs: 120_000 };
  const first = await completeOverlayJson(
    {
      modelSpec: call.modelSpec,
      systemPrompt: call.systemPrompt,
      userPrompt: call.userPrompt,
      temperature: call.temperature,
      maxTokens: call.maxTokens,
      reasoningEffort: call.reasoningEffort,
      ...retryOpts,
    },
    call.slug,
    firstFallback,
  );
  let callUsd = recordUsage(call.state, first.usage, first.modelSpec);
  const v1 = validatePassDraft(first.parsed, call.payloadSchema, {
    slug: call.slug,
    targetKind: call.targetKind,
    passId: call.passId,
    domain: call.domain,
    promptVersion: call.promptVersion,
    modelSpec: first.modelSpec,
    evidenceSha256: call.evidenceSha256,
    evidenceTier: call.evidenceTier,
    allowedSourceIds: call.allowedSourceIds,
  });
  if (v1.ok) {
    logCallCost(call.slug, first.usage, callUsd);
    return v1.record;
  }

  const repairPrompt = `${call.userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${v1.error}\n\nPREVIOUS DRAFT:\n${JSON.stringify(first.parsed ?? null)}\n\n${call.repairHint}`;
  const second = await completeOverlayJson(
    {
      modelSpec: first.modelSpec,
      systemPrompt: call.systemPrompt,
      userPrompt: repairPrompt,
      temperature: 0.25,
      maxTokens: call.maxTokens,
      reasoningEffort: call.reasoningEffort,
      ...repairRetryOpts,
    },
    call.slug,
    resolveRepairFallback(call, first.modelSpec),
  );
  callUsd += recordUsage(call.state, second.usage, second.modelSpec);
  const v2 = validatePassDraft(second.parsed, call.payloadSchema, {
    slug: call.slug,
    targetKind: call.targetKind,
    passId: call.passId,
    domain: call.domain,
    promptVersion: call.promptVersion,
    modelSpec: second.modelSpec,
    evidenceSha256: call.evidenceSha256,
    evidenceTier: call.evidenceTier,
    allowedSourceIds: call.allowedSourceIds,
  });
  if (!v2.ok) throw new Error(`Validation failed after repair: ${v2.error}`);
  logCallCost(call.slug, second.usage, callUsd, true);
  return v2.record;
}
