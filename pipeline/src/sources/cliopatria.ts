import {
  type Coords,
  cellToCenterCoords,
  coordsToCell,
  GROUND_GRID_STEP,
  GROUND_NX,
  GROUND_NY,
  HISTORY_END,
  HISTORY_START,
  haversineKm,
  neighborCellIds,
  type Qid,
  QidSchema,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { unzipSync } from "fflate";
import { z } from "zod";

export interface CliopatriaPolitySeed {
  id: number;
  name: string;
  from: Year;
  to: Year;
  peakYear: Year;
  coords: Coords;
  maxAreaKm2: number;
  qid?: Qid;
  wikipediaTitle?: string;
  seshatId?: string;
}

export interface CliopatriaStratigraphy {
  featureCount: number;
  polities: CliopatriaPolitySeed[];
  cells: Map<number, number[]>;
}

const MEMBER = "cliopatria_polities_only.geojson";

/** Known upstream Cliopatria non-polity or swapped Wikidata links corrected at parse time. */
const CLIOPATRIA_QID_FIXES = new Map<string, Qid>([
  ["Sumerian City-States", "Q35355"],
  ["Byzantine Empire", "Q12544"],
  ["Roman Empire", "Q2277"],
  ["Republic of China", "Q13426199"],
  ["Cambodia", "Q4919413"],
  ["Cao", "Q284964"],
  ["Lu", "Q736936"],
  ["Song", "Q1065073"],
  ["Turks", "Q4833446"],
  ["Xia", "Q546282"],
  ["Republic of Uryankhay", "Q56282586"],
  ["Angevins", "Q2991084"],
  ["Angles", "Q104238"],
  ["County of Brabant", "Q159856"],
  ["Cundinamarca", "Q3591854"],
  ["Dongye", "Q713397"],
  ["Duchy of Mecklenburg", "Q158445"],
  ["Georgia", "Q154667"],
  ["Gothia", "Q1432491"],
  ["Habsburg Monarchy", "Q153136"],
  ["Han", "Q1574130"],
  ["Kalinga", "Q1150706"],
  ["Kingdom of Champasak", "Q1062415"],
  ["Kingdom of Great Britain", "Q145"],
  ["Later Han", "Q1069829"],
  ["Later Western Liang", "Q849770"],
  ["Mahan", "Q704278"],
  ["Malaya", "Q27842"],
  ["Min", "Q1192067"],
  ["Mongol Khanate", "Q8959"],
  ["Muzaffarids", "Q877670"],
  ["Negroponte", "Q428634"],
  ["New Granada", "Q2249661"],
  ["Norse", "Q1211290"],
  ["Portuguese Africa", "Q7232692"],
  ["Southern Wu", "Q1323195"],
  ["Strathclyde", "Q225890"],
  ["Texcoco", "Q2047652"],
  ["Thebans", "Q5760"],
  ["Thracian Kingdom", "Q870517"],
  ["Turk Shahis", "Q39047075"],
  ["Zululand", "Q729768"],
]);

/** Known Cliopatria disambiguation or missing English Wikipedia titles corrected at parse time. */
const CLIOPATRIA_WP_FIXES = new Map<string, string>([
  ["Cambodia", "Post-Angkor period"],
  ["Cao", "Cao (state)"],
  ["Lu", "Lu (state)"],
  ["Song", "Song (state)"],
  ["Turks", "Second Turkic Khaganate"],
  ["Xia", "Xia (Sixteen Kingdoms)"],
  ["Republic of Uryankhay", "Uryankhay Krai"],
  ["Angevins", "County of Anjou"],
  ["Angles", "Angles (tribe)"],
  ["County of Brabant", "Duchy of Brabant"],
  ["Cundinamarca", "Free and Independent State of Cundinamarca"],
  ["Dongye", "Eastern Ye"],
  ["Duchy of Mecklenburg", "Grand Duchy of Mecklenburg-Schwerin"],
  ["Georgia", "Kingdom of Georgia"],
  ["Gothia", "Oium"],
  ["Habsburg Monarchy", "Habsburg monarchy"],
  ["Han", "Han (Warring States)"],
  ["Kalinga", "Kalinga (region)"],
  ["Kingdom of Champasak", "Kingdom of Champasak"],
  ["Kingdom of Great Britain", "United Kingdom"],
  ["Later Han", "Later Han (Five Dynasties)"],
  ["Mahan", "Mahan confederacy"],
  ["Malaya", "Kingdom of Singapura"],
  ["Min", "Min (Ten Kingdoms)"],
  ["Mongol Khanate", "Northern Yuan"],
  ["Muzaffarids", "Muzaffarids (Iran)"],
  ["Negroponte", "Triarchy of Negroponte"],
  ["New Granada", "United Provinces of New Granada"],
  ["Norse", "Norsemen"],
  ["Portuguese Africa", "Portuguese São Tomé and Príncipe"],
  ["Southern Wu", "Yang Wu"],
  ["Strathclyde", "Kingdom of Strathclyde"],
  ["Texcoco", "Tetzcoco (altepetl)"],
  ["Thebans", "Thebes, Greece"],
  ["Thracian Kingdom", "Odrysian kingdom"],
  ["Turk Shahis", "Turk Shahis"],
  ["Zululand", "Zulu Kingdom"],
]);

const PositionSchema = z.tuple([z.number(), z.number()]);
const RingSchema = z.array(PositionSchema).min(4);
const GeometrySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Polygon"), coordinates: z.array(RingSchema).min(1) }),
  z.object({
    type: z.literal("MultiPolygon"),
    coordinates: z.array(z.array(RingSchema).min(1)).min(1),
  }),
]);

type CliopatriaGeometry = z.infer<typeof GeometrySchema>;
type Ring = z.infer<typeof RingSchema>;

const RawFeatureSchema = z.looseObject({
  properties: z.looseObject({ Type: z.string() }),
});

const FeatureSchema = z.looseObject({
  type: z.literal("Feature"),
  properties: z.looseObject({ Type: z.string() }),
  geometry: z.unknown(),
});

const CollectionSchema = z.looseObject({
  type: z.literal("FeatureCollection"),
  features: z.array(z.unknown()),
});

interface ParsedPolityFeature {
  name: string;
  from: Year;
  to: Year;
  areaKm2: number;
  wikidata?: Qid;
  wikipediaTitle?: string;
  seshatId?: string;
  geometry: CliopatriaGeometry;
}

interface PolityAccumulator {
  id: number;
  name: string;
  from: Year;
  to: Year;
  maxAreaKm2: number;
  peakYear: Year;
  peakBboxCenter: Coords;
  peakScanlineCells: number[];
  qid?: Qid;
  wikipediaTitle?: string;
  seshatId?: string;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function stringField(properties: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

function numberField(properties: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === "number") return value;
  }
  return undefined;
}

function yearsFrom(properties: Record<string, unknown>): { from: Year; to: Year } {
  const from = numberField(properties, ["FromYear"]);
  const to = numberField(properties, ["ToYear"]);
  if (from === undefined || to === undefined) {
    throw new Error("Cliopatria polity is missing FromYear or ToYear");
  }
  // Cliopatria encodes 1 BCE as 0 when terminating an interval.
  if (from === 0) throw new Error("Cliopatria FromYear 0: unexpected year numbering");
  return { from: YearSchema.parse(from), to: YearSchema.parse(to === 0 ? -1 : to) };
}

function resolvePolityQid(name: string, rawQid: string | undefined): Qid | undefined {
  const fixed = CLIOPATRIA_QID_FIXES.get(name);
  if (fixed !== undefined) return fixed;
  return rawQid !== undefined ? QidSchema.parse(rawQid) : undefined;
}

function resolveWikipediaTitle(name: string, rawTitle: string | undefined): string | undefined {
  const fixed = CLIOPATRIA_WP_FIXES.get(name);
  if (fixed !== undefined) return fixed;
  if (name === "Sumerian City-States" && (!rawTitle || rawTitle === "History of Sumer")) {
    return "Sumer";
  }
  return rawTitle;
}

/**
 * For 1895 to 1897 the file gives Qajar Iran the outline of the Dutch East Indies and the Indies
 * that of Iran. Each is put back under its own name; the years either side show which is which.
 */
const SWAPPED = { from: 1895, to: 1897, names: ["Qajar Dynasty", "Dutch East Indies"] } as const;

/** Whose land an outline is, which is nearly always whose name it carries. */
function ownerOfLand(name: string, from: Year, to: Year): string {
  const [one, other] = SWAPPED.names;
  if (from !== SWAPPED.from || to !== SWAPPED.to) return name;
  return name === one ? other : name === other ? one : name;
}

function parsePolityFeature(raw: unknown): ParsedPolityFeature | undefined {
  if (RawFeatureSchema.parse(raw).properties.Type !== "POLITY") return undefined;
  const feature = FeatureSchema.parse(raw);
  const written = stringField(feature.properties, ["Name"]);
  if (written === undefined) throw new Error("Cliopatria POLITY feature has no Name");
  const { from, to } = yearsFrom(feature.properties);
  const name = ownerOfLand(written, from, to);
  // Skip Cliopatria parenthesized macro-containers that overlap constituent states.
  if (name.startsWith("(") && name.endsWith(")")) return undefined;
  const areaKm2 = numberField(feature.properties, ["AreaKm2", "Area"]);
  if (areaKm2 === undefined) throw new Error(`Cliopatria polity ${name} has no Area`);
  const geom = GeometrySchema.safeParse(feature.geometry);
  if (!geom.success) throw new Error(`Cliopatria polity ${name} invalid geometry`);
  const wikidata = resolvePolityQid(name, stringField(feature.properties, ["Wikidata"]));
  const wikipediaTitle = resolveWikipediaTitle(
    name,
    stringField(feature.properties, ["Wikipedia"]),
  );
  const seshatId = stringField(feature.properties, ["SeshatID"]);
  return {
    name,
    from,
    to,
    areaKm2,
    geometry: geom.data,
    ...(wikidata !== undefined ? { wikidata } : {}),
    ...(wikipediaTitle !== undefined ? { wikipediaTitle } : {}),
    ...(seshatId !== undefined ? { seshatId } : {}),
  };
}

function computeMidpointYear(from: Year, to: Year): Year {
  const raw = Math.round((from + to) / 2);
  const nonZero = raw === 0 ? (to > 0 ? 1 : -1) : raw;
  return YearSchema.parse(Math.max(HISTORY_START, Math.min(HISTORY_END, nonZero)));
}

interface BboxBounds {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

function extendBounds(bounds: BboxBounds, ring: Ring): void {
  for (const [lon, lat] of ring) {
    if (lon < bounds.minLon) bounds.minLon = lon;
    if (lon > bounds.maxLon) bounds.maxLon = lon;
    if (lat < bounds.minLat) bounds.minLat = lat;
    if (lat > bounds.maxLat) bounds.maxLat = lat;
  }
}

function computeGeometryBboxCenter(geometry: CliopatriaGeometry): Coords {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const bounds: BboxBounds = {
    minLon: Number.POSITIVE_INFINITY,
    maxLon: Number.NEGATIVE_INFINITY,
    minLat: Number.POSITIVE_INFINITY,
    maxLat: Number.NEGATIVE_INFINITY,
  };
  for (const poly of polygons) {
    for (const ring of poly) extendBounds(bounds, ring);
  }
  return [
    round3(Math.max(-180, Math.min(180, (bounds.minLon + bounds.maxLon) / 2))),
    round3(Math.max(-90, Math.min(90, (bounds.minLat + bounds.maxLat) / 2))),
  ];
}

function collectRingCrossings(ring: Ring, y: number, xs: number[]): void {
  for (let i = 0; i + 1 < ring.length; i += 1) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    if (!p1 || !p2) continue;
    const [x1, y1] = p1;
    const [x2, y2] = p2;
    if (y1 > y !== y2 > y) {
      xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
  }
}

function fillScanlineSpans(xs: readonly number[], iy: number, outCells: Set<number>): void {
  const rowOffset = iy * GROUND_NX;
  for (let k = 0; k + 1 < xs.length; k += 2) {
    const xStart = xs[k];
    const xEnd = xs[k + 1];
    if (xStart === undefined || xEnd === undefined) continue;
    const ixStart = Math.max(0, Math.ceil((xStart + 180) / GROUND_GRID_STEP - 0.5));
    const ixEnd = Math.min(GROUND_NX - 1, Math.floor((xEnd + 180) / GROUND_GRID_STEP - 0.5));
    for (let ix = ixStart; ix <= ixEnd; ix += 1) {
      outCells.add(rowOffset + ix);
    }
  }
}

function polygonLatSpan(rings: readonly Ring[]): [number, number] {
  let minLat = Number.POSITIVE_INFINITY;
  let maxLat = Number.NEGATIVE_INFINITY;
  for (const ring of rings) {
    for (const [, lat] of ring) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return [minLat, maxLat];
}

function rasterizePolygon(rings: readonly Ring[], outCells: Set<number>): void {
  const [minLat, maxLat] = polygonLatSpan(rings);
  const iyStart = Math.max(0, Math.ceil((minLat + 90) / GROUND_GRID_STEP - 0.5));
  const iyEnd = Math.min(GROUND_NY - 1, Math.floor((maxLat + 90) / GROUND_GRID_STEP - 0.5));

  for (let iy = iyStart; iy <= iyEnd; iy += 1) {
    const y = -90 + (iy + 0.5) * GROUND_GRID_STEP;
    const xs: number[] = [];
    for (const ring of rings) collectRingCrossings(ring, y, xs);
    if (xs.length < 2) continue;
    xs.sort((a, b) => a - b);
    fillScanlineSpans(xs, iy, outCells);
  }
}

function rasterizeGeometry(geometry: CliopatriaGeometry): Set<number> {
  const outCells = new Set<number>();
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  for (const poly of polygons) rasterizePolygon(poly, outCells);
  return outCells;
}

function recordCellIntervals(
  cellIntervals: Map<number, Map<number, number[]>>,
  cellIds: ReadonlySet<number>,
  polityId: number,
  from: Year,
  to: Year,
): void {
  for (const cellId of cellIds) {
    let byPolity = cellIntervals.get(cellId);
    if (!byPolity) {
      byPolity = new Map<number, number[]>();
      cellIntervals.set(cellId, byPolity);
    }
    let list = byPolity.get(polityId);
    if (!list) {
      list = [];
      byPolity.set(polityId, list);
    }
    list.push(from, to);
  }
}

function pickInteriorCoords(scanlineCells: readonly number[], bboxCenter: Coords): Coords {
  if (scanlineCells.length === 0) return bboxCenter;
  let best = bboxCenter;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const cellId of scanlineCells) {
    const center = cellToCenterCoords(cellId);
    const dist = haversineKm(center, bboxCenter);
    if (dist < bestDist) {
      bestDist = dist;
      best = center;
    }
  }
  return best;
}

function mergePolityIntervals(rawPairs: readonly number[]): [number, number][] {
  const intervals: [number, number][] = [];
  for (let i = 0; i + 1 < rawPairs.length; i += 2) {
    const from = rawPairs[i];
    const to = rawPairs[i + 1];
    if (from !== undefined && to !== undefined) intervals.push([from, to]);
  }
  if (intervals.length <= 1) return intervals;
  intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged: [number, number][] = [];
  let [curFrom, curTo] = intervals[0] ?? [0, 0];
  for (let i = 1; i < intervals.length; i += 1) {
    const next = intervals[i];
    if (!next) continue;
    const [nextFrom, nextTo] = next;
    if (nextFrom <= curTo + 5) curTo = Math.max(curTo, nextTo);
    else {
      merged.push([curFrom, curTo]);
      curFrom = nextFrom;
      curTo = nextTo;
    }
  }
  merged.push([curFrom, curTo]);
  return merged;
}

function packCellStrata(
  cellIntervals: ReadonlyMap<number, Map<number, number[]>>,
): Map<number, number[]> {
  const packed = new Map<number, number[]>();
  for (const [cellId, byPolity] of cellIntervals) {
    const strata: [number, number, number][] = [];
    for (const [polityId, rawPairs] of byPolity) {
      for (const [from, to] of mergePolityIntervals(rawPairs)) {
        strata.push([polityId, from, to]);
      }
    }
    strata.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
    const flat: number[] = [];
    for (const [pid, from, to] of strata) flat.push(pid, from, to);
    packed.set(cellId, flat);
  }
  return packed;
}

function mergeAccumulatorMeta(
  existing: PolityAccumulator,
  parsed: ParsedPolityFeature,
  bboxCenter: Coords,
  scanlineCells: readonly number[],
): void {
  if (parsed.from < existing.from) existing.from = parsed.from;
  if (parsed.to > existing.to) existing.to = parsed.to;
  if (!existing.qid && parsed.wikidata) existing.qid = parsed.wikidata;
  if (!existing.wikipediaTitle && parsed.wikipediaTitle) {
    existing.wikipediaTitle = parsed.wikipediaTitle;
  }
  if (!existing.seshatId && parsed.seshatId) existing.seshatId = parsed.seshatId;
  if (parsed.areaKm2 > existing.maxAreaKm2) {
    existing.maxAreaKm2 = parsed.areaKm2;
    existing.peakYear = computeMidpointYear(parsed.from, parsed.to);
    existing.peakBboxCenter = bboxCenter;
    existing.peakScanlineCells = [...scanlineCells];
  }
}

function updateAccumulator(
  accMap: Map<string, PolityAccumulator>,
  parsed: ParsedPolityFeature,
  bboxCenter: Coords,
  scanlineCells: readonly number[],
): PolityAccumulator {
  const existing = accMap.get(parsed.name);
  if (existing) {
    mergeAccumulatorMeta(existing, parsed, bboxCenter, scanlineCells);
    return existing;
  }
  const created: PolityAccumulator = {
    id: accMap.size,
    name: parsed.name,
    from: parsed.from,
    to: parsed.to,
    maxAreaKm2: parsed.areaKm2,
    peakYear: computeMidpointYear(parsed.from, parsed.to),
    peakBboxCenter: bboxCenter,
    peakScanlineCells: [...scanlineCells],
    ...(parsed.wikidata ? { qid: parsed.wikidata } : {}),
    ...(parsed.wikipediaTitle ? { wikipediaTitle: parsed.wikipediaTitle } : {}),
    ...(parsed.seshatId ? { seshatId: parsed.seshatId } : {}),
  };
  accMap.set(parsed.name, created);
  return created;
}

function readFeatures(zipBytes: Uint8Array): unknown[] {
  const files = unzipSync(zipBytes);
  const member = Object.keys(files).find(
    (name) => !name.startsWith("__MACOSX/") && name.endsWith(MEMBER),
  );
  if (member === undefined) throw new Error(`Cliopatria zip has no ${MEMBER}`);
  const bytes = files[member];
  if (bytes === undefined) throw new Error(`Cliopatria zip reader lost ${member}`);
  return CollectionSchema.parse(JSON.parse(new TextDecoder().decode(bytes))).features;
}

export interface CliopatriaBorder {
  name: string;
  from: Year;
  to: Year;
  /** Polygons of rings, in degrees: the outline first, then any holes. */
  land: Ring[][];
}

/** Every stretch of years in which one polity's borders stood still, with those borders. */
export function readCliopatriaBorders(zipBytes: Uint8Array): CliopatriaBorder[] {
  return readFeatures(zipBytes).flatMap((raw) => {
    const parsed = parsePolityFeature(raw);
    if (!parsed) return [];
    const { name, from, to, geometry: g } = parsed;
    return [{ name, from, to, land: g.type === "Polygon" ? [g.coordinates] : g.coordinates }];
  });
}

/**
 * Compile Cliopatria GeoJSON polygons into unique polity metadata and merged 0.5° ground strata.
 */
export function compileCliopatriaStratigraphy(zipBytes: Uint8Array): CliopatriaStratigraphy {
  const accMap = new Map<string, PolityAccumulator>();
  const cellIntervals = new Map<number, Map<number, number[]>>();
  let featureCount = 0;

  for (const raw of readFeatures(zipBytes)) {
    const parsed = parsePolityFeature(raw);
    if (!parsed) continue;
    featureCount += 1;
    const bboxCenter = computeGeometryBboxCenter(parsed.geometry);
    const hitCells = rasterizeGeometry(parsed.geometry);
    const scanlineCells = [...hitCells];
    if (hitCells.size === 0) hitCells.add(coordsToCell(bboxCenter).cellId);
    const acc = updateAccumulator(accMap, parsed, bboxCenter, scanlineCells);
    recordCellIntervals(cellIntervals, hitCells, acc.id, parsed.from, parsed.to);
  }

  const polities: CliopatriaPolitySeed[] = [];
  for (const acc of accMap.values()) {
    polities.push({
      id: acc.id,
      name: acc.name,
      from: acc.from,
      to: acc.to,
      peakYear: acc.peakYear,
      coords: pickInteriorCoords(acc.peakScanlineCells, acc.peakBboxCenter),
      maxAreaKm2: Math.round(acc.maxAreaKm2 * 100) / 100,
      ...(acc.qid ? { qid: acc.qid } : {}),
      ...(acc.wikipediaTitle ? { wikipediaTitle: acc.wikipediaTitle } : {}),
      ...(acc.seshatId ? { seshatId: acc.seshatId } : {}),
    });
  }

  return { featureCount, polities, cells: packCellStrata(cellIntervals) };
}

/**
 * Verified non-Cliopatria polities closing African, Andean, Mesoamerican, Pacific,
 * Arabian-Gulf, and Maritime Southeast Asian coverage gaps without duplicating Cliopatria entries.
 */
const SUPPLEMENTAL_CLIOPATRIA_POLITIES: readonly Omit<CliopatriaPolitySeed, "id">[] = [
  {
    name: "Kingdom of Benin",
    from: 1180,
    to: 1897,
    peakYear: 1515,
    coords: [5.622, 6.333],
    maxAreaKm2: 120000,
    qid: "Q171203",
    wikipediaTitle: "Kingdom of Benin",
  },
  {
    name: "Kilwa Sultanate",
    from: 957,
    to: 1513,
    peakYear: 1331,
    coords: [39.523, -8.958],
    maxAreaKm2: 85000,
    qid: "Q3107156",
    wikipediaTitle: "Kilwa Sultanate",
  },
  {
    name: "Kingdom of Zimbabwe",
    from: 1000,
    to: 1450,
    peakYear: 1331,
    coords: [30.933, -20.268],
    maxAreaKm2: 150000,
    qid: "Q596092",
    wikipediaTitle: "Kingdom of Great Zimbabwe",
  },
  {
    name: "Kingdom of Mutapa",
    from: 1430,
    to: 1760,
    peakYear: 1550,
    coords: [30.901, -20.306],
    maxAreaKm2: 220000,
    qid: "Q854468",
    wikipediaTitle: "Mutapa Empire",
  },
  {
    name: "Kingdom of Mapungubwe",
    from: 1075,
    to: 1220,
    peakYear: 1220,
    coords: [29.239, -22.192],
    maxAreaKm2: 30000,
    qid: "Q98085401",
    wikipediaTitle: "Kingdom of Mapungubwe",
  },
  {
    name: "Ife Empire",
    from: 1000,
    to: 1420,
    peakYear: 1300,
    coords: [4.567, 7.467],
    maxAreaKm2: 45000,
    qid: "Q110051642",
    wikipediaTitle: "Ife Empire",
  },
  {
    name: "Sultanate of Pate",
    from: 1204,
    to: 1895,
    peakYear: 1700,
    coords: [41.05, -2.1],
    maxAreaKm2: 12000,
    qid: "Q542168",
    wikipediaTitle: "Pate Island",
  },
  {
    name: "Tuʻi Tonga Empire",
    from: 950,
    to: 1865,
    peakYear: 1200,
    coords: [-175.116, -21.179],
    maxAreaKm2: 80000,
    qid: "Q842390",
    wikipediaTitle: "Tuʻi Tonga Empire",
  },
  {
    name: "Tiwanaku",
    from: 300,
    to: 1000,
    peakYear: 750,
    coords: [-68.673, -16.555],
    maxAreaKm2: 200000,
    qid: "Q61750",
    wikipediaTitle: "Tiwanaku",
  },
  {
    name: "Wari Empire",
    from: 500,
    to: 1000,
    peakYear: 750,
    coords: [-74.206, -13.061],
    maxAreaKm2: 250000,
    qid: "Q923516",
    wikipediaTitle: "Wari Empire",
  },
  {
    name: "Cahokia",
    from: 1050,
    to: 1350,
    peakYear: 1150,
    coords: [-90.064, 38.654],
    maxAreaKm2: 40000,
    qid: "Q333661",
    wikipediaTitle: "Cahokia",
  },
  {
    name: "Caral–Supe civilization",
    from: -3000,
    to: -1800,
    peakYear: -2600,
    coords: [-77.52, -10.89],
    maxAreaKm2: 15000,
    qid: "Q153836",
    wikipediaTitle: "Caral–Supe civilization",
  },
  {
    name: "Chavín culture",
    from: -900,
    to: -200,
    peakYear: -700,
    coords: [-77.177, -9.594],
    maxAreaKm2: 60000,
    qid: "Q13341477",
    wikipediaTitle: "Chavín culture",
  },
  {
    name: "Dilmun",
    from: -3000,
    to: -538,
    peakYear: -2100,
    coords: [50.52, 26.22],
    maxAreaKm2: 25000,
    qid: "Q748846",
    wikipediaTitle: "Dilmun",
  },
  {
    name: "Sultanate of Ternate",
    from: 1257,
    to: 1946,
    peakYear: 1610,
    coords: [127.367, 0.783],
    maxAreaKm2: 45000,
    qid: "Q2029522",
    wikipediaTitle: "Sultanate of Ternate",
  },
  {
    name: "Nok culture",
    from: -1500,
    to: -1,
    peakYear: -400,
    coords: [8.016, 9.503],
    maxAreaKm2: 78000,
    qid: "Q927291",
    wikipediaTitle: "Nok culture",
  },
];

function insertPolityIntoCell(
  cells: Map<number, number[]>,
  cellId: number,
  polityId: number,
  from: Year,
  to: Year,
): void {
  const existing = cells.get(cellId) ?? [];
  const entries: [number, number, number][] = [];
  for (let i = 0; i < existing.length; i += 3) {
    const pid = existing[i];
    const pFrom = existing[i + 1];
    const pTo = existing[i + 2];
    if (pid !== undefined && pFrom !== undefined && pTo !== undefined) {
      entries.push([pid, pFrom, pTo]);
    }
  }
  entries.push([polityId, from, to]);
  entries.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
  const packed: number[] = [];
  for (const [pid, pFrom, pTo] of entries) packed.push(pid, pFrom, pTo);
  cells.set(cellId, packed);
}

/** Merge `SUPPLEMENTAL_CLIOPATRIA_POLITIES` into compiled stratigraphy without mutating input. */
export function withSupplementalPolities(strat: CliopatriaStratigraphy): CliopatriaStratigraphy {
  const polities = [...strat.polities];
  const cells = new Map(strat.cells);
  const existingNames = new Set(polities.map((p) => p.name.toLowerCase()));

  for (const spec of SUPPLEMENTAL_CLIOPATRIA_POLITIES) {
    if (existingNames.has(spec.name.toLowerCase())) continue;
    const id = polities.length;
    polities.push({ id, ...spec });
    existingNames.add(spec.name.toLowerCase());

    for (const cellId of neighborCellIds(spec.coords, 1)) {
      insertPolityIntoCell(cells, cellId, id, spec.from, spec.to);
    }
  }

  return { featureCount: strat.featureCount, polities, cells };
}
