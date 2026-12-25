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
  type Coords,
  type CultureWork,
  cellToTileKey,
  coordsToCell,
  type Dossier,
  type EntitySummary,
  formatYearSpan,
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
  type StaticSearchDoc,
  type YearZeitgeist,
} from "@palimpsest/schema";
import {
  type CliopatriaPolitySeed,
  type CliopatriaStratigraphy,
  compileCliopatriaStratigraphy,
  type IndexedAksharaTable,
  type IndexedLetter,
  withSupplementalPolities,
} from "../sources/index.ts";
import { CULTURE_SCHEMA_SQL, writeCultureD1Chunks } from "./culture-d1.ts";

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

const SCHEMA_SQL = [
  "DROP TABLE IF EXISTS search_fts;",
  "DROP TABLE IF EXISTS search_docs;",
  "DROP TABLE IF EXISTS dossiers_geo;",
  "DROP TABLE IF EXISTS archives_geo;",
  "DROP TABLE IF EXISTS languages_geo;",
  "DROP TABLE IF EXISTS cities_geo;",
  "DROP TABLE IF EXISTS ground_cells;",
  "DROP TABLE IF EXISTS polities;",
  "CREATE TABLE polities (id INTEGER PRIMARY KEY, slug TEXT, name TEXT NOT NULL, from_year INTEGER NOT NULL, to_year INTEGER NOT NULL, peak_year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, max_area_km2 REAL NOT NULL, qid TEXT, native_label TEXT, summary TEXT, dossier_slug TEXT, entity_slug TEXT);",
  "CREATE TABLE ground_cells (cell_id INTEGER PRIMARY KEY, strata_json TEXT NOT NULL);",
  "CREATE TABLE cities_geo (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, country TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, ended_year INTEGER, samples_json TEXT NOT NULL, dossier_slug TEXT, entity_slug TEXT);",
  "CREATE INDEX idx_cities_geo_lat_lon ON cities_geo(lat, lon);",
  "CREATE TABLE languages_geo (id TEXT PRIMARY KEY, name TEXT NOT NULL, family TEXT NOT NULL, macroarea TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, active_from INTEGER, active_to INTEGER, is_homeland INTEGER NOT NULL);",
  "CREATE INDEX idx_languages_geo_lat_lon ON languages_geo(lat, lon);",
  "CREATE TABLE archives_geo (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, year INTEGER NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL, dossier_slug TEXT, entity_slug TEXT);",
  "CREATE INDEX idx_archives_geo_lat_lon ON archives_geo(lat, lon);",
  "CREATE TABLE dossiers_geo (slug TEXT PRIMARY KEY, title TEXT NOT NULL, subtitle TEXT NOT NULL, era_label TEXT NOT NULL, focal_year INTEGER NOT NULL, region TEXT NOT NULL, lon REAL NOT NULL, lat REAL NOT NULL);",
  "CREATE INDEX idx_dossiers_geo_lat_lon ON dossiers_geo(lat, lon);",
  "CREATE TABLE search_docs (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, body TEXT NOT NULL, slug TEXT, dossier_slug TEXT, entity_slug TEXT, region TEXT, year_start INTEGER, year_end INTEGER, lon REAL, lat REAL, qid TEXT, weight REAL NOT NULL);",
  "CREATE INDEX idx_search_docs_kind ON search_docs(kind);",
  "CREATE INDEX idx_search_docs_region ON search_docs(region);",
  "CREATE INDEX idx_search_docs_years ON search_docs(year_start, year_end);",
  "CREATE VIRTUAL TABLE search_fts USING fts5(title, subtitle, body, content='search_docs', content_rowid='rowid', tokenize='porter unicode61 remove_diacritics 2');",
].join("\n");

/** Write a JSON payload identically to both `data/api/v1` and `apps/web/static/api/v1`. */
export function writeJsonDual(
  apiDirA: string,
  apiDirB: string | null,
  relPath: string,
  payload: unknown,
): void {
  const json = JSON.stringify(payload);
  for (const base of apiDirB ? [apiDirA, apiDirB] : [apiDirA]) {
    const target = join(base, relPath);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, json, "utf8");
  }
}

/**
 * Compile Cliopatria stratigraphy (or clean-checkout fallback patches).
 */
export function loadCliopatriaStratigraphy(clioZipPath: string): CliopatriaStratigraphy {
  return existsSync(clioZipPath)
    ? withSupplementalPolities(
        compileCliopatriaStratigraphy(new Uint8Array(readFileSync(clioZipPath))),
      )
    : buildFallbackStratigraphy();
}

export function clearDirectoryFiles(dir: string, ext: string): void {
  mkdirSync(dir, { recursive: true });
  for (const file of readdirSync(dir)) {
    if (file.endsWith(ext)) unlinkSync(join(dir, file));
  }
}

/** Write static `polities-index.json`, sharded `ground/<tileKey>.json`, and `ground/manifest.json`. */
export function writeGroundStaticArtifacts(
  apiDirA: string,
  apiDirB: string | null,
  polities: readonly PolityIndexEntry[],
  cells: ReadonlyMap<number, number[]>,
): void {
  clearDirectoryFiles(join(apiDirA, "ground"), ".json");
  if (apiDirB) clearDirectoryFiles(join(apiDirB, "ground"), ".json");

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

/** The names a dossier carries: its voices, contemporaries, rulers, things and linked places. */
export function dossierNames(d: Dossier): string {
  return [
    ...new Set([
      ...d.voices.flatMap((v) => [v.author, v.title]),
      ...d.contemporaries.map((c) => c.name),
      ...d.dynastyTree.map((n) => n.name),
      ...d.entities.map((e) => e.name),
      ...d.connections.flatMap((a) => [a.label, a.from.name, a.to.name]),
    ]),
  ].join(" · ");
}

export interface D1BundleInput {
  index: AtlasIndex;
  /** Everyone and everything named inside each dossier, so a quoted voice can be searched for. */
  dossierNames?: ReadonlyMap<string, string>;
  trails: readonly OriginTrail[];
  entitySummaries: readonly EntitySummary[];
  polities: readonly PolityIndexEntry[];
  cities: readonly HistoricalCity[];
  languages: readonly LanguagePoint[];
  archives: ArchivesIndex;
  allLetters: readonly IndexedLetter[];
  allTables: readonly IndexedAksharaTable[];
  cells: ReadonlyMap<number, number[]>;
  cultureWorks?: readonly CultureWork[] | undefined;
  cultureZeitgeists?: readonly YearZeitgeist[] | undefined;
  /** Documents built elsewhere (People of the Age). */
  extraDocs?: readonly StaticSearchDoc[] | undefined;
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

function isNavigableSearchDoc(doc: StaticSearchDoc): boolean {
  return Boolean(doc.slug || doc.dossierSlug || doc.entitySlug || doc.coords);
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
  // The curated records come second, so one of them wins over a profile of the same person.
  for (const doc of [...(input.extraDocs ?? []), ...baseDocs]) {
    const names = doc.kind === "dossier" && doc.slug && input.dossierNames?.get(doc.slug);
    byId.set(doc.id, names ? { ...doc, body: `${doc.body} ${names}` } : doc);
  }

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
  return [...byId.values()].filter(isNavigableSearchDoc);
}

function buildMetaSql(input: D1BundleInput): { sql: string; indexedDocs: number } {
  const lines: string[] = [];

  appendBatchedInserts(
    lines,
    "INSERT INTO polities (id, slug, name, from_year, to_year, peak_year, lon, lat, max_area_km2, qid, native_label, summary, dossier_slug, entity_slug)",
    input.polities.map(
      (p) =>
        `(${sqlNum(p.id)},${sqlText(p.slug)},${sqlText(p.name)},${sqlNum(p.from)},${sqlNum(p.to)},${sqlNum(p.peakYear)},${sqlNum(p.coords[0])},${sqlNum(p.coords[1])},${sqlNum(p.maxAreaKm2)},${sqlText(p.qid)},${sqlText(p.nativeLabel)},${sqlText(p.summary)},${sqlText(p.dossierSlug)},${sqlText(p.entitySlug)})`,
    ),
    50,
  );

  appendBatchedInserts(
    lines,
    "INSERT INTO cities_geo (name, country, lon, lat, ended_year, samples_json, dossier_slug, entity_slug)",
    input.cities.map(
      (c) =>
        `(${sqlText(c.name)},${sqlText(c.country)},${sqlNum(c.coords[0])},${sqlNum(c.coords[1])},${sqlNum(c.endedYear)},${sqlText(JSON.stringify(c.samples))},${sqlText(c.dossierSlug)},${sqlText(c.entitySlug)})`,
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
  writeFileSync(join(d1Dir, "schema.sql"), `${SCHEMA_SQL}\n${CULTURE_SCHEMA_SQL}\n`, "utf8");

  const meta = buildMetaSql(input);
  writeFileSync(join(d1Dir, "seed-meta.sql"), meta.sql, "utf8");
  const groundFiles = writeGroundSqlChunks(d1Dir, input.cells);
  const cultureFiles = writeCultureD1Chunks(
    d1Dir,
    input.cultureWorks ?? [],
    input.cultureZeitgeists ?? [],
  );

  const files = ["schema.sql", "seed-meta.sql", ...groundFiles, ...cultureFiles];
  const manifest = {
    files,
    indexedDocs: meta.indexedDocs,
    groundCells: input.cells.size,
  };
  writeFileSync(join(d1Dir, "manifest.json"), JSON.stringify(manifest), "utf8");
  return { indexedDocs: meta.indexedDocs, groundCells: input.cells.size };
}

/** Resolve ordered Cliopatria sovereignty strata labels overlapping a `(lon, lat)` coordinate. */
export function extractCoordsStrata(
  coords: Coords,
  cells: ReadonlyMap<number, number[]>,
  politiesById: ReadonlyMap<number, CliopatriaPolitySeed>,
  limit = 14,
): string[] {
  const packed = cells.get(coordsToCell(coords).cellId);
  if (!packed) return [];
  const seen = new Map<string, [number, number]>();
  for (let i = 0; i + 2 < packed.length; i += 3) {
    const id = packed[i];
    const from = packed[i + 1];
    const to = packed[i + 2];
    if (id === undefined || from === undefined || to === undefined) continue;
    const pol = politiesById.get(id);
    if (!pol) continue;
    const cur = seen.get(pol.name);
    if (!cur) seen.set(pol.name, [from, to]);
    else seen.set(pol.name, [Math.min(cur[0], from), Math.max(cur[1], to)]);
  }
  return [...seen.entries()]
    .sort((a, b) => a[1][0] - b[1][0])
    .slice(0, limit)
    .map(([name, [from, to]]) => `${name} (${formatYearSpan(from, to)})`);
}
