import {
  ArchiveContextPayloadSchema,
  type ArchivesIndex,
  archiveNoteShard,
  BeliefCorePayloadSchema,
  ConflictCorePayloadSchema,
  cityToPlaceSlug,
  DiscoveryCorePayloadSchema,
  type DotNote,
  type DotNotesShard,
  DotNotesShardSchema,
  type EnrichmentPassRecord,
  EntityCorePayloadSchema,
  type EntityRecord,
  type EntitySummary,
  formatYear,
  type HistoricalBeliefSite,
  HistoricalBeliefSiteSchema,
  type HistoricalCity,
  type HistoricalConflict,
  HistoricalConflictSchema,
  type HistoricalDiscovery,
  HistoricalDiscoverySchema,
  type HistoricalVoice,
  HistoricalVoiceSchema,
  LanguageCorePayloadSchema,
  type LanguagePoint,
  languageNoteShard,
  PlaceCorePayloadSchema,
  placeNoteShard,
  toPassSlug,
  VoiceCorePayloadSchema,
  type WikiLink,
} from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { BELIEF_PASS_ID } from "./belief-synthesis.ts";
import type { CatalogDotBaseEntry } from "./catalog-dot-synthesis.ts";
import { BELIEF_CATALOG, type BeliefCatalogEntry } from "./catalogs/layers/belief-catalog.ts";
import { CONFLICT_CATALOG, type ConflictCatalogEntry } from "./catalogs/layers/conflict-catalog.ts";
import { DISCOVERY_CATALOG } from "./catalogs/layers/discovery-catalog.ts";
import { VOICE_CATALOG, type VoiceCatalogEntry } from "./catalogs/layers/voice-catalog.ts";
import { CONFLICT_PASS_ID } from "./conflict-synthesis.ts";
import { DISCOVERY_PASS_ID } from "./discovery-synthesis.ts";
import { resolveCleanWikiArticle, resolveLanguageWikiArticle } from "./llm-batch.ts";
import { scrubMetaLeakProse } from "./polity-briefs.ts";
import { extractEnWikiTitleFromUrl, extractWikiRabbitHoles } from "./rabbit-holes.ts";
import { resolveCityWikiTitle } from "./seed-data-tables.ts";
import { VOICE_PASS_ID } from "./voice-synthesis.ts";

function addShardEntry(
  shards: Map<string, Record<string, DotNote>>,
  shardName: string,
  key: string,
  note: DotNote,
): void {
  const bucket = shards.get(shardName) ?? {};
  bucket[key] = note;
  shards.set(shardName, bucket);
}

async function resolveWikiExtras(
  vault: Vault | null,
  wikiTitle: string | undefined,
  excludeName: string,
): Promise<{ wikipediaUrl?: string; wikiLinks?: WikiLink[] }> {
  if (!vault || !wikiTitle) return {};
  const article = await resolveCleanWikiArticle(vault, wikiTitle);
  if (!article) return {};
  const wikiLinks = extractWikiRabbitHoles(article, {
    excludeTitles: [wikiTitle, excludeName],
    excludeLabels: [excludeName],
    maxLinks: 4,
    vault,
  });
  return {
    wikipediaUrl: article.url,
    ...(wikiLinks.length > 0 ? { wikiLinks } : {}),
  };
}

async function buildDotNoteForTitle(
  vault: Vault,
  pass: EnrichmentPassRecord,
  blurb: string,
  wikiTitle: string | undefined,
  excludeName: string,
  extras?: { detail?: string; overview?: string[] },
): Promise<DotNote> {
  const wiki = await resolveWikiExtras(vault, wikiTitle, excludeName);
  return {
    blurb,
    ...(extras?.detail ? { detail: extras.detail } : {}),
    ...(extras?.overview ? { overview: extras.overview } : {}),
    ...wiki,
    modelMeta: {
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    },
  };
}

async function compilePlaceShards(
  vault: Vault,
  cities: readonly HistoricalCity[],
  shards: Map<string, Record<string, DotNote>>,
): Promise<void> {
  for (const city of cities) {
    const slug = cityToPlaceSlug(city.name, city.country);
    const pass = await vault.getEnrichmentPass("place", slug, "place.core");
    if (!pass) continue;
    const parsed = PlaceCorePayloadSchema.safeParse(pass.payload);
    if (!parsed.success) continue;
    const note = await buildDotNoteForTitle(
      vault,
      pass,
      scrubMetaLeakProse(parsed.data.blurb),
      resolveCityWikiTitle(city.name, city.country),
      city.name,
      {
        overview: parsed.data.overview.map(scrubMetaLeakProse),
        ...(parsed.data.signatureDetail
          ? { detail: scrubMetaLeakProse(parsed.data.signatureDetail) }
          : {}),
      },
    );
    addShardEntry(shards, placeNoteShard(slug), slug, note);
  }
}

async function compileLanguageShards(
  vault: Vault,
  languages: readonly LanguagePoint[],
  shards: Map<string, Record<string, DotNote>>,
): Promise<void> {
  for (const lang of languages) {
    const slug = toPassSlug(lang.id);
    const pass = await vault.getEnrichmentPass("language", slug, "language.core");
    if (!pass) continue;
    const parsed = LanguageCorePayloadSchema.safeParse(pass.payload);
    if (!parsed.success) continue;
    const wp = await resolveLanguageWikiArticle(vault, lang);
    const note = await buildDotNoteForTitle(vault, pass, parsed.data.blurb, wp?.title, lang.name, {
      ...(parsed.data.detail ? { detail: parsed.data.detail } : {}),
    });
    addShardEntry(shards, languageNoteShard(lang.id), lang.id, note);
  }
}

async function compileArtifactShards(
  vault: Vault,
  artifacts: ArchivesIndex["museumArtifacts"],
  entityBySlug: ReadonlyMap<string, EntityRecord>,
  shards: Map<string, Record<string, DotNote>>,
): Promise<void> {
  for (const artifact of artifacts) {
    const pass = await vault.getEnrichmentPass("archive", toPassSlug(artifact.id), "artifact.core");
    if (!pass) continue;
    const parsed = ArchiveContextPayloadSchema.safeParse(pass.payload);
    if (!parsed.success) continue;
    const linkedTitle = artifact.entitySlug
      ? extractEnWikiTitleFromUrl(entityBySlug.get(artifact.entitySlug)?.wikipediaUrl)
      : undefined;
    const note = await buildDotNoteForTitle(
      vault,
      pass,
      parsed.data.blurb,
      linkedTitle ?? artifact.creatorOrCulture,
      artifact.title,
      { ...(parsed.data.detail ? { detail: parsed.data.detail } : {}) },
    );
    const key = `artifact:${artifact.id}`;
    addShardEntry(shards, archiveNoteShard(key), key, note);
  }
}

async function compilePostmarkShards(
  vault: Vault,
  postmarks: ArchivesIndex["postmarkDispatches"],
  shards: Map<string, Record<string, DotNote>>,
): Promise<void> {
  for (const postmark of postmarks) {
    const pass = await vault.getEnrichmentPass("archive", toPassSlug(postmark.id), "postmark.core");
    if (!pass) continue;
    const parsed = ArchiveContextPayloadSchema.safeParse(pass.payload);
    if (!parsed.success) continue;
    const note = await buildDotNoteForTitle(
      vault,
      pass,
      parsed.data.blurb,
      postmark.sender,
      postmark.sender,
      { ...(parsed.data.detail ? { detail: parsed.data.detail } : {}) },
    );
    const key = `postmark:${postmark.id}`;
    addShardEntry(shards, archiveNoteShard(key), key, note);
  }
}

/**
 * Compile lazy-loaded `/api/v1/notes/<shard>.json` maps for all enriched map dots
 * (`place.core`, `language.core`, `artifact.core`, `postmark.core`) without bloating initial map JSONs.
 */
export async function compileDotNotesShards(input: {
  vault: Vault | null;
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archivesIndex: ArchivesIndex;
  entities: readonly EntityRecord[];
}): Promise<Map<string, DotNotesShard>> {
  const out = new Map<string, DotNotesShard>();
  if (!input.vault) return out;

  const shards = new Map<string, Record<string, DotNote>>();
  const entityBySlug = new Map(input.entities.map((e) => [e.slug, e]));
  await compilePlaceShards(input.vault, input.cities, shards);
  await compileLanguageShards(input.vault, input.languages, shards);
  await compileArtifactShards(
    input.vault,
    input.archivesIndex.museumArtifacts,
    entityBySlug,
    shards,
  );
  await compilePostmarkShards(input.vault, input.archivesIndex.postmarkDispatches, shards);

  for (const [name, entries] of shards) {
    if (Object.keys(entries).length === 0) continue;
    out.set(name, DotNotesShardSchema.parse(entries));
  }
  return out;
}

/**
 * Overlay synthesized `entity.core` portraits (`shortBlurb`, `paragraphs`, `weirdFact`, `modelMeta`)
 * onto compiled EntityRecord and EntitySummary objects while keeping existing sources & links intact.
 */
export async function hydrateEntitiesWithCorePass(
  entities: EntityRecord[],
  summaries: EntitySummary[],
  vault: Vault | null,
): Promise<number> {
  if (!vault) return 0;
  const bySlug = new Map(summaries.map((s) => [s.slug, s]));
  let count = 0;
  for (const entity of entities) {
    const pass = await vault.getEnrichmentPass("entity", entity.slug, "entity.core");
    if (!pass) continue;
    const parsed = EntityCorePayloadSchema.safeParse(pass.payload);
    if (!parsed.success) continue;
    entity.shortBlurb = parsed.data.shortBlurb;
    entity.paragraphs = parsed.data.paragraphs;
    if (parsed.data.weirdFact) entity.weirdFact = parsed.data.weirdFact;
    entity.modelMeta = {
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    };
    const summary = bySlug.get(entity.slug);
    if (summary) summary.shortBlurb = parsed.data.shortBlurb;
    count += 1;
  }
  return count;
}

function passModelMeta(pass: EnrichmentPassRecord | null | undefined) {
  if (!pass) return {};
  return {
    modelMeta: {
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    },
  };
}

async function compileCatalogDotBase(
  idPrefix: string,
  entry: CatalogDotBaseEntry & { yearSpan: [number, number] },
  pass: EnrichmentPassRecord | null | undefined,
  payload: { blurb: string; detail?: string | undefined } | null,
  fallbackBlurb: string,
  vault: Vault | null,
) {
  const wiki = await resolveWikiExtras(vault, entry.wikiTitle, entry.name);
  return {
    id: `${idPrefix}:${entry.slug}`,
    slug: entry.slug,
    name: entry.name,
    kind: entry.kind,
    year: entry.year,
    yearSpan: entry.yearSpan,
    coords: entry.coords,
    region: entry.region,
    blurb: payload?.blurb ?? fallbackBlurb,
    ...(payload?.detail ? { detail: payload.detail } : {}),
    ...wiki,
    ...(payload ? passModelMeta(pass) : {}),
  };
}

async function compileSingleConflict(
  entry: ConflictCatalogEntry,
  vault: Vault | null,
): Promise<HistoricalConflict> {
  const pass = vault
    ? await vault.getEnrichmentPass("conflict", entry.slug, CONFLICT_PASS_ID)
    : null;
  const parsed = pass ? ConflictCorePayloadSchema.safeParse(pass.payload) : null;
  const payload = parsed?.success ? parsed.data : null;
  const base = await compileCatalogDotBase(
    "conflict",
    entry,
    pass,
    payload,
    `${entry.name} (${formatYear(entry.year)}): ${entry.fallbackBelligerents} — ${entry.fallbackOutcome}.`,
    vault,
  );
  return HistoricalConflictSchema.parse({
    ...base,
    belligerents: payload?.belligerents ?? entry.fallbackBelligerents,
    outcome: payload?.outcome ?? entry.fallbackOutcome,
  });
}

/** Compile `CONFLICT_CATALOG` overlaid with `conflict.core` enrichments & Wikipedia rabbit holes. */
export async function compileConflictsList(vault: Vault | null): Promise<HistoricalConflict[]> {
  return Promise.all(CONFLICT_CATALOG.map((entry) => compileSingleConflict(entry, vault)));
}

async function compileSingleBelief(
  entry: BeliefCatalogEntry,
  vault: Vault | null,
): Promise<HistoricalBeliefSite> {
  const pass = vault ? await vault.getEnrichmentPass("belief", entry.slug, BELIEF_PASS_ID) : null;
  const parsed = pass ? BeliefCorePayloadSchema.safeParse(pass.payload) : null;
  const payload = parsed?.success ? parsed.data : null;
  const base = await compileCatalogDotBase(
    "belief",
    entry,
    pass,
    payload,
    `${entry.name} (${formatYear(entry.year)}): ${entry.fallbackTradition} — ${entry.fallbackLegacy}.`,
    vault,
  );
  return HistoricalBeliefSiteSchema.parse({
    ...base,
    tradition: payload?.tradition ?? entry.fallbackTradition,
    legacy: payload?.legacy ?? entry.fallbackLegacy,
  });
}

/** Compile `BELIEF_CATALOG` overlaid with `belief.core` enrichments & Wikipedia rabbit holes. */
export async function compileBeliefsList(vault: Vault | null): Promise<HistoricalBeliefSite[]> {
  return Promise.all(BELIEF_CATALOG.map((entry) => compileSingleBelief(entry, vault)));
}

async function compileSingleVoice(
  entry: VoiceCatalogEntry,
  vault: Vault | null,
): Promise<HistoricalVoice> {
  const pass = vault ? await vault.getEnrichmentPass("voice", entry.slug, VOICE_PASS_ID) : null;
  const parsed = pass ? VoiceCorePayloadSchema.safeParse(pass.payload) : null;
  const payload = parsed?.success ? parsed.data : null;
  const base = await compileCatalogDotBase(
    "voice",
    entry,
    pass,
    payload,
    `${entry.name} (${formatYear(entry.year)}): ${entry.fallbackAuthor} — ${entry.fallbackWork}.`,
    vault,
  );
  return HistoricalVoiceSchema.parse({
    ...base,
    author: payload?.author ?? entry.fallbackAuthor,
    work: payload?.work ?? entry.fallbackWork,
  });
}

/** Compile `VOICE_CATALOG` overlaid with `voice.core` enrichments & Wikipedia rabbit holes. */
export async function compileVoicesList(vault: Vault | null): Promise<HistoricalVoice[]> {
  return Promise.all(VOICE_CATALOG.map((entry) => compileSingleVoice(entry, vault)));
}

/** Compile `DISCOVERY_CATALOG` overlaid with `discovery.core` enrichments & Wikipedia rabbit holes. */
export async function compileDiscoveriesList(vault: Vault | null): Promise<HistoricalDiscovery[]> {
  return Promise.all(
    DISCOVERY_CATALOG.map(async (entry) => {
      const pass = vault
        ? await vault.getEnrichmentPass("discovery", entry.slug, DISCOVERY_PASS_ID)
        : null;
      const parsed = pass ? DiscoveryCorePayloadSchema.safeParse(pass.payload) : null;
      const payload = parsed?.success ? parsed.data : null;
      const fallback = `${entry.name} (${formatYear(entry.year)}): ${entry.fallbackCreator} — ${entry.fallbackBreakthrough}.`;
      const base = await compileCatalogDotBase("discovery", entry, pass, payload, fallback, vault);
      return HistoricalDiscoverySchema.parse({
        ...base,
        creator: payload?.creator ?? entry.fallbackCreator,
        breakthrough: payload?.breakthrough ?? entry.fallbackBreakthrough,
      });
    }),
  );
}
