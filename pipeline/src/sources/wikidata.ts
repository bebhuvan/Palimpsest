import {
  type Coords,
  type EntityRecordKind,
  HISTORY_END,
  HISTORY_START,
  type HistoricalDate,
  type Qid,
  QidSchema,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { z } from "zod";

type Rank = "preferred" | "normal" | "deprecated";
type Calendar = HistoricalDate["calendar"];

type StatementValue =
  | { kind: "item"; qid: Qid }
  | { kind: "time"; time: string; precision: number; calendar: string }
  | { kind: "coordinate"; latitude: number; longitude: number }
  | { kind: "string"; value: string }
  | { kind: "other" };

interface Statement {
  rank: Rank;
  value: StatementValue;
  qualifiers: Record<string, StatementValue[]>;
}

interface WikidataEntity {
  qid: Qid;
  revision: number;
  label?: string;
  nativeLabels: Record<string, string>;
  description?: string;
  sitelinks: Record<string, string>;
  claims: Record<string, Statement[]>;
}

export interface WikidataSummary {
  qid: Qid;
  label?: string;
  nativeLabels: Record<string, string>;
  description?: string;
  kind: EntityRecordKind;
  coords?: Coords;
  imageFileTitle?: string;
  birthOrStart?: HistoricalDate;
  deathOrEnd?: HistoricalDate;
  pointInTime?: HistoricalDate;
  sitelinks: Record<string, string>;
  sitelinkCount: number;
  capitalQids?: Qid[];
  languageQids?: Qid[];
  currencyQids?: Qid[];
  religionQids?: Qid[];
  replacesQids?: Qid[];
  replacedByQids?: Qid[];
  notableWorkQids?: Qid[];
  conflictQids?: Qid[];
  fatherQids?: Qid[];
  motherQids?: Qid[];
  childQids?: Qid[];
  studentOfQids?: Qid[];
  notableStudentQids?: Qid[];
  influencedByQids?: Qid[];
  occupationQids?: Qid[];
  creatorQids?: Qid[];
  authorQids?: Qid[];
  movementQids?: Qid[];
  locationQids?: Qid[];
  countryQids?: Qid[];
  genderQids?: Qid[];
  fieldOfWorkQids?: Qid[];
  discovererQids?: Qid[];
  materialQids?: Qid[];
  productQids?: Qid[];
  causeQids?: Qid[];
  effectQids?: Qid[];
  namedAfterQids?: Qid[];
  spokenLanguageQids?: Qid[];
  headOfStateQids?: Qid[];
  headOfGovQids?: Qid[];
  govFormQids?: Qid[];
  followsQids?: Qid[];
  followedByQids?: Qid[];
  wikisourceTitle?: string;
  wikiquoteTitle?: string;
  wheId?: string;
}

const DECODER = new TextDecoder();
const CALENDARS: Record<string, Calendar> = {
  "http://www.wikidata.org/entity/Q1985727": "gregorian",
  "http://www.wikidata.org/entity/Q1985786": "julian",
};
const CIRCA_QIDS = new Set(["Q5727902", "Q18122778"]);
const DISPUTED_QID = "Q18912752";
const TIME_PATTERN = /^([+-])(\d{4,})-(\d{2})-(\d{2})T/;

const PRECISION_BY_WIKIDATA: Record<number, HistoricalDate["precision"]> = {
  6: "millennium",
  7: "century",
  8: "decade",
  9: "year",
  10: "month",
  11: "day",
};

const RawSnakSchema = z.looseObject({
  snaktype: z.enum(["value", "somevalue", "novalue"]),
  datatype: z.string(),
  datavalue: z.object({ type: z.string(), value: z.unknown() }).optional(),
});

const RawStatementSchema = z.looseObject({
  rank: z.enum(["preferred", "normal", "deprecated"]),
  mainsnak: RawSnakSchema,
  qualifiers: z.record(z.string(), z.array(RawSnakSchema)).optional(),
});

const RawEntitySchema = z.looseObject({
  id: QidSchema,
  lastrevid: z.number().int().positive().optional(),
  labels: z.record(z.string(), z.looseObject({ value: z.string() })).optional(),
  descriptions: z.record(z.string(), z.looseObject({ value: z.string() })).optional(),
  sitelinks: z.record(z.string(), z.looseObject({ title: z.string() })).optional(),
  claims: z.record(z.string(), z.array(RawStatementSchema)).optional(),
});

/** Fast sitelink extractor for bulk incremental Vault SQLite indexing. */
export function extractSitelinksFast(bytes: Uint8Array): Record<string, string> {
  const raw = JSON.parse(DECODER.decode(bytes)) as {
    sitelinks?: Record<string, { title?: string }>;
  };
  const out: Record<string, string> = {};
  for (const [site, entry] of Object.entries(raw.sitelinks ?? {})) {
    if (typeof entry?.title === "string" && entry.title !== "") out[site] = entry.title;
  }
  return out;
}

function parseItemOrCoord(dv: { type: string; value: unknown }): StatementValue {
  if (dv.type === "wikibase-entityid") {
    const ent = dv.value as { "entity-type"?: string; id?: string };
    const qid = ent["entity-type"] === "item" ? QidSchema.safeParse(ent.id) : undefined;
    return qid?.success ? { kind: "item", qid: qid.data } : { kind: "other" };
  }
  if (dv.type === "globecoordinate") {
    const pt = dv.value as { latitude?: number; longitude?: number };
    if (typeof pt.latitude === "number" && typeof pt.longitude === "number") {
      return { kind: "coordinate", latitude: pt.latitude, longitude: pt.longitude };
    }
  }
  return { kind: "other" };
}

function toStatementValue(snak: z.infer<typeof RawSnakSchema>): StatementValue {
  const dv = snak.datavalue;
  if (snak.snaktype !== "value" || !dv) return { kind: "other" };
  if (dv.type === "time") {
    const t = dv.value as { time?: string; precision?: number; calendarmodel?: string };
    if (typeof t.time === "string" && typeof t.precision === "number") {
      return {
        kind: "time",
        time: t.time,
        precision: t.precision,
        calendar: typeof t.calendarmodel === "string" ? t.calendarmodel : "",
      };
    }
    return { kind: "other" };
  }
  if (dv.type === "string" && typeof dv.value === "string") {
    return { kind: "string", value: dv.value };
  }
  return parseItemOrCoord(dv);
}

function toClaims(
  rawClaims: z.infer<typeof RawEntitySchema>["claims"],
): Record<string, Statement[]> {
  const claims: Record<string, Statement[]> = {};
  for (const [pid, list] of Object.entries(rawClaims ?? {})) {
    claims[pid] = list
      .filter((s) => s.rank !== "deprecated")
      .map((s) => {
        const qualifiers: Record<string, StatementValue[]> = {};
        for (const [qid, snaks] of Object.entries(s.qualifiers ?? {})) {
          qualifiers[qid] = snaks.map(toStatementValue);
        }
        return { rank: s.rank, value: toStatementValue(s.mainsnak), qualifiers };
      });
  }
  return claims;
}

export function parseWikidataEntity(bytes: Uint8Array): WikidataEntity {
  const parsed = RawEntitySchema.parse(JSON.parse(DECODER.decode(bytes)));
  const sitelinks: Record<string, string> = {};
  for (const [site, link] of Object.entries(parsed.sitelinks ?? {})) {
    sitelinks[site] = link.title;
  }
  const nativeLabels: Record<string, string> = {};
  for (const lang of [
    "zh",
    "ar",
    "es",
    "hi",
    "ta",
    "ja",
    "sw",
    "fa",
    "bn",
    "fr",
    "pt",
    "tr",
    "ru",
    "ko",
    "id",
    "mul",
  ]) {
    const val = parsed.labels?.[lang]?.value;
    if (val) nativeLabels[lang] = val;
  }
  const label =
    parsed.labels?.en?.value ??
    parsed.labels?.mul?.value ??
    sitelinks.enwiki?.replace(/ \([^)]*\)$/, "");
  const description = parsed.descriptions?.en?.value;
  return {
    qid: parsed.id,
    revision: parsed.lastrevid ?? 1,
    ...(label !== undefined ? { label } : {}),
    nativeLabels,
    ...(description !== undefined ? { description } : {}),
    sitelinks,
    claims: toClaims(parsed.claims),
  };
}

function parseRawTimeString(
  timeStr: string,
): { year: Year; month?: number; day?: number } | undefined {
  const m = TIME_PATTERN.exec(timeStr);
  if (!m) return undefined;
  const rawYear = (m[1] === "-" ? -1 : 1) * Number(m[2]);
  if (
    !Number.isInteger(rawYear) ||
    rawYear === 0 ||
    rawYear < HISTORY_START ||
    rawYear > HISTORY_END
  ) {
    return undefined;
  }
  const year = YearSchema.parse(rawYear);
  const month = Number(m[3]);
  const day = Number(m[4]);
  return {
    year,
    ...(month >= 1 && month <= 12 ? { month } : {}),
    ...(day >= 1 && day <= 31 ? { day } : {}),
  };
}

function resolveDateQualifier(
  qualifiers: Record<string, StatementValue[]>,
): HistoricalDate["qualifier"] {
  let circa = false;
  for (const val of qualifiers.P1480 ?? []) {
    if (val.kind !== "item") continue;
    if (val.qid === DISPUTED_QID) return "disputed";
    if (CIRCA_QIDS.has(val.qid)) circa = true;
  }
  return circa ? "circa" : undefined;
}

function clampPrecision(
  rawPrecision: number,
  month: number | undefined,
  day: number | undefined,
): HistoricalDate["precision"] {
  let precision = PRECISION_BY_WIKIDATA[rawPrecision] ?? "year";
  if (precision === "day" && day === undefined) precision = "month";
  if (precision === "month" && month === undefined) precision = "year";
  return precision;
}

function qualifierTimeYear(values: StatementValue[] | undefined): Year | undefined {
  const first = values?.[0];
  return first?.kind === "time" ? parseRawTimeString(first.time)?.year : undefined;
}

function resolveWikidataDate(stmt: Statement): HistoricalDate | undefined {
  if (stmt.value.kind !== "time") return undefined;
  const base = parseRawTimeString(stmt.value.time);
  const calendar = CALENDARS[stmt.value.calendar];
  if (!base || !calendar) return undefined;

  const precision = clampPrecision(stmt.value.precision, base.month, base.day);
  const earliest = qualifierTimeYear(stmt.qualifiers.P1319);
  const latest = qualifierTimeYear(stmt.qualifiers.P1326);
  const qualifier = resolveDateQualifier(stmt.qualifiers);

  return {
    year: base.year,
    precision,
    ...(precision === "month" || precision === "day" ? { month: base.month } : {}),
    ...(precision === "day" ? { day: base.day } : {}),
    calendar,
    ...(qualifier !== undefined ? { qualifier } : {}),
    ...(earliest !== undefined && latest !== undefined && earliest < latest
      ? { between: { earliest, latest } }
      : {}),
  };
}

function preferredFirst(stmts: readonly Statement[] | undefined): Statement | undefined {
  if (!stmts || stmts.length === 0) return undefined;
  return stmts.find((s) => s.rank === "preferred") ?? stmts[0];
}

function classifyEntityKind(entity: WikidataEntity): EntityRecordKind {
  const p31s = new Set(
    (entity.claims.P31 ?? []).flatMap((s) => (s.value.kind === "item" ? [s.value.qid] : [])),
  );
  if (p31s.has("Q5")) return "person";
  if (p31s.has("Q178561") || p31s.has("Q188055") || p31s.has("Q1190554") || p31s.has("Q198")) {
    return "event";
  }
  if (p31s.has("Q3024240") || p31s.has("Q48349") || p31s.has("Q417175") || p31s.has("Q7275")) {
    return "polity";
  }
  if (p31s.has("Q7725634") || p31s.has("Q47461344") || p31s.has("Q571")) return "work";
  if (p31s.has("Q515") || p31s.has("Q1549591")) return "place";
  return "artifact";
}

function firstDateClaim(
  entity: WikidataEntity,
  pids: readonly string[],
): HistoricalDate | undefined {
  for (const pid of pids) {
    const stmt = preferredFirst(entity.claims[pid]);
    if (!stmt) continue;
    const d = resolveWikidataDate(stmt);
    if (d) return d;
  }
  return undefined;
}

function extractItemQids(entity: WikidataEntity, pid: string, limit = 4): Qid[] {
  const stmts = entity.claims[pid] ?? [];
  const ordered = [
    ...stmts.filter((s) => s.rank === "preferred"),
    ...stmts.filter((s) => s.rank !== "preferred"),
  ];
  const seen = new Set<Qid>();
  for (const s of ordered) {
    if (s.value.kind !== "item") continue;
    seen.add(s.value.qid);
    if (seen.size >= limit) break;
  }
  return [...seen];
}

type RelationalClaimKey =
  | "capitalQids"
  | "languageQids"
  | "currencyQids"
  | "religionQids"
  | "replacesQids"
  | "replacedByQids"
  | "notableWorkQids"
  | "conflictQids"
  | "fatherQids"
  | "motherQids"
  | "childQids"
  | "studentOfQids"
  | "notableStudentQids"
  | "influencedByQids"
  | "occupationQids"
  | "creatorQids"
  | "authorQids"
  | "movementQids"
  | "locationQids"
  | "countryQids"
  | "genderQids"
  | "fieldOfWorkQids"
  | "discovererQids"
  | "materialQids"
  | "productQids"
  | "causeQids"
  | "effectQids"
  | "namedAfterQids"
  | "spokenLanguageQids"
  | "headOfStateQids"
  | "headOfGovQids"
  | "govFormQids"
  | "followsQids"
  | "followedByQids";

const RELATIONAL_CLAIMS: ReadonlyArray<[RelationalClaimKey, string, number?]> = [
  ["capitalQids", "P36"],
  ["languageQids", "P37"],
  ["currencyQids", "P38"],
  ["religionQids", "P140"],
  ["replacesQids", "P1365"],
  ["replacedByQids", "P1366"],
  ["notableWorkQids", "P800"],
  ["conflictQids", "P607"],
  ["fatherQids", "P22"],
  ["motherQids", "P25"],
  ["childQids", "P40"],
  ["studentOfQids", "P1066"],
  ["notableStudentQids", "P802"],
  ["influencedByQids", "P737"],
  ["occupationQids", "P106"],
  ["creatorQids", "P170"],
  ["authorQids", "P50"],
  ["movementQids", "P135"],
  ["locationQids", "P276"],
  ["countryQids", "P17"],
  ["genderQids", "P21"],
  ["fieldOfWorkQids", "P101"],
  ["discovererQids", "P61"],
  ["materialQids", "P186"],
  ["productQids", "P1056"],
  ["causeQids", "P828"],
  ["effectQids", "P1542"],
  ["namedAfterQids", "P138"],
  ["spokenLanguageQids", "P1412"],
  ["headOfStateQids", "P35", 8],
  ["headOfGovQids", "P6", 6],
  ["govFormQids", "P122", 4],
  ["followsQids", "P155", 4],
  ["followedByQids", "P156", 4],
];

function extractRelationalClaims(entity: WikidataEntity): Partial<WikidataSummary> {
  const out: Partial<Record<RelationalClaimKey, Qid[]>> = {};
  for (const [field, pid, limit] of RELATIONAL_CLAIMS) {
    const qids = extractItemQids(entity, pid, limit);
    if (qids.length > 0) out[field] = qids;
  }
  const wikisourceTitle = entity.sitelinks.enwikisource;
  const wikiquoteTitle = entity.sitelinks.enwikiquote;
  const wheStmt = preferredFirst(entity.claims.P9000);
  const wheId =
    wheStmt?.value.kind === "string" && wheStmt.value.value.trim() !== ""
      ? wheStmt.value.value.trim()
      : undefined;
  return {
    ...out,
    ...(wikisourceTitle ? { wikisourceTitle } : {}),
    ...(wikiquoteTitle ? { wikiquoteTitle } : {}),
    ...(wheId ? { wheId } : {}),
  };
}

function extractCoords(entity: WikidataEntity): Coords | undefined {
  const coordStmt = preferredFirst(entity.claims.P625);
  if (coordStmt?.value.kind !== "coordinate") return undefined;
  const { longitude, latitude } = coordStmt.value;
  if (Math.abs(longitude) > 180 || Math.abs(latitude) > 90) return undefined;
  return [Math.round(longitude * 1000) / 1000, Math.round(latitude * 1000) / 1000];
}

function extractImageTitle(entity: WikidataEntity): string | undefined {
  const imgStmt = preferredFirst(entity.claims.P18);
  if (imgStmt?.value.kind !== "string") return undefined;
  return imgStmt.value.value.startsWith("File:")
    ? imgStmt.value.value
    : `File:${imgStmt.value.value}`;
}

export function summarizeWikidataEntity(entity: WikidataEntity): WikidataSummary {
  const coords = extractCoords(entity);
  const imageFileTitle = extractImageTitle(entity);
  const birthOrStart = firstDateClaim(entity, ["P569", "P571", "P580"]);
  const deathOrEnd = firstDateClaim(entity, ["P570", "P576", "P582"]);
  const pointInTime = firstDateClaim(entity, ["P585", "P577"]);

  return {
    qid: entity.qid,
    ...(entity.label !== undefined ? { label: entity.label } : {}),
    nativeLabels: entity.nativeLabels,
    ...(entity.description !== undefined ? { description: entity.description } : {}),
    kind: classifyEntityKind(entity),
    ...(coords !== undefined ? { coords } : {}),
    ...(imageFileTitle !== undefined ? { imageFileTitle } : {}),
    ...(birthOrStart !== undefined ? { birthOrStart } : {}),
    ...(deathOrEnd !== undefined ? { deathOrEnd } : {}),
    ...(pointInTime !== undefined ? { pointInTime } : {}),
    sitelinks: entity.sitelinks,
    sitelinkCount: Object.keys(entity.sitelinks).length,
    ...extractRelationalClaims(entity),
  };
}
