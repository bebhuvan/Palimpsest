// OHM bounded extracts (BUILD_PLAN §4 sources/, P3 ㉕a). OpenHistoricalMap's
// Overpass instance is queried at build time only (AGENTS.md), one bounded
// bbox per shipped briefing, a ±25-year window around the place's moment in
// repo-convention years (BCE negative, no year zero — the same rule as
// graph/acquire's isoYearToRepoYear). Raw responses are content-addressed in
// the SnapshotCache and pinned in fixtures/ohm/extracts.json by sha256 + OHM
// database timestamp: upstream drift refuses to cache, never drifts (I6).
// OHM is CC0; attribution ships with the tiles.
import type { SnapshotCache } from "../cache";

export const OHM_SOURCE_ID = "openhistoricalmap";
export const OHM_ENDPOINT = "https://overpass-api.openhistoricalmap.org/api/interpreter";
export const OHM_LOCK_FORMAT = "palimpsest-ohm-extracts-v1";
export const OHM_WINDOW_YEARS = 25;

/** Roughly a ten-kilometre square; the longitude half-width scales with latitude. */
const BBOX_HALF_LAT = 0.045;
const BBOX_HALF_LON = 0.045;
const BBOX_HALF_LON_CAP = 0.09;

const USER_AGENT = "palimpsest-pipeline/0.1 (build-time snapshot fetcher; static history atlas)";
/** Safety cap, not a target. Pinned worst cases 2026-09-18 (`out geom`):
 *  Berlin 1905–1955 is 160,248,243 bytes; New York City 1918–1968 is 56,293,391.
 *  Raw bytes are cache-only (data/raw, gitignored). */
const MAX_BYTES = 256 * 1024 * 1024;
const TIMEOUT_MS = 180_000;
const QUERY_TIMEOUT_S = 180;
const ALLOWED_HOST = "overpass-api.openhistoricalmap.org";

export type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
    redirect?: "error";
  },
) => Promise<Response>;
export interface OhmPlace {
  slug: string;
  label: string;
  /** Repo convention: BCE negative, no year zero. */
  moment: number;
  lon: number;
  lat: number;
}

/** [west, south, east, north], four decimals. */
export type OhmBbox = [number, number, number, number];

export interface OhmExtractRef {
  slug: string;
  label: string;
  moment: number;
  bbox: OhmBbox;
  query: string;
  osmTimestamp: string;
  sha256: string;
  bytes: number;
  counts: { nodes: number; ways: number; relations: number; total: number };
}

export interface OhmExtractLock {
  format: string;
  description: string;
  endpoint: string;
  windowYears: number;
  acquiredAt: string;
  extracts: OhmExtractRef[];
}

export type OhmKind =
  | "building"
  | "road"
  | "rail"
  | "water"
  | "green"
  | "wall"
  | "boundary"
  | "route"
  | "other";

export type OhmGeometry =
  | { type: "Point"; coordinates: [number, number] }
  | { type: "LineString"; coordinates: Array<[number, number]> }
  | { type: "Polygon"; coordinates: Array<Array<[number, number]>> }
  | { type: "MultiLineString"; coordinates: Array<Array<[number, number]>> }
  | { type: "MultiPolygon"; coordinates: Array<Array<Array<[number, number]>>> };

export interface OhmFeature {
  ref: string;
  kind: OhmKind;
  name?: string;
  fromYear: number;
  /** Absent = unknown end, never "still exists". */
  toYear?: number;
  geometry: OhmGeometry;
}

export interface OhmSkips {
  unparsableDate: number;
  noGeometry: number;
  unclosedRings: number;
  innerRings: number;
  /** Chronology/site/route-master containers and unhandled element types. */
  containers: number;
  unnamedOtherNodes: number;
  /** Persons, stop nodes etc. inside line relations: the member is dropped,
   *  the relation's way geometry is kept. */
  memberNoGeometry: number;
}

export interface OhmParseResult {
  timestamp: string;
  counts: { nodes: number; ways: number; relations: number; total: number };
  features: OhmFeature[];
  skipped: OhmSkips;
}

const DESCRIPTION =
  "OpenHistoricalMap bounded Overpass extracts for the shipped briefings " +
  "(±25 years around each place's moment). Raw responses live in data/raw " +
  "(content-addressed); this lock pins each query, its OHM database timestamp " +
  "and the response sha256. Drift refuses; refresh deliberately with " +
  "`ohm acquire --refresh`.";

const round4 = (value: number): number => Math.round(value * 10000) / 10000;
const round6 = (value: number): number => Math.round(value * 1000000) / 1000000;

/** Repo-convention year → signed zero-padded ISO year, no year zero. */
function isoYearString(repoYear: number): string {
  if (!Number.isInteger(repoYear) || repoYear === 0) {
    throw new Error(`ohm: ${repoYear} is not a repo-convention year (no year zero)`);
  }
  const iso = repoYear < 0 ? repoYear + 1 : repoYear;
  const sign = iso < 0 ? "-" : "";
  return sign + String(Math.abs(iso)).padStart(4, "0");
}

/** A bounded square around a place: ~10km north-south, latitude-scaled east-west. */
export function ohmBbox(lon: number, lat: number): OhmBbox {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    throw new Error(`ohm: cannot bound (${lon}, ${lat})`);
  }
  const halfLon = Math.min(BBOX_HALF_LON / Math.cos((lat * Math.PI) / 180), BBOX_HALF_LON_CAP);
  return [
    round4(lon - halfLon),
    round4(lat - BBOX_HALF_LAT),
    round4(lon + halfLon),
    round4(lat + BBOX_HALF_LAT),
  ];
}

/** The canonical bounded query the lock pins: features valid at any year in
 *  [moment−25, moment+25], with the strict upper bound one ISO year later so
 *  dates like "1478-06" fall inside. Windows touching the missing year zero
 *  are anchored to the adjacent years (−1 / 1). */
export function ohmQuery(moment: number, bbox: OhmBbox): string {
  if (!Number.isInteger(moment) || moment === 0) {
    throw new Error(`ohm: moment ${moment} is not a repo-convention year (no year zero)`);
  }
  const [west, south, east, north] = bbox;
  for (const value of bbox) {
    if (!Number.isFinite(value)) throw new Error(`ohm: bbox ${bbox.join(",")} is not finite`);
  }
  if (west >= east || south >= north) throw new Error(`ohm: bbox ${bbox.join(",")} is inverted`);
  const rawLo = moment - OHM_WINDOW_YEARS;
  const rawHi = moment + OHM_WINDOW_YEARS;
  const lo = rawLo === 0 ? 1 : rawLo;
  const isoLo = isoYearString(lo);
  // The strict upper bound is the first ISO year after the window's end. Repo
  // year 0 never exists; hi = 0 (a window ending at the BCE/CE seam) yields the
  // same ISO bound as hi = −1, so no clamp is needed here.
  const isoHiNext = (rawHi < 0 ? rawHi + 1 : rawHi) + 1;
  const isoHiNextString = `${isoHiNext < 0 ? "-" : ""}${String(Math.abs(isoHiNext)).padStart(4, "0")}`;
  return (
    `[out:json][timeout:${QUERY_TIMEOUT_S}];\n` +
    `nwr["start_date"](${south},${west},${north},${east})` +
    `(if: t["start_date"] < "${isoHiNextString}" && (!is_tag("end_date") || t["end_date"] >= "${isoLo}"));\n` +
    "out geom;"
  );
}

const ISO_DATE = /^(-?\d{1,4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

/** ISO 8601 (OHM's convention) → repo-convention year; null when unparsable. */
function parseRepoYear(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const month = match[2] === undefined ? null : Number(match[2]);
  const day = match[3] === undefined ? null : Number(match[3]);
  if (month !== null && (month < 1 || month > 12)) return null;
  if (day !== null && (day < 1 || day > 31)) return null;
  const isoYear = Number(match[1]);
  return isoYear <= 0 ? isoYear - 1 : isoYear;
}

const AREA_KINDS = new Set<OhmKind>(["building", "water", "green"]);

/** One closed kind per feature, by tag priority (the renderer's later grammar). */
function classify(tags: Record<string, string>): OhmKind {
  if (tags.building) return "building";
  if (tags.railway) return "rail";
  if (tags.highway) return "road";
  const natural = tags.natural;
  if (
    tags.waterway ||
    tags.water ||
    natural === "water" ||
    natural === "bay" ||
    natural === "coastline"
  ) {
    return "water";
  }
  if (tags.barrier || tags.historic === "citywalls") return "wall";
  if (tags.boundary) return "boundary";
  if (tags.landuse || tags.leisure || natural === "wood" || natural === "scrub") return "green";
  return "other";
}

type Projected = Array<[number, number]>;

const eqPoint = (a: [number, number], b: [number, number]): boolean =>
  a[0] === b[0] && a[1] === b[1];

const firstOf = (points: Projected): [number, number] => points[0] as [number, number];
const lastOf = (points: Projected): [number, number] =>
  points[points.length - 1] as [number, number];

/** Stitch member ways into closed rings; leftovers are counted, never closed by force. */
function assembleRings(chains: Projected[]): { rings: Projected[]; unclosed: number } {
  const open: Projected[] = [];
  const rings: Projected[] = [];
  for (const chain of chains) {
    if (chain.length < 2) continue;
    if (eqPoint(firstOf(chain), lastOf(chain))) rings.push(chain);
    else open.push([...chain]);
  }
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < open.length; i++) {
      for (let j = i + 1; j < open.length; j++) {
        const a = open[i] as Projected;
        const b = open[j] as Projected;
        const aStart = firstOf(a);
        const aEnd = lastOf(a);
        const bStart = firstOf(b);
        const bEnd = lastOf(b);
        let joined: Projected | null = null;
        if (eqPoint(aEnd, bStart)) joined = [...a, ...b.slice(1)];
        else if (eqPoint(aEnd, bEnd)) joined = [...a, ...[...b].reverse().slice(1)];
        else if (eqPoint(aStart, bEnd)) joined = [...b, ...a.slice(1)];
        else if (eqPoint(aStart, bStart)) {
          const reversed = [...b].reverse();
          joined = [...reversed, ...a.slice(1)];
        }
        if (joined) {
          open[i] = joined;
          open.splice(j, 1);
          merged = true;
          break outer;
        }
      }
    }
  }
  let unclosed = 0;
  for (const chain of open) {
    if (eqPoint(firstOf(chain), lastOf(chain))) rings.push(chain);
    else unclosed += 1;
  }
  return { rings, unclosed };
}

interface RawGeometryPoint {
  lat?: unknown;
  lon?: unknown;
}

function project(points: unknown): Projected | null {
  if (!Array.isArray(points) || points.length === 0) return null;
  const out: Projected = [];
  for (const point of points) {
    const { lat, lon } = (point ?? {}) as RawGeometryPoint;
    if (typeof lat !== "number" || typeof lon !== "number") return null;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    out.push([round6(lon), round6(lat)]);
  }
  return out;
}

/** Parse one bounded Overpass response into dated, closed-kind features. */
export function parseOhmExtract(raw: unknown): OhmParseResult {
  if (typeof raw !== "object" || raw === null) throw new Error("OHM response is not an object");
  const doc = raw as { osm3s?: { timestamp_osm_base?: unknown }; elements?: unknown };
  const timestamp = doc.osm3s?.timestamp_osm_base;
  if (typeof timestamp !== "string" || timestamp.length === 0) {
    throw new Error("OHM response has no osm3s.timestamp_osm_base — refusing (I6)");
  }
  if (!Array.isArray(doc.elements)) throw new Error("OHM response has no elements array");

  const counts = { nodes: 0, ways: 0, relations: 0, total: 0 };
  const skipped: OhmSkips = {
    unparsableDate: 0,
    noGeometry: 0,
    unclosedRings: 0,
    innerRings: 0,
    containers: 0,
    unnamedOtherNodes: 0,
    memberNoGeometry: 0,
  };
  const sorted: Array<{ order: number; id: number; feature: OhmFeature }> = [];

  for (const element of doc.elements) {
    if (typeof element !== "object" || element === null) {
      skipped.containers += 1;
      continue;
    }
    const el = element as {
      type?: unknown;
      id?: unknown;
      tags?: unknown;
      lat?: unknown;
      lon?: unknown;
      geometry?: unknown;
      members?: unknown;
    };
    if (el.type !== "node" && el.type !== "way" && el.type !== "relation") {
      skipped.containers += 1;
      continue;
    }
    if (typeof el.id !== "number" || !Number.isInteger(el.id)) {
      skipped.containers += 1;
      continue;
    }
    const type = el.type;
    counts[`${type}s` as "nodes" | "ways" | "relations"] += 1;
    counts.total += 1;

    const tags = (typeof el.tags === "object" && el.tags !== null ? el.tags : {}) as Record<
      string,
      string
    >;
    const fromYear = parseRepoYear(tags.start_date);
    if (fromYear === null) {
      skipped.unparsableDate += 1;
      continue;
    }
    let toYear: number | undefined;
    if (tags.end_date !== undefined) {
      const parsed = parseRepoYear(tags.end_date);
      if (parsed === null) skipped.unparsableDate += 1;
      else toYear = parsed;
    }

    const name = tags["name:en"] ?? tags.name;
    const kind = type === "relation" && tags.type === "route" ? "route" : classify(tags);
    const ref = `${type[0] ?? "?"}${el.id}`;
    let geometry: OhmGeometry | null = null;

    if (type === "node") {
      if (kind === "other" && !name) {
        skipped.unnamedOtherNodes += 1;
        continue;
      }
      const projected = project([{ lat: el.lat, lon: el.lon }]);
      if (!projected) {
        skipped.noGeometry += 1;
        continue;
      }
      const [lon, lat] = projected[0] as [number, number];
      geometry = { type: "Point", coordinates: [lon, lat] };
    } else if (type === "way") {
      const projected = project(el.geometry);
      if (!projected || projected.length < 2) {
        skipped.noGeometry += 1;
        continue;
      }
      const closed = eqPoint(firstOf(projected), lastOf(projected));
      geometry =
        closed && AREA_KINDS.has(kind)
          ? { type: "Polygon", coordinates: [projected] }
          : { type: "LineString", coordinates: projected };
    } else {
      const relationType = tags.type;
      const members = Array.isArray(el.members)
        ? (el.members as Array<Record<string, unknown>>)
        : [];
      if (relationType === "multipolygon") {
        const outers: Projected[] = [];
        let outerWithoutGeometry = false;
        for (const member of members) {
          const role = typeof member.role === "string" ? member.role : "";
          if (role === "inner") {
            skipped.innerRings += 1;
            continue;
          }
          const projected = project(member.geometry);
          if (!projected) {
            outerWithoutGeometry = true;
            continue;
          }
          outers.push(projected);
        }
        if (outerWithoutGeometry) {
          skipped.noGeometry += 1;
          continue;
        }
        const { rings, unclosed } = assembleRings(outers);
        skipped.unclosedRings += unclosed;
        if (rings.length === 0) {
          if (unclosed === 0) skipped.noGeometry += 1;
          continue;
        }
        geometry =
          rings.length === 1
            ? { type: "Polygon", coordinates: [rings[0]!] }
            : { type: "MultiPolygon", coordinates: rings.map((ring) => [ring]) };
      } else if (
        relationType === "multilinestring" ||
        relationType === "route" ||
        relationType === "boundary"
      ) {
        const lines: Projected[] = [];
        for (const member of members) {
          const projected = project(member.geometry);
          if (!projected) {
            skipped.memberNoGeometry += 1;
            continue;
          }
          lines.push(projected);
        }
        if (lines.length === 0) {
          skipped.noGeometry += 1;
          continue;
        }
        geometry =
          lines.length === 1
            ? { type: "LineString", coordinates: lines[0]! }
            : { type: "MultiLineString", coordinates: lines };
      } else {
        // Chronology/site/route-master containers and unknown relation types:
        // their stages/members duplicate geometry as separate elements.
        skipped.containers += 1;
        continue;
      }
    }

    const feature: OhmFeature = {
      ref,
      kind,
      fromYear,
      ...(toYear !== undefined ? { toYear } : {}),
      geometry,
    };
    if (name) feature.name = name;
    sorted.push({ order: type === "node" ? 0 : type === "way" ? 1 : 2, id: el.id, feature });
  }

  sorted.sort((a, b) => a.order - b.order || a.id - b.id);
  return { timestamp, counts, features: sorted.map((entry) => entry.feature), skipped };
}

// --- acquisition ---

const sha256Hex = (bytes: Uint8Array): string =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

async function fetchOhmQuery(query: string, fetchImpl: FetchLike): Promise<Uint8Array> {
  const url = new URL(OHM_ENDPOINT);
  if (url.protocol !== "https:" || url.hostname !== ALLOWED_HOST) {
    throw new Error(`refusing fetch outside ${ALLOWED_HOST}: ${OHM_ENDPOINT}`);
  }
  const response = await fetchImpl(OHM_ENDPOINT, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`OHM Overpass HTTP ${response.status}`);
  const declaredLength = response.headers.get("content-length");
  if (declaredLength != null && Number(declaredLength) > MAX_BYTES) {
    throw new Error(`OHM Overpass: content-length ${declaredLength} exceeds the ${MAX_BYTES} cap`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) {
    throw new Error(`OHM Overpass: ${bytes.length} bytes exceeds the ${MAX_BYTES} cap`);
  }
  return bytes;
}

function withRetry<T>(
  fetcher: (query: string) => Promise<T>,
  opts: { attempts?: number; delayMs?: number },
): (query: string) => Promise<T> {
  const attempts = opts.attempts ?? 3;
  const delayMs = opts.delayMs ?? 5_000;
  return async (query: string) => {
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await fetcher(query);
      } catch (err) {
        lastError = err;
        if (attempt < attempts)
          await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
      }
    }
    throw lastError;
  };
}

export interface OhmAcquireOptions {
  cache: SnapshotCache;
  places: OhmPlace[];
  prior?: OhmExtractLock | null;
  refresh?: boolean;
  fetchImpl?: FetchLike;
  now?: () => string;
  retry?: { attempts?: number; delayMs?: number };
}

/** Fetch + parse inside one retry boundary: Overpass occasionally serves a
 *  transient HTML error page with HTTP 200, and only a parse catches it. */
async function fetchParsedExtract(
  query: string,
  fetchImpl: FetchLike,
): Promise<{ bytes: Uint8Array; parsed: OhmParseResult }> {
  const bytes = await fetchOhmQuery(query, fetchImpl);
  const parsed = parseOhmExtract(JSON.parse(new TextDecoder().decode(bytes)));
  return { bytes, parsed };
}

/** Acquire every shipped place's bounded extract, cache-first and fail-closed:
 *  the returned lock is the only thing a caller may commit. */
export async function acquireOhmExtracts(opts: OhmAcquireOptions): Promise<OhmExtractLock> {
  const places = [...opts.places].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const seen = new Set<string>();
  for (const place of places) {
    if (!place.slug || seen.has(place.slug))
      throw new Error(`ohm: duplicate place slug ${place.slug}`);
    seen.add(place.slug);
    if (!Number.isInteger(place.moment) || place.moment === 0) {
      throw new Error(`ohm: ${place.slug} moment ${place.moment} is not a repo-convention year`);
    }
  }
  const prior = opts.prior ?? null;
  // `--refresh` re-pins everything, so a stale lock (changed shipped set or
  // moments) must not block its own recovery; the regenerated diff is the
  // review surface. Otherwise the prior lock is the trust anchor and must hold.
  if (prior && !opts.refresh) {
    const problems = ohmProblems(prior, places);
    if (problems.length > 0) throw new Error(`invalid lock: ${problems.join("; ")}`);
  }
  const now = opts.now ?? (() => new Date().toISOString());
  const fetchImpl = opts.fetchImpl ?? (fetch as unknown as FetchLike);
  const fetchQuery = withRetry((query) => fetchParsedExtract(query, fetchImpl), opts.retry ?? {});
  const extracts: OhmExtractRef[] = [];
  let fetchedAny = false;

  for (const place of places) {
    const bbox = ohmBbox(place.lon, place.lat);
    const query = ohmQuery(place.moment, bbox);
    const priorRef = prior?.extracts.find((extract) => extract.slug === place.slug);
    const cached = await opts.cache.get(OHM_SOURCE_ID, place.slug);
    let bytes: Uint8Array;
    let sha256: string;
    let parsed: OhmParseResult;
    let fetched = false;
    if (!opts.refresh && cached) {
      if (priorRef && cached.entry.sha256 !== priorRef.sha256) {
        throw new Error(
          `ohm ${place.slug}: lock pins ${priorRef.sha256}, cache holds ${cached.entry.sha256} — ` +
            "review, then ohm acquire --refresh",
        );
      }
      bytes = cached.bytes;
      sha256 = cached.entry.sha256;
      parsed = parseOhmExtract(JSON.parse(new TextDecoder().decode(bytes)));
    } else {
      const result = await fetchQuery(query);
      bytes = result.bytes;
      parsed = result.parsed;
      sha256 = sha256Hex(bytes);
      if (priorRef && sha256 !== priorRef.sha256 && !opts.refresh) {
        throw new Error(
          `OHM data drifted for ${place.slug}: lock pins ${priorRef.sha256}, upstream now ${sha256} — ` +
            "review, then ohm acquire --refresh (I6)",
        );
      }
      fetched = true;
      fetchedAny = true;
    }
    if (fetched) {
      await opts.cache.put(
        {
          sourceId: OHM_SOURCE_ID,
          recordId: place.slug,
          title: place.label,
          url: OHM_ENDPOINT,
          version: parsed.timestamp,
          retrievedAt: now(),
        },
        bytes,
      );
    }
    extracts.push({
      slug: place.slug,
      label: place.label,
      moment: place.moment,
      bbox,
      query,
      osmTimestamp: parsed.timestamp,
      sha256,
      bytes: bytes.length,
      counts: parsed.counts,
    });
  }

  return {
    format: OHM_LOCK_FORMAT,
    description: DESCRIPTION,
    endpoint: OHM_ENDPOINT,
    windowYears: OHM_WINDOW_YEARS,
    acquiredAt: fetchedAny || !prior ? now() : prior.acquiredAt,
    extracts,
  };
}

/** Offline lock validation (fixtures check): the lock must recompile from its
 *  own fields and cover exactly the shipped briefings' places. */
export function ohmProblems(
  lock: OhmExtractLock,
  shipped: Array<{ slug: string; label: string; moment: number }>,
): string[] {
  const problems: string[] = [];
  if (lock.format !== OHM_LOCK_FORMAT)
    problems.push(`expected format ${OHM_LOCK_FORMAT}, got ${String(lock.format)}`);
  if (lock.endpoint !== OHM_ENDPOINT)
    problems.push(`endpoint must be ${OHM_ENDPOINT}, got ${String(lock.endpoint)}`);
  if (lock.windowYears !== OHM_WINDOW_YEARS)
    problems.push(`windowYears must be ${OHM_WINDOW_YEARS}, got ${String(lock.windowYears)}`);
  if (!lock.acquiredAt) problems.push("acquiredAt missing");
  const extracts = Array.isArray(lock.extracts) ? lock.extracts : [];
  const seen = new Set<string>();
  for (const extract of extracts) {
    const slug = String(extract.slug);
    if (seen.has(slug)) problems.push(`duplicate extract ${slug}`);
    seen.add(slug);
    const momentOk = Number.isInteger(extract.moment) && extract.moment !== 0;
    if (!extract.label) problems.push(`extract ${slug}: label missing`);
    if (!momentOk)
      problems.push(`extract ${slug}: moment ${String(extract.moment)} is not a repo year`);
    let bbox: OhmBbox | null = null;
    if (Array.isArray(extract.bbox) && extract.bbox.length === 4) {
      const [west, south, east, north] = extract.bbox as OhmBbox;
      if (
        west < east &&
        south < north &&
        south >= -90 &&
        north <= 90 &&
        west >= -180 &&
        east <= 180
      ) {
        bbox = extract.bbox as OhmBbox;
      }
    }
    if (!bbox) problems.push(`extract ${slug}: bbox invalid`);
    else if (momentOk && extract.query !== ohmQuery(extract.moment, bbox))
      problems.push(`extract ${slug}: query does not recompile from moment and bbox`);
    if (!extract.osmTimestamp) problems.push(`extract ${slug}: timestamp missing`);
    if (!/^[a-f0-9]{64}$/.test(String(extract.sha256)))
      problems.push(`extract ${slug}: sha256 ${String(extract.sha256)} is not 64 hex chars`);
    if (!Number.isInteger(extract.bytes) || extract.bytes <= 0)
      problems.push(`extract ${slug}: bytes ${String(extract.bytes)} is not positive`);
    const { nodes, ways, relations, total } = extract.counts ?? {};
    const parts = [nodes, ways, relations];
    if (
      !parts.every((n) => Number.isInteger(n)) ||
      total !== (nodes ?? 0) + (ways ?? 0) + (relations ?? 0)
    )
      problems.push(`extract ${slug}: counts are inconsistent`);
  }
  for (const place of shipped) {
    const extract = extracts.find((candidate) => candidate.slug === place.slug);
    if (!extract) problems.push(`no extract for shipped briefing ${place.slug}`);
    else if (extract.moment !== place.moment)
      problems.push(
        `extract ${place.slug}: moment ${extract.moment} disagrees with briefing ${place.moment}`,
      );
  }
  const shippedSlugs = new Set(shipped.map((place) => place.slug));
  for (const extract of extracts) {
    if (!shippedSlugs.has(extract.slug)) problems.push(`unshipped extract ${extract.slug}`);
  }
  return problems;
}
