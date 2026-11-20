import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
  type ArchivesIndex,
  type AtlasIndex,
  buildStaticSearchCorpus,
  cellToTileKey,
  type Dossier,
  type EntitySummary,
  GROUND_GRID_STEP,
  GROUND_NX,
  GROUND_NY,
  GROUND_TILE_DEG,
  GroundManifestSchema,
  GroundTileSchema,
  type HistoricalCity,
  type LanguagePoint,
  MUSEUM_PROVIDER_LABELS,
  neighborCellIds,
  type OriginTrail,
  PolitiesIndexSchema,
  type PolityIndexEntry,
  PolityIndexEntrySchema,
  type Qid,
  type StaticSearchDoc,
} from "@atlas/schema";
import {
  type CliopatriaPolitySeed,
  type CliopatriaStratigraphy,
  compileCliopatriaStratigraphy,
  type IndexedAksharaTable,
  type IndexedLetter,
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
  type WikidataSummary,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

const FALLBACK_POLITIES: readonly CliopatriaPolitySeed[] = [
  {
    id: 0,
    name: "Mughal Empire",
    from: 1526,
    to: 1857,
    peakYear: 1700,
    coords: [77.21, 28.65],
    maxAreaKm2: 4000000,
    qid: "Q33296",
  },
  {
    id: 1,
    name: "Vijayanagara Empire",
    from: 1336,
    to: 1646,
    peakYear: 1520,
    coords: [76.46, 15.335],
    maxAreaKm2: 360000,
    qid: "Q167639",
  },
  {
    id: 2,
    name: "Byzantine Empire",
    from: 330,
    to: 1453,
    peakYear: 555,
    coords: [28.98, 41.01],
    maxAreaKm2: 2700000,
    qid: "Q12544",
  },
  {
    id: 3,
    name: "Mali Empire",
    from: 1226,
    to: 1670,
    peakYear: 1325,
    coords: [-3.01, 16.77],
    maxAreaKm2: 1100000,
    qid: "Q184536",
  },
  {
    id: 4,
    name: "Mamluk Sultanate",
    from: 1250,
    to: 1517,
    peakYear: 1450,
    coords: [31.26, 30.03],
    maxAreaKm2: 2100000,
    qid: "Q282428",
  },
  {
    id: 5,
    name: "Aztec Empire",
    from: 1428,
    to: 1521,
    peakYear: 1519,
    coords: [-99.13, 19.43],
    maxAreaKm2: 220000,
    qid: "Q2608489",
  },
  {
    id: 6,
    name: "Inca Empire",
    from: 1438,
    to: 1533,
    peakYear: 1532,
    coords: [-71.97, -13.52],
    maxAreaKm2: 2000000,
    qid: "Q28573",
  },
  {
    id: 7,
    name: "Ryukyu Kingdom",
    from: 1429,
    to: 1879,
    peakYear: 1453,
    coords: [127.68, 26.21],
    maxAreaKm2: 2271,
    qid: "Q28025",
  },
  {
    id: 8,
    name: "Roman Empire",
    from: -27,
    to: 395,
    peakYear: 117,
    coords: [12.496, 41.903],
    maxAreaKm2: 5000000,
    qid: "Q2277",
  },
  {
    id: 9,
    name: "Kingdom of Mysore",
    from: 1399,
    to: 1947,
    peakYear: 1792,
    coords: [76.68, 12.42],
    maxAreaKm2: 205000,
    qid: "Q237170",
  },
  {
    id: 10,
    name: "Tokugawa Shogunate",
    from: 1603,
    to: 1868,
    peakYear: 1615,
    coords: [139.767, 35.681],
    maxAreaKm2: 370000,
    qid: "Q205662",
  },
  {
    id: 11,
    name: "Kingdom of Kongo",
    from: 1390,
    to: 1914,
    peakYear: 1526,
    coords: [14.25, -6.27],
    maxAreaKm2: 129400,
    qid: "Q796583",
  },
];

const POLITY_DOSSIER_QIDS = new Map<Qid, string>([
  ["Q2277", "muziris-red-sea-60"],
  ["Q237170", "mysore-malabar-1792"],
  ["Q205662", "hirado-ayutthaya-1615"],
  ["Q796583", "kongo-atlantic-1526"],
  ["Q12560", "panipat-mohacs-1526"],
  ["Q484195", "samarkand-herat-1445"],
  ["Q9903", "ryukyu-ming-1453"],
  ["Q35355", "uruk-indus-2100bce"],
  ["Q42534", "uruk-indus-2100bce"],
  ["Q2320005", "alexandria-maurya-250bce"],
  ["Q62943", "alexandria-maurya-250bce"],
  ["Q9683", "changan-sogdiana-750"],
  ["Q12536", "baghdad-house-of-wisdom-830"],
  ["Q171740", "cordoba-al-andalus-965"],
  ["Q6806806", "srivijaya-chola-1025"],
  ["Q234197", "srivijaya-chola-1025"],
  ["Q201705", "angkor-khmer-1190"],
  ["Q12557", "karakorum-pax-mongolica-1254"],
  ["Q161205", "isfahan-silk-1615"],
  ["Q478805", "cahokia-mississippi-1150"],
]);

const NATIVE_LANG_ORDER = ["zh", "ar", "hi", "ta", "ja", "fa", "bn", "es", "sw", "mul"] as const;

const SCHEMA_SQL = [
  "DROP TABLE IF EXISTS search_fts;",
  "DROP TABLE IF EXISTS search_docs;",
  "DROP TABLE IF EXISTS dossiers_geo;",
  "DROP TABLE IF EXISTS archives_geo;",
  "DROP TABLE IF EXISTS languages_geo;",
  "DROP TABLE IF EXISTS cities_geo;",
  "DROP TABLE IF EXISTS ground_cells;",
  "DROP TABLE IF EXISTS polities;",
  "CREATE TABLE polities (id INTEGER PRIMARY KEY, name TEXT NOT NULL, from_year INTEGER NOT NULL, to_year INTEGER NOT NULL, peak_year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, max_area_km2 REAL NOT NULL, qid TEXT, native_label TEXT, summary TEXT, dossier_slug TEXT, entity_slug TEXT);",
  "CREATE TABLE ground_cells (cell_id INTEGER PRIMARY KEY, strata_json TEXT NOT NULL);",
  "CREATE TABLE cities_geo (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, country TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, ended_year INTEGER, samples_json TEXT NOT NULL);",
  "CREATE INDEX idx_cities_geo_lat_lon ON cities_geo(lat, lon);",
  "CREATE TABLE languages_geo (id TEXT PRIMARY KEY, name TEXT NOT NULL, family TEXT NOT NULL, macroarea TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, active_from INTEGER, active_to INTEGER, is_homeland INTEGER NOT NULL);",
  "CREATE INDEX idx_languages_geo_lat_lon ON languages_geo(lat, lon);",
  "CREATE TABLE archives_geo (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, dossier_slug TEXT, entity_slug TEXT);",
  "CREATE INDEX idx_archives_geo_lat_lon ON archives_geo(lat, lon);",
  "CREATE TABLE dossiers_geo (slug TEXT PRIMARY KEY, title TEXT NOT NULL, subtitle TEXT NOT NULL, era_label TEXT NOT NULL, focal_year INTEGER NOT NULL, region TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL);",
  "CREATE TABLE search_docs (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, body TEXT NOT NULL, slug TEXT, dossier_slug TEXT, entity_slug TEXT, region TEXT, year_start INTEGER, year_end INTEGER, lon REAL, lat REAL, qid TEXT, weight REAL NOT NULL);",
  "CREATE INDEX idx_search_docs_kind ON search_docs(kind);",
  "CREATE INDEX idx_search_docs_region ON search_docs(region);",
  "CREATE INDEX idx_search_docs_years ON search_docs(year_start, year_end);",
  "CREATE VIRTUAL TABLE search_fts USING fts5(title, subtitle, body, content='search_docs', content_rowid='rowid', tokenize='porter unicode61 remove_diacritics 2');",
].join("\n");

/** Write a JSON payload identically to both `data/api/v1` and `apps/web/static/api/v1`. */
export function writeJsonDual(
  apiDirA: string,
  apiDirB: string,
  relPath: string,
  payload: unknown,
): void {
  const json = JSON.stringify(payload);
  for (const base of [apiDirA, apiDirB]) {
    const target = join(base, relPath);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, json, "utf8");
  }
}

function normalizeName(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildFallbackStratigraphy(): CliopatriaStratigraphy {
  const rawCells = new Map<number, [number, number, number][]>();
  for (const polity of FALLBACK_POLITIES) {
    for (const cellId of neighborCellIds(polity.coords, 1)) {
      const list = rawCells.get(cellId) ?? [];
      list.push([polity.id, polity.from, polity.to]);
      rawCells.set(cellId, list);
    }
  }
  const cells = new Map<number, number[]>();
  for (const [cellId, entries] of rawCells) {
    entries.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
    const packed: number[] = [];
    for (const [id, from, to] of entries) packed.push(id, from, to);
    cells.set(cellId, packed);
  }
  return { featureCount: 0, polities: [...FALLBACK_POLITIES], cells };
}

function trimSummarySentences(raw: string | undefined, maxChars = 220): string | undefined {
  const clean = raw?.replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  if (clean.length <= maxChars) return clean;
  const sentences = clean.match(/[^.!?]+[.!?]+(?=\s|$)/g);
  if (sentences?.[0]) {
    const first = sentences[0].trim();
    const second = sentences[1]?.trim();
    if (second && first.length + 1 + second.length <= maxChars) return `${first} ${second}`;
    if (first.length <= maxChars) return first;
  }
  const slice = clean.slice(0, maxChars);
  const space = slice.lastIndexOf(" ");
  const cut = space > 60 ? slice.slice(0, space) : slice.slice(0, maxChars - 1);
  return `${cut.trim()}…`;
}

function pickNativeLabel(
  wd: WikidataSummary | undefined,
  polityName: string,
  entityNative?: string,
): string | undefined {
  if (wd) {
    for (const lang of NATIVE_LANG_ORDER) {
      const val = wd.nativeLabels[lang]?.trim();
      if (val && val !== polityName) return val;
    }
  }
  const trimmed = entityNative?.trim();
  return trimmed && trimmed !== polityName ? trimmed : undefined;
}

interface LinkIndex {
  entityByQid: Map<Qid, EntitySummary>;
  entityByName: Map<string, EntitySummary>;
  dossierByQid: Map<Qid, string>;
  dossierByName: Map<string, string>;
  dossierSlugs: Set<string>;
}

function indexEntities(entitySummaries: readonly EntitySummary[]) {
  const entityByQid = new Map<Qid, EntitySummary>();
  const entityByName = new Map<string, EntitySummary>();
  for (const e of entitySummaries) {
    if (e.qid) entityByQid.set(e.qid, e);
    if (e.kind !== "polity") continue;
    entityByName.set(normalizeName(e.name), e);
    for (const alias of e.aliases ?? []) entityByName.set(normalizeName(alias), e);
  }
  return { entityByQid, entityByName };
}

function indexDossiers(dossiers: readonly Dossier[]) {
  const dossierByQid = new Map<Qid, string>();
  const dossierByName = new Map<string, string>();
  const dossierSlugs = new Set<string>();
  for (const d of dossiers) {
    dossierSlugs.add(d.slug);
    for (const card of d.entities) {
      if (card.qid && !dossierByQid.has(card.qid)) dossierByQid.set(card.qid, d.slug);
      const norm = normalizeName(card.name);
      if (norm && !dossierByName.has(norm)) dossierByName.set(norm, d.slug);
    }
  }
  return { dossierByQid, dossierByName, dossierSlugs };
}

function createLinkIndex(
  dossiers: readonly Dossier[],
  entitySummaries: readonly EntitySummary[],
): LinkIndex {
  return { ...indexEntities(entitySummaries), ...indexDossiers(dossiers) };
}

async function readVaultPolityEnrichment(
  vault: Vault | null,
  qid: Qid | undefined,
): Promise<{ wd?: WikidataSummary; wpSummary?: string }> {
  if (!vault || !qid) return {};
  const wdHit = await vault.get("wikidata", qid);
  if (wdHit.status !== "hit") return {};
  const wd = summarizeWikidataEntity(parseWikidataEntity(wdHit.bytes));
  const enTitle = wd.sitelinks.enwiki;
  if (!enTitle) return { wd };
  const wpHit = await vault.get("wikipedia", `en:${enTitle}`);
  if (wpHit.status !== "hit") return { wd };
  const wp = parseWikipediaBundle(wpHit.bytes, "en");
  const lead = wp.leadParagraphs[0]?.text ?? wp.leadParagraphs[1]?.text ?? wp.shortDescription;
  const wpSummary = trimSummarySentences(lead, 220);
  return wpSummary ? { wd, wpSummary } : { wd };
}

async function enrichSinglePolity(
  seed: CliopatriaPolitySeed,
  vault: Vault | null,
  links: LinkIndex,
): Promise<PolityIndexEntry> {
  const norm = normalizeName(seed.name);
  const entity =
    (seed.qid ? links.entityByQid.get(seed.qid) : undefined) ?? links.entityByName.get(norm);
  const rawDossier =
    entity?.primaryDossierSlug ??
    (seed.qid ? links.dossierByQid.get(seed.qid) : undefined) ??
    links.dossierByName.get(norm) ??
    (seed.qid ? POLITY_DOSSIER_QIDS.get(seed.qid) : undefined);
  const dossierSlug = rawDossier && links.dossierSlugs.has(rawDossier) ? rawDossier : undefined;

  const { wd, wpSummary } = await readVaultPolityEnrichment(vault, seed.qid);
  const nativeLabel = pickNativeLabel(wd, seed.name, entity?.nativeLabel);
  const summary =
    wpSummary ??
    trimSummarySentences(wd?.description, 220) ??
    trimSummarySentences(entity?.shortBlurb, 220);

  return PolityIndexEntrySchema.parse({
    id: seed.id,
    name: seed.name,
    from: seed.from,
    to: seed.to,
    peakYear: seed.peakYear,
    coords: seed.coords,
    maxAreaKm2: seed.maxAreaKm2,
    ...(seed.qid ? { qid: seed.qid } : {}),
    ...(nativeLabel ? { nativeLabel } : {}),
    ...(summary ? { summary } : {}),
    ...(dossierSlug ? { dossierSlug } : {}),
    ...(entity ? { entitySlug: entity.slug } : {}),
  });
}

/**
 * Compile Cliopatria stratigraphy (or clean-checkout fallback patches), enrich polities from vault,
 * and link matching dossiers and entity records.
 */
export async function buildGroundAndPolities(
  clioZipPath: string,
  vault: Vault | null,
  dossiers: readonly Dossier[],
  entitySummaries: readonly EntitySummary[],
): Promise<{
  featureCount: number;
  polities: PolityIndexEntry[];
  cells: Map<number, number[]>;
}> {
  const strat = existsSync(clioZipPath)
    ? compileCliopatriaStratigraphy(new Uint8Array(readFileSync(clioZipPath)))
    : buildFallbackStratigraphy();
  const links = createLinkIndex(dossiers, entitySummaries);
  const polities: PolityIndexEntry[] = [];
  for (const seed of strat.polities) {
    polities.push(await enrichSinglePolity(seed, vault, links));
  }
  return { featureCount: strat.featureCount, polities, cells: strat.cells };
}

function clearDirectoryFiles(dir: string, ext: string): void {
  mkdirSync(dir, { recursive: true });
  for (const file of readdirSync(dir)) {
    if (file.endsWith(ext)) unlinkSync(join(dir, file));
  }
}

/** Write static `polities-index.json`, sharded `ground/<tileKey>.json`, and `ground/manifest.json`. */
export function writeGroundStaticArtifacts(
  apiDirA: string,
  apiDirB: string,
  polities: readonly PolityIndexEntry[],
  cells: ReadonlyMap<number, number[]>,
): void {
  clearDirectoryFiles(join(apiDirA, "ground"), ".json");
  clearDirectoryFiles(join(apiDirB, "ground"), ".json");

  const validatedPolities = PolitiesIndexSchema.parse(polities);
  writeJsonDual(apiDirA, apiDirB, "polities-index.json", validatedPolities);

  const shards = new Map<string, Record<string, number[]>>();
  for (const [cellId, strata] of cells) {
    const tileKey = cellToTileKey(cellId);
    let bucket = shards.get(tileKey);
    if (!bucket) {
      bucket = {};
      shards.set(tileKey, bucket);
    }
    bucket[String(cellId)] = strata;
  }

  const tiles: Record<string, number> = {};
  for (const [tileKey, tileCells] of [...shards.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const validatedTile = GroundTileSchema.parse({
      schemaVersion: 1,
      tileKey,
      cells: tileCells,
    });
    writeJsonDual(apiDirA, apiDirB, `ground/${tileKey}.json`, validatedTile);
    tiles[tileKey] = Object.keys(tileCells).length;
  }

  const manifest = GroundManifestSchema.parse({
    schemaVersion: 1,
    stepDeg: GROUND_GRID_STEP,
    tileDeg: GROUND_TILE_DEG,
    nx: GROUND_NX,
    ny: GROUND_NY,
    totalCells: cells.size,
    politiesCount: validatedPolities.length,
    tiles,
  });
  writeJsonDual(apiDirA, apiDirB, "ground/manifest.json", manifest);
}

function sqlText(val: string | undefined | null): string {
  if (val === undefined || val === null) return "NULL";
  return `'${val.replace(/\0/g, "").replace(/'/g, "''")}'`;
}

function sqlNum(val: number | undefined | null): string {
  if (val === undefined || val === null || !Number.isFinite(val)) return "NULL";
  return String(val);
}

function appendBatchedInserts(
  lines: string[],
  insertPrefix: string,
  tuples: readonly string[],
  batchSize: number,
): void {
  for (let i = 0; i < tuples.length; i += batchSize) {
    lines.push(`${insertPrefix} VALUES\n${tuples.slice(i, i + batchSize).join(",\n")};`);
  }
}

export interface D1BundleInput {
  index: AtlasIndex;
  trails: readonly OriginTrail[];
  entitySummaries: readonly EntitySummary[];
  polities: readonly PolityIndexEntry[];
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archives: ArchivesIndex;
  allLetters: readonly IndexedLetter[];
  allTables: readonly IndexedAksharaTable[];
  cells: ReadonlyMap<number, number[]>;
}

function buildArchiveGeoRows(archives: ArchivesIndex): string[] {
  const byId = new Map<string, string>();
  for (const p of archives.postmarkDispatches) {
    const title = p.recipient ? `${p.sender} → ${p.recipient}` : p.sender;
    const sub = `${p.dateline} · ${p.origin.name}`;
    byId.set(
      p.id,
      `(${sqlText(p.id)},'postmark',${sqlText(title)},${sqlText(sub)},${sqlNum(p.year)},${sqlNum(p.origin.coords[0])},${sqlNum(p.origin.coords[1])},${sqlText(p.dossierSlug)},NULL)`,
    );
  }
  for (const b of archives.aksharaBooks) {
    const sub = `${b.authors[0] ?? "Project Akshara"} (${b.publicationYear}) · ${b.tablesCount} tables`;
    byId.set(
      b.bookId,
      `(${sqlText(b.bookId)},'akshara-book',${sqlText(b.title)},${sqlText(sub)},${sqlNum(b.focalYear)},${sqlNum(b.coords[0])},${sqlNum(b.coords[1])},${sqlText(b.linkedDossierSlug)},NULL)`,
    );
  }
  for (const a of archives.museumArtifacts) {
    const sub = `${MUSEUM_PROVIDER_LABELS[a.provider]} · ${a.dateLabel} · ${a.origin.name}`;
    byId.set(
      a.id,
      `(${sqlText(a.id)},'artifact',${sqlText(a.title)},${sqlText(sub)},${sqlNum(a.focalYear)},${sqlNum(a.origin.coords[0])},${sqlNum(a.origin.coords[1])},${sqlText(a.dossierSlug)},${sqlText(a.entitySlug)})`,
    );
  }
  return [...byId.values()];
}

function toLetterSearchDoc(l: IndexedLetter): StaticSearchDoc {
  const parties = l.recipient ? `${l.sender} → ${l.recipient}` : l.sender;
  const placePart = l.origin ? ` · ${l.origin.name}` : "";
  return {
    id: `letter:${l.id}`,
    kind: "letter",
    title: parties,
    subtitle: `${l.dateline}${placePart} · ${l.volumeTitle}`,
    ...(l.dossierSlug ? { dossierSlug: l.dossierSlug } : {}),
    region: l.region,
    ...(l.year !== undefined ? { year: l.year } : {}),
    ...(l.origin ? { coords: l.origin.coords } : {}),
    body: `${l.origin?.name ?? ""} ${l.incipit}`.trim(),
    weight: 1.9,
  };
}

function toTableSearchDoc(t: IndexedAksharaTable): StaticSearchDoc {
  const folio = t.printedFolio ? ` · folio ${t.printedFolio}` : "";
  const verified = t.arithmeticVerified ? " · verified" : "";
  return {
    id: `table:${t.id}`,
    kind: "table",
    title: t.caption,
    subtitle: `${t.bookTitle}${folio}${verified}`,
    ...(t.dossierSlug ? { dossierSlug: t.dossierSlug } : {}),
    region: t.region,
    year: t.focalYear,
    coords: t.coords,
    body: `${t.bookTitle} ${t.caption} ${t.printedFolio ?? ""} archival statistical table`.trim(),
    weight: 1.8,
  };
}

function buildAllSearchDocs(input: D1BundleInput): StaticSearchDoc[] {
  const byId = new Map<string, StaticSearchDoc>();
  const baseDocs = buildStaticSearchCorpus({
    index: input.index,
    trails: input.trails,
    entities: input.entitySummaries,
    polities: input.polities,
    cities: input.cities,
    languages: input.languages,
    archives: input.archives,
  });
  for (const doc of baseDocs) byId.set(doc.id, doc);

  for (const l of input.allLetters) {
    const id = `letter:${l.id}`;
    const existing = byId.get(id);
    if (existing) {
      if (!existing.region) existing.region = l.region;
      continue;
    }
    byId.set(id, toLetterSearchDoc(l));
  }

  for (const t of input.allTables) {
    const id = `table:${t.id}`;
    if (!byId.has(id)) byId.set(id, toTableSearchDoc(t));
  }
  return [...byId.values()];
}

function buildMetaSql(input: D1BundleInput): { sql: string; indexedDocs: number } {
  const lines: string[] = [];

  appendBatchedInserts(
    lines,
    "INSERT INTO polities (id, name, from_year, to_year, peak_year, lon, lat, max_area_km2, qid, native_label, summary, dossier_slug, entity_slug)",
    input.polities.map(
      (p) =>
        `(${sqlNum(p.id)},${sqlText(p.name)},${sqlNum(p.from)},${sqlNum(p.to)},${sqlNum(p.peakYear)},${sqlNum(p.coords[0])},${sqlNum(p.coords[1])},${sqlNum(p.maxAreaKm2)},${sqlText(p.qid)},${sqlText(p.nativeLabel)},${sqlText(p.summary)},${sqlText(p.dossierSlug)},${sqlText(p.entitySlug)})`,
    ),
    50,
  );

  appendBatchedInserts(
    lines,
    "INSERT INTO cities_geo (name, country, lon, lat, ended_year, samples_json)",
    input.cities.map(
      (c) =>
        `(${sqlText(c.name)},${sqlText(c.country)},${sqlNum(c.coords[0])},${sqlNum(c.coords[1])},${sqlNum(c.endedYear)},${sqlText(JSON.stringify(c.samples))})`,
    ),
    50,
  );

  appendBatchedInserts(
    lines,
    "INSERT INTO languages_geo (id, name, family, macroarea, lon, lat, active_from, active_to, is_homeland)",
    input.languages.map(
      (l) =>
        `(${sqlText(l.id)},${sqlText(l.name)},${sqlText(l.family)},${sqlText(l.macroarea)},${sqlNum(l.coords[0])},${sqlNum(l.coords[1])},${sqlNum(l.activeFrom)},${sqlNum(l.activeTo)},${l.isFamilyHomeland ? 1 : 0})`,
    ),
    50,
  );

  appendBatchedInserts(
    lines,
    "INSERT INTO archives_geo (id, kind, title, subtitle, year, lon, lat, dossier_slug, entity_slug)",
    buildArchiveGeoRows(input.archives),
    50,
  );

  appendBatchedInserts(
    lines,
    "INSERT INTO dossiers_geo (slug, title, subtitle, era_label, focal_year, region, lon, lat)",
    input.index.dossiers.map(
      (d) =>
        `(${sqlText(d.slug)},${sqlText(d.title)},${sqlText(d.subtitle)},${sqlText(d.eraLabel)},${sqlNum(d.focalYear)},${sqlText(d.region)},${sqlNum(d.coords[0])},${sqlNum(d.coords[1])})`,
    ),
    50,
  );

  const docs = buildAllSearchDocs(input);
  appendBatchedInserts(
    lines,
    "INSERT INTO search_docs (id, kind, title, subtitle, body, slug, dossier_slug, entity_slug, region, year_start, year_end, lon, lat, qid, weight)",
    docs.map(
      (doc) =>
        `(${sqlText(doc.id)},${sqlText(doc.kind)},${sqlText(doc.title)},${sqlText(doc.subtitle)},${sqlText(doc.body)},${sqlText(doc.slug)},${sqlText(doc.dossierSlug)},${sqlText(doc.entitySlug)},${sqlText(doc.region)},${sqlNum(doc.year)},${sqlNum(doc.yearEnd)},${sqlNum(doc.coords?.[0])},${sqlNum(doc.coords?.[1])},${sqlText(doc.qid)},${sqlNum(doc.weight)})`,
    ),
    50,
  );

  lines.push("INSERT INTO search_fts(search_fts) VALUES('rebuild');");
  return { sql: `${lines.join("\n")}\n`, indexedDocs: docs.length };
}

function writeGroundSqlChunks(d1Dir: string, cells: ReadonlyMap<number, number[]>): string[] {
  const sorted = [...cells.entries()].sort((a, b) => a[0] - b[0]);
  const files: string[] = [];
  const maxRowsPerFile = 8000;

  for (let i = 0; i < sorted.length; i += maxRowsPerFile) {
    const fileIndex = Math.floor(i / maxRowsPerFile) + 1;
    const filename = `seed-ground-${String(fileIndex).padStart(2, "0")}.sql`;
    const slice = sorted.slice(i, i + maxRowsPerFile);
    const lines: string[] = [];
    appendBatchedInserts(
      lines,
      "INSERT INTO ground_cells (cell_id, strata_json)",
      slice.map(([cellId, strata]) => `(${sqlNum(cellId)},${sqlText(JSON.stringify(strata))})`),
      100,
    );
    writeFileSync(join(d1Dir, filename), `${lines.join("\n")}\n`, "utf8");
    files.push(filename);
  }
  return files;
}

/**
 * Emit D1 schema, metadata/FTS5 seed SQL, and chunked ground cell SQL bundles under `data/api/v1/d1/`.
 */
export function writeD1SqlBundle(
  d1Dir: string,
  input: D1BundleInput,
): { indexedDocs: number; groundCells: number } {
  clearDirectoryFiles(d1Dir, ".sql");
  writeFileSync(join(d1Dir, "schema.sql"), `${SCHEMA_SQL}\n`, "utf8");

  const meta = buildMetaSql(input);
  writeFileSync(join(d1Dir, "seed-meta.sql"), meta.sql, "utf8");
  const groundFiles = writeGroundSqlChunks(d1Dir, input.cells);

  const files = ["schema.sql", "seed-meta.sql", ...groundFiles];
  const manifest = {
    files,
    indexedDocs: meta.indexedDocs,
    groundCells: input.cells.size,
  };
  writeFileSync(join(d1Dir, "manifest.json"), JSON.stringify(manifest), "utf8");
  return { indexedDocs: meta.indexedDocs, groundCells: input.cells.size };
}
