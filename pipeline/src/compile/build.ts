import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import {
  ApiManifestSchema,
  ArchivesIndexSchema,
  type AtlasIndex,
  AtlasIndexSchema,
  DOSSIER_FACETS,
  DossierSchema,
  EntityRecordSchema,
  EntitySummariesSchema,
  type HistoricalCity,
  HistoricalCitySchema,
  LandOutlineSchema,
  type LanguagePoint,
  LanguagePointSchema,
  MAP_LENSES,
  OriginTrailsSchema,
  PolityTonesSchema,
  RuntimeCapabilitiesSchema,
  type SourceCitation,
  WORLD_REGIONS,
} from "@atlas/schema";
import { z } from "zod";
import {
  type GlottologLanguage,
  loadLocalArchivesCorpus,
  type ParsedGlottolog,
  parseChandler,
  parseGlottolog,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import {
  buildGroundAndPolities,
  clearDirectoryFiles,
  writeD1SqlBundle,
  writeGroundStaticArtifacts,
  writeJsonDual,
} from "./ground-and-d1.ts";
import { syncIntroPeekDoors } from "./harvest-graph.ts";
import { compileLandOutline } from "./land-outline.ts";
import { compilePolityTones } from "./polity-tones.ts";
import {
  ANCHOR_CITIES,
  CITY_ENDED_YEARS,
  extractTopFamilyHomelands,
  FALLBACK_LANGUAGES,
  PRIORITY_ISO_CODES,
  resolveLanguageSpan,
  writePmtilesStub,
} from "./seed-data-tables.ts";
import { buildSeedContent, summarizeDossier } from "./seed-dossiers.ts";

const DEFAULT_SITE_URL = "https://palimpsest-beta.workers.dev";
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

function mergeAnchorCity(byKey: Map<string, HistoricalCity>, anchor: HistoricalCity): void {
  const key = `${anchor.name}|${anchor.country}`;
  const existing = byKey.get(key);
  if (!existing) {
    byKey.set(key, HistoricalCitySchema.parse(anchor));
    return;
  }
  const merged = new Map(existing.samples);
  for (const [y, pop] of anchor.samples) {
    if (!merged.has(y)) merged.set(y, pop);
  }
  const sorted = [...merged.entries()].sort((a, b) => a[0] - b[0]);
  const endedYear = anchor.endedYear ?? existing.endedYear;
  byKey.set(
    key,
    HistoricalCitySchema.parse({
      ...existing,
      samples: sorted,
      ...(endedYear !== undefined ? { endedYear } : {}),
    }),
  );
}

function buildCities(csvPath: string): HistoricalCity[] {
  const byKey = new Map<string, HistoricalCity>();
  if (existsSync(csvPath)) {
    for (const c of parseChandler(new Uint8Array(readFileSync(csvPath)))) {
      if (c.populations.length === 0 || Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180) continue;
      const key = `${c.city}|${c.country}`;
      const endedYear = CITY_ENDED_YEARS.get(key);
      byKey.set(
        key,
        HistoricalCitySchema.parse({
          name: c.city,
          country: c.country,
          coords: [round3(c.lon), round3(c.lat)],
          samples: c.populations.map((p) => [p.year, p.population] as const),
          ...(endedYear !== undefined ? { endedYear } : {}),
        }),
      );
    }
  }
  for (const anchor of ANCHOR_CITIES) mergeAnchorCity(byKey, anchor);
  return [...byKey.values()];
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

/** Mirror the relief tile tree (written by `node pipeline/src/cli.ts relief`) into the site. */
function copyReliefTiles(src: string, dest: string): boolean {
  if (!existsSync(src)) return false;
  cpSync(src, dest, { recursive: true, force: true, preserveTimestamps: true });
  return true;
}

function prepareTiles(tilesSrc: string, tilesOutWeb: string): AtlasIndex["tiles"] {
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
  copyTileIfChanged(join(tilesSrc, landFile), join(tilesOutWeb, landFile));
  const detailFile = manifest.detail ? basename(manifest.detail.file) : undefined;
  if (detailFile) copyTileIfChanged(join(tilesSrc, detailFile), join(tilesOutWeb, detailFile));
  const eras = manifest.eras.map((era) => {
    const file = basename(era.file);
    copyTileIfChanged(join(tilesSrc, file), join(tilesOutWeb, file));
    return { ...era, file: `tiles/${file}` };
  });
  const hasRelief = copyReliefTiles(join(tilesSrc, "relief"), join(tilesOutWeb, "relief"));
  return {
    landFile: `tiles/${landFile}`,
    ...(detailFile ? { detailFile: `tiles/${detailFile}` } : {}),
    ...(hasRelief ? { reliefTemplate: "tiles/relief/{z}/{y}/{x}.webp" } : {}),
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

function emitEdgeAndSeoFiles(
  webStatic: string,
  siteUrl: string,
  lastMod: string,
  dossierSlugs: readonly string[],
  trailSlugs: readonly string[],
  entitySlugs: readonly string[],
): void {
  const urls = [
    `${siteUrl}/`,
    `${siteUrl}/explore`,
    `${siteUrl}/about`,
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
    `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
    "utf8",
  );
  writeFileSync(
    join(webStatic, "_headers"),
    `/tiles/*\n  Cache-Control: public, max-age=31536000, immutable, no-transform\n  Access-Control-Allow-Origin: *\n  Access-Control-Allow-Methods: GET, HEAD, OPTIONS\n  Access-Control-Expose-Headers: Content-Range, Content-Length, Accept-Ranges\n\n/api/v1/*\n  Cache-Control: public, max-age=300, stale-while-revalidate=86400\n  Access-Control-Allow-Origin: *\n  Access-Control-Allow-Methods: GET, HEAD, OPTIONS\n  Content-Type: application/json; charset=utf-8\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Content-Security-Policy: frame-ancestors 'none'\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()\n`,
    "utf8",
  );
}

export async function runBuild(rootDir = process.cwd()): Promise<AtlasIndex["stats"]> {
  const dataDir = join(rootDir, "data");
  const rawDir = join(dataDir, "raw");
  const apiOutData = join(dataDir, "api/v1");
  const webStatic = join(rootDir, "apps/web/static");
  const tilesOutWeb = join(webStatic, "tiles");
  const apiOutWeb = join(webStatic, "api/v1");

  mkdirSync(tilesOutWeb, { recursive: true });
  for (const sub of ["dossiers", "trails", "entities"]) {
    clearDirectoryFiles(join(apiOutData, sub), ".json");
    clearDirectoryFiles(join(apiOutWeb, sub), ".json");
  }

  const tiles = prepareTiles(join(dataDir, "tiles"), tilesOutWeb);
  const cities = buildCities(join(rawDir, "chandlerV2.csv"));
  writeJsonDual(apiOutData, apiOutWeb, "cities.json", cities);

  const glottoZip = join(rawDir, "glottolog-cldf-v5.3.zip");
  const peoples = existsSync(glottoZip)
    ? buildBalancedLanguages(parseGlottolog(new Uint8Array(readFileSync(glottoZip))))
    : [...FALLBACK_LANGUAGES];
  writeJsonDual(apiOutData, apiOutWeb, "peoples.json", peoples);

  const clioZip = join(rawDir, "cliopatria-v0.2.0.zip");
  const vaultDir = join(dataDir, "vault");
  const vault = existsSync(join(vaultDir, "pins.sqlite")) ? new Vault(vaultDir) : null;
  const localCorpus = loadLocalArchivesCorpus();
  let seedContent: Awaited<ReturnType<typeof buildSeedContent>>;
  let validatedEntitySummaries: ReturnType<typeof EntitySummariesSchema.parse>;
  let ground: Awaited<ReturnType<typeof buildGroundAndPolities>>;
  try {
    seedContent = await buildSeedContent(vault, localCorpus.excerpts);
    validatedEntitySummaries = EntitySummariesSchema.parse(seedContent.entitySummaries);
    syncIntroPeekDoors(seedContent.dossiers, validatedEntitySummaries);
    ground = await buildGroundAndPolities(
      clioZip,
      vault,
      seedContent.dossiers,
      validatedEntitySummaries,
    );
  } finally {
    vault?.close();
  }

  const {
    dossiers,
    beacons,
    globalArcs,
    trails,
    sources,
    entities,
    museumArtifacts,
    museumSources,
  } = seedContent;
  const politiesCount =
    ground.featureCount > 0
      ? ground.featureCount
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
  writeGroundStaticArtifacts(apiOutData, apiOutWeb, ground.polities, ground.cells);
  const polityTones = PolityTonesSchema.parse(compilePolityTones(ground.polities, ground.cells));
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

  const generatedAt = process.env.ATLAS_BUILD_TIME ?? DEFAULT_BUILD_TIME;
  const siteUrl = process.env.ATLAS_SITE_URL ?? DEFAULT_SITE_URL;
  const archiveSources = new Map<string, SourceCitation>();
  for (const src of [...localCorpus.sources, ...museumSources, ...sources]) {
    archiveSources.set(src.id, src);
  }
  const archivesReferencedIds = new Set<string>([
    ...localCorpus.postmarkDispatches.map((d) => d.citationId),
    ...museumArtifacts.map((a) => a.citationId),
  ]);
  const archivesIndex = ArchivesIndexSchema.parse({
    schemaVersion: 1,
    generatedAt,
    sourceMode: localCorpus.sourceMode,
    totals: {
      paperLanternsVolumes: localCorpus.paperLanternsVolumes.length,
      paperLanternsLetters: localCorpus.paperLanternsTotalLetters,
      postmarkDispatches: localCorpus.postmarkDispatches.length,
      aksharaBooks: localCorpus.aksharaBooks.length,
      aksharaTables: localCorpus.aksharaTotalTables,
      museumArtifacts: museumArtifacts.length,
    },
    paperLanternsVolumes: localCorpus.paperLanternsVolumes,
    postmarkDispatches: localCorpus.postmarkDispatches,
    aksharaBooks: localCorpus.aksharaBooks,
    museumArtifacts,
    sources: pruneSources([...archiveSources.values()], archivesReferencedIds),
  });
  writeJsonDual(apiOutData, apiOutWeb, "archives.json", archivesIndex);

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

  const indexReferencedIds = new Set<string>([
    ...beacons.flatMap((b) => b.citations),
    ...globalArcs.flatMap((a) => a.citations),
  ]);
  const index = AtlasIndexSchema.parse({
    schemaVersion: 1,
    generatedAt,
    stats,
    tiles,
    beacons,
    globalArcs,
    trails: validatedTrails.map((t) => ({
      slug: t.slug,
      title: t.title,
      everydayItem: t.everydayItem,
      hook: t.hook,
      accentColor: t.accentColor,
      lenses: t.lenses,
      yearSpan: t.yearSpan,
      stopCount: t.stops.length,
    })),
    dossiers: dossiers.map(summarizeDossier),
    sources: pruneSources(sources, indexReferencedIds),
  });
  writeJsonDual(apiOutData, apiOutWeb, "atlas-index.json", index);

  const { indexedDocs, groundCells } = writeD1SqlBundle(join(apiOutData, "d1"), {
    index,
    trails: validatedTrails,
    entitySummaries: validatedEntitySummaries,
    polities: ground.polities,
    cities,
    languages: peoples,
    archives: archivesIndex,
    allLetters: localCorpus.allLetters,
    allTables: localCorpus.allTables,
    cells: ground.cells,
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
      trails: "/api/v1/trails.json",
      cities: "/api/v1/cities.json",
      peoples: "/api/v1/peoples.json",
      entitiesIndex: "/api/v1/entities-index.json",
      dossierPattern: "/api/v1/dossiers/{slug}.json",
      trailPattern: "/api/v1/trails/{slug}.json",
      entityPattern: "/api/v1/entities/{slug}.json",
      archives: "/api/v1/archives.json",
      politiesIndex: "/api/v1/polities-index.json",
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
    dossierSlugs,
    trailSlugs,
    entitySlugs,
  );

  console.log(
    `Build OK (${localCorpus.sourceMode}): ${politiesCount} polities · ${cities.length} cities · ${peoples.length} languages · ${dossiers.length} dossiers · ${entitySlugs.length} entities · ${beacons.length} beacons · ${validatedTrails.length} trails · ${localCorpus.paperLanternsTotalLetters} letters · ${localCorpus.aksharaBooks.length} akshara books · ${museumArtifacts.length} museum/mint items · ${indexedDocs} search docs · ${groundCells} ground cells`,
  );
  return index.stats;
}
