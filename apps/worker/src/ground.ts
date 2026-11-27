import {
  type AksharaBookSummary,
  assembleGroundDrill,
  type Coords,
  CoordsSchema,
  cellToCenterCoords,
  type DossierSummary,
  type HistoricalCity,
  haversineKm,
  type LanguagePoint,
  MUSEUM_PROVIDER_LABELS,
  type MuseumArtifact,
  type MuseumProvider,
  neighborCellIds,
  type PolityIndexEntry,
  type PostmarkDispatch,
  type Qid,
  unpackGroundStrata,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { errorResponse, jsonResponse } from "./http.ts";

interface GroundCellRow {
  cell_id: number;
  strata_json: string;
}

interface PolityRow {
  id: number;
  slug: string | null;
  name: string;
  from_year: number;
  to_year: number;
  peak_year: number;
  lon: number;
  lat: number;
  max_area_km2: number;
  qid: string | null;
  native_label: string | null;
  summary: string | null;
  dossier_slug: string | null;
  entity_slug: string | null;
}

interface CityGeoRow {
  name: string;
  country: string;
  lon: number;
  lat: number;
  ended_year: number | null;
  samples_json: string;
  dossier_slug: string | null;
  entity_slug: string | null;
}

interface LanguageGeoRow {
  id: string;
  name: string;
  family: string;
  macroarea: string;
  lon: number;
  lat: number;
  active_from: number | null;
  active_to: number | null;
  is_homeland: number;
}

interface ArchiveGeoRow {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  year: number;
  lon: number;
  lat: number;
  dossier_slug: string | null;
  entity_slug: string | null;
}

interface DossierGeoRow {
  slug: string;
  title: string;
  subtitle: string;
  era_label: string;
  focal_year: number;
  region: string;
  lon: number;
  lat: number;
}

const PROVIDER_BY_LABEL = new Map<string, MuseumProvider>(
  Object.entries(MUSEUM_PROVIDER_LABELS).map(([k, v]) => [v, k as MuseumProvider]),
);

function parseGroundParams(url: URL): { coords: Coords; year: Year } | Response {
  const rawLat = url.searchParams.get("lat");
  const rawLon = url.searchParams.get("lon");
  if (rawLat === null || rawLat.trim() === "" || rawLon === null || rawLon.trim() === "") {
    return errorResponse(400, "Missing lat or lon parameter");
  }
  const coordsRes = CoordsSchema.safeParse([Number(rawLon), Number(rawLat)]);
  if (!coordsRes.success) return errorResponse(400, "Invalid lat/lon coordinates");

  const rawYear = url.searchParams.get("year");
  let year: Year = 1543;
  if (rawYear !== null && rawYear.trim() !== "") {
    const yearRes = YearSchema.safeParse(Number(rawYear));
    if (!yearRes.success) return errorResponse(400, "Invalid year parameter");
    year = yearRes.data;
  }
  return { coords: coordsRes.data, year };
}

function pickBestCell(
  coords: Coords,
  exactCellId: number,
  rows: readonly GroundCellRow[],
): { cellCoords: Coords; snappedKm: number; packed: number[] } {
  const exact = rows.find((r) => r.cell_id === exactCellId);
  if (exact) {
    return {
      cellCoords: cellToCenterCoords(exact.cell_id),
      snappedKm: 0,
      packed: JSON.parse(exact.strata_json) as number[],
    };
  }
  let best: { row: GroundCellRow; center: Coords; dist: number } | undefined;
  for (const row of rows) {
    const center = cellToCenterCoords(row.cell_id);
    const dist = haversineKm(coords, center);
    if (!best || dist < best.dist) {
      best = { row, center, dist };
    }
  }
  if (!best) {
    return {
      cellCoords: cellToCenterCoords(exactCellId),
      snappedKm: 0,
      packed: [],
    };
  }
  return {
    cellCoords: best.center,
    snappedKm: best.dist,
    packed: JSON.parse(best.row.strata_json) as number[],
  };
}

function extractPolityIds(packed: readonly number[]): number[] {
  const ids = new Set<number>();
  for (let i = 0; i + 2 < packed.length; i += 3) {
    const id = packed[i];
    if (id !== undefined) ids.add(id);
  }
  return [...ids];
}

function lonFilterClause(lon: number, lonDelta: number): { sql: string; params: number[] } {
  if (lonDelta >= 180) return { sql: "1 = 1", params: [] };
  const minLon = lon - lonDelta;
  const maxLon = lon + lonDelta;
  if (minLon < -180) return { sql: "(lon >= ? OR lon <= ?)", params: [minLon + 360, maxLon] };
  if (maxLon > 180) return { sql: "(lon >= ? OR lon <= ?)", params: [minLon, maxLon - 360] };
  return { sql: "(lon >= ? AND lon <= ?)", params: [minLon, maxLon] };
}

function mapPolity(row: PolityRow): PolityIndexEntry {
  return {
    id: row.id,
    ...(row.slug ? { slug: row.slug } : {}),
    name: row.name,
    from: row.from_year as Year,
    to: row.to_year as Year,
    peakYear: row.peak_year as Year,
    coords: [row.lon, row.lat],
    maxAreaKm2: row.max_area_km2,
    ...(row.qid ? { qid: row.qid as Qid } : {}),
    ...(row.native_label ? { nativeLabel: row.native_label } : {}),
    ...(row.summary ? { summary: row.summary } : {}),
    ...(row.dossier_slug ? { dossierSlug: row.dossier_slug } : {}),
    ...(row.entity_slug ? { entitySlug: row.entity_slug } : {}),
  };
}

function mapCity(row: CityGeoRow): HistoricalCity {
  return {
    name: row.name,
    country: row.country,
    coords: [row.lon, row.lat],
    samples: JSON.parse(row.samples_json) as [Year, number][],
    ...(row.ended_year !== null ? { endedYear: row.ended_year as Year } : {}),
    ...(row.dossier_slug ? { dossierSlug: row.dossier_slug } : {}),
    ...(row.entity_slug ? { entitySlug: row.entity_slug } : {}),
  };
}

function mapLanguage(row: LanguageGeoRow): LanguagePoint {
  return {
    id: row.id,
    name: row.name,
    family: row.family,
    macroarea: row.macroarea,
    coords: [row.lon, row.lat],
    ...(row.active_from !== null ? { activeFrom: row.active_from as Year } : {}),
    ...(row.active_to !== null ? { activeTo: row.active_to as Year } : {}),
    ...(row.is_homeland ? { isFamilyHomeland: true } : {}),
  };
}

function mapDossier(row: DossierGeoRow): DossierSummary {
  return {
    slug: row.slug,
    kind: "place",
    title: row.title,
    subtitle: row.subtitle,
    eraLabel: row.era_label,
    focalYear: row.focal_year as Year,
    yearSpan: [row.focal_year as Year, row.focal_year as Year],
    region: row.region as WorldRegion,
    coords: [row.lon, row.lat],
    zoom: 5,
    lenses: ["peoples"],
    counts: { connections: 0, dynastyNodes: 0, voices: 0, entities: 0 },
  };
}

function toPostmark(row: ArchiveGeoRow): PostmarkDispatch {
  const sep = row.subtitle.lastIndexOf(" · ");
  const hasSep = sep > 0;
  return {
    id: row.id,
    bookId: row.id,
    volumeTitle: row.title,
    sender: row.title,
    dateline: hasSep ? row.subtitle.slice(0, sep) : row.subtitle,
    year: row.year as Year,
    origin: {
      name: hasSep ? row.subtitle.slice(sep + 3) : row.title,
      coords: [row.lon, row.lat],
    },
    incipit: row.subtitle,
    citationId: "d1",
    ...(row.dossier_slug ? { dossierSlug: row.dossier_slug } : {}),
  };
}

function toAksharaBook(row: ArchiveGeoRow): AksharaBookSummary {
  const match = /^(.+) \((-?\d+)\) · (\d+) tables$/.exec(row.subtitle);
  return {
    bookId: row.id,
    collection: "akshara",
    title: row.title,
    authors: [match?.[1] ?? row.subtitle],
    publicationYear: match?.[2] ? Number(match[2]) : row.year,
    pages: 1,
    tablesCount: match?.[3] ? Number(match[3]) : 0,
    verifiedTablesCount: 0,
    rubricScore: 100,
    focalYear: row.year as Year,
    region: "south-asia",
    coords: [row.lon, row.lat],
    pdBasis: "pd-worldwide",
    sampleTableCaptions: [],
    ...(row.dossier_slug ? { linkedDossierSlug: row.dossier_slug } : {}),
  };
}

function toMuseumArtifact(row: ArchiveGeoRow): MuseumArtifact {
  const parts = row.subtitle.split(" · ");
  const matched = parts[0] ? PROVIDER_BY_LABEL.get(parts[0]) : undefined;
  const provider: MuseumProvider = matched ?? "met";
  return {
    id: row.id,
    provider,
    objectId: row.id,
    kind: "artwork",
    title: row.title,
    creatorOrCulture: row.title,
    dateLabel: matched && parts[1] ? parts[1] : String(row.year),
    yearSpan: [row.year as Year, row.year as Year],
    focalYear: row.year as Year,
    origin: {
      name: matched && parts.length > 2 ? parts.slice(2).join(" · ") : row.title,
      coords: [row.lon, row.lat],
    },
    region: "south-asia",
    medium: "Archive",
    repository: MUSEUM_PROVIDER_LABELS[provider],
    museumUrl: "https://example.org",
    description: row.subtitle,
    citationId: "d1",
    ...(row.dossier_slug ? { dossierSlug: row.dossier_slug } : {}),
    ...(row.entity_slug ? { entitySlug: row.entity_slug } : {}),
  };
}

function mapArchives(rows: readonly ArchiveGeoRow[]): {
  postmarks: PostmarkDispatch[];
  books: AksharaBookSummary[];
  artifacts: MuseumArtifact[];
  subtitlesByKey: Map<string, string>;
} {
  const postmarks: PostmarkDispatch[] = [];
  const books: AksharaBookSummary[] = [];
  const artifacts: MuseumArtifact[] = [];
  const subtitlesByKey = new Map<string, string>();

  for (const row of rows) {
    subtitlesByKey.set(`${row.kind}:${row.id}`, row.subtitle);
    if (row.kind === "postmark") postmarks.push(toPostmark(row));
    else if (row.kind === "akshara-book") books.push(toAksharaBook(row));
    else if (row.kind === "artifact") artifacts.push(toMuseumArtifact(row));
  }
  return { postmarks, books, artifacts, subtitlesByKey };
}

function buildPolityChunks(db: D1Database, polityIds: readonly number[]): D1PreparedStatement[] {
  const stmts: D1PreparedStatement[] = [];
  for (let i = 0; i < polityIds.length; i += 90) {
    const chunk = polityIds.slice(i, i + 90);
    const placeholders = chunk.map(() => "?").join(",");
    stmts.push(
      db
        .prepare(
          `SELECT id, slug, name, from_year, to_year, peak_year, lon, lat, max_area_km2, qid, native_label, summary, dossier_slug, entity_slug FROM polities WHERE id IN (${placeholders})`,
        )
        .bind(...chunk),
    );
  }
  return stmts;
}

export async function handleGroundRequest(url: URL, db: D1Database): Promise<Response> {
  const parsed = parseGroundParams(url);
  if (parsed instanceof Response) return parsed;
  const { coords, year } = parsed;

  const candidates = neighborCellIds(coords, 1);
  const exactCellId = candidates[0] ?? 0;
  const cellPlaceholders = candidates.map(() => "?").join(",");
  const cellRes = await db
    .prepare(`SELECT cell_id, strata_json FROM ground_cells WHERE cell_id IN (${cellPlaceholders})`)
    .bind(...candidates)
    .all<GroundCellRow>();

  const cell = pickBestCell(coords, exactCellId, cellRes.results);
  const polityIds = extractPolityIds(cell.packed);

  const [lon, lat] = coords;
  const latDelta = 5.2;
  const lonDelta = 5.2 / Math.max(0.12, Math.cos((lat * Math.PI) / 180));
  const lonFilter = lonFilterClause(lon, lonDelta);
  const bboxWhere = `WHERE lat >= ? AND lat <= ? AND ${lonFilter.sql}`;
  const bboxParams = [
    Math.max(-90, lat - latDelta),
    Math.min(90, lat + latDelta),
    ...lonFilter.params,
  ];

  const dossierLatDelta = 22;
  const dossierLonDelta = Math.min(180, 22 / Math.max(0.18, Math.cos((lat * Math.PI) / 180)));
  const dossierLonFilter = lonFilterClause(lon, dossierLonDelta);
  const dossierWhere = `WHERE lat >= ? AND lat <= ? AND ${dossierLonFilter.sql}`;
  const dossierParams = [
    Math.max(-90, lat - dossierLatDelta),
    Math.min(90, lat + dossierLatDelta),
    ...dossierLonFilter.params,
  ];

  const batchStmts = [
    db
      .prepare(
        `SELECT name, country, lon, lat, ended_year, samples_json, dossier_slug, entity_slug FROM cities_geo ${bboxWhere}`,
      )
      .bind(...bboxParams),
    db
      .prepare(
        `SELECT id, name, family, macroarea, lon, lat, active_from, active_to, is_homeland FROM languages_geo ${bboxWhere}`,
      )
      .bind(...bboxParams),
    db
      .prepare(
        `SELECT id, kind, title, subtitle, year, lon, lat, dossier_slug, entity_slug FROM archives_geo ${bboxWhere}`,
      )
      .bind(...bboxParams),
    db
      .prepare(
        `SELECT slug, title, subtitle, era_label, focal_year, region, lon, lat FROM dossiers_geo ${dossierWhere}`,
      )
      .bind(...dossierParams),
    ...buildPolityChunks(db, polityIds),
  ];

  const batchRes = await db.batch(batchStmts);
  const cityRows = (batchRes[0]?.results ?? []) as CityGeoRow[];
  const langRows = (batchRes[1]?.results ?? []) as LanguageGeoRow[];
  const archiveRows = (batchRes[2]?.results ?? []) as ArchiveGeoRow[];
  let dossierRows = (batchRes[3]?.results ?? []) as DossierGeoRow[];

  if (dossierRows.length < 4) {
    const fallbackRes = await db
      .prepare(
        "SELECT slug, title, subtitle, era_label, focal_year, region, lon, lat FROM dossiers_geo ORDER BY ((lat - ?) * (lat - ?) + (lon - ?) * (lon - ?)) ASC LIMIT 12",
      )
      .bind(lat, lat, lon, lon)
      .all<DossierGeoRow>();
    dossierRows = fallbackRes.results;
  }

  const politiesById = new Map<number, PolityIndexEntry>();
  for (const res of batchRes.slice(4)) {
    for (const row of res.results as PolityRow[]) {
      politiesById.set(row.id, mapPolity(row));
    }
  }

  const archives = mapArchives(archiveRows);
  const drill = assembleGroundDrill({
    coords,
    cellCoords: cell.cellCoords,
    year,
    source: "d1",
    snappedKm: cell.snappedKm,
    strata: unpackGroundStrata(cell.packed, politiesById, year),
    cities: cityRows.map(mapCity),
    languages: langRows.map(mapLanguage),
    postmarks: archives.postmarks,
    books: archives.books,
    artifacts: archives.artifacts,
    dossiers: dossierRows.map(mapDossier),
  });

  for (const item of drill.nearbyArchives) {
    const rawSubtitle = archives.subtitlesByKey.get(`${item.kind}:${item.id}`);
    if (rawSubtitle) item.subtitle = rawSubtitle;
  }

  return jsonResponse(drill);
}
