import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import {
  ApiManifestSchema,
  type ArchivesIndex,
  ArchivesIndexSchema,
  type AtlasIndex,
  AtlasIndexSchema,
  BeaconsIndexSchema,
  cityToPlaceSlug,
  DOSSIER_FACETS,
  DossierSchema,
  EntityRecordSchema,
  EntitySummariesSchema,
  GlobalArcsSchema,
  HistoricalBeliefSitesSchema,
  type HistoricalCity,
  HistoricalCitySchema,
  type HistoricalConflict,
  HistoricalConflictsSchema,
  HistoricalDiscoveriesSchema,
  HistoricalVoicesSchema,
  LandOutlineSchema,
  type LanguagePoint,
  LanguagePointSchema,
  LENS_META,
  MAP_LENSES,
  MuseumArchivesShardSchema,
  OriginTrailsSchema,
  PlaceCorePayloadSchema,
  PolityBriefSchema,
  PolityTonesSchema,
  RuntimeCapabilitiesSchema,
  type SourceCitation,
  THEMATIC_INSIGHT_THEMES,
  type ThematicInsightShard,
  type ThematicInsightTheme,
  TrailsIndexSchema,
  VoicesArchivesShardSchema,
  WORLD_REGIONS,
} from "@palimpsest/schema";
import { z } from "zod";
import {
  type GlottologLanguage,
  loadLocalArchivesCorpus,
  type ParsedGlottolog,
  parseGlottolog,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { syncIntroPeekDoors } from "./catalogs/dossiers/harvest-graph.ts";
import { buildSeedContent, summarizeDossier } from "./catalogs/dossiers/seed-dossiers.ts";
import { assignCityLiveDoors } from "./city-doors.ts";
import { compileCultureArtifacts } from "./culture-shards.ts";
import {
  compileBeliefsList,
  compileConflictsList,
  compileDiscoveriesList,
  compileDotNotesShards,
  compileVoicesList,
  hydrateEntitiesWithCorePass,
} from "./dot-notes.ts";
import {
  clearDirectoryFiles,
  loadCliopatriaStratigraphy,
  writeD1SqlBundle,
  writeGroundStaticArtifacts,
  writeJsonDual,
} from "./ground-and-d1.ts";
import { compileAllThematicInsightShards } from "./insight-shards.ts";
import { compileLandOutline } from "./land-outline.ts";
import { attachFurtherReadingQuotes, buildLiteratureArchivesShard } from "./literature-archives.ts";
import { resolveCleanWikiArticle } from "./llm-batch.ts";
import {
  assignDossierHostPolities,
  buildAllPolityBriefs,
  scrubMetaLeakProse,
} from "./polity-briefs.ts";
import { compilePolityTones } from "./polity-tones.ts";
import { attachPrimarySourceBriefings } from "./primary-source-synthesis.ts";
import { enrichRabbitHolesAndBacklinks } from "./rabbit-holes.ts";
import { packReliefDirToPmtiles } from "./relief-tiles.ts";
import {
  buildCities,
  extractTopFamilyHomelands,
  FALLBACK_LANGUAGES,
  PRIORITY_ISO_CODES,
  resolveCityWikiTitle,
  resolveLanguageSpan,
  writePmtilesStub,
} from "./seed-data-tables.ts";
import { pruneTrailStopLinks } from "./trail-links.ts";

const DEFAULT_SITE_URL = "https://palimpsest.world";
const DEFAULT_BUILD_TIME = "2026-11-20T00:00:00.000Z";

const TileManifestSchema = z.object({
  eras: z.array(
    z.object({
      id: z.enum(["ancient", "medieval", "early-modern", "modern"]),
      file: z.string().min(1),
      startYear: z.number().int(),
      endYear: z.number().int(),
      featureCount: z.number().int().nonnegative(),
    }),
  ),
  base: z.object({ file: z.string().min(1) }),
  detail: z.object({ file: z.string().min(1) }).optional(),
});

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function toLanguagePoint(lang: GlottologLanguage & { lat: number; lon: number }): LanguagePoint {
  const span = resolveLanguageSpan(lang);
  return LanguagePointSchema.parse({
    id: lang.glottocode,
    name: lang.name,
    family:
      lang.familyName ??
      lang.familyId ??
      (lang.macroarea ? `${lang.macroarea} isolate` : "Isolate"),
    macroarea: lang.macroarea ?? "Unknown",
    coords: [round3(lang.lon), round3(lang.lat)],
    activeFrom: span.from,
    activeTo: span.to,
  });
}

function buildBalancedLanguages(parsed: ParsedGlottolog): LanguagePoint[] {
  const withCoords = parsed.languages.filter(
    (l): l is GlottologLanguage & { lat: number; lon: number } =>
      l.lat !== undefined && l.lon !== undefined,
  );
  const selected = new Map<string, GlottologLanguage & { lat: number; lon: number }>();

  for (const lang of withCoords) {
    if (
      lang.firstDocumented !== undefined ||
      lang.lastDocumented !== undefined ||
      (lang.iso639p3 !== undefined && PRIORITY_ISO_CODES.has(lang.iso639p3))
    ) {
      selected.set(lang.glottocode, lang);
    }
  }

  const orderedLiving = [
    ...withCoords.filter((l) => l.familyName !== undefined),
    ...withCoords.filter((l) => l.familyName === undefined),
  ];
  const macroQuotas = new Map<string, number>();
  for (const lang of orderedLiving) {
    if (selected.has(lang.glottocode)) continue;
    const area = lang.macroarea ?? "Other";
    const count = macroQuotas.get(area) ?? 0;
    if (count >= 160) continue;
    macroQuotas.set(area, count + 1);
    selected.set(lang.glottocode, lang);
  }

  return [
    ...extractTopFamilyHomelands(parsed.families),
    ...[...selected.values()].map(toLanguagePoint),
  ];
}

async function resolveCityWikiUrl(
  vault: Vault,
  name: string,
  country: string,
): Promise<string | undefined> {
  const article = await resolveCleanWikiArticle(vault, resolveCityWikiTitle(name, country));
  return article?.url;
}

const MAX_INLINE_CITIES = 100;

function scoreCityInlinePriority(city: HistoricalCity): number {
  const peakPop = Math.max(1000, ...city.samples.map((s) => s[1]));
  const firstYear = city.samples[0]?.[0] ?? 1800;
  return (
    city.samples.length * 10 +
    Math.log10(peakPop) * 4 +
    (firstYear < 1500 ? 18 : firstYear < 1800 ? 8 : 0)
  );
}

async function hydrateCitiesWithPlacePass(
  cities: HistoricalCity[],
  vault: Vault | null,
): Promise<{ cities: HistoricalCity[]; enrichedCount: number }> {
  if (!vault) return { cities, enrichedCount: 0 };
  const matches: Array<{
    idx: number;
    score: number;
    blurb: string;
    detail?: string;
    model: string;
    promptVersion: string;
    synthesizedAt: string;
  }> = [];
  for (const [idx, city] of cities.entries()) {
    const slug = cityToPlaceSlug(city.name, city.country);
    const pass = await vault.getEnrichmentPass("place", slug, "place.core");
    if (!pass) continue;
    const parsed = PlaceCorePayloadSchema.safeParse(pass.payload);
    if (!parsed.success) continue;
    matches.push({
      idx,
      score: scoreCityInlinePriority(city),
      blurb: scrubMetaLeakProse(parsed.data.blurb),
      ...(parsed.data.signatureDetail
        ? { detail: scrubMetaLeakProse(parsed.data.signatureDetail) }
        : {}),
      model: pass.model,
      promptVersion: pass.promptVersion,
      synthesizedAt: pass.synthesizedAt,
    });
  }
  matches.sort((a, b) => b.score - a.score);
  const byIdx = new Map(matches.slice(0, MAX_INLINE_CITIES).map((m) => [m.idx, m]));
  const out: HistoricalCity[] = [];
  for (const [idx, city] of cities.entries()) {
    const hit = byIdx.get(idx);
    if (!hit) {
      out.push(city);
      continue;
    }
    const wikiUrl = await resolveCityWikiUrl(vault, city.name, city.country);
    out.push(
      HistoricalCitySchema.parse({
        ...city,
        blurb: hit.blurb,
        ...(hit.detail ? { signatureDetail: hit.detail } : {}),
        ...(wikiUrl ? { wikipediaUrl: wikiUrl } : {}),
        modelMeta: {
          model: hit.model,
          promptVersion: hit.promptVersion,
          synthesizedAt: hit.synthesizedAt,
        },
      }),
    );
  }
  return { cities: out, enrichedCount: matches.length };
}

function copyTileIfChanged(src: string, dest: string): void {
  if (!existsSync(src)) throw new Error(`Missing PMTiles source file: ${src}`);
  const srcStat = statSync(src);
  if (srcStat.size > 24 * 1024 * 1024) {
    throw new Error(`Tile ${src} exceeds 24 MiB Cloudflare static asset cap`);
  }
  if (existsSync(dest) && statSync(dest).size === srcStat.size) return;
  copyFileSync(src, dest);
}

function findExistingReliefPmtiles(tilesSrc: string): string | undefined {
  if (!existsSync(tilesSrc)) return undefined;
  return readdirSync(tilesSrc)
    .filter((f) => /^relief-[0-9a-f]+\.pmtiles$/.test(f))
    .sort()[0];
}

function resolveReliefFile(
  tilesSrc: string,
  tilesOutWeb: string,
  skipStaticTiles: boolean,
): string | undefined {
  const reliefDir = join(tilesSrc, "relief");
  const file = existsSync(reliefDir)
    ? packReliefDirToPmtiles(reliefDir, tilesSrc).file
    : findExistingReliefPmtiles(tilesSrc);
  rmSync(join(tilesOutWeb, "relief"), { recursive: true, force: true });
  if (!file) return undefined;
  if (!skipStaticTiles) {
    copyTileIfChanged(join(tilesSrc, file), join(tilesOutWeb, file));
  }
  return `tiles/${file}`;
}

function prepareTiles(
  tilesSrc: string,
  tilesOutWeb: string,
  skipStaticTiles = false,
): AtlasIndex["tiles"] {
  const manifestPath = join(tilesSrc, "manifest.json");
  if (!existsSync(manifestPath)) {
    const stubSpecs = [
      { id: "ancient" as const, startYear: -3400 as const, endYear: 499 as const },
      { id: "medieval" as const, startYear: 500 as const, endYear: 1499 as const },
      { id: "early-modern" as const, startYear: 1500 as const, endYear: 1799 as const },
      { id: "modern" as const, startYear: 1800 as const, endYear: 2024 as const },
    ];
    writePmtilesStub(join(tilesOutWeb, "land-stub.pmtiles"), "land", 0, 7);
    writePmtilesStub(join(tilesOutWeb, "detail-stub.pmtiles"), "detail", 8, 14);
    const eras = stubSpecs.map((spec) => {
      const file = `${spec.id}-stub.pmtiles`;
      writePmtilesStub(join(tilesOutWeb, file), "polities", 0, 7);
      return { ...spec, file: `tiles/${file}`, featureCount: 0 };
    });
    return { landFile: "tiles/land-stub.pmtiles", detailFile: "tiles/detail-stub.pmtiles", eras };
  }

  const manifest = TileManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8")));
  const landFile = basename(manifest.base.file);
  if (!skipStaticTiles) copyTileIfChanged(join(tilesSrc, landFile), join(tilesOutWeb, landFile));
  const detailFile = manifest.detail ? basename(manifest.detail.file) : undefined;
  if (detailFile && !skipStaticTiles) {
    copyTileIfChanged(join(tilesSrc, detailFile), join(tilesOutWeb, detailFile));
  }
  const eras = manifest.eras.map((era) => {
    const file = basename(era.file);
    if (!skipStaticTiles) copyTileIfChanged(join(tilesSrc, file), join(tilesOutWeb, file));
    return { ...era, file: `tiles/${file}` };
  });
  const reliefFile = resolveReliefFile(tilesSrc, tilesOutWeb, skipStaticTiles);
  return {
    landFile: `tiles/${landFile}`,
    ...(detailFile ? { detailFile: `tiles/${detailFile}` } : {}),
    ...(reliefFile ? { reliefFile } : {}),
    eras,
  };
}

function pruneSources(
  allSources: readonly SourceCitation[],
  referencedIds: ReadonlySet<string>,
): SourceCitation[] {
  const kept = allSources.filter((src) => referencedIds.has(src.id));
  if (kept.length > 0) return kept;
  const fallback = allSources[0];
  return fallback ? [fallback] : [];
}

function formatLlmsTxt(siteUrl: string, stats: AtlasIndex["stats"]): string {
  const lensLines = MAP_LENSES.map(
    (lens) => `- **${LENS_META[lens].label}** (\`${lens}\`): ${LENS_META[lens].question}`,
  ).join("\n");
  return [
    "# Palimpsest",
    "",
    `> A time-scrubbed 3D historical globe, connection atlas, and digitized primary archive workbench spanning 5,400+ years (${stats.politiesCount} polities, ${stats.citiesCount} cities, ${stats.languagesCount} languages, ${stats.dossiersCount} dossiers, ${stats.entitiesCount} entities, ${stats.trailsCount} origin trails, ${stats.lettersCount} primary letters, ${stats.aksharaBooksCount} archival books with ${stats.aksharaTablesCount} tables, and ${stats.museumCount} open-access museum items).`,
    "",
    "## Six Human-First Lenses",
    lensLines,
    "",
    "## Canonical Routes",
    `- Globe Workbench: ${siteUrl}/`,
    `- Cultural Almanac: ${siteUrl}/culture`,
    `- Search & Directory: ${siteUrl}/explore`,
    `- Search Query Template: ${siteUrl}/explore?q={query}`,
    `- Realm Almanac Directory: ${siteUrl}/polity`,
    `- Realm Almanac Brief: ${siteUrl}/polity?slug={slug}`,
    `- Historical Dossier: ${siteUrl}/dossier/{slug}`,
    `- Everyday Origin Trail: ${siteUrl}/trail/{slug}`,
    `- Entity Portrait: ${siteUrl}/entity/{slug}`,
    `- About: ${siteUrl}/about`,
    `- AI Transparency & Verification: ${siteUrl}/ai`,
    `- Credits & Open Licenses: ${siteUrl}/credits`,
    "",
    "## Headless JSON API (`/api/v1/`)",
    `- Manifest: ${siteUrl}/api/v1/manifest.json`,
    `- Atlas Index: ${siteUrl}/api/v1/atlas-index.json`,
    `- Runtime Capabilities: ${siteUrl}/api/v1/runtime.json`,
    `- Origin Trails Index: ${siteUrl}/api/v1/trails.json`,
    `- Entities Index: ${siteUrl}/api/v1/entities-index.json`,
    `- Polities Index & Tones: ${siteUrl}/api/v1/polities-index.json, ${siteUrl}/api/v1/polity-tones.json`,
    `- Cities, Languages & Global Arcs: ${siteUrl}/api/v1/cities.json, ${siteUrl}/api/v1/peoples.json, ${siteUrl}/api/v1/global-arcs.json`,
    `- Land Outlines: ${siteUrl}/api/v1/land.json`,
    `- Archives & Shards: ${siteUrl}/api/v1/archives.json, ${siteUrl}/api/v1/archives/museum.json, ${siteUrl}/api/v1/archives/voices.json, ${siteUrl}/api/v1/archives/literature.json`,
    `- Cultural Heritage Shards: ${siteUrl}/api/v1/culture/density.json, ${siteUrl}/api/v1/culture/shards/{era}.json`,
    `- Thematic Layers: ${siteUrl}/api/v1/conflicts/{ancient,medieval-early-modern,modern}.json, ${siteUrl}/api/v1/beliefs.json, ${siteUrl}/api/v1/voices.json`,
    `- Discoveries Shards: ${siteUrl}/api/v1/discoveries/stem.json, ${siteUrl}/api/v1/discoveries/humanities.json`,
    `- Per-Record Shards: ${siteUrl}/api/v1/dossiers/{slug}.json, ${siteUrl}/api/v1/trails/{slug}.json, ${siteUrl}/api/v1/entities/{slug}.json, ${siteUrl}/api/v1/polities/{slug}.json`,
    `- Dot-Notes Shards: ${siteUrl}/api/v1/notes/{places|languages|archives}-{0..f}.json (archives-0..3, languages-0..f, places-0..f)`,
    `- Ground Drill Spatial Shards: ${siteUrl}/api/v1/ground/manifest.json, ${siteUrl}/api/v1/ground/{tileKey}.json`,
    `- Live Worker D1 Endpoints (active when runtime.json has "mode": "worker-d1"): ${siteUrl}/api/v1/search?q={query}, ${siteUrl}/api/v1/culture?year={year}, ${siteUrl}/api/v1/ground?lat={lat}&lon={lon}&year={year}, ${siteUrl}/api/v1/nearby-wiki?lat={lat}&lon={lon}`,
    "",
    "## Provenance & Open Licensing",
    "- Every historical claim, link, and primary voice carries a structured `SourceCitation` verified against pinned sources at build time.",
    "- Wikipedia-derived prose is licensed under CC BY-SA 4.0; Cliopatria, Glottolog, Chandler, Project Akshara, and Paper Lanterns carry CC BY 4.0 / CC0 / Public Domain terms; Wikidata and Met/Cleveland/Art Institute of Chicago open-access records are CC0.",
    `- Full source attributions & AI methodology: ${siteUrl}/credits and ${siteUrl}/ai`,
    "",
  ].join("\n");
}

function emitEdgeAndSeoFiles(
  webStatic: string,
  siteUrl: string,
  lastMod: string,
  stats: AtlasIndex["stats"],
  dossierSlugs: readonly string[],
  trailSlugs: readonly string[],
  entitySlugs: readonly string[],
): void {
  const urls = [
    `${siteUrl}/`,
    `${siteUrl}/culture`,
    `${siteUrl}/explore`,
    `${siteUrl}/polity`,
    `${siteUrl}/about`,
    `${siteUrl}/ai`,
    `${siteUrl}/credits`,
    ...dossierSlugs.map((slug) => `${siteUrl}/dossier/${slug}`),
    ...trailSlugs.map((slug) => `${siteUrl}/trail/${slug}`),
    ...entitySlugs.map((slug) => `${siteUrl}/entity/${slug}`),
  ];
  const entries = urls
    .map(
      (loc) =>
        `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>`,
    )
    .join("\n");
  writeFileSync(
    join(webStatic, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
    "utf8",
  );
  writeFileSync(
    join(webStatic, "robots.txt"),
    `User-agent: *\nAllow: /\n\n# Agent & LLM guide: ${siteUrl}/llms.txt\nSitemap: ${siteUrl}/sitemap.xml\n`,
    "utf8",
  );
  writeFileSync(join(webStatic, "llms.txt"), formatLlmsTxt(siteUrl, stats), "utf8");
  writeFileSync(
    join(webStatic, "_headers"),
    `/_app/immutable/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/llms.txt\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\n  Content-Type: text/plain; charset=utf-8\n  Access-Control-Allow-Origin: *\n\n/sitemap.xml\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\n  Content-Type: application/xml; charset=utf-8\n\n/robots.txt\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\n  Content-Type: text/plain; charset=utf-8\n\n/tiles/*\n  Cache-Control: public, max-age=31536000, immutable, no-transform\n  Access-Control-Allow-Origin: *\n  Access-Control-Allow-Methods: GET, HEAD, OPTIONS\n  Access-Control-Expose-Headers: Content-Range, Content-Length, Accept-Ranges\n\n/api/v1/*\n  Cache-Control: public, max-age=300, stale-while-revalidate=86400\n  Access-Control-Allow-Origin: *\n  Access-Control-Allow-Methods: GET, HEAD, OPTIONS\n  Content-Type: application/json; charset=utf-8\n\n/*\n  Strict-Transport-Security: max-age=31536000; includeSubDomains\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Content-Security-Policy: frame-ancestors 'none'\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()\n`,
    "utf8",
  );
}

export function loadReferenceLayers(rawDir: string): {
  cities: ReturnType<typeof buildCities>;
  languages: ReturnType<typeof buildBalancedLanguages>;
} {
  const cities = buildCities(join(rawDir, "chandlerV2.csv"));
  const glottoZip = join(rawDir, "glottolog-cldf-v5.3.zip");
  const languages = existsSync(glottoZip)
    ? buildBalancedLanguages(parseGlottolog(new Uint8Array(readFileSync(glottoZip))))
    : [...FALLBACK_LANGUAGES];
  return { cities, languages };
}

export function buildArchivesIndexData(
  generatedAt: string,
  localCorpus: ReturnType<typeof loadLocalArchivesCorpus>,
  seedContent: Awaited<ReturnType<typeof buildSeedContent>>,
) {
  const archiveSources = new Map<string, SourceCitation>();
  for (const src of [
    ...localCorpus.sources,
    ...seedContent.museumSources,
    ...seedContent.sources,
  ]) {
    archiveSources.set(src.id, src);
  }
  const archivesReferencedIds = new Set<string>([
    ...localCorpus.postmarkDispatches.map((d) => d.citationId),
    ...seedContent.museumArtifacts.map((a) => a.citationId),
  ]);
  return ArchivesIndexSchema.parse({
    schemaVersion: 1,
    generatedAt,
    sourceMode: localCorpus.sourceMode,
    totals: {
      paperLanternsVolumes: localCorpus.paperLanternsVolumes.length,
      paperLanternsLetters: localCorpus.paperLanternsTotalLetters,
      postmarkDispatches: localCorpus.postmarkDispatches.length,
      aksharaBooks: localCorpus.aksharaBooks.length,
      aksharaTables: localCorpus.aksharaTotalTables,
      museumArtifacts: seedContent.museumArtifacts.length,
    },
    paperLanternsVolumes: localCorpus.paperLanternsVolumes,
    postmarkDispatches: localCorpus.postmarkDispatches,
    aksharaBooks: localCorpus.aksharaBooks,
    museumArtifacts: seedContent.museumArtifacts,
    sources: pruneSources([...archiveSources.values()], archivesReferencedIds),
  });
}

function writeArchivesArtifacts(
  apiOutData: string,
  apiOutWeb: string | null,
  archivesIndex: ArchivesIndex,
): void {
  const slimArchivesIndex = ArchivesIndexSchema.parse({
    ...archivesIndex,
    paperLanternsVolumes: archivesIndex.paperLanternsVolumes.map(
      ({ archiveUrl: _archiveUrl, ...rest }) => ({ ...rest, sampleSenders: [] }),
    ),
    aksharaBooks: archivesIndex.aksharaBooks.map(({ archiveUrl: _archiveUrl, ...rest }) => ({
      ...rest,
      sampleTableCaptions: [],
    })),
    museumArtifacts: archivesIndex.museumArtifacts.map(({ media: _media, ...rest }) => rest),
  });
  writeJsonDual(apiOutData, apiOutWeb, "archives.json", slimArchivesIndex);
  const museumShard = MuseumArchivesShardSchema.parse({
    schemaVersion: 1,
    generatedAt: archivesIndex.generatedAt,
    sourceMode: archivesIndex.sourceMode,
    museumArtifacts: archivesIndex.museumArtifacts,
    sources: pruneSources(
      archivesIndex.sources,
      new Set(archivesIndex.museumArtifacts.map((a) => a.citationId)),
    ),
  });
  writeJsonDual(apiOutData, apiOutWeb, "archives/museum.json", museumShard);
  const voicesShard = VoicesArchivesShardSchema.parse({
    schemaVersion: 1,
    generatedAt: archivesIndex.generatedAt,
    sourceMode: archivesIndex.sourceMode,
    paperLanternsVolumes: archivesIndex.paperLanternsVolumes,
    postmarkDispatches: archivesIndex.postmarkDispatches,
    aksharaBooks: archivesIndex.aksharaBooks,
    sources: pruneSources(
      archivesIndex.sources,
      new Set(archivesIndex.postmarkDispatches.map((d) => d.citationId)),
    ),
  });
  writeJsonDual(apiOutData, apiOutWeb, "archives/voices.json", voicesShard);
}

function writeInsightShardFiles(
  apiOutData: string,
  apiOutWeb: string,
  insightShards: ReadonlyMap<ThematicInsightTheme, ThematicInsightShard>,
): void {
  for (const [theme, shard] of insightShards) {
    writeJsonDual(apiOutData, apiOutWeb, `insights/${theme}.json`, shard);
  }
}

function writeCultureFiles(
  apiOutData: string,
  apiOutWeb: string,
  cultureBundle: Awaited<ReturnType<typeof compileCultureArtifacts>>,
): void {
  writeJsonDual(apiOutData, apiOutWeb, "culture/density.json", cultureBundle.density);
  for (const [era, shard] of cultureBundle.eraShards) {
    writeJsonDual(apiOutData, apiOutWeb, `culture/shards/${era}.json`, shard);
  }
}

function writeShardedNotesAndConflicts(
  apiOutData: string,
  apiOutWeb: string,
  r2AssetsMode: boolean,
  noteShards: ReadonlyMap<string, Record<string, unknown>>,
  conflicts: readonly HistoricalConflict[],
): void {
  const notesTargetWeb = r2AssetsMode ? null : apiOutWeb;
  clearDirectoryFiles(join(apiOutData, "notes"), ".json");
  if (notesTargetWeb) clearDirectoryFiles(join(notesTargetWeb, "notes"), ".json");
  for (const [shardName, shard] of noteShards) {
    writeJsonDual(apiOutData, notesTargetWeb, `notes/${shardName}.json`, shard);
  }
  clearDirectoryFiles(join(apiOutData, "conflicts"), ".json");
  clearDirectoryFiles(join(apiOutWeb, "conflicts"), ".json");
  writeJsonDual(
    apiOutData,
    apiOutWeb,
    "conflicts/ancient.json",
    conflicts.filter((c) => c.year < 1000),
  );
  writeJsonDual(
    apiOutData,
    apiOutWeb,
    "conflicts/medieval-early-modern.json",
    conflicts.filter((c) => c.year >= 1000 && c.year < 1800),
  );
  writeJsonDual(
    apiOutData,
    apiOutWeb,
    "conflicts/modern.json",
    conflicts.filter((c) => c.year >= 1800),
  );
  rmSync(join(apiOutData, "conflicts.json"), { force: true });
  rmSync(join(apiOutWeb, "conflicts.json"), { force: true });
}

export async function runBuild(rootDir = process.cwd()): Promise<AtlasIndex["stats"]> {
  const dataDir = join(rootDir, "data");
  const rawDir = join(dataDir, "raw");
  const apiOutData = join(dataDir, "api/v1");
  const webStatic = join(rootDir, "apps/web/static");
  const tilesOutWeb = join(webStatic, "tiles");
  const apiOutWeb = join(webStatic, "api/v1");

  const r2AssetsMode = process.env.PALIMPSEST_ASSETS_MODE === "r2";
  mkdirSync(tilesOutWeb, { recursive: true });
  if (r2AssetsMode) {
    clearDirectoryFiles(tilesOutWeb, ".pmtiles");
    clearDirectoryFiles(join(apiOutWeb, "ground"), ".json");
  }
  for (const sub of [
    "dossiers",
    "trails",
    "entities",
    "polities",
    "notes",
    "archives",
    "discoveries",
    "insights",
    "culture/shards",
  ]) {
    clearDirectoryFiles(join(apiOutData, sub), ".json");
    clearDirectoryFiles(join(apiOutWeb, sub), ".json");
  }

  const tiles = prepareTiles(join(dataDir, "tiles"), tilesOutWeb, r2AssetsMode);
  const { cities: rawCities, languages: peoples } = loadReferenceLayers(rawDir);
  writeJsonDual(apiOutData, apiOutWeb, "peoples.json", peoples);

  const generatedAt = process.env.PALIMPSEST_BUILD_TIME ?? DEFAULT_BUILD_TIME;
  const siteUrl = process.env.PALIMPSEST_SITE_URL ?? DEFAULT_SITE_URL;
  const clioZip = join(rawDir, "cliopatria-v0.2.0.zip");
  const vaultDir = join(dataDir, "vault");
  const vault = existsSync(join(vaultDir, "pins.sqlite")) ? new Vault(vaultDir) : null;
  const localCorpus = loadLocalArchivesCorpus();
  let cities: HistoricalCity[] = rawCities;
  let enrichedCitiesCount = 0;
  let seedContent: Awaited<ReturnType<typeof buildSeedContent>>;
  let validatedEntitySummaries: ReturnType<typeof EntitySummariesSchema.parse>;
  let archivesIndex: ReturnType<typeof ArchivesIndexSchema.parse>;
  let strat: Awaited<ReturnType<typeof loadCliopatriaStratigraphy>>;
  let polityResult: Awaited<ReturnType<typeof buildAllPolityBriefs>>;
  let hydratedEntitiesCount = 0;
  let noteShards = new Map<string, Record<string, unknown>>();
  let conflicts = HistoricalConflictsSchema.parse([]);
  let beliefs = HistoricalBeliefSitesSchema.parse([]);
  let voices = HistoricalVoicesSchema.parse([]);
  let discoveries = HistoricalDiscoveriesSchema.parse([]);
  let literatureShard: Awaited<ReturnType<typeof buildLiteratureArchivesShard>>;
  let insightShards = new Map<ThematicInsightTheme, ThematicInsightShard>();
  let cultureBundle: Awaited<ReturnType<typeof compileCultureArtifacts>>;
  try {
    const hydrated = await hydrateCitiesWithPlacePass(rawCities, vault);
    cities = hydrated.cities;
    enrichedCitiesCount = hydrated.enrichedCount;

    seedContent = await buildSeedContent(vault, localCorpus.excerpts);
    validatedEntitySummaries = EntitySummariesSchema.parse(seedContent.entitySummaries);
    hydratedEntitiesCount = await hydrateEntitiesWithCorePass(
      seedContent.entities,
      validatedEntitySummaries,
      vault,
    );
    syncIntroPeekDoors(seedContent.dossiers, validatedEntitySummaries);
    const droppedTrailLinks = pruneTrailStopLinks(
      seedContent.trails,
      new Set(seedContent.dossiers.map((d) => d.slug)),
      new Set(validatedEntitySummaries.map((e) => e.slug)),
    );
    if (droppedTrailLinks.length > 0) {
      console.warn(
        `Dropped ${droppedTrailLinks.length} trail-stop link(s) to pages this build does not produce: ${droppedTrailLinks.join(", ")}`,
      );
    }
    assignCityLiveDoors(
      cities,
      seedContent.dossiers,
      validatedEntitySummaries,
      seedContent.beacons,
    );
    writeJsonDual(apiOutData, apiOutWeb, "cities.json", cities);
    archivesIndex = buildArchivesIndexData(generatedAt, localCorpus, seedContent);
    strat = loadCliopatriaStratigraphy(clioZip);
    polityResult = await buildAllPolityBriefs({
      rawPolities: strat.polities,
      cells: strat.cells,
      vault,
      dossiers: seedContent.dossiers,
      entitySummaries: validatedEntitySummaries,
      cities,
      languages: peoples,
      archivesIndex,
    });
    assignDossierHostPolities(seedContent.dossiers, strat.cells, polityResult.polities);
    await enrichRabbitHolesAndBacklinks({
      vault,
      dossiers: seedContent.dossiers,
      trails: seedContent.trails,
      entities: seedContent.entities,
      briefs: polityResult.briefs,
    });
    attachFurtherReadingQuotes(seedContent.dossiers, polityResult.briefs);
    await attachPrimarySourceBriefings(
      vault,
      seedContent.dossiers,
      polityResult.briefs,
      seedContent.sources,
    );
    literatureShard = await buildLiteratureArchivesShard({
      generatedAt,
      sourceMode: localCorpus.sourceMode,
      vault,
      dossiers: seedContent.dossiers,
      briefs: polityResult.briefs,
    });
    noteShards = await compileDotNotesShards({
      vault,
      cities: rawCities,
      languages: peoples,
      archivesIndex,
      entities: seedContent.entities,
    });
    conflicts = HistoricalConflictsSchema.parse(await compileConflictsList(vault));
    beliefs = HistoricalBeliefSitesSchema.parse(await compileBeliefsList(vault));
    voices = HistoricalVoicesSchema.parse(await compileVoicesList(vault));
    discoveries = HistoricalDiscoveriesSchema.parse(await compileDiscoveriesList(vault));
    insightShards = await compileAllThematicInsightShards({
      vault,
      generatedAt,
      sourceMode: localCorpus.sourceMode,
      dossiers: seedContent.dossiers,
      entities: seedContent.entities,
      conflicts,
      beliefs,
      discoveries,
      voices,
    });
    cultureBundle = await compileCultureArtifacts({
      generatedAt,
      vault,
      allLetters: localCorpus.allLetters,
      aksharaBooks: localCorpus.aksharaBooks,
      museumArtifacts: seedContent.museumArtifacts,
      literatureWorks: literatureShard.works,
      dossiers: seedContent.dossiers,
      briefs: polityResult.briefs,
      entitySummaries: validatedEntitySummaries,
      sources: [
        ...seedContent.sources,
        ...seedContent.museumSources,
        ...localCorpus.sources,
        ...literatureShard.sources,
      ],
    });
  } finally {
    vault?.close();
  }

  writeShardedNotesAndConflicts(apiOutData, apiOutWeb, r2AssetsMode, noteShards, conflicts);
  writeJsonDual(apiOutData, apiOutWeb, "beliefs.json", beliefs);
  writeJsonDual(apiOutData, apiOutWeb, "voices.json", voices);
  const STEM_DISCOVERY_KINDS = new Set(["math", "science", "medicine", "invention"]);
  writeJsonDual(
    apiOutData,
    apiOutWeb,
    "discoveries/stem.json",
    discoveries.filter((d) => STEM_DISCOVERY_KINDS.has(d.kind)),
  );
  writeJsonDual(
    apiOutData,
    apiOutWeb,
    "discoveries/humanities.json",
    discoveries.filter((d) => !STEM_DISCOVERY_KINDS.has(d.kind)),
  );
  rmSync(join(apiOutData, "discoveries.json"), { force: true });
  rmSync(join(apiOutWeb, "discoveries.json"), { force: true });
  const dotNotesCount = [...noteShards.values()].reduce(
    (sum, shard) => sum + Object.keys(shard).length,
    0,
  );

  const { dossiers, beacons, globalArcs, trails, sources, entities, museumArtifacts } = seedContent;
  const politiesCount =
    strat.featureCount > 0
      ? strat.featureCount
      : tiles.eras.reduce((sum, era) => sum + era.featureCount, 0);

  const dossierSlugs: string[] = [];
  for (const dossier of dossiers) {
    const validated = DossierSchema.parse(dossier);
    dossierSlugs.push(validated.slug);
    writeJsonDual(apiOutData, apiOutWeb, `dossiers/${validated.slug}.json`, validated);
  }

  const entitySlugs: string[] = [];
  for (const entity of entities) {
    const validated = EntityRecordSchema.parse(entity);
    entitySlugs.push(validated.slug);
    writeJsonDual(apiOutData, apiOutWeb, `entities/${validated.slug}.json`, validated);
  }
  writeJsonDual(apiOutData, apiOutWeb, "entities-index.json", validatedEntitySummaries);
  const bulkTargetWeb = r2AssetsMode ? null : apiOutWeb;
  for (const brief of polityResult.briefs) {
    const validatedBrief = PolityBriefSchema.parse(brief);
    writeJsonDual(
      apiOutData,
      bulkTargetWeb,
      `polities/${validatedBrief.slug}.json`,
      validatedBrief,
    );
  }
  writeGroundStaticArtifacts(apiOutData, bulkTargetWeb, polityResult.polities, strat.cells);
  const polityTones = PolityTonesSchema.parse(
    compilePolityTones(polityResult.polities, strat.cells),
  );
  writeJsonDual(apiOutData, apiOutWeb, "polity-tones.json", polityTones);
  const landPath = join(rawDir, "ne50.geojson");
  if (existsSync(landPath)) {
    const land = LandOutlineSchema.parse(
      compileLandOutline(JSON.parse(readFileSync(landPath, "utf8"))),
    );
    writeJsonDual(apiOutData, apiOutWeb, "land.json", land);
  }

  const validatedTrails = OriginTrailsSchema.parse(trails);
  const trailSlugs = validatedTrails.map((t) => t.slug);
  for (const trail of validatedTrails) {
    writeJsonDual(apiOutData, apiOutWeb, `trails/${trail.slug}.json`, trail);
  }
  writeJsonDual(apiOutData, apiOutWeb, "trails.json", validatedTrails);

  writeArchivesArtifacts(apiOutData, bulkTargetWeb, archivesIndex);
  writeJsonDual(apiOutData, apiOutWeb, "archives/literature.json", literatureShard);
  writeInsightShardFiles(apiOutData, apiOutWeb, insightShards);
  writeCultureFiles(apiOutData, apiOutWeb, cultureBundle);

  const stats: AtlasIndex["stats"] = {
    politiesCount,
    citiesCount: cities.length,
    languagesCount: peoples.length,
    dossiersCount: dossiers.length,
    beaconsCount: beacons.length,
    trailsCount: validatedTrails.length,
    entitiesCount: entitySlugs.length,
    lettersCount: localCorpus.paperLanternsTotalLetters,
    aksharaBooksCount: localCorpus.aksharaBooks.length,
    aksharaTablesCount: localCorpus.aksharaTotalTables,
    museumCount: museumArtifacts.length,
  };

  const validatedGlobalArcs = GlobalArcsSchema.parse(globalArcs);
  writeJsonDual(apiOutData, apiOutWeb, "global-arcs.json", validatedGlobalArcs);

  const indexReferencedIds = new Set<string>(beacons.flatMap((b) => b.citations));
  const beaconsIndex = BeaconsIndexSchema.parse({
    schemaVersion: 1,
    generatedAt,
    beacons,
    sources: pruneSources(sources, indexReferencedIds),
  });
  writeJsonDual(apiOutData, apiOutWeb, "beacons.json", beaconsIndex);

  const trailSummaries = validatedTrails.map((t) => ({
    slug: t.slug,
    title: t.title,
    everydayItem: t.everydayItem,
    hook: t.hook,
    accentColor: t.accentColor,
    ...(t.theme ? { theme: t.theme } : {}),
    lenses: t.lenses,
    yearSpan: t.yearSpan,
    stopCount: t.stops.length,
    stopCoords: t.stops.map((s) => s.coords),
  }));
  const trailsIndex = TrailsIndexSchema.parse({
    schemaVersion: 1,
    generatedAt,
    trails: trailSummaries,
  });
  writeJsonDual(apiOutData, apiOutWeb, "trails-index.json", trailsIndex);

  const index = AtlasIndexSchema.parse({
    schemaVersion: 1,
    generatedAt,
    stats,
    tiles,
    beacons: [],
    globalArcs: [],
    trails: [],
    dossiers: dossiers.map(summarizeDossier),
    sources: [],
  });
  writeJsonDual(apiOutData, apiOutWeb, "atlas-index.json", index);

  const { indexedDocs, groundCells } = writeD1SqlBundle(join(apiOutData, "d1"), {
    index,
    trails: validatedTrails,
    entitySummaries: validatedEntitySummaries,
    polities: polityResult.polities,
    cities,
    languages: peoples,
    archives: archivesIndex,
    allLetters: localCorpus.allLetters,
    allTables: localCorpus.allTables,
    cells: strat.cells,
    cultureWorks: cultureBundle.allWorks,
    cultureZeitgeists: cultureBundle.zeitgeists,
  });

  const runtime = RuntimeCapabilitiesSchema.parse({
    schemaVersion: 1,
    mode: "static",
    d1Search: false,
    d1Ground: false,
    indexedDocs,
    groundCells,
  });
  writeJsonDual(apiOutData, apiOutWeb, "runtime.json", runtime);

  const manifest = ApiManifestSchema.parse({
    schemaVersion: 1,
    generatedAt,
    siteUrl,
    stats,
    lenses: [...MAP_LENSES],
    facets: [...DOSSIER_FACETS],
    regions: [...WORLD_REGIONS],
    dossierSlugs,
    trailSlugs,
    entitySlugs,
    endpoints: {
      index: "/api/v1/atlas-index.json",
      beacons: "/api/v1/beacons.json",
      trailsIndex: "/api/v1/trails-index.json",
      trails: "/api/v1/trails.json",
      cities: "/api/v1/cities.json",
      peoples: "/api/v1/peoples.json",
      entitiesIndex: "/api/v1/entities-index.json",
      dossierPattern: "/api/v1/dossiers/{slug}.json",
      trailPattern: "/api/v1/trails/{slug}.json",
      entityPattern: "/api/v1/entities/{slug}.json",
      archives: "/api/v1/archives.json",
      literatureArchives: "/api/v1/archives/literature.json",
      insightsPattern: "/api/v1/insights/{theme}.json",
      insights: Object.fromEntries(
        THEMATIC_INSIGHT_THEMES.map((theme) => [theme, `/api/v1/insights/${theme}.json`]),
      ),
      culture: "/api/v1/culture",
      cultureDensity: "/api/v1/culture/density.json",
      cultureShardPattern: "/api/v1/culture/shards/{era}.json",
      politiesIndex: "/api/v1/polities-index.json",
      polityPattern: "/api/v1/polities/{slug}.json",
      groundManifest: "/api/v1/ground/manifest.json",
      groundTilePattern: "/api/v1/ground/{tileKey}.json",
      runtime: "/api/v1/runtime.json",
      search: "/api/v1/search",
      ground: "/api/v1/ground",
    },
  });
  writeJsonDual(apiOutData, apiOutWeb, "manifest.json", manifest);
  emitEdgeAndSeoFiles(
    webStatic,
    siteUrl,
    generatedAt.slice(0, 10),
    stats,
    dossierSlugs,
    trailSlugs,
    entitySlugs,
  );

  console.log(
    `Build OK (${localCorpus.sourceMode}): ${politiesCount} polities (${polityResult.briefs.length} briefs: ${polityResult.wikiBackedCount} wiki, ${polityResult.synthesizedCount} synthesized) · ${cities.length} cities (${enrichedCitiesCount} enriched) · ${peoples.length} languages · ${conflicts.length} shocks · ${beliefs.length} belief sites · ${voices.length} voices · ${discoveries.length} discoveries · ${dossiers.length} dossiers · ${entitySlugs.length} entities (${hydratedEntitiesCount} enriched) · ${noteShards.size} note shards (${dotNotesCount} dot notes) · ${beacons.length} beacons · ${validatedTrails.length} trails · ${localCorpus.paperLanternsTotalLetters} letters · ${localCorpus.aksharaBooks.length} akshara books · ${museumArtifacts.length} museum/mint items · ${cultureBundle.allWorks.length} culture works (${cultureBundle.eraShards.size} era shards) · ${indexedDocs} search docs · ${groundCells} ground cells`,
  );
  return index.stats;
}
