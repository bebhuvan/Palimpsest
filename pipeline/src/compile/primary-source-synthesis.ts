import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  type AksharaBookSummary,
  type Coords,
  type CultureWork,
  CultureWorkSchema,
  type Dossier,
  DossierSchema,
  type EnrichmentDomain,
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type EvidenceTier,
  formatYear,
  haversineKm,
  type PdBasis,
  type PolityBrief,
  type PrimarySourceBriefingPayload,
  PrimarySourceBriefingPayloadSchema,
  type PrimarySourceNote,
  PrimarySourceNoteSchema,
  type Qid,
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
import {
  CURATED_ARCHIVE_OCR_CATALOG,
  type IndexedAksharaTable,
  type IndexedLetter,
  isBannedTierDWork,
  loadLocalArchivesCorpus,
  parseWikisourceBundle,
  trimCleanSentences,
} from "../sources/index.ts";

type LocalArchivesCorpus = ReturnType<typeof loadLocalArchivesCorpus>;

import { Vault } from "../vault/index.ts";
import { CORE_DOSSIER_SPECS, type CoreDossierSpec } from "./catalogs/core/core-catalog.ts";
import { buildSeedContent } from "./catalogs/dossiers/seed-dossiers.ts";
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
  isBannedModel,
  logCallCost,
  recordUsage,
  resolveBatchModelSpec,
  runBoundedConcurrency,
  runTwoStageBatch,
  selectBalancedBatch,
} from "./llm-batch.ts";
import { assignPolitySlugs } from "./polity-briefs.ts";
import { extractEnWikiTitleFromUrl } from "./rabbit-holes.ts";
import { PHASE9_FLAGSHIP_DOSSIER_SLUGS } from "./synthesis.ts";

export const SOURCE_BRIEFING_PASS_ID = "source.briefing";
export const SOURCE_BRIEFING_PROMPT_VERSION = "source-v1.0";
export const ZEITGEIST_PASS_ID = "culture.zeitgeist";
export const ZEITGEIST_PROMPT_VERSION = "zeitgeist-v1.0";

const DEFAULT_BRIEFING_MAX_USD = 2.0;
const DECODER = new TextDecoder();
const FLAGSHIP_SLUG_SET = new Set(PHASE9_FLAGSHIP_DOSSIER_SLUGS);

const CORE_ZEITGEIST_YEARS: readonly Year[] = [
  -3000, -2600, -2100, -1750, -1500, -1200, -1000, -700, -500, -480, -323, -250, -100, -44, 100,
  200, 350, 500, 645, 750, 780, 830, 900, 1000, 1066, 1150, 1200, 1258, 1300, 1348, 1380, 1450,
  1492, 1519, 1526, 1543, 1580, 1605, 1648, 1690, 1750, 1776, 1789, 1815, 1839, 1848, 1857, 1868,
  1884, 1905, 1919, 1929, 1939, 1947, 1955, 1960, 1969, 1989, 1991, 2020,
];

function buildZeitgeistTargetYears(): readonly Year[] {
  const set = new Set<number>(CORE_ZEITGEIST_YEARS);
  const addRange = (start: number, end: number, step: number): void => {
    for (let y = start; y <= end; y += step) {
      if (y !== 0) set.add(y);
    }
  };
  addRange(-3000, -1000, 100);
  addRange(-950, 500, 50);
  addRange(520, 1400, 20);
  addRange(1405, 1800, 5);
  addRange(1802, 2020, 2);
  return [...set].sort((a, b) => a - b) as Year[];
}

const ZEITGEIST_TARGET_YEARS: readonly Year[] = buildZeitgeistTargetYears();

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

function pushIndexedItem<K, V>(map: Map<K, V[]>, key: K, item: V): void {
  const list = map.get(key);
  if (list) list.push(item);
  else map.set(key, [item]);
}

function parseLocalCultureRecord(
  fields: Record<string, unknown>,
  importance: number,
  citationId: string,
): CultureWork | undefined {
  const parsed = CultureWorkSchema.safeParse({
    ...fields,
    datePrecision: "exact",
    lang: "en",
    importance,
    citationId,
  });
  return parsed.success ? parsed.data : undefined;
}

function letterToCultureItem(letter: IndexedLetter): CultureWork | undefined {
  if (letter.year === undefined || isBannedTierDWork(letter.volumeTitle, letter.sender)) {
    return undefined;
  }
  const excerpt = trimCleanSentences(letter.incipit, 1180);
  const title = letter.recipient
    ? `${letter.sender} → ${letter.recipient}`
    : `Letter from ${letter.sender} (${letter.dateline})`;
  return parseLocalCultureRecord(
    {
      id: `pl-letter:${letter.id}`,
      title,
      creator: letter.sender,
      year: letter.year,
      dateLabel: letter.dateline || formatYear(letter.year),
      medium: "letter",
      form: "Letter",
      region: letter.region,
      repository: "paper-lanterns",
      pdBasis: letter.year <= 1928 ? "pd-us" : "pd-india",
      license: "Public Domain / Paper Lanterns Diplomatic Edition",
      sourceUrl: `https://paperlanterns.ink/collections/${encodeURIComponent(letter.bookId)}/`,
      ...(excerpt ? { excerpt } : {}),
      ...(letter.origin ? { coords: letter.origin.coords, placeLabel: letter.origin.name } : {}),
      ...(letter.dossierSlug ? { dossierSlugs: [letter.dossierSlug] } : {}),
    },
    60 + (letter.dossierSlug ? 10 : 0) + (excerpt.length > 80 ? 4 : 0),
    `pl-vol-${letter.bookId}`,
  );
}

function aksharaToCultureItem(book: AksharaBookSummary): CultureWork | undefined {
  const creator = book.authors.join(", ");
  if (isBannedTierDWork(book.title, creator)) return undefined;
  const year = book.publicationYear ?? book.focalYear;
  const excerpt =
    book.sampleTableCaptions.length > 0
      ? trimCleanSentences(
          `Archival tables: ${book.sampleTableCaptions.slice(0, 4).join("; ")}.`,
          1180,
        )
      : undefined;
  return parseLocalCultureRecord(
    {
      id: `akshara:${book.bookId}`,
      title: book.title,
      creator,
      year,
      dateLabel: formatYear(year),
      medium: "book",
      form: book.tablesCount > 0 ? "Archival Treatise & Tables" : "Digitized Book",
      region: book.region,
      repository: "akshara",
      pdBasis: book.pdBasis,
      license: book.pdBasis === "cc0" ? "CC0 1.0" : "Public Domain / Project Akshara",
      sourceUrl: `https://akshara.ink/books/${encodeURIComponent(book.bookId)}/`,
      ...(excerpt ? { excerpt } : {}),
      coords: book.coords,
      ...(book.linkedDossierSlug ? { dossierSlugs: [book.linkedDossierSlug] } : {}),
    },
    60 + Math.min(20, Math.round(book.rubricScore * 0.2)),
    `ak-${book.bookId}`,
  );
}

async function loadVaultCultureWorks(
  vault: Vault,
  localCorpus: LocalArchivesCorpus = loadLocalArchivesCorpus(),
): Promise<{
  works: CultureWork[];
  sourceMap: Map<string, SourceCitation>;
}> {
  const rawWorks: CultureWork[] = [];
  const sourceMap = new Map<string, SourceCitation>();
  for (const pin of VAULT_CULTURE_PINS) {
    await loadVaultCatalogPinWorks(vault, pin, rawWorks);
  }
  const hasVaultCatalog = rawWorks.length > 0;
  rawWorks.push(...(await loadCuratedOcrCultureWorks(vault, sourceMap)));
  if (hasVaultCatalog) {
    for (const letter of localCorpus.allLetters) {
      const item = letterToCultureItem(letter);
      if (item) rawWorks.push(item);
    }
    for (const book of localCorpus.aksharaBooks) {
      const item = aksharaToCultureItem(book);
      if (item) rawWorks.push(item);
    }
  }
  return { works: deduplicateWorks(rawWorks), sourceMap };
}

function formatOcrSlicesLines(slices: readonly ArchiveOcrSliceResult[]): string[] {
  return slices.map(
    (s) =>
      `- [${s.citationId}] ${s.title} by ${s.author} (${formatYear(s.historicalYear)}; ed. ${s.year}) · ${s.heading}${s.pageHint ? ` (${s.pageHint})` : ""} · URL: ${s.url}\n  EXCERPT: ${s.text}`,
  );
}

interface PrimaryPoolSlice {
  pool: "wikisource" | "paper-lanterns" | "akshara" | "museum-cc0";
  citationId: string;
  url: string;
  title: string;
  author: string;
  yearLabel: string;
  historicalYear: Year;
  text: string;
  directHit: boolean;
}

interface PrimaryPoolsIndex {
  wsCatalog: readonly CultureWork[];
  wsPinKeys: readonly string[];
  wsPinTokens: ReadonlyMap<string, string[]>;
  lettersByDossier: ReadonlyMap<string, IndexedLetter[]>;
  lettersByRegion: ReadonlyMap<WorldRegion, IndexedLetter[]>;
  aksharaByDossier: ReadonlyMap<string, AksharaBookSummary[]>;
  aksharaByRegion: ReadonlyMap<WorldRegion, AksharaBookSummary[]>;
  tablesByBook: ReadonlyMap<string, IndexedAksharaTable[]>;
}

const GENERIC_POOL_TOKENS = new Set([
  "empire",
  "kingdom",
  "state",
  "states",
  "dynasty",
  "republic",
  "caliphate",
  "sultanate",
  "history",
  "world",
  "treaty",
  "trade",
  "chronicle",
  "letters",
]);

function extractMatchTokens(text: string): string[] {
  return [
    ...new Set(
      text
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 5 && !GENERIC_POOL_TOKENS.has(t)),
    ),
  ];
}

function readIndividualWikisourceKeys(rootDir: string): string[] {
  const dbPath = join(rootDir, "data/vault/pins.sqlite");
  if (!existsSync(dbPath)) return [];
  try {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      const rows = db
        .prepare(
          "SELECT key FROM pins WHERE source = 'wikisource' AND key != 'culture:wikisource-catalog' ORDER BY key",
        )
        .all() as Array<{ key: string }>;
      return rows.map((r) => r.key);
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

async function buildPrimaryPoolsIndex(
  vault: Vault,
  rootDir: string,
  localCorpus: LocalArchivesCorpus,
): Promise<PrimaryPoolsIndex> {
  const wsCatalog: CultureWork[] = [];
  await loadVaultCatalogPinWorks(
    vault,
    { source: "wikisource", key: "culture:wikisource-catalog" },
    wsCatalog,
  );
  const wsPinKeys = readIndividualWikisourceKeys(rootDir);
  const wsPinTokens = new Map<string, string[]>();
  for (const key of wsPinKeys) {
    for (const tok of extractMatchTokens(key)) pushIndexedItem(wsPinTokens, tok, key);
  }

  const lettersByDossier = new Map<string, IndexedLetter[]>();
  const lettersByRegion = new Map<WorldRegion, IndexedLetter[]>();
  for (const l of localCorpus.allLetters) {
    if (l.incipit.trim().length < 40) continue;
    if (l.dossierSlug) pushIndexedItem(lettersByDossier, l.dossierSlug, l);
    pushIndexedItem(lettersByRegion, l.region, l);
  }

  const aksharaByDossier = new Map<string, AksharaBookSummary[]>();
  const aksharaByRegion = new Map<WorldRegion, AksharaBookSummary[]>();
  for (const b of localCorpus.aksharaBooks) {
    if (b.linkedDossierSlug) pushIndexedItem(aksharaByDossier, b.linkedDossierSlug, b);
    pushIndexedItem(aksharaByRegion, b.region, b);
  }

  const tablesByBook = new Map<string, IndexedAksharaTable[]>();
  for (const t of localCorpus.allTables) pushIndexedItem(tablesByBook, t.bookId, t);

  return {
    wsCatalog,
    wsPinKeys,
    wsPinTokens,
    lettersByDossier,
    lettersByRegion,
    aksharaByDossier,
    aksharaByRegion,
    tablesByBook,
  };
}

interface PoolMatchQuery {
  slug: string;
  name: string;
  region: WorldRegion;
  span: readonly [Year, Year];
  coords?: Coords | undefined;
  qids?: ReadonlySet<Qid>;
  tokens: readonly string[];
  explicitWsTitles?: readonly string[];
}

function inSpanMargin(year: Year, span: readonly [Year, Year], margin: number): boolean {
  const lo = Math.min(span[0], span[1]) - margin;
  const hi = Math.max(span[0], span[1]) + margin;
  return year >= lo && year <= hi;
}

function scoreRegionalLetter(
  letter: IndexedLetter,
  q: PoolMatchQuery,
  mid: number,
): number | undefined {
  if (letter.year === undefined) return undefined;
  const dist =
    q.coords && letter.origin
      ? haversineKm(q.coords, letter.origin.coords)
      : Number.POSITIVE_INFINITY;
  const nearMatch = dist <= 600 && inSpanMargin(letter.year, q.span, 80);
  const regionMatch = inSpanMargin(letter.year, q.span, 60);
  if (!nearMatch && !regionMatch) return undefined;
  return (nearMatch ? 80 - Math.round(dist / 25) : 35) - Math.abs(letter.year - mid) * 0.15;
}

function pickMatchingLetters(pools: PrimaryPoolsIndex, q: PoolMatchQuery): PrimaryPoolSlice[] {
  const direct = pools.lettersByDossier.get(q.slug) ?? [];
  const scored: Array<{ letter: IndexedLetter; score: number; directHit: boolean }> = direct.map(
    (letter) => ({ letter, score: 200, directHit: true }),
  );
  const seen = new Set<string>(direct.map((l) => l.id));
  const mid = (q.span[0] + q.span[1]) / 2;
  for (const letter of pools.lettersByRegion.get(q.region) ?? []) {
    if (seen.has(letter.id)) continue;
    const score = scoreRegionalLetter(letter, q, mid);
    if (score !== undefined) scored.push({ letter, score, directHit: false });
  }
  scored.sort((a, b) => b.score - a.score || a.letter.id.localeCompare(b.letter.id));
  return scored.slice(0, 2).map(({ letter, directHit }) => {
    const year = letter.year ?? q.span[0];
    return {
      pool: "paper-lanterns",
      citationId: `pl-vol-${letter.bookId}`,
      url: `https://paperlanterns.ink/collections/${encodeURIComponent(letter.bookId)}/`,
      title: letter.volumeTitle,
      author: letter.sender,
      yearLabel: letter.dateline || formatYear(year),
      historicalYear: year,
      text: `${letter.recipient ? `To ${letter.recipient} · ` : ""}${letter.dateline}: ${trimCleanSentences(letter.incipit, 900)}`,
      directHit,
    };
  });
}

function buildAksharaExcerpt(
  book: AksharaBookSummary,
  tablesByBook: ReadonlyMap<string, IndexedAksharaTable[]>,
): string {
  const captions = [
    ...book.sampleTableCaptions,
    ...(tablesByBook.get(book.bookId) ?? []).map((t) => t.caption),
  ].filter((c) => c.length >= 8 && !/^Table \d+$/i.test(c));
  const uniqueCaps = [...new Set(captions)].slice(0, 4);
  const base = book.subtitle
    ? `${book.subtitle} (${book.pages} pages, ${book.tablesCount} statistical tables)`
    : `${book.collection} · ${book.pages} pages, ${book.tablesCount} statistical tables`;
  return uniqueCaps.length > 0 ? `${base}. Tables: ${uniqueCaps.join("; ")}.` : base;
}

function pickMatchingAkshara(pools: PrimaryPoolsIndex, q: PoolMatchQuery): PrimaryPoolSlice[] {
  const direct = pools.aksharaByDossier.get(q.slug) ?? [];
  const scored: Array<{ book: AksharaBookSummary; score: number; directHit: boolean }> = [];
  const seen = new Set<string>();
  for (const b of direct) {
    seen.add(b.bookId);
    scored.push({ book: b, score: 200, directHit: true });
  }
  const mid = (q.span[0] + q.span[1]) / 2;
  for (const b of pools.aksharaByRegion.get(q.region) ?? []) {
    if (seen.has(b.bookId)) continue;
    const dist = q.coords ? haversineKm(q.coords, b.coords) : Number.POSITIVE_INFINITY;
    const nearMatch = dist <= 800 && inSpanMargin(b.focalYear, q.span, 100);
    const regionMatch = inSpanMargin(b.focalYear, q.span, 80);
    if (!nearMatch && !regionMatch) continue;
    const score =
      (nearMatch ? 80 - Math.round(dist / 30) : 35) - Math.abs(b.focalYear - mid) * 0.15;
    scored.push({ book: b, score, directHit: false });
  }
  scored.sort((a, b) => b.score - a.score || a.book.bookId.localeCompare(b.book.bookId));
  return scored.slice(0, 2).map(({ book, directHit }) => {
    const year = (book.publicationYear ?? book.focalYear) as Year;
    return {
      pool: "akshara",
      citationId: `ak-${book.bookId}`,
      url: `https://akshara.ink/books/${encodeURIComponent(book.bookId)}/`,
      title: book.title,
      author: book.authors.join(", ") || "Archival Compiler",
      yearLabel: formatYear(year),
      historicalYear: year,
      text: trimCleanSentences(buildAksharaExcerpt(book, pools.tablesByBook), 950),
      directHit,
    };
  });
}

function scoreWsCatalogMatch(work: CultureWork, q: PoolMatchQuery): number {
  if (work.dossierSlugs?.includes(q.slug) || work.politySlugs?.includes(q.slug)) return 220;
  if (work.qid && q.qids?.has(work.qid)) return 190;
  const hasContent =
    (work.excerpt?.trim().length ?? 0) >= 40 ||
    ((work.description?.trim().length ?? 0) >= 45 &&
      !/^\d{4}\s+edition\s+of/i.test(work.description ?? ""));
  if (!hasContent) return 0;
  if (work.region !== q.region || !inSpanMargin(work.year, q.span, 120)) return 0;
  const hay = `${work.title} ${work.creator}`.toLowerCase();
  const tokHits = q.tokens.filter((t) => hay.includes(t)).length;
  return tokHits * 40 + (work.excerpt ? 30 : 10);
}

async function loadPinnedWikisourceSlices(
  vault: Vault,
  pools: PrimaryPoolsIndex,
  q: PoolMatchQuery,
): Promise<PrimaryPoolSlice[]> {
  const keyScores = new Map<string, number>();
  for (const title of q.explicitWsTitles ?? []) keyScores.set(title, 300);
  for (const tok of q.tokens) {
    for (const key of pools.wsPinTokens.get(tok) ?? []) {
      keyScores.set(key, (keyScores.get(key) ?? 0) + 40);
    }
  }
  const rankedPins = [...keyScores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const out: PrimaryPoolSlice[] = [];
  for (const [key, score] of rankedPins) {
    if (out.length >= 2) break;
    const hit = await vault.get("wikisource", key);
    if (hit.status !== "hit") continue;
    const parsed = parseWikisourceBundle(hit.bytes, { lang: "en", maxChars: 1100 });
    if (parsed.excerpt.trim().length < 40) continue;
    out.push({
      pool: "wikisource",
      citationId: `ws-en-${toPassSlug(key)}`,
      url: parsed.url,
      title: parsed.title,
      author: q.name,
      yearLabel: formatYear(q.span[0]),
      historicalYear: q.span[0],
      text: parsed.excerpt,
      directHit: score >= 100,
    });
  }
  return out;
}

function pickCatalogWikisourceSlices(
  pools: PrimaryPoolsIndex,
  q: PoolMatchQuery,
  limit: number,
): PrimaryPoolSlice[] {
  if (limit <= 0) return [];
  const catMatches = pools.wsCatalog
    .map((w) => ({ work: w, score: scoreWsCatalogMatch(w, q) }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.work.id.localeCompare(b.work.id));
  const out: PrimaryPoolSlice[] = [];
  for (const { work, score } of catMatches) {
    if (out.length >= limit) break;
    const text = trimCleanSentences(work.excerpt ?? work.description ?? "", 900);
    if (text.length < 40) continue;
    out.push({
      pool: "wikisource",
      citationId: `ws-${toPassSlug(work.id)}`,
      url: work.sourceUrl,
      title: work.title,
      author: work.creator,
      yearLabel: work.dateLabel,
      historicalYear: work.year,
      text,
      directHit: score >= 120,
    });
  }
  return out;
}

async function pickMatchingWikisource(
  vault: Vault,
  pools: PrimaryPoolsIndex,
  q: PoolMatchQuery,
): Promise<PrimaryPoolSlice[]> {
  const pinned = await loadPinnedWikisourceSlices(vault, pools, q);
  return [...pinned, ...pickCatalogWikisourceSlices(pools, q, 2 - pinned.length)];
}

function formatPrimaryPoolSlicesLines(slices: readonly PrimaryPoolSlice[]): string[] {
  return slices.map(
    (s) =>
      `- [${s.pool} · ${s.citationId}] ${s.title} by ${s.author} (${s.yearLabel}) · URL: ${s.url}\n  EXCERPT: ${s.text}`,
  );
}

interface DossierBriefingTarget {
  dossier: Dossier;
  coreSpec?: CoreDossierSpec | undefined;
  primaryQid?: Qid | undefined;
  wpTitle?: string | undefined;
  qids: ReadonlySet<Qid>;
  hostPolitySlug?: string | undefined;
}

function toDossierTarget(
  dossier: Dossier,
  coreBySlug: ReadonlyMap<string, CoreDossierSpec>,
): DossierBriefingTarget {
  const coreSpec = coreBySlug.get(dossier.slug);
  const qids = new Set<Qid>();
  if (coreSpec?.primaryQid) qids.add(coreSpec.primaryQid);
  for (const e of dossier.entities) {
    if (e.qid) qids.add(e.qid);
  }
  for (const r of dossier.dynastyTree) {
    if (r.qid) qids.add(r.qid);
  }
  const wpFromSources = dossier.sources
    .map((s) => extractEnWikiTitleFromUrl(s.url))
    .find((t): t is string => Boolean(t));
  return {
    dossier,
    coreSpec,
    primaryQid: coreSpec?.primaryQid ?? dossier.entities.find((e) => e.qid)?.qid,
    wpTitle: coreSpec?.wpTitle ?? wpFromSources,
    qids,
    hostPolitySlug: coreSpec?.hostPolitySlug,
  };
}

async function loadAllDossierTargets(
  rootDir: string,
  localCorpus: LocalArchivesCorpus,
): Promise<DossierBriefingTarget[]> {
  const coreBySlug = new Map(CORE_DOSSIER_SPECS.map((s) => [s.slug, s]));
  const dossierDir = join(rootDir, "data/api/v1/dossiers");
  if (existsSync(dossierDir)) {
    const files = readdirSync(dossierDir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    if (files.length > 0) {
      return files.map((file) => {
        const parsed = DossierSchema.parse(
          JSON.parse(readFileSync(join(dossierDir, file), "utf8")),
        );
        return toDossierTarget(parsed, coreBySlug);
      });
    }
  }
  const seed = await buildSeedContent(null, localCorpus.excerpts, { applySynthesis: false });
  return seed.dossiers.map((d) => toDossierTarget(d, coreBySlug));
}

function collectTargetEvidenceEntries(
  baseTexts: string[],
  ocrSlices: readonly ArchiveOcrSliceResult[],
  poolSlices: readonly PrimaryPoolSlice[],
  packet: Awaited<ReturnType<typeof buildMultiArticleEvidencePacket>>,
): {
  allowedSourceIds: Set<string>;
  allowedUrls: Set<string>;
  evidenceTexts: string[];
} {
  const allowedSourceIds = new Set<string>(packet.citationIds);
  const allowedUrls = new Set<string>();
  const evidenceTexts = [...baseTexts, formatEvidencePacketPrompt(packet)];
  for (const s of ocrSlices) {
    allowedSourceIds.add(s.citationId);
    allowedUrls.add(s.url);
    evidenceTexts.push(s.text, String(s.year), formatYear(s.historicalYear));
  }
  for (const p of poolSlices) {
    allowedSourceIds.add(p.citationId);
    allowedUrls.add(p.url);
    evidenceTexts.push(p.title, p.author, p.yearLabel, formatYear(p.historicalYear), p.text);
  }
  for (const d of packet.blockD) {
    if (d.citationId) allowedSourceIds.add(d.citationId);
    allowedUrls.add(d.url);
    evidenceTexts.push(d.text);
  }
  return { allowedSourceIds, allowedUrls, evidenceTexts };
}

function extractDossierVoiceSlices(target: DossierBriefingTarget): PrimaryPoolSlice[] {
  const out: PrimaryPoolSlice[] = [];
  const sourceUrlById = new Map(
    target.dossier.sources.flatMap((s) => (s.url ? [[s.id, s.url] as const] : [])),
  );
  for (const v of target.dossier.voices) {
    const url =
      sourceUrlById.get(v.citationId) ??
      (v.archive === "paper-lanterns"
        ? "https://paperlanterns.ink/"
        : v.archive === "akshara"
          ? "https://akshara.ink/"
          : "https://en.wikisource.org/");
    out.push({
      pool: v.archive,
      citationId: v.citationId,
      url,
      title: v.title,
      author: v.author,
      yearLabel: v.dateline || formatYear(v.year),
      historicalYear: v.year,
      text: v.excerpt,
      directHit: true,
    });
  }
  if (out.length === 0 && target.coreSpec?.voice) {
    const cv = target.coreSpec.voice;
    const wsUrl = cv.wikisourceTitle
      ? `https://en.wikisource.org/wiki/${encodeURIComponent(cv.wikisourceTitle.replace(/ /g, "_"))}`
      : "https://en.wikisource.org/";
    out.push({
      pool: cv.archive,
      citationId: cv.citationId ?? `ws-${target.dossier.slug}`,
      url: wsUrl,
      title: cv.title,
      author: cv.author,
      yearLabel: cv.dateline || formatYear(cv.year),
      historicalYear: cv.year,
      text: cv.fallbackExcerpt,
      directHit: true,
    });
  }
  return out;
}

function buildBriefingPrompt(
  headerLines: readonly string[],
  ocrSlices: readonly ArchiveOcrSliceResult[],
  poolSlices: readonly PrimaryPoolSlice[],
  packet: Awaited<ReturnType<typeof buildMultiArticleEvidencePacket>>,
  allowedUrls: ReadonlySet<string>,
  allowedSourceIds: ReadonlySet<string>,
): string {
  return [
    ...headerLines,
    ...(ocrSlices.length > 0
      ? ["CURATED ARCHIVE.ORG OCR CHAPTER SLICES:", ...formatOcrSlicesLines(ocrSlices)]
      : []),
    ...(poolSlices.length > 0
      ? [
          "PINNED PRIMARY ARCHIVES (WIKISOURCE / PAPER LANTERNS / AKSHARA):",
          ...formatPrimaryPoolSlicesLines(poolSlices),
        ]
      : []),
    "",
    formatEvidencePacketPrompt(packet),
    `ALLOWED SOURCE URLS: ${[...allowedUrls].join(", ")}`,
    `ALLOWED CITATION IDS: ${[...allowedSourceIds].join(", ")}`,
  ].join("\n");
}

async function prepareDossierBriefingItem(
  vault: Vault,
  target: DossierBriefingTarget,
  pools: PrimaryPoolsIndex,
): Promise<PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined> {
  const d = target.dossier;
  const ocrSlices = await resolveArchiveOcrSlicesForSlug(vault, d.slug, d.region, d.yearSpan, {
    maxBooks: 2,
    chaptersPerBook: 3,
    maxChars: 1400,
  });
  const matchedCatalog = CURATED_ARCHIVE_OCR_CATALOG.filter((e) =>
    e.dossierSlugs?.includes(d.slug),
  );
  const iaIds = [
    ...new Set([...ocrSlices.map((s) => s.iaId), ...matchedCatalog.map((e) => e.iaId)]),
  ];
  const explicitWsTitles = target.coreSpec?.voice?.wikisourceTitle
    ? [target.coreSpec.voice.wikisourceTitle]
    : [];
  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: target.primaryQid,
    primaryWpTitle: target.wpTitle,
    ...(explicitWsTitles[0]
      ? { wikisourceTitles: [{ lang: "en", title: explicitWsTitles[0] }] }
      : {}),
    ...(iaIds.length > 0 ? { iaIds } : {}),
    maxArticleChars: 1800,
    minWords: 30,
    minSources: 1,
  });

  const query: PoolMatchQuery = {
    slug: d.slug,
    name: d.title,
    region: d.region,
    span: d.yearSpan,
    coords: d.coords,
    qids: target.qids,
    tokens: extractMatchTokens(`${d.title} ${d.entities.map((e) => e.name).join(" ")}`),
    explicitWsTitles,
  };
  const poolSlices = [
    ...extractDossierVoiceSlices(target),
    ...(await pickMatchingWikisource(vault, pools, query)),
    ...pickMatchingLetters(pools, query),
    ...pickMatchingAkshara(pools, query),
  ];
  const { allowedSourceIds, allowedUrls, evidenceTexts } = collectTargetEvidenceEntries(
    [d.title, d.historianIntro.headline, ...d.historianIntro.paragraphs],
    ocrSlices,
    poolSlices,
    packet,
  );
  if (allowedUrls.size === 0 || allowedSourceIds.size === 0) return undefined;

  const userPrompt = buildBriefingPrompt(
    [
      `DOSSIER TARGET: ${d.title} (${d.eraLabel} · ${REGION_LABELS[d.region]})`,
      `Slug: ${d.slug} · Focal Year: ${formatYear(d.focalYear)}`,
    ],
    ocrSlices,
    poolSlices,
    packet,
    allowedUrls,
    allowedSourceIds,
  );
  const attestedYears = extractAttestedYears(evidenceTexts);
  attestedYears.add(d.focalYear);
  attestedYears.add(d.yearSpan[0]);
  attestedYears.add(d.yearSpan[1]);

  return {
    slug: d.slug,
    targetKind: "dossier",
    passId: SOURCE_BRIEFING_PASS_ID,
    domain: "mind",
    promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
    region: d.region,
    score:
      (ocrSlices.length > 0 ? 50 : 0) +
      poolSlices.filter((p) => p.directHit).length * 25 +
      poolSlices.length * 10 +
      packet.blockD.length * 10,
    evidenceTier: ocrSlices.length > 0 || poolSlices.length > 0 ? "rich" : "medium",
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
  coords?: Coords | undefined;
  qid?: Qid | undefined;
  wikipediaTitle?: string | undefined;
}

function collectPolityTargets(
  rootDir: string,
  dossiers: readonly DossierBriefingTarget[],
): PolityTargetSeed[] {
  const clioZip = join(rootDir, "data/raw/cliopatria-v0.2.0.zip");
  if (existsSync(clioZip)) {
    const strat = loadCliopatriaStratigraphy(clioZip);
    return assignPolitySlugs(strat.polities).map((p) => ({
      slug: p.slug,
      name: p.name,
      region: p.region,
      from: p.from,
      to: p.to,
      coords: p.coords,
      qid: p.qid,
      wikipediaTitle: p.wikipediaTitle,
    }));
  }
  const bySlug = new Map<string, PolityTargetSeed>();
  for (const target of dossiers) {
    if (!target.hostPolitySlug || bySlug.has(target.hostPolitySlug)) continue;
    bySlug.set(target.hostPolitySlug, {
      slug: target.hostPolitySlug,
      name: target.hostPolitySlug.replace(/-/g, " "),
      region: target.dossier.region,
      from: target.dossier.yearSpan[0],
      to: target.dossier.yearSpan[1],
      coords: target.dossier.coords,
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
  pools: PrimaryPoolsIndex,
): Promise<PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined> {
  const span: readonly [Year, Year] = [polity.from, polity.to];
  const ocrSlices = await resolveArchiveOcrSlicesForSlug(vault, polity.slug, polity.region, span, {
    maxBooks: 2,
    chaptersPerBook: 3,
    maxChars: 1400,
  });
  const qids = new Set<Qid>(polity.qid ? [polity.qid] : []);
  const query: PoolMatchQuery = {
    slug: polity.slug,
    name: polity.name,
    region: polity.region,
    span,
    coords: polity.coords,
    qids,
    tokens: extractMatchTokens(`${polity.name} ${polity.slug}`),
  };
  const poolSlices = [
    ...(await pickMatchingWikisource(vault, pools, query)),
    ...pickMatchingLetters(pools, query),
    ...pickMatchingAkshara(pools, query),
  ];
  if (ocrSlices.length === 0 && poolSlices.length === 0) return undefined;

  const packet = await buildMultiArticleEvidencePacket(vault, {
    primaryQid: polity.qid,
    primaryWpTitle: polity.wikipediaTitle,
    iaIds: [...new Set(ocrSlices.map((s) => s.iaId))],
    maxArticleChars: 1600,
    minWords: 20,
    minSources: 1,
  });
  const { allowedSourceIds, allowedUrls, evidenceTexts } = collectTargetEvidenceEntries(
    [polity.name],
    ocrSlices,
    poolSlices,
    packet,
  );
  if (allowedUrls.size === 0 || allowedSourceIds.size === 0) return undefined;

  const userPrompt = buildBriefingPrompt(
    [
      `POLITY TARGET: ${polity.name} (${formatYear(polity.from)}–${formatYear(polity.to)} · ${REGION_LABELS[polity.region]})`,
      `Slug: ${polity.slug}`,
    ],
    ocrSlices,
    poolSlices,
    packet,
    allowedUrls,
    allowedSourceIds,
  );
  const attestedYears = extractAttestedYears(evidenceTexts);
  attestedYears.add(polity.from);
  attestedYears.add(polity.to);

  const directOcr = CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.politySlugs?.includes(polity.slug));
  return {
    slug: polity.slug,
    targetKind: "polity",
    passId: SOURCE_BRIEFING_PASS_ID,
    domain: "mind",
    promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
    region: polity.region,
    score: (directOcr ? 60 : 15) + ocrSlices.length * 10 + poolSlices.length * 12,
    evidenceTier: ocrSlices.length > 0 || poolSlices.some((p) => p.directHit) ? "rich" : "medium",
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
  matchedDossiers: readonly Dossier[],
): string[] {
  if (matchedWorks.length > 0) {
    return matchedWorks.map(
      (w) =>
        `- [${w.id}] (${w.region}, ${w.medium}, ${formatYear(w.year)}) "${w.title}" by ${w.creator} [cit:${w.citationId}]: ${trimCleanSentences(w.excerpt ?? w.stanzas?.join(" / ") ?? w.description ?? "", 260)}`,
    );
  }
  return matchedDossiers.map(
    (d) =>
      `- [wp-${d.slug}] (${d.region}, dossier, ${formatYear(d.focalYear)}) "${d.title}" [cit:wp-${d.slug}]: ${d.historianIntro.headline}`,
  );
}

function resolveZeitgeistWindows(year: Year): { window: number; dossierMargin: number } {
  if (year <= -2400) return { window: 500, dossierMargin: 500 };
  if (year <= -1000) return { window: 120, dossierMargin: 120 };
  if (year >= 1800) return { window: 6, dossierMargin: 35 };
  if (year >= 1500) return { window: 15, dossierMargin: 35 };
  return { window: 40, dossierMargin: 35 };
}

async function collectZeitgeistEvidence(
  vault: Vault,
  year: Year,
  matchedWorks: readonly CultureWork[],
  matchedDossiers: readonly Dossier[],
) {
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
    if (matchedWorks.length > 0) allowedWorkIds.add(wpCit);
    evidenceTexts.push(
      d.title,
      d.historianIntro.headline,
      ...d.historianIntro.paragraphs,
      formatYear(d.focalYear),
    );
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
  return { ocrLines, allowedSourceIds, allowedWorkIds, evidenceTexts };
}

async function prepareZeitgeistItem(
  vault: Vault,
  year: Year,
  allWorks: readonly CultureWork[],
  allDossiers: readonly Dossier[],
): Promise<PreparedWorkItem<typeof YearZeitgeistPayloadSchema> | undefined> {
  const slug = toZeitgeistSlug(year);
  const { window, dossierMargin } = resolveZeitgeistWindows(year);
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
    allDossiers.filter(
      (d) => year >= d.yearSpan[0] - dossierMargin && year <= d.yearSpan[1] + dossierMargin,
    ),
    { balanced: true, limit: 6 },
    {
      getSlug: (d) => d.slug,
      score: (d) => 100 - Math.abs(d.focalYear - year),
      getBucket: (d) => d.region,
      label: "zeitgeist-dossier",
    },
  );
  if (matchedWorks.length === 0 && matchedDossiers.length === 0) return undefined;

  const { ocrLines, allowedSourceIds, allowedWorkIds, evidenceTexts } =
    await collectZeitgeistEvidence(vault, year, matchedWorks, matchedDossiers);
  const workLines = formatZeitgeistWorkLines(matchedWorks, matchedDossiers);
  const dossierLines = matchedDossiers.map(
    (d) =>
      `- [wp-${d.slug}] (${d.region}, ${formatYear(d.focalYear)}) ${d.title}: ${d.historianIntro.headline}`,
  );
  const userPrompt = [
    `YEAR ZEITGEIST TARGET: ${formatYear(year)} (window ±${window}y)`,
    "CULTURAL WORKS IN WINDOW:",
    ...workLines,
    ...(dossierLines.length > 0 ? ["", "CONTEMPORARY HISTORICAL DOSSIERS:", ...dossierLines] : []),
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
  const maxUsd = opts.maxUsd ?? DEFAULT_BRIEFING_MAX_USD;
  const normOpts: BatchPassOptions = {
    ...opts,
    modelSpec: normalizeModelSpec(opts.modelSpec),
    modelPool: normalizeModelPool(opts.modelPool),
    fallbackModelSpec: normalizeModelSpec(opts.fallbackModelSpec),
    maxUsd,
  };
  const selector = createModelSelector(normOpts, DEFAULT_ANTHROPIC_BATCH_MODEL);

  if (
    opts.batch &&
    (selector.primaryModels[0]?.startsWith("anthropic/") ||
      selector.primaryModels[0]?.startsWith("gemini/") ||
      selector.primaryModels[0]?.startsWith("moonshot/"))
  ) {
    const { modelSpec } = resolveBatchModelSpec(selector.primaryModels[0], maxUsd);
    await runTwoStageBatch({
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
  opts: BatchPassOptions,
): Promise<{ prepared: PreparedWorkItem<TSchema>[]; skipped: number }> {
  const prepared: PreparedWorkItem<TSchema>[] = [];
  let skipped = 0;
  const replaceBanned = Boolean((opts as { replaceBanned?: boolean }).replaceBanned);
  for (const item of candidates) {
    if (!item) continue;
    if (!opts.force) {
      const existing = await vault.getEnrichmentPass(item.targetKind, item.slug, item.passId);
      if (
        existing?.promptVersion === item.promptVersion &&
        !(replaceBanned && isBannedModel(existing.model))
      ) {
        skipped += 1;
        continue;
      }
    }
    prepared.push(item);
  }
  return { prepared, skipped };
}

function scoreDossierForBriefing(target: DossierBriefingTarget, pools: PrimaryPoolsIndex): number {
  const d = target.dossier;
  const hasOcr = CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.dossierSlugs?.includes(d.slug));
  const hasVoice = d.voices.length > 0;
  const hasPl = (pools.lettersByDossier.get(d.slug)?.length ?? 0) > 0;
  const hasAk = (pools.aksharaByDossier.get(d.slug)?.length ?? 0) > 0;
  const flagship = FLAGSHIP_SLUG_SET.has(d.slug) ? 10 : 0;
  return (hasOcr ? 60 : 0) + (hasVoice ? 25 : 0) + (hasPl ? 20 : 0) + (hasAk ? 20 : 0) + flagship;
}

function scorePolityForBriefing(
  polity: PolityTargetSeed,
  dossiers: readonly DossierBriefingTarget[],
  pools: PrimaryPoolsIndex,
): number {
  const hasOcr = CURATED_ARCHIVE_OCR_CATALOG.some((e) => e.politySlugs?.includes(polity.slug));
  const hasLinkedDossier = dossiers.some((t) => t.hostPolitySlug === polity.slug);
  const span: readonly [Year, Year] = [polity.from, polity.to];
  const hasPl = (pools.lettersByRegion.get(polity.region) ?? []).some(
    (l) => l.year !== undefined && inSpanMargin(l.year, span, 60),
  );
  const hasAk = (pools.aksharaByRegion.get(polity.region) ?? []).some((b) =>
    inSpanMargin(b.focalYear, span, 80),
  );
  return (hasOcr ? 80 : 10) + (hasLinkedDossier ? 25 : 0) + (hasPl ? 15 : 0) + (hasAk ? 15 : 0);
}

async function collectBriefingCandidates(
  vault: Vault,
  rootDir: string,
  scopes: readonly SourceBriefingScope[],
  opts: PrimarySourceSynthesisOptions,
): Promise<Array<PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined>> {
  const localCorpus = loadLocalArchivesCorpus();
  const pools = await buildPrimaryPoolsIndex(vault, rootDir, localCorpus);
  const allDossierTargets =
    scopes.includes("dossier") || scopes.includes("polity")
      ? await loadAllDossierTargets(rootDir, localCorpus)
      : [];
  const candidates: Array<PreparedWorkItem<typeof PrimarySourceBriefingPayloadSchema> | undefined> =
    [];

  if (scopes.includes("dossier")) {
    const dossierBatch = selectBalancedBatch(
      allDossierTargets,
      { slugs: opts.slugs, limit: opts.limit ?? 220, balanced: true },
      {
        getSlug: (t) => t.dossier.slug,
        score: (t) => scoreDossierForBriefing(t, pools),
        getBucket: (t) => t.dossier.region,
        label: "dossier",
      },
    );
    for (const target of dossierBatch) {
      candidates.push(await prepareDossierBriefingItem(vault, target, pools));
    }
  }
  if (scopes.includes("polity")) {
    const polities = collectPolityTargets(rootDir, allDossierTargets);
    const polityBatch = selectBalancedBatch(
      polities,
      { slugs: opts.slugs, limit: opts.limit ?? 240, balanced: true },
      {
        getSlug: (p) => p.slug,
        score: (p) => scorePolityForBriefing(p, allDossierTargets, pools),
        getBucket: (p) => p.region,
        label: "polity",
      },
    );
    for (const p of polityBatch) {
      candidates.push(await preparePolityBriefingItem(vault, p, pools));
    }
  }
  if (scopes.includes("culture")) {
    const { works } = await loadVaultCultureWorks(vault, localCorpus);
    const cultureBatch = selectBalancedBatch(
      works,
      { slugs: opts.slugs, limit: opts.limit ?? 60, balanced: true },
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
  return candidates;
}

/**
 * Synthesize `source.briefing` ("From the Source") enrichment passes across dossiers (220),
 * polities (240), and landmark Culture works (60) drawing from all 4 pinned primary pools.
 */
export async function runSynthesizePrimarySourceBriefings(
  opts: PrimarySourceSynthesisOptions = {},
): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  const scopes = parseScopes(opts.scope);
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const candidates = await collectBriefingCandidates(vault, rootDir, scopes, opts);
    const { prepared, skipped } = await filterPendingItems(vault, candidates, opts);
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
 * Synthesize `culture.zeitgeist` Year Zeitgeist passes across 60 pivotal world-historical years
 * (`-3000` to `2020`) grounded in pinned Culture works, Paper Lanterns, Akshara, OCR slices, and dossiers.
 */
export async function runSynthesizeYearZeitgeists(opts: BatchPassOptions = {}): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const localCorpus = loadLocalArchivesCorpus();
    const { works } = await loadVaultCultureWorks(vault, localCorpus);
    const allDossiers = (await loadAllDossierTargets(rootDir, localCorpus)).map((t) => t.dossier);
    const years = opts.slugs?.length
      ? ZEITGEIST_TARGET_YEARS.filter((y) => opts.slugs?.includes(toZeitgeistSlug(y)))
      : ZEITGEIST_TARGET_YEARS.slice(0, opts.limit ?? ZEITGEIST_TARGET_YEARS.length);
    const candidates: Array<PreparedWorkItem<typeof YearZeitgeistPayloadSchema> | undefined> = [];
    for (const year of years) {
      candidates.push(await prepareZeitgeistItem(vault, year, works, allDossiers));
    }
    const { prepared, skipped } = await filterPendingItems(vault, candidates, opts);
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
