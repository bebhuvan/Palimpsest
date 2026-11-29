import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type CultureWork,
  CultureWorkSchema,
  type Dossier,
  type EnrichmentDomain,
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type EvidenceTier,
  formatYear,
  type PdBasis,
  type PolityBrief,
  type PrimarySourceBriefingPayload,
  PrimarySourceBriefingPayloadSchema,
  type PrimarySourceNote,
  PrimarySourceNoteSchema,
  REGION_LABELS,
  type SourceCitation,
  type SourceKind,
  toPassSlug,
  verifyEnrichmentPassRecord,
  type WorldRegion,
  type Year,
  YearZeitgeistPayloadSchema,
} from "@palimpsest/schema";
import type { z } from "zod";
import { CURATED_ARCHIVE_OCR_CATALOG, trimCleanSentences } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { CORE_DOSSIER_SPECS, type CoreDossierSpec } from "./catalogs/core/core-catalog.ts";
import {
  deduplicateWorks,
  loadCuratedOcrCultureWorks,
  VAULT_CULTURE_PINS,
} from "./culture-shards.ts";
import {
  type ArchiveOcrSliceResult,
  buildArchiveOcrCitation,
  buildMultiArticleEvidencePacket,
  formatEvidencePacketPrompt,
  resolveArchiveOcrSlicesForSlug,
} from "./evidence-packet.ts";
import { loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import { auditCandidateGrounding, extractAttestedYears } from "./grounding-gate.ts";
import {
  type BatchPassOptions,
  checkProseStringsHygiene,
  completeOverlayJson,
  createModelSelector,
  createTelemetryState,
  DEFAULT_ANTHROPIC_BATCH_MODEL,
  finishPassBatch,
  logCallCost,
  recordUsage,
  resolveAnthropicBatchModelSpec,
  runBoundedConcurrency,
  runTwoStageAnthropicBatch,
  selectBalancedBatch,
} from "./llm-batch.ts";
import { assignPolitySlugs } from "./polity-briefs.ts";

export const SOURCE_BRIEFING_PASS_ID = "source.briefing";
export const SOURCE_BRIEFING_PROMPT_VERSION = "source-v1.0";
export const ZEITGEIST_PASS_ID = "culture.zeitgeist";
export const ZEITGEIST_PROMPT_VERSION = "zeitgeist-v1.0";

const DEFAULT_BRIEFING_MAX_USD = 0.5;
const DECODER = new TextDecoder();

const ZEITGEIST_TARGET_YEARS: readonly Year[] = [
  -2100, -1750, -1200, -700, -500, -323, -44, 100, 350, 645, 750, 830, 1000, 1150, 1258, 1348, 1450,
  1492, 1526, 1605, 1690, 1776, 1815, 1848, 1868, 1919, 1929, 1947, 1960, 1991,
];

type SourceBriefingScope = "dossier" | "polity" | "culture";

export interface PrimarySourceSynthesisOptions extends BatchPassOptions {
  scope?: readonly string[] | undefined;
}

interface PreparedWorkItem<TSchema extends z.ZodType<Record<string, unknown>>> {
  slug: string;
  targetKind: EnrichmentTargetKind;
  passId: string;
  domain: EnrichmentDomain;
  promptVersion: string;
  region: WorldRegion;
  score: number;
  evidenceTier: EvidenceTier;
  evidenceSha256: string;
  allowedSourceIds: ReadonlySet<string>;
  allowedUrls?: ReadonlySet<string>;
  allowedWorkIds?: ReadonlySet<string>;
  attestedYears: ReadonlySet<number>;
  payloadSchema: TSchema;
  userPrompt: string;
  extraPayload?: Record<string, unknown>;
}

const SOURCE_BRIEFING_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["workTitle", "author", "yearLabel", "passage", "insight", "sourceUrl", "citations"],
  properties: {
    workTitle: { type: "string" },
    author: { type: "string" },
    yearLabel: { type: "string" },
    passage: { type: "string" },
    insight: { type: "string" },
    sourceUrl: { type: "string" },
    citations: { type: "array", items: { type: "string" } },
  },
};

const ZEITGEIST_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "summary", "crossContinentalThreads", "citations"],
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    crossContinentalThreads: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["regions", "title", "insight", "workIds"],
        properties: {
          regions: { type: "array", items: { type: "string" } },
          title: { type: "string" },
          insight: { type: "string" },
          workIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    citations: { type: "array", items: { type: "string" } },
  },
};

const SOURCE_BRIEFING_SYSTEM_PROMPT = `You extract grounded primary-source reading notes ("From the Source") for Palimpsest.
Use ONLY primary texts, quotes, years, authors, and URLs explicitly supplied in the prompt.

OUTPUT FIELDS (strict JSON):
- "workTitle": 1-200 chars. Exact title of the primary source work.
- "author": 1-160 chars. Author, chronicler, traveler, or compiler named in the evidence.
- "yearLabel": 1-48 chars. Clear historical composition/publication label (e.g. "c. 646 CE", "1792 CE", "c. 1750 BCE").
- "passage": 40-650 chars. Verbatim or closely preserved primary excerpt from the supplied text, ending on complete punctuation.
- "insight": 40-440 chars. Concrete historical significance explaining what daily reality, law, trade, or conflict this passage reveals.
- "sourceUrl": Exact http(s) URL copied verbatim from ALLOWED SOURCE URLS.
- "citations": Array of >=1 exact string IDs copied verbatim from ALLOWED CITATION IDS.

GUARDRAILS:
- Extract substantive historical narrative, testimony, decree, dialogue, or description — NEVER Table of Contents listings, dot-leaders ("....."), section outlines, or modern editor/translator prefaces.
- Zero AI clichés ("tapestry", "testament", "beacon", "vibrant", "pivotal", "not just", "not only", "not merely").
- Zero meta-prompt words ("evidence packet", "supplied notes", "dossier", "Wikipedia article", "source materials", "Note:").
- Zero ungrounded years: mention ONLY years attested in the supplied evidence.
- Return strictly ONE raw JSON object.`;

const ZEITGEIST_SYSTEM_PROMPT = `You synthesize cross-continental Year Zeitgeist portraits for Palimpsest's Cultural Almanac.
Connect simultaneous literary, scientific, legal, artistic, and civic currents across multiple world regions in ONE historical moment using ONLY works and dossiers supplied in the prompt.

OUTPUT FIELDS (strict JSON):
- "headline": 10-160 chars. Crisp thematic headline capturing the global cultural horizon around the target year.
- "summary": STRICTLY 140-640 chars (2-3 crisp sentences, NEVER exceed 700 chars). Concrete, flowing overview linking events and works across regions without clichés.
- "crossContinentalThreads": 2-3 objects, each with:
  - "regions": 2-4 region IDs from the supplied items.
  - "title": 6-100 chars.
  - "insight": STRICTLY 60-360 chars (NEVER exceed 400 chars) comparing the regions concretely.
  - "workIds": REQUIRED non-empty array of 1-4 exact IDs copied verbatim from ALLOWED WORK IDS.
- "citations": Array of >=1 exact string IDs copied verbatim from ALLOWED CITATION IDS.

GUARDRAILS:
- Zero AI clichés, zero meta-prompt words (NEVER write "dossier", "Note:", "source materials", "evidence packet", or cite a window label as a work), zero year-zero phrasing, zero parenthetical academic citations.
- Every region listed in crossContinentalThreads[].regions must correspond cleanly to the regions of the works cited in that thread's workIds.
- Mention ONLY years explicitly written in CULTURAL WORKS IN WINDOW, CONTEMPORARY HISTORICAL DOSSIERS, or ARCHIVE.ORG OCR PRIMARY SLICES (never cite external/mythical/modern edition years not printed there).
- Return strictly ONE raw JSON object.`;

function digestSha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function normalizeModelSpec(raw?: string): string | undefined {
  return raw ? raw.trim().replace(/^nvidia-nim\//, "nvidia/") : undefined;
}

function normalizeModelPool(raw?: readonly string[]): string[] | undefined {
  return raw?.map((m) => m.trim().replace(/^nvidia-nim\//, "nvidia/"));
}

function toZeitgeistSlug(year: Year): string {
  return year < 0 ? `${Math.abs(year)}-bce` : String(year);
}

function toCulturePassSlug(id: string): string {
  return toPassSlug(id, "culture-work").slice(0, 80).replace(/-+$/g, "") || "culture-work";
}

function normalizeUrlForCheck(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function resolveAllowedSourceUrl(
  candidate: string,
  allowedUrls: ReadonlySet<string>,
): string | undefined {
  const norm = normalizeUrlForCheck(candidate);
  for (const allowed of allowedUrls) {
    if (normalizeUrlForCheck(allowed) === norm) return allowed;
  }
  return undefined;
}

function parseScopes(rawScopes?: readonly string[]): SourceBriefingScope[] {
  if (!rawScopes || rawScopes.length === 0) return ["dossier", "polity", "culture"];
  const valid = new Set<SourceBriefingScope>();
  for (const s of rawScopes) {
    const clean = s.trim().toLowerCase();
    if (clean === "dossier" || clean === "polity" || clean === "culture") {
      valid.add(clean);
    } else {
      throw new Error(`Invalid --scope "${s}". Expected dossier, polity, or culture.`);
    }
  }
  return [...valid];
}

function inferSourceKindFromUrl(url: string): {
  source: SourceKind;
  license: string;
  pdBasis: PdBasis;
} {
  const lower = url.toLowerCase();
  if (lower.includes("archive.org")) {
    return {
      source: "internet-archive",
      license: "Public Domain (Internet Archive)",
      pdBasis: "pd-us",
    };
  }
  if (lower.includes("gutenberg.org")) {
    return { source: "gutenberg", license: "Public Domain (Project Gutenberg)", pdBasis: "pd-us" };
  }
  if (lower.includes("standardebooks.org")) {
    return { source: "standard-ebooks", license: "CC0 1.0 Public Domain", pdBasis: "cc0" };
  }
  if (lower.includes("librivox.org")) {
    return { source: "librivox", license: "Public Domain (LibriVox)", pdBasis: "pd-us" };
  }
  if (lower.includes("paperlanterns")) {
    return { source: "paper-lanterns", license: "CC BY 4.0 / Public Domain", pdBasis: "cc-by" };
  }
  if (lower.includes("akshara")) {
    return { source: "akshara", license: "CC0 1.0 / Public Domain", pdBasis: "cc0" };
  }
  return { source: "wikisource", license: "CC BY-SA 4.0 / Public Domain", pdBasis: "cc-by-sa" };
}

function resolveOrBuildCitation(
  citationId: string,
  payload: PrimarySourceBriefingPayload,
  existingMap: ReadonlyMap<string, SourceCitation>,
): SourceCitation {
  const hit = existingMap.get(citationId);
  if (hit) return hit;
  if (citationId.startsWith("ia-")) {
    return buildArchiveOcrCitation(citationId.slice(3), {
      title: payload.workTitle,
      creator: payload.author,
      url: payload.sourceUrl,
    });
  }
  const inferred = inferSourceKindFromUrl(payload.sourceUrl);
  return {
    id: citationId,
    source: inferred.source,
    title: `${payload.workTitle} (${payload.author})`,
    url: payload.sourceUrl,
    license: inferred.license,
    pdBasis: inferred.pdBasis,
  };
}

function collectPayloadStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) out.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPayloadStrings(item, out);
    return;
  }
  if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectPayloadStrings(v, out);
    }
  }
}

function applyUrlAndWorkIdChecks<TSchema extends z.ZodType<Record<string, unknown>>>(
  item: PreparedWorkItem<TSchema>,
  data: Record<string, unknown>,
): string | null {
  if (item.allowedUrls && typeof data.sourceUrl === "string") {
    const matchedUrl = resolveAllowedSourceUrl(data.sourceUrl, item.allowedUrls);
    if (!matchedUrl) {
      return `sourceUrl "${data.sourceUrl}" is not in ALLOWED SOURCE URLS`;
    }
    data.sourceUrl = matchedUrl;
  }
  if (item.allowedWorkIds && Array.isArray(data.crossContinentalThreads)) {
    return validateThreadWorkIds(data.crossContinentalThreads, item.allowedWorkIds);
  }
  return null;
}

function stripNonProseGroundingFields(data: Record<string, unknown>): Record<string, unknown> {
  const { citations: _citations, sourceUrl: _sourceUrl, ...rest } = data;
  if (!Array.isArray(rest.crossContinentalThreads)) return rest;
  return {
    ...rest,
    crossContinentalThreads: rest.crossContinentalThreads.map((t) => {
      if (!t || typeof t !== "object") return t;
      const { workIds: _workIds, ...threadProse } = t as Record<string, unknown>;
      return threadProse;
    }),
  };
}

function validateBriefingDraft<TSchema extends z.ZodType<Record<string, unknown>>>(
  item: PreparedWorkItem<TSchema>,
  rawParsed: unknown,
  modelSpec: string,
): { ok: true; record: EnrichmentPassRecord } | { ok: false; error: string } {
  if (!rawParsed || typeof rawParsed !== "object") {
    return { ok: false, error: "Response is not a JSON object" };
  }
  const rawObj = rawParsed as Record<string, unknown>;
  const rawCitations = Array.isArray(rawObj.citations)
    ? rawObj.citations.filter(
        (c): c is string => typeof c === "string" && item.allowedSourceIds.has(c),
      )
    : [];
  if (rawCitations.length === 0) {
    return { ok: false, error: "citations must include >=1 ID from ALLOWED CITATION IDS" };
  }

  const parsed = item.payloadSchema.safeParse(rawParsed);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }

  const data: Record<string, unknown> = { ...parsed.data, ...(item.extraPayload ?? {}) };
  const refError = applyUrlAndWorkIdChecks(item, data);
  if (refError) return { ok: false, error: refError };

  const record = EnrichmentPassRecordSchema.parse({
    schemaVersion: 1,
    targetKind: item.targetKind,
    slug: item.slug,
    passId: item.passId,
    domain: item.domain,
    promptVersion: item.promptVersion,
    model: modelSpec,
    synthesizedAt: new Date().toISOString(),
    evidenceSha256: item.evidenceSha256,
    evidenceTier: item.evidenceTier,
    citations: [...new Set(rawCitations)],
    payload: data,
  });
  const checked = verifyEnrichmentPassRecord(record, item.allowedSourceIds);
  if (!checked.ok) return { ok: false, error: checked.errors.join("; ") };

  const proseStrings: string[] = [];
  collectPayloadStrings(parsed.data, proseStrings);
  const hygiene: string[] = [];
  checkProseStringsHygiene(proseStrings, hygiene);
  if (
    typeof data.passage === "string" &&
    /(?:\.{4,}|(?:\.\s){4,}|§\s*\([a-z0-9]\))/i.test(data.passage)
  ) {
    hygiene.push(
      "passage looks like a Table of Contents or section outline rather than primary narrative",
    );
  }
  for (const text of proseStrings) {
    if (/\b(?:dossier|source materials)\b|(?:-\s*)?Note:/i.test(text)) {
      hygiene.push("meta-prompt leak (dossier/Note:/source materials) in public text");
      break;
    }
  }
  if (hygiene.length > 0) return { ok: false, error: hygiene.join("; ") };

  const groundingTarget = stripNonProseGroundingFields(parsed.data);
  const grounding = auditCandidateGrounding(groundingTarget, item.attestedYears);
  if (!grounding.ok) {
    return {
      ok: false,
      error: `ungrounded years (${grounding.ungroundedYears.join(", ")}) not attested in supplied evidence`,
    };
  }
  return { ok: true, record };
}

function validateThreadWorkIds(
  threads: readonly unknown[],
  allowedWorkIds: ReadonlySet<string>,
): string | null {
  if (allowedWorkIds.size === 0) return null;
  for (const t of threads) {
    const workIds = (t as { workIds?: unknown }).workIds;
    if (!Array.isArray(workIds)) continue;
    for (const id of workIds) {
      if (typeof id !== "string" || !allowedWorkIds.has(id)) {
        return `thread workId "${String(id)}" is not in ALLOWED WORK IDS`;
      }
    }
  }
  return null;
}

async function loadVaultCatalogPinWorks(
  vault: Vault,
  pin: { source: SourceKind; key: string },
  works: CultureWork[],
): Promise<void> {
  const hit = await vault.get(pin.source, pin.key);
  if (hit.status !== "hit") return;
  try {
    const parsed = JSON.parse(DECODER.decode(hit.bytes)) as { works?: unknown[] };
    for (const raw of parsed.works ?? []) {
      const res = CultureWorkSchema.safeParse(raw);
      if (res.success) works.push(res.data);
    }
  } catch {
    return;
  }
}

async function loadVaultCultureWorks(vault: Vault): Promise<{
  works: CultureWork[];
  sourceMap: Map<string, SourceCitation>;
}> {
  const rawWorks: CultureWork[] = [];
  const sourceMap = new Map<string, SourceCitation>();
  for (const pin of VAULT_CULTURE_PINS) {
    await loadVaultCatalogPinWorks(vault, pin, rawWorks);
  }
  rawWorks.push(...(await loadCuratedOcrCultureWorks(vault, sourceMap)));
  return { works: deduplicateWorks(rawWorks), sourceMap };
}

function formatOcrSlicesLines(slices: readonly ArchiveOcrSliceResult[]): string[] {
  return slices.map(
    (s) =>
      `- [${s.citationId}] ${s.title} by ${s.author} (${formatYear(s.historicalYear)}; ed. ${s.year}) · ${s.heading}${s.pageHint ? ` (${s.pageHint})` : ""} · URL: ${s.url}\n  EXCERPT: ${s.text}`,
  );
}

function collectDossierAllowedEvidence(
  spec: CoreDossierSpec,
  ocrSlices: readonly ArchiveOcrSliceResult[],
  packet: Awaited<ReturnType<typeof buildMultiArticleEvidencePacket>>,
): {
  allowedSourceIds: Set<string>;
  allowedUrls: Set<string>;
  evidenceTexts: string[];
  voiceLine?: string;
} {
  const allowedSourceIds = new Set<string>(packet.citationIds);
  const allowedUrls = new Set<string>();
  const evidenceTexts: string[] = [
    spec.title,
    spec.headline,
    ...spec.paragraphs,
    formatEvidencePacketPrompt(packet),
  ];
  for (const s of ocrSlices) {
    allowedSourceIds.add(s.citationId);
    allowedUrls.add(s.url);
    evidenceTexts.push(s.text, String(s.year), formatYear(s.historicalYear));
  }
  for (const d of packet.blockD) {
    if (d.citationId) allowedSourceIds.add(d.citationId);
    allowedUrls.add(d.url);
    evidenceTexts.push(d.text);
  }
  if (!spec.voice) return { allowedSourceIds, allowedUrls, evidenceTexts };

  const wsCit = spec.voice.citationId ?? `ws-${spec.slug}`;
  const wsUrl = spec.voice.wikisourceTitle
    ? `https://en.wikisource.org/wiki/${encodeURIComponent(spec.voice.wikisourceTitle.replace(/ /g, "_"))}`
    : "https://en.wikisource.org/";
  allowedSourceIds.add(wsCit);
  allowedUrls.add(wsUrl);
  evidenceTexts.push(
    spec.voice.title,
    spec.voice.author,
    spec.voice.fallbackExcerpt,
    formatYear(spec.voice.year),
  );
  const voiceLine = `PINNED PRIMARY VOICE [${wsCit}]: ${spec.voice.title} by ${spec.voice.author} (${formatYear(spec.voice.year)}) · URL: ${wsUrl}\n  EXCERPT: ${spec.voice.fallbackExcerpt}`;
  return { allowedSourceIds, allowedUrls, evidenceTexts, voiceLine };
}

async function prepareDossierBriefingItem(
  vault: Vault,
  spec: CoreDossierSpec,
): Promise<PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined> {
  const ocrSlices = await resolveArchiveOcrSlicesForSlug(
    vault,
    spec.slug,
    spec.region,
    spec.yearSpan,
    {
      maxBooks: 2,
      chaptersPerBook: 3,
      maxChars: 1400,
    },
  );
  const matchedCatalog = CURATED_ARCHIVE_OCR_CATALOG.filter((e) =>
    e.dossierSlugs?.includes(spec.slug),
  );
  const iaIds = [
    ...new Set([...ocrSlices.map((s) => s.iaId), ...matchedCatalog.map((e) => e.iaId)]),
  ];
  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: spec.primaryQid,
    primaryWpTitle: spec.wpTitle,
    ...(spec.voice?.wikisourceTitle
      ? { wikisourceTitles: [{ lang: "en", title: spec.voice.wikisourceTitle }] }
      : {}),
    ...(iaIds.length > 0 ? { iaIds } : {}),
    maxArticleChars: 1800,
    minWords: 30,
    minSources: 1,
  });

  const { allowedSourceIds, allowedUrls, evidenceTexts, voiceLine } = collectDossierAllowedEvidence(
    spec,
    ocrSlices,
    packet,
  );
  if (allowedUrls.size === 0 || allowedSourceIds.size === 0) return undefined;

  const lines = [
    `DOSSIER TARGET: ${spec.title} (${spec.eraLabel} · ${REGION_LABELS[spec.region]})`,
    `Slug: ${spec.slug} · Focal Year: ${formatYear(spec.focalYear)}`,
    ...(ocrSlices.length > 0
      ? ["CURATED ARCHIVE.ORG OCR CHAPTER SLICES:", ...formatOcrSlicesLines(ocrSlices)]
      : []),
    ...(voiceLine ? [voiceLine] : []),
    "",
    formatEvidencePacketPrompt(packet),
    `ALLOWED SOURCE URLS: ${[...allowedUrls].join(", ")}`,
    `ALLOWED CITATION IDS: ${[...allowedSourceIds].join(", ")}`,
  ];
  const userPrompt = lines.join("\n");
  const attestedYears = extractAttestedYears(evidenceTexts);
  attestedYears.add(spec.focalYear);
  attestedYears.add(spec.yearSpan[0]);
  attestedYears.add(spec.yearSpan[1]);

  return {
    slug: spec.slug,
    targetKind: "dossier",
    passId: SOURCE_BRIEFING_PASS_ID,
    domain: "mind",
    promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
    region: spec.region,
    score: (ocrSlices.length > 0 ? 50 : 0) + (spec.voice ? 25 : 0) + packet.blockD.length * 10,
    evidenceTier: ocrSlices.length > 0 || packet.blockD.length > 0 ? "rich" : "medium",
    evidenceSha256: digestSha256(userPrompt),
    allowedSourceIds,
    allowedUrls,
    attestedYears,
    payloadSchema: PrimarySourceBriefingPayloadSchema,
    userPrompt,
  };
}

interface PolityTargetSeed {
  slug: string;
  name: string;
  region: WorldRegion;
  from: Year;
  to: Year;
  qid?: import("@palimpsest/schema").Qid | undefined;
}

function collectPolityTargets(rootDir: string): PolityTargetSeed[] {
  const clioZip = join(rootDir, "data/raw/cliopatria-v0.2.0.zip");
  if (existsSync(clioZip)) {
    const strat = loadCliopatriaStratigraphy(clioZip);
    return assignPolitySlugs(strat.polities).map((p) => ({
      slug: p.slug,
      name: p.name,
      region: p.region,
      from: p.from,
      to: p.to,
      qid: p.qid,
    }));
  }
  const bySlug = new Map<string, PolityTargetSeed>();
  for (const spec of CORE_DOSSIER_SPECS) {
    if (!spec.hostPolitySlug || bySlug.has(spec.hostPolitySlug)) continue;
    bySlug.set(spec.hostPolitySlug, {
      slug: spec.hostPolitySlug,
      name: spec.hostPolitySlug.replace(/-/g, " "),
      region: spec.region,
      from: spec.yearSpan[0],
      to: spec.yearSpan[1],
    });
  }
  for (const entry of CURATED_ARCHIVE_OCR_CATALOG) {
    for (const pSlug of entry.politySlugs ?? []) {
      if (bySlug.has(pSlug)) continue;
      bySlug.set(pSlug, {
        slug: pSlug,
        name: pSlug.replace(/-/g, " "),
        region: entry.region,
        from: entry.historicalYear,
        to: entry.historicalYear,
      });
    }
  }
  return [...bySlug.values()];
}

async function preparePolityBriefingItem(
  vault: Vault,
  polity: PolityTargetSeed,
): Promise<PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined> {
  const ocrSlices = await resolveArchiveOcrSlicesForSlug(
    vault,
    polity.slug,
    polity.region,
    [polity.from, polity.to],
    { maxBooks: 2, chaptersPerBook: 3, maxChars: 1400 },
  );
  if (ocrSlices.length === 0) return undefined;

  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: polity.qid,
    iaIds: [...new Set(ocrSlices.map((s) => s.iaId))],
    maxArticleChars: 1600,
    minWords: 20,
    minSources: 1,
  });
  const allowedSourceIds = new Set<string>(packet.citationIds);
  const allowedUrls = new Set<string>();
  const evidenceTexts: string[] = [polity.name, formatEvidencePacketPrompt(packet)];

  for (const s of ocrSlices) {
    allowedSourceIds.add(s.citationId);
    allowedUrls.add(s.url);
    evidenceTexts.push(s.text, String(s.year), formatYear(s.historicalYear));
  }
  const userPrompt = [
    `POLITY TARGET: ${polity.name} (${formatYear(polity.from)}–${formatYear(polity.to)} · ${REGION_LABELS[polity.region]})`,
    `Slug: ${polity.slug}`,
    "CURATED ARCHIVE.ORG OCR CHAPTER SLICES:",
    ...formatOcrSlicesLines(ocrSlices),
    "",
    formatEvidencePacketPrompt(packet),
    `ALLOWED SOURCE URLS: ${[...allowedUrls].join(", ")}`,
    `ALLOWED CITATION IDS: ${[...allowedSourceIds].join(", ")}`,
  ].join("\n");
  const attestedYears = extractAttestedYears(evidenceTexts);
  attestedYears.add(polity.from);
  attestedYears.add(polity.to);

  const directMatch = CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.politySlugs?.includes(polity.slug));
  return {
    slug: polity.slug,
    targetKind: "polity",
    passId: SOURCE_BRIEFING_PASS_ID,
    domain: "mind",
    promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
    region: polity.region,
    score: (directMatch ? 60 : 20) + ocrSlices.length * 10,
    evidenceTier: "rich",
    evidenceSha256: digestSha256(userPrompt),
    allowedSourceIds,
    allowedUrls,
    attestedYears,
    payloadSchema: PrimarySourceBriefingPayloadSchema,
    userPrompt,
  };
}

function prepareCultureBriefingItem(
  work: CultureWork,
): PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined {
  const bodyText = work.stanzas?.join(" / ") ?? work.excerpt ?? work.description ?? "";
  if (bodyText.trim().length < 40) return undefined;
  const slug = toCulturePassSlug(work.id);
  const allowedSourceIds = new Set<string>([work.citationId]);
  const allowedUrls = new Set<string>([work.sourceUrl]);
  const userPrompt = [
    `CULTURE WORK TARGET: ${work.title} by ${work.creator} (${work.dateLabel} · ${REGION_LABELS[work.region]})`,
    `Work ID: ${work.id} · Medium: ${work.medium} (${work.form}) · Repository: ${work.repository}`,
    `Source URL: ${work.sourceUrl}`,
    `PRIMARY TEXT / DESCRIPTION:\n${trimCleanSentences(bodyText, 1600)}`,
    `ALLOWED SOURCE URLS: ${work.sourceUrl}`,
    `ALLOWED CITATION IDS: ${work.citationId}`,
  ].join("\n");
  const attestedYears = extractAttestedYears([work.title, work.dateLabel, bodyText]);
  attestedYears.add(work.year);

  return {
    slug,
    targetKind: "culture",
    passId: SOURCE_BRIEFING_PASS_ID,
    domain: "mind",
    promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
    region: work.region,
    score: work.importance + (work.excerpt || work.stanzas?.length ? 20 : 0),
    evidenceTier: work.excerpt || work.stanzas?.length ? "rich" : "medium",
    evidenceSha256: digestSha256(userPrompt),
    allowedSourceIds,
    allowedUrls,
    attestedYears,
    payloadSchema: PrimarySourceBriefingPayloadSchema,
    userPrompt,
    extraPayload: { workId: work.id },
  };
}

function formatZeitgeistWorkLines(
  matchedWorks: readonly CultureWork[],
  matchedDossiers: readonly CoreDossierSpec[],
): string[] {
  if (matchedWorks.length > 0) {
    return matchedWorks.map(
      (w) =>
        `- [${w.id}] (${w.region}, ${w.medium}, ${formatYear(w.year)}) "${w.title}" by ${w.creator} [cit:${w.citationId}]: ${trimCleanSentences(w.excerpt ?? w.stanzas?.join(" / ") ?? w.description ?? "", 260)}`,
    );
  }
  return matchedDossiers.map(
    (d) =>
      `- [wp-${d.slug}] (${d.region}, dossier, ${formatYear(d.focalYear)}) "${d.title}" [cit:wp-${d.slug}]: ${d.headline}`,
  );
}

async function prepareZeitgeistItem(
  vault: Vault,
  year: Year,
  allWorks: readonly CultureWork[],
): Promise<PreparedWorkItem<typeof YearZeitgeistPayloadSchema> | undefined> {
  const slug = toZeitgeistSlug(year);
  const window = year >= 1800 ? 6 : year >= 1500 ? 15 : 40;
  const matchedWorks = selectBalancedBatch(
    allWorks.filter((w) => Math.abs(w.year - year) <= window),
    { balanced: true, limit: 14 },
    {
      getSlug: (w) => w.id,
      score: (w) => w.importance - Math.abs(w.year - year),
      getBucket: (w) => w.region,
      label: "zeitgeist-work",
    },
  );
  const matchedDossiers = selectBalancedBatch(
    CORE_DOSSIER_SPECS.filter((d) => year >= d.yearSpan[0] - 35 && year <= d.yearSpan[1] + 35),
    { balanced: true, limit: 6 },
    {
      getSlug: (d) => d.slug,
      score: (d) => 100 - Math.abs(d.focalYear - year),
      getBucket: (d) => d.region,
      label: "zeitgeist-dossier",
    },
  );

  const ocrLines: string[] = [];
  const allowedSourceIds = new Set<string>();
  const allowedWorkIds = new Set<string>();
  const evidenceTexts: string[] = [formatYear(year)];

  for (const w of matchedWorks) {
    allowedWorkIds.add(w.id);
    allowedSourceIds.add(w.citationId);
    evidenceTexts.push(w.title, w.creator, formatYear(w.year), w.excerpt ?? w.description ?? "");
  }
  for (const d of matchedDossiers) {
    const wpCit = `wp-${d.slug}`;
    allowedSourceIds.add(wpCit);
    evidenceTexts.push(d.title, d.headline, ...d.paragraphs, formatYear(d.focalYear));
    const slices = await resolveArchiveOcrSlicesForSlug(vault, d.slug, d.region, d.yearSpan, {
      maxBooks: 1,
      chaptersPerBook: 1,
      maxChars: 900,
    });
    for (const s of slices) {
      allowedSourceIds.add(s.citationId);
      ocrLines.push(...formatOcrSlicesLines([s]));
      evidenceTexts.push(s.text, String(s.year), formatYear(s.historicalYear));
    }
  }
  if (matchedWorks.length === 0 && matchedDossiers.length === 0) return undefined;
  const workLines = formatZeitgeistWorkLines(matchedWorks, matchedDossiers);

  const userPrompt = [
    `YEAR ZEITGEIST TARGET: ${formatYear(year)} (window ±${window}y)`,
    "CULTURAL WORKS IN WINDOW:",
    ...workLines,
    ...(matchedDossiers.length > 0
      ? [
          "",
          "CONTEMPORARY HISTORICAL DOSSIERS:",
          ...matchedDossiers.map(
            (d) =>
              `- [wp-${d.slug}] (${d.region}, ${formatYear(d.focalYear)}) ${d.title}: ${d.headline}`,
          ),
        ]
      : []),
    ...(ocrLines.length > 0 ? ["", "ARCHIVE.ORG OCR PRIMARY SLICES:", ...ocrLines] : []),
    "",
    `ALLOWED WORK IDS: ${[...allowedWorkIds].join(", ")}`,
    `ALLOWED CITATION IDS: ${[...allowedSourceIds].join(", ")}`,
  ].join("\n");

  const attestedYears = extractAttestedYears(evidenceTexts);
  attestedYears.add(year);
  return {
    slug,
    targetKind: "zeitgeist",
    passId: ZEITGEIST_PASS_ID,
    domain: "mind",
    promptVersion: ZEITGEIST_PROMPT_VERSION,
    region: "europe",
    score: matchedWorks.length * 10 + matchedDossiers.length * 15,
    evidenceTier: matchedWorks.length >= 4 ? "rich" : "medium",
    evidenceSha256: digestSha256(userPrompt),
    allowedSourceIds,
    allowedWorkIds,
    attestedYears,
    payloadSchema: YearZeitgeistPayloadSchema,
    userPrompt,
    extraPayload: { year },
  };
}

async function runPreparedBatch<TSchema extends z.ZodType<Record<string, unknown>>>(
  vault: Vault,
  passId: string,
  systemPrompt: string,
  outputSchema: Record<string, unknown>,
  repairHint: string,
  items: readonly PreparedWorkItem<TSchema>[],
  skipped: number,
  opts: BatchPassOptions,
): Promise<void> {
  if (opts.dryRun) {
    console.log(
      `Pass "${passId}" (dry-run): prepared=${items.length}, skipped=${skipped}, model=${normalizeModelSpec(opts.modelSpec) ?? DEFAULT_ANTHROPIC_BATCH_MODEL}`,
    );
    return;
  }
  const maxUsd = Math.min(opts.maxUsd ?? DEFAULT_BRIEFING_MAX_USD, DEFAULT_BRIEFING_MAX_USD);
  const normOpts: BatchPassOptions = {
    ...opts,
    modelSpec: normalizeModelSpec(opts.modelSpec),
    modelPool: normalizeModelPool(opts.modelPool),
    fallbackModelSpec: normalizeModelSpec(opts.fallbackModelSpec),
    maxUsd,
  };
  const selector = createModelSelector(normOpts, DEFAULT_ANTHROPIC_BATCH_MODEL);

  if (opts.batch) {
    const { modelSpec } = resolveAnthropicBatchModelSpec(selector.primaryModels[0], maxUsd);
    await runTwoStageAnthropicBatch({
      label: passId,
      modelSpec,
      maxUsd,
      systemPrompt,
      outputSchema,
      maxTokens: 1100,
      items,
      skipped,
      temperature: 0.25,
      repairTemperature: 0.2,
      batchId: opts.batchId,
      submitOnly: opts.batchSubmitOnly,
      getSlug: (item) => `${item.targetKind}:${item.slug}`,
      getUserPrompt: (item) => item.userPrompt,
      buildRepairPrompt: (item, prev, err) =>
        `${item.userPrompt}\n\nPREVIOUS OUTPUT FAILED:\n${err}\nPREVIOUS DRAFT:\n${JSON.stringify(prev ?? null)}\n${repairHint}`,
      validateAndCommit: async (item, rawParsed, activeModel) => {
        const verdict = validateBriefingDraft(item, rawParsed, activeModel);
        if (!verdict.ok) return { ok: false, error: verdict.error };
        await vault.putEnrichmentPass(verdict.record);
        return { ok: true };
      },
    });
    return;
  }

  const state = createTelemetryState();
  const concurrency = opts.concurrency ?? 4;
  await runBoundedConcurrency(
    items,
    concurrency,
    maxUsd,
    state,
    async (item) => {
      const { modelSpec, fallbackModels } = selector.pick();
      const first = await completeOverlayJson(
        {
          modelSpec,
          systemPrompt,
          userPrompt: item.userPrompt,
          temperature: 0.25,
          maxTokens: modelSpec.startsWith("moonshot/") ? 4096 : 1100,
          reasoningEffort: opts.reasoningEffort ?? "low",
        },
        item.slug,
        fallbackModels,
      );
      let usd = recordUsage(state, first.usage, first.modelSpec);
      const v1 = validateBriefingDraft(item, first.parsed, first.modelSpec);
      if (v1.ok) {
        logCallCost(`${item.targetKind}:${item.slug}`, first.usage, usd);
        await vault.putEnrichmentPass(v1.record);
        return;
      }
      const repairPrompt = `${item.userPrompt}\n\nPREVIOUS OUTPUT FAILED:\n${v1.error}\nPREVIOUS DRAFT:\n${JSON.stringify(first.parsed ?? null)}\n${repairHint}`;
      const second = await completeOverlayJson(
        {
          modelSpec: first.modelSpec,
          systemPrompt,
          userPrompt: repairPrompt,
          temperature: 0.2,
          maxTokens: first.modelSpec.startsWith("moonshot/") ? 4096 : 1100,
          reasoningEffort: opts.reasoningEffort ?? "low",
        },
        item.slug,
        fallbackModels,
      );
      usd += recordUsage(state, second.usage, second.modelSpec);
      const v2 = validateBriefingDraft(item, second.parsed, second.modelSpec);
      if (!v2.ok) throw new Error(`Validation failed after repair: ${v2.error}`);
      logCallCost(`${item.targetKind}:${item.slug}`, second.usage, usd, true);
      await vault.putEnrichmentPass(v2.record);
    },
    (item) => `${item.targetKind}:${item.slug}`,
  );
  finishPassBatch(passId, skipped, state);
}

async function filterPendingItems<TSchema extends z.ZodType<Record<string, unknown>>>(
  vault: Vault,
  candidates: ReadonlyArray<PreparedWorkItem<TSchema> | undefined>,
  force?: boolean,
): Promise<{ prepared: PreparedWorkItem<TSchema>[]; skipped: number }> {
  const prepared: PreparedWorkItem<TSchema>[] = [];
  let skipped = 0;
  for (const item of candidates) {
    if (!item) continue;
    if (!force) {
      const existing = await vault.getEnrichmentPass(item.targetKind, item.slug, item.passId);
      if (existing?.promptVersion === item.promptVersion) {
        skipped += 1;
        continue;
      }
    }
    prepared.push(item);
  }
  return { prepared, skipped };
}

function scoreDossierForBriefing(spec: CoreDossierSpec): number {
  const hasOcr = CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.dossierSlugs?.includes(spec.slug));
  const hasVoice = Boolean(spec.voice);
  const hasWikisource =
    spec.voice?.archive === "wikisource" || Boolean(spec.voice?.wikisourceTitle);
  return (hasOcr ? 60 : 0) + (hasVoice ? 25 : 0) + (hasWikisource ? 15 : 0);
}

function scorePolityForBriefing(slug: string): number {
  const hasOcr = CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.politySlugs?.includes(slug));
  const linkedDossiers = CORE_DOSSIER_SPECS.filter((d) => d.hostPolitySlug === slug);
  const hasLinkedPrimary = linkedDossiers.some(
    (d) =>
      Boolean(d.voice) || CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.dossierSlugs?.includes(d.slug)),
  );
  const hasLinkedWikisource = linkedDossiers.some(
    (d) => d.voice?.archive === "wikisource" || Boolean(d.voice?.wikisourceTitle),
  );
  return (hasOcr ? 80 : 10) + (hasLinkedPrimary ? 25 : 0) + (hasLinkedWikisource ? 15 : 0);
}

/**
 * Synthesize `source.briefing` ("From the Source") enrichment passes across dossiers (64),
 * polities (44), and landmark Culture works (36).
 */
export async function runSynthesizePrimarySourceBriefings(
  opts: PrimarySourceSynthesisOptions = {},
): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  const scopes = parseScopes(opts.scope);
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const candidates: Array<
      PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined
    > = [];
    if (scopes.includes("dossier")) {
      const dossierBatch = selectBalancedBatch(
        CORE_DOSSIER_SPECS,
        { slugs: opts.slugs, limit: opts.limit ?? 64, balanced: true },
        {
          getSlug: (d) => d.slug,
          score: scoreDossierForBriefing,
          getBucket: (d) => d.region,
          label: "dossier",
        },
      );
      for (const spec of dossierBatch) {
        candidates.push(await prepareDossierBriefingItem(vault, spec));
      }
    }
    if (scopes.includes("polity")) {
      const polities = collectPolityTargets(rootDir);
      const polityBatch = selectBalancedBatch(
        polities,
        { slugs: opts.slugs, limit: opts.limit ?? 44, balanced: true },
        {
          getSlug: (p) => p.slug,
          score: (p) => scorePolityForBriefing(p.slug),
          getBucket: (p) => p.region,
          label: "polity",
        },
      );
      for (const p of polityBatch) {
        candidates.push(await preparePolityBriefingItem(vault, p));
      }
    }
    if (scopes.includes("culture")) {
      const { works } = await loadVaultCultureWorks(vault);
      const cultureBatch = selectBalancedBatch(
        works,
        { slugs: opts.slugs, limit: opts.limit ?? 36, balanced: true },
        {
          getSlug: (w) => toCulturePassSlug(w.id),
          score: (w) => w.importance + (w.excerpt || w.stanzas?.length ? 25 : 0),
          getBucket: (w) => w.region,
          label: "culture",
        },
      );
      for (const w of cultureBatch) {
        candidates.push(prepareCultureBriefingItem(w));
      }
    }
    const { prepared, skipped } = await filterPendingItems(vault, candidates, opts.force);
    await runPreparedBatch(
      vault,
      SOURCE_BRIEFING_PASS_ID,
      SOURCE_BRIEFING_SYSTEM_PROMPT,
      SOURCE_BRIEFING_JSON_SCHEMA,
      "Return strict JSON {workTitle, author, yearLabel, passage, insight, sourceUrl, citations} with exact sourceUrl and citation IDs.",
      prepared,
      skipped,
      opts,
    );
  } finally {
    vault.close();
  }
}

/**
 * Synthesize `culture.zeitgeist` Year Zeitgeist passes across 30 pivotal world-historical years
 * (`-2100` to `1991`) grounded in pinned Culture works, Block D OCR slices, and dossiers.
 */
export async function runSynthesizeYearZeitgeists(opts: BatchPassOptions = {}): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const { works } = await loadVaultCultureWorks(vault);
    const years = opts.slugs?.length
      ? ZEITGEIST_TARGET_YEARS.filter((y) => opts.slugs?.includes(toZeitgeistSlug(y)))
      : ZEITGEIST_TARGET_YEARS.slice(0, opts.limit ?? ZEITGEIST_TARGET_YEARS.length);
    const candidates: Array<PreparedWorkItem<typeof YearZeitgeistPayloadSchema> | undefined> = [];
    for (const year of years) {
      candidates.push(await prepareZeitgeistItem(vault, year, works));
    }
    const { prepared, skipped } = await filterPendingItems(vault, candidates, opts.force);
    await runPreparedBatch(
      vault,
      ZEITGEIST_PASS_ID,
      ZEITGEIST_SYSTEM_PROMPT,
      ZEITGEIST_JSON_SCHEMA,
      "Return strict JSON {headline, summary, crossContinentalThreads, citations} with exact workIds and citation IDs.",
      prepared,
      skipped,
      opts,
    );
  } finally {
    vault.close();
  }
}

function appendUniqueCitation(
  targetSources: SourceCitation[],
  globalMap: Map<string, SourceCitation>,
  citation: SourceCitation,
): void {
  if (!targetSources.some((s) => s.id === citation.id)) {
    targetSources.push(citation);
  }
  if (!globalMap.has(citation.id)) {
    globalMap.set(citation.id, citation);
  }
}

async function resolveAttachedNotesForTarget(
  vault: Vault,
  targetKind: "dossier" | "polity",
  slug: string,
  targetSources: SourceCitation[],
  globalMap: Map<string, SourceCitation>,
): Promise<PrimarySourceNote[] | undefined> {
  const record = await vault.getEnrichmentPass(targetKind, slug, SOURCE_BRIEFING_PASS_ID);
  if (!record) return undefined;
  const parsed = PrimarySourceBriefingPayloadSchema.safeParse(record.payload);
  if (!parsed.success) return undefined;
  const citationId = record.citations[0];
  if (!citationId) return undefined;

  const localMap = new Map(targetSources.map((s) => [s.id, s]));
  for (const [k, v] of globalMap) {
    if (!localMap.has(k)) localMap.set(k, v);
  }
  const citation = resolveOrBuildCitation(citationId, parsed.data, localMap);
  appendUniqueCitation(targetSources, globalMap, citation);

  const note = PrimarySourceNoteSchema.parse({
    id: `psn-${targetKind}-${slug}`,
    workTitle: parsed.data.workTitle,
    author: parsed.data.author,
    yearLabel: parsed.data.yearLabel,
    passage: parsed.data.passage,
    insight: parsed.data.insight,
    sourceUrl: parsed.data.sourceUrl,
    citationId: citation.id,
    modelMeta: {
      model: record.model,
      promptVersion: record.promptVersion,
      synthesizedAt: record.synthesizedAt,
    },
  });
  return [note];
}

/**
 * Hydrate Vault-pinned `source.briefing` passes onto `dossiers[].fromTheSource` and
 * `briefs[].fromTheSource`, registering every cited `SourceCitation` into BOTH target `.sources`
 * and top-level `topLevelSources` before fail-closed Zod schema parsing.
 */
export async function attachPrimarySourceBriefings(
  vault: Vault | null,
  dossiers: Dossier[],
  briefs: PolityBrief[],
  topLevelSources: SourceCitation[],
): Promise<{ dossiersAttached: number; politiesAttached: number }> {
  if (!vault) return { dossiersAttached: 0, politiesAttached: 0 };
  const globalMap = new Map<string, SourceCitation>(topLevelSources.map((s) => [s.id, s]));
  let dossiersAttached = 0;
  let politiesAttached = 0;

  for (const dossier of dossiers) {
    const notes = await resolveAttachedNotesForTarget(
      vault,
      "dossier",
      dossier.slug,
      dossier.sources,
      globalMap,
    );
    if (!notes) continue;
    dossier.fromTheSource = notes;
    dossiersAttached += 1;
  }

  for (const brief of briefs) {
    const notes = await resolveAttachedNotesForTarget(
      vault,
      "polity",
      brief.slug,
      brief.sources,
      globalMap,
    );
    if (!notes) continue;
    brief.fromTheSource = notes;
    politiesAttached += 1;
  }

  topLevelSources.length = 0;
  topLevelSources.push(...globalMap.values());
  return { dossiersAttached, politiesAttached };
}
