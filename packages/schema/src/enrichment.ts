import { z } from "zod";
import { PrimarySourceNoteSchema, YearZeitgeistSchema } from "./culture.ts";
import { CoordsSchema } from "./geo.ts";
import { WorldRegionSchema } from "./lenses.ts";
import { HttpUrlSchema, ModelAttributionSchema, WikiLinkSchema } from "./provenance.ts";
import { checkCitations, checkProse } from "./synthesis.ts";
import { type Year, YearSchema } from "./time.ts";

export const EnrichmentTargetKindSchema = z.enum([
  "polity",
  "place",
  "entity",
  "dossier",
  "archive",
  "language",
  "conflict",
  "belief",
  "voice",
  "discovery",
  "culture",
  "zeitgeist",
]);
export type EnrichmentTargetKind = z.infer<typeof EnrichmentTargetKindSchema>;

export const EnrichmentDomainSchema = z.enum([
  "core",
  "society",
  "exchange",
  "material",
  "mind",
  "links",
  "critique",
]);
export type EnrichmentDomain = z.infer<typeof EnrichmentDomainSchema>;

export const EvidenceTierSchema = z.enum(["skip", "sparse", "medium", "rich"]);
export type EvidenceTier = z.infer<typeof EvidenceTierSchema>;

export const PlaceCorePayloadSchema = z.object({
  blurb: z.string().min(40).max(280),
  overview: z.array(z.string().min(60).max(720)).min(1).max(2),
  signatureDetail: z.string().min(30).max(320).optional(),
});
export type PlaceCorePayload = z.infer<typeof PlaceCorePayloadSchema>;

export const ArchiveContextPayloadSchema = z.object({
  blurb: z.string().min(35).max(260),
  detail: z.string().min(25).max(280).optional(),
});

export const EntityCorePayloadSchema = z.object({
  shortBlurb: z.string().min(40).max(240),
  paragraphs: z.array(z.string().min(60).max(1050)).min(1).max(4),
  weirdFact: z.string().min(30).max(260).optional(),
});

export const LanguageCorePayloadSchema = z.object({
  blurb: z.string().min(35).max(280),
  detail: z.string().min(25).max(320).optional(),
});

const ConflictKindSchema = z.enum([
  "battle",
  "siege",
  "war",
  "rebellion",
  "plague",
  "disaster",
  "famine",
]);

const MapDotPayloadBase = {
  blurb: z.string().min(40).max(320),
  detail: z.string().min(25).max(300).optional(),
};

const MapDotRecordBase = {
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  year: YearSchema,
  yearSpan: z.tuple([YearSchema, YearSchema]),
  coords: CoordsSchema,
  region: WorldRegionSchema,
  blurb: z.string().min(1),
  detail: z.string().min(1).optional(),
  wikipediaUrl: HttpUrlSchema.optional(),
  wikiLinks: z.array(WikiLinkSchema).max(4).optional(),
  modelMeta: ModelAttributionSchema.optional(),
};

export const ConflictCorePayloadSchema = z.object({
  belligerents: z.string().min(6).max(160),
  outcome: z.string().min(12).max(180),
  ...MapDotPayloadBase,
});

export const HistoricalConflictSchema = z.object({
  ...MapDotRecordBase,
  kind: ConflictKindSchema,
  belligerents: z.string().min(1),
  outcome: z.string().min(1),
});
export type HistoricalConflict = z.infer<typeof HistoricalConflictSchema>;

export const HistoricalConflictsSchema = z.array(HistoricalConflictSchema);

/**
 * The years a shock was happening. A battle's `yearSpan` often covers the war around it (Chaldiran,
 * 1514, runs to the peace of 1555), so on a map of one year a battle counts only in its own.
 */
export function conflictYears(
  c: Pick<HistoricalConflict, "kind" | "year" | "yearSpan">,
): [Year, Year] {
  return c.kind === "battle" ? [c.year, c.year] : c.yearSpan;
}

const BeliefKindSchema = z.enum(["sacred", "script", "learning", "pilgrimage"]);

export const BeliefCorePayloadSchema = z.object({
  tradition: z.string().min(4).max(160),
  legacy: z.string().min(12).max(180),
  ...MapDotPayloadBase,
});

export const HistoricalBeliefSiteSchema = z.object({
  ...MapDotRecordBase,
  kind: BeliefKindSchema,
  tradition: z.string().min(1),
  legacy: z.string().min(1),
});
export type HistoricalBeliefSite = z.infer<typeof HistoricalBeliefSiteSchema>;

export const HistoricalBeliefSitesSchema = z.array(HistoricalBeliefSiteSchema);

const VoiceKindSchema = z.enum([
  "inscription",
  "chronicle",
  "travel",
  "letter",
  "poem",
  "treatise",
]);

export const VoiceCorePayloadSchema = z.object({
  author: z.string().min(3).max(120),
  work: z.string().min(4).max(160),
  ...MapDotPayloadBase,
});

export const HistoricalVoiceSchema = z.object({
  ...MapDotRecordBase,
  kind: VoiceKindSchema,
  author: z.string().min(1),
  work: z.string().min(1),
});
export type HistoricalVoice = z.infer<typeof HistoricalVoiceSchema>;

export const HistoricalVoicesSchema = z.array(HistoricalVoiceSchema);

const DiscoveryKindSchema = z.enum([
  "math",
  "science",
  "medicine",
  "art",
  "literature",
  "philosophy",
  "invention",
  "maverick",
]);

export const DiscoveryCorePayloadSchema = z.object({
  creator: z.string().min(4).max(160),
  breakthrough: z.string().min(12).max(180),
  ...MapDotPayloadBase,
});

export const HistoricalDiscoverySchema = z.object({
  ...MapDotRecordBase,
  kind: DiscoveryKindSchema,
  creator: z.string().min(1),
  breakthrough: z.string().min(1),
});
export type HistoricalDiscovery = z.infer<typeof HistoricalDiscoverySchema>;

export const HistoricalDiscoveriesSchema = z.array(HistoricalDiscoverySchema);

const DotNoteSchema = z.object({
  blurb: z.string().min(30).max(280),
  detail: z.string().min(20).max(320).optional(),
  overview: z.array(z.string().min(40).max(740)).max(2).optional(),
  wikipediaUrl: HttpUrlSchema.optional(),
  wikiLinks: z.array(WikiLinkSchema).max(4).optional(),
  modelMeta: ModelAttributionSchema.optional(),
});
export type DotNote = z.infer<typeof DotNoteSchema>;

export const DotNotesShardSchema = z.record(z.string().min(1), DotNoteSchema);
export type DotNotesShard = z.infer<typeof DotNotesShardSchema>;

/** Canonical lowercase ASCII slug for enrichment pass records and shard lookups. */
export function toPassSlug(raw: string, fallback = "item"): string {
  const ascii = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || fallback;
}

/** Canonical ASCII slug for a Chandler historical city and country pair. */
export function cityToPlaceSlug(name: string, country: string): string {
  return toPassSlug(`${name}-${country}`, "place");
}

function fnv1aBucketHex(input: string, buckets: number): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) % buckets).toString(16);
}

/** Deterministic 32-way shard name (`places-0`..`places-1f`) keeping every place note shard <= 140 KB. */
export function placeNoteShard(slug: string): string {
  return `places-${fnv1aBucketHex(slug, 32)}`;
}

/** Deterministic 16-way shard name (`languages-0`..`languages-f`) keeping every language note shard <= 140 KB. */
export function languageNoteShard(langId: string): string {
  return `languages-${fnv1aBucketHex(langId, 16)}`;
}

/** Deterministic 4-way shard name (`archives-0`..`archives-3`) for archive & dispatch dot notes. */
export function archiveNoteShard(noteKey: string): string {
  return `archives-${fnv1aBucketHex(noteKey, 4)}`;
}

export const PrimarySourceBriefingPayloadSchema = PrimarySourceNoteSchema.pick({
  workTitle: true,
  author: true,
  yearLabel: true,
  passage: true,
  insight: true,
  sourceUrl: true,
});
export type PrimarySourceBriefingPayload = z.infer<typeof PrimarySourceBriefingPayloadSchema>;

export const YearZeitgeistPayloadSchema = YearZeitgeistSchema.pick({
  headline: true,
  summary: true,
  crossContinentalThreads: true,
});
export type YearZeitgeistPayload = z.infer<typeof YearZeitgeistPayloadSchema>;

export const EnrichmentPassRecordSchema = z.object({
  schemaVersion: z.literal(1),
  targetKind: EnrichmentTargetKindSchema,
  slug: z.string().regex(/^[a-z0-9-]+$/),
  passId: z.string().regex(/^[a-z0-9.-]+$/),
  domain: EnrichmentDomainSchema,
  promptVersion: z.string().min(1),
  model: z.string().min(1),
  synthesizedAt: z.string().min(1),
  evidenceSha256: z.string().regex(/^[0-9a-f]{64}$/),
  evidenceTier: EvidenceTierSchema,
  citations: z.array(z.string().min(1)).min(1),
  payload: z.record(z.string(), z.unknown()),
});
export type EnrichmentPassRecord = z.infer<typeof EnrichmentPassRecordSchema>;

function collectStringLeaves(value: unknown, out: string[], depth = 0): void {
  if (depth > 8 || value === null || value === undefined) return;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > 0) out.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStringLeaves(item, out, depth + 1);
    return;
  }
  if (typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectStringLeaves(v, out, depth + 1);
    }
  }
}

/** Fail-closed citation and prose hygiene verification for any typed enrichment pass record. */
export function verifyEnrichmentPassRecord(
  record: EnrichmentPassRecord,
  allowedSourceIds: ReadonlySet<string>,
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const label = `${record.passId}:${record.slug}`;
  checkCitations(record.citations, allowedSourceIds, label, errors);
  const leaves: string[] = [];
  collectStringLeaves(record.payload, leaves);
  if (leaves.length > 0) {
    checkProse(leaves, label, errors, true);
  }
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
