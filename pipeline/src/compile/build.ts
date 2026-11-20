import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import {
  type AtlasIndex,
  AtlasIndexSchema,
  DossierSchema,
  type HistoricalCity,
  HistoricalCitySchema,
  type LanguagePoint,
  LanguagePointSchema,
} from "@atlas/schema";
import { z } from "zod";
import {
  type GlottologLanguage,
  loadPrimaryArchiveExcerpts,
  parseChandler,
  parseCliopatria,
  parseGlottolog,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { buildSeedContent, summarizeDossier } from "./seed-dossiers.ts";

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
});

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function buildBalancedLanguages(raw: GlottologLanguage[]): LanguagePoint[] {
  const withCoords = raw.filter(
    (l): l is GlottologLanguage & { lat: number; lon: number } =>
      l.lat !== undefined && l.lon !== undefined,
  );
  const extinct = withCoords.filter((l) => l.lastDocumented !== undefined);
  const living = withCoords.filter((l) => l.lastDocumented === undefined);

  const selected = new Map<string, GlottologLanguage & { lat: number; lon: number }>();
  for (const lang of extinct.slice(0, 350)) {
    selected.set(lang.glottocode, lang);
  }

  const macroQuotas = new Map<string, number>();
  for (const lang of living) {
    const area = lang.macroarea ?? "Other";
    const count = macroQuotas.get(area) ?? 0;
    if (count >= 160) continue;
    macroQuotas.set(area, count + 1);
    selected.set(lang.glottocode, lang);
  }

  return [...selected.values()].map((lang) =>
    LanguagePointSchema.parse({
      id: lang.glottocode,
      name: lang.name,
      family: lang.familyId ?? (lang.macroarea ? `${lang.macroarea} isolate` : "Isolate"),
      macroarea: lang.macroarea ?? "Unknown",
      coords: [round3(lang.lon), round3(lang.lat)],
      ...(lang.lastDocumented !== undefined ? { extinctYear: lang.lastDocumented } : {}),
    }),
  );
}

function buildCities(csvPath: string): HistoricalCity[] {
  if (!existsSync(csvPath)) return [];
  const parsed = parseChandler(new Uint8Array(readFileSync(csvPath)));
  return parsed
    .filter((c) => c.populations.length > 0 && Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180)
    .map((c) =>
      HistoricalCitySchema.parse({
        name: c.city,
        country: c.country,
        coords: [round3(c.lon), round3(c.lat)],
        samples: c.populations.map((p) => [p.year, p.population] as const),
      }),
    );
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

function writeJsonDual(apiDirA: string, apiDirB: string, relPath: string, payload: unknown): void {
  const json = JSON.stringify(payload);
  for (const base of [apiDirA, apiDirB]) {
    const target = join(base, relPath);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, json, "utf8");
  }
}

export async function runBuild(rootDir = process.cwd()): Promise<AtlasIndex["stats"]> {
  const dataDir = join(rootDir, "data");
  const rawDir = join(dataDir, "raw");
  const tilesSrc = join(dataDir, "tiles");
  const apiOutData = join(dataDir, "api/v1");
  const webStatic = join(rootDir, "apps/web/static");
  const tilesOutWeb = join(webStatic, "tiles");
  const apiOutWeb = join(webStatic, "api/v1");

  mkdirSync(tilesOutWeb, { recursive: true });
  mkdirSync(join(apiOutData, "dossiers"), { recursive: true });
  mkdirSync(join(apiOutWeb, "dossiers"), { recursive: true });

  const manifest = TileManifestSchema.parse(
    JSON.parse(readFileSync(join(tilesSrc, "manifest.json"), "utf8")),
  );
  const landFile = basename(manifest.base.file);
  copyTileIfChanged(join(tilesSrc, landFile), join(tilesOutWeb, landFile));
  const eras = manifest.eras.map((era) => {
    const file = basename(era.file);
    copyTileIfChanged(join(tilesSrc, file), join(tilesOutWeb, file));
    return { ...era, file: `tiles/${file}` };
  });

  const cities = buildCities(join(rawDir, "chandlerV2.csv"));
  writeJsonDual(apiOutData, apiOutWeb, "cities.json", cities);

  const glottoZip = join(rawDir, "glottolog-cldf-v5.3.zip");
  const peoples = existsSync(glottoZip)
    ? buildBalancedLanguages(parseGlottolog(new Uint8Array(readFileSync(glottoZip))))
    : [];
  writeJsonDual(apiOutData, apiOutWeb, "peoples.json", peoples);

  const clioZip = join(rawDir, "cliopatria-v0.2.0.zip");
  const politiesCount = existsSync(clioZip)
    ? parseCliopatria(new Uint8Array(readFileSync(clioZip))).length
    : eras.reduce((sum, era) => sum + era.featureCount, 0);

  const vaultDir = join(dataDir, "vault");
  const vault = existsSync(join(vaultDir, "pins.sqlite")) ? new Vault(vaultDir) : null;
  const archives = loadPrimaryArchiveExcerpts();
  const { dossiers, beacons, globalArcs } = await buildSeedContent(vault, archives);
  vault?.close();

  for (const dossier of dossiers) {
    const validated = DossierSchema.parse(dossier);
    writeJsonDual(apiOutData, apiOutWeb, `dossiers/${validated.slug}.json`, validated);
  }

  const index = AtlasIndexSchema.parse({
    generatedAt: new Date().toISOString(),
    stats: {
      politiesCount,
      citiesCount: cities.length,
      languagesCount: peoples.length,
      dossiersCount: dossiers.length,
      beaconsCount: beacons.length,
    },
    tiles: { landFile: `tiles/${landFile}`, eras },
    beacons,
    globalArcs,
    dossiers: dossiers.map(summarizeDossier),
  });
  writeJsonDual(apiOutData, apiOutWeb, "atlas-index.json", index);

  console.log(
    `Build OK (${archives.sourceMode}): ${politiesCount} polities · ${cities.length} cities · ${peoples.length} languages · ${dossiers.length} dossiers · ${beacons.length} beacons`,
  );
  return index.stats;
}
