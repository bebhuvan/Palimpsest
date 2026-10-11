import {
  type DateSpan,
  DateSpanSchema,
  HISTORY_END,
  HISTORY_START,
  type HistoricalDate,
  HistoricalDateSchema,
  QidSchema,
} from "@palimpsest/contracts";
import { z } from "zod";

/**
 * A Wikidata entity reduced to the fields the pipeline reads. Values keep the raw
 * representation the source gave (a time string, a QID, a latitude) so date and place
 * logic can state exactly what the evidence says, never a rounded paraphrase.
 */
export interface WikidataEntity {
  qid: string;
  revision: number;
  label?: string;
  description?: string;
  sitelinks: Record<string, string>;
  claims: Record<string, Statement[]>;
}

type Rank = "preferred" | "normal" | "deprecated";
// The date vocabulary is the contract's; this module only ever emits circa/disputed.
type Calendar = HistoricalDate["calendar"];
type Precision = HistoricalDate["precision"];
type Qualifier = Exclude<NonNullable<HistoricalDate["qualifier"]>, "before" | "after">;

export type StatementValue =
  | { kind: "item"; qid: string }
  | { kind: "time"; time: string; precision: number; calendar: string }
  | { kind: "coordinate"; latitude: number; longitude: number }
  | { kind: "string"; value: string }
  | { kind: "monolingual"; text: string; lang: string }
  | { kind: "quantity"; amount: number }
  | { kind: "somevalue" }
  | { kind: "novalue" }
  | { kind: "other"; datatype: string };

export interface Statement {
  rank: Rank;
  value: StatementValue;
  qualifiers: Record<string, StatementValue[]>;
}

export interface DatedName {
  name: string;
  lang: string;
  span?: DateSpan;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface RawTime {
  time: string;
  precision: number;
  calendar: string;
}

export type HistoricalDateResult =
  | { ok: true; date: HistoricalDate }
  | { ok: false; reason: string };

const CALENDARS: Record<string, Calendar> = {
  "http://www.wikidata.org/entity/Q1985727": "gregorian",
  "http://www.wikidata.org/entity/Q1985786": "julian",
};

// P1480 sourcing circumstances: two read as "circa", one is Wikidata's disputed marker.
const CIRCA_QIDS = new Set(["Q5727902", "Q18122778"]);
const DISPUTED_QID = "Q18912752";

// Wikidata time strings carry a mandatory sign; BCE is a minus and there is no year zero.
const TIME_PATTERN = /^([+-])(\d{4,})-(\d{2})-(\d{2})T/;

const RawTermSchema = z.object({ value: z.string() });
const RawDatavalueSchema = z.object({ type: z.string(), value: z.unknown() });
const RawSnakSchema = z.object({
  snaktype: z.enum(["value", "somevalue", "novalue"]),
  datatype: z.string(),
  datavalue: RawDatavalueSchema.optional(),
});
const RawStatementSchema = z.object({
  rank: z.enum(["preferred", "normal", "deprecated"]),
  mainsnak: RawSnakSchema,
  qualifiers: z.record(z.string(), z.array(RawSnakSchema)).optional(),
});
const RawEntitySchema = z.object({
  id: QidSchema,
  lastrevid: z.number().int(),
  labels: z.object({ en: RawTermSchema.optional(), mul: RawTermSchema.optional() }).optional(),
  descriptions: z.object({ en: RawTermSchema.optional() }).optional(),
  sitelinks: z.record(z.string(), z.object({ title: z.string() })).optional(),
  claims: z.record(z.string(), z.array(RawStatementSchema)).optional(),
});

// wikibase-entityid points at items, properties, lexemes and more; only items are places.
// A missing entity-type fails the parse on purpose: malformed source data stops the build.
const EntityValueSchema = z.object({ "entity-type": z.string(), id: z.string() });
const TimeValueSchema = z.object({
  time: z.string(),
  precision: z.number(),
  calendarmodel: z.string(),
});
const CoordinateValueSchema = z.object({ latitude: z.number(), longitude: z.number() });
const MonolingualValueSchema = z.object({ text: z.string(), language: z.string() });
const QuantityValueSchema = z.object({ amount: z.string() });

type RawSnak = z.infer<typeof RawSnakSchema>;
type RawStatement = z.infer<typeof RawStatementSchema>;

/** Parse one entity object as returned inside `entities` by wbgetentities. */
export function parseEntity(raw: unknown): WikidataEntity {
  const parsed = RawEntitySchema.parse(raw);
  const entity: WikidataEntity = {
    qid: parsed.id,
    revision: parsed.lastrevid,
    sitelinks: toSitelinks(parsed.sitelinks),
    claims: toClaims(parsed.claims),
  };
  // Wikidata is moving shared names to the language-neutral "mul" label (Krishna, Q42891, has
  // no "en" label), and entities pinned before that request carry neither; the English
  // article's title, without its disambiguator, is the name a reader meets there.
  const label =
    parsed.labels?.en?.value ??
    parsed.labels?.mul?.value ??
    entity.sitelinks.enwiki?.replace(/ \([^)]*\)$/, "");
  if (label !== undefined) entity.label = label;
  const description = parsed.descriptions?.en?.value;
  if (description !== undefined) entity.description = description;
  return entity;
}

/**
 * Convert a time statement (with its qualifiers) to a historical date, or say why it
 * cannot be seated. Precision is only ever lowered to what the digits support, never
 * raised; the calendar is named because Caesar's dates are Julian, not Gregorian.
 */
export function toHistoricalDate(
  time: RawTime,
  qualifiers: Record<string, StatementValue[]>,
): HistoricalDateResult {
  const parsed = parseTime(time.time);
  if (parsed === undefined) {
    return { ok: false, reason: `no usable historical year in ${time.time}` };
  }
  const calendar = CALENDARS[time.calendar];
  if (calendar === undefined) return { ok: false, reason: `unknown calendar ${time.calendar}` };
  const precision = precisionFromDigits(time.precision, parsed.month, parsed.day);
  if (precision === undefined) {
    return { ok: false, reason: `precision ${time.precision} is too coarse for a year` };
  }
  const result = HistoricalDateSchema.safeParse({
    year: parsed.year,
    precision,
    calendar,
    ...(precision === "month" || precision === "day" ? { month: parsed.month } : {}),
    ...(precision === "day" ? { day: parsed.day } : {}),
    ...qualifierFields(qualifiers),
  });
  return result.success
    ? { ok: true, date: result.data }
    : { ok: false, reason: result.error.message };
}

/**
 * Choose the statement the reader should see: preferred rank when it yields a date, else
 * normal, always ignoring deprecated and non-time statements. When the chosen rank holds
 * genuinely different dates the first is returned, flagged disputed unless the evidence
 * already hedged it.
 */
export function resolveDate(statements: Statement[]): HistoricalDateResult {
  const usable = statements.filter((s) => s.rank !== "deprecated" && s.value.kind === "time");
  const preferred = convertedDates(usable.filter((s) => s.rank === "preferred"));
  const normal = convertedDates(usable.filter((s) => s.rank === "normal"));
  // A preferred value that cannot be seated must not hide normal evidence that can.
  const chosen = preferred.length > 0 ? preferred : normal;
  const first = chosen[0];
  if (first === undefined) {
    return { ok: false, reason: "no statement converts to a historical date" };
  }
  if (
    chosen.some((date) => !sameDate(date, first)) &&
    first.qualifier === undefined &&
    first.between === undefined
  ) {
    return { ok: true, date: { ...first, qualifier: "disputed" } };
  }
  return { ok: true, date: first };
}

function convertedDates(statements: Statement[]): HistoricalDate[] {
  const dates: HistoricalDate[] = [];
  for (const statement of statements) {
    if (statement.value.kind !== "time") continue;
    const result = toHistoricalDate(statement.value, statement.qualifiers);
    if (result.ok) dates.push(result.date);
  }
  return dates;
}

/** P1448 official names in every language, each with the span its P580/P582 qualifiers give. */
export function datedNames(entity: WikidataEntity): DatedName[] {
  const names: DatedName[] = [];
  for (const statement of entity.claims.P1448 ?? []) {
    if (statement.rank === "deprecated" || statement.value.kind !== "monolingual") continue;
    const name: DatedName = { name: statement.value.text, lang: statement.value.lang };
    const start = firstDate(statement.qualifiers.P580);
    const end = firstDate(statement.qualifiers.P582);
    const span = DateSpanSchema.safeParse({
      ...(start === undefined ? {} : { start }),
      ...(end === undefined ? {} : { end }),
    });
    if (span.success) name.span = span.data;
    names.push(name);
  }
  return names;
}

/** The statements a reader should see: preferred when any is present, else normal; never deprecated. */
export function rankedStatements(statements: Statement[] | undefined): Statement[] {
  const usable = (statements ?? []).filter((statement) => statement.rank !== "deprecated");
  const preferred = usable.filter((statement) => statement.rank === "preferred");
  return preferred.length > 0 ? preferred : usable;
}

/** The P625 point of the best-ranked statement, or undefined when none is usable. */
export function coordinates(entity: WikidataEntity): Coordinates | undefined {
  const statement = rankedStatements(entity.claims.P625).find((s) => s.value.kind === "coordinate");
  if (statement === undefined || statement.value.kind !== "coordinate") return undefined;
  return {
    latitude: statement.value.latitude,
    longitude: statement.value.longitude,
  };
}

/** The Commons file (P18, without "File:") of the best-ranked image statement, if any. */
export function imageFile(entity: WikidataEntity): string | undefined {
  const statement = rankedStatements(entity.claims.P18).find((s) => s.value.kind === "string");
  return statement?.value.kind === "string" ? statement.value.value : undefined;
}

interface ParsedTime {
  year: number;
  month: number;
  day: number;
}

function parseTime(text: string): ParsedTime | undefined {
  const match = TIME_PATTERN.exec(text);
  if (match === null) return undefined;
  const [, sign = "", digits = "", month = "", day = ""] = match;
  const year = Number(digits) * (sign === "-" ? -1 : 1);
  if (year === 0 || year < HISTORY_START || year > HISTORY_END) return undefined;
  return { year, month: Number(month), day: Number(day) };
}

function precisionFromDigits(precision: number, month: number, day: number): Precision | undefined {
  if (precision < 6) return undefined;
  if (precision >= 11 && month !== 0 && day !== 0) return "day";
  if (precision >= 10 && month !== 0) return "month";
  if (precision >= 9) return "year";
  if (precision === 8) return "decade";
  if (precision === 7) return "century";
  return "millennium";
}

function qualifierFields(qualifiers: Record<string, StatementValue[]>): {
  qualifier?: Qualifier;
  between?: { earliest: number; latest: number };
} {
  const fields: { qualifier?: Qualifier; between?: { earliest: number; latest: number } } = {};
  const qualifier = sourcingQualifier(qualifiers);
  if (qualifier !== undefined) fields.qualifier = qualifier;
  const between = betweenYears(qualifiers);
  if (between !== undefined) fields.between = between;
  return fields;
}

function sourcingQualifier(qualifiers: Record<string, StatementValue[]>): Qualifier | undefined {
  let circa = false;
  for (const value of qualifiers.P1480 ?? []) {
    if (value.kind !== "item") continue;
    if (value.qid === DISPUTED_QID) return "disputed";
    if (CIRCA_QIDS.has(value.qid)) circa = true;
  }
  return circa ? "circa" : undefined;
}

/** P1319/P1326 are sharper than the statement's own precision when they bound different years. */
function betweenYears(
  qualifiers: Record<string, StatementValue[]>,
): { earliest: number; latest: number } | undefined {
  const earliest = firstYear(qualifiers.P1319);
  const latest = firstYear(qualifiers.P1326);
  if (earliest === undefined || latest === undefined || earliest >= latest) return undefined;
  return { earliest, latest };
}

function firstYear(values: StatementValue[] | undefined): number | undefined {
  const value = values?.[0];
  if (value === undefined || value.kind !== "time") return undefined;
  return parseTime(value.time)?.year;
}

function firstDate(values: StatementValue[] | undefined): HistoricalDate | undefined {
  const value = values?.[0];
  if (value === undefined || value.kind !== "time") return undefined;
  const result = toHistoricalDate(value, {});
  return result.ok ? result.date : undefined;
}

function sameDate(a: HistoricalDate, b: HistoricalDate): boolean {
  return (
    a.year === b.year &&
    a.precision === b.precision &&
    a.month === b.month &&
    a.day === b.day &&
    a.calendar === b.calendar &&
    a.qualifier === b.qualifier &&
    a.between?.earliest === b.between?.earliest &&
    a.between?.latest === b.between?.latest
  );
}

function toStatementValue(snak: RawSnak): StatementValue {
  if (snak.snaktype === "somevalue") return { kind: "somevalue" };
  if (snak.snaktype === "novalue") return { kind: "novalue" };
  const datavalue = snak.datavalue;
  if (datavalue === undefined) {
    throw new Error(`Wikidata value snak for ${snak.datatype} carries no datavalue`);
  }
  switch (datavalue.type) {
    case "wikibase-entityid": {
      const entity = EntityValueSchema.parse(datavalue.value);
      if (entity["entity-type"] !== "item") return { kind: "other", datatype: snak.datatype };
      const qid = QidSchema.safeParse(entity.id);
      return qid.success
        ? { kind: "item", qid: qid.data }
        : { kind: "other", datatype: snak.datatype };
    }
    case "time": {
      const time = TimeValueSchema.parse(datavalue.value);
      return {
        kind: "time",
        time: time.time,
        precision: time.precision,
        calendar: time.calendarmodel,
      };
    }
    case "globecoordinate": {
      const point = CoordinateValueSchema.parse(datavalue.value);
      return { kind: "coordinate", latitude: point.latitude, longitude: point.longitude };
    }
    case "string":
      return { kind: "string", value: z.string().parse(datavalue.value) };
    case "monolingualtext": {
      const text = MonolingualValueSchema.parse(datavalue.value);
      return { kind: "monolingual", text: text.text, lang: text.language };
    }
    case "quantity": {
      const quantity = QuantityValueSchema.parse(datavalue.value);
      const amount = Number(quantity.amount);
      if (!Number.isFinite(amount)) {
        throw new Error(`Wikidata quantity ${quantity.amount} is not numeric`);
      }
      return { kind: "quantity", amount };
    }
    default:
      return { kind: "other", datatype: snak.datatype };
  }
}

function toStatement(statement: RawStatement): Statement {
  const qualifiers: Record<string, StatementValue[]> = {};
  for (const [pid, snaks] of Object.entries(statement.qualifiers ?? {})) {
    qualifiers[pid] = snaks.map(toStatementValue);
  }
  return { rank: statement.rank, value: toStatementValue(statement.mainsnak), qualifiers };
}

function toSitelinks(
  sitelinks: Record<string, { title: string }> | undefined,
): Record<string, string> {
  const links: Record<string, string> = {};
  for (const [site, link] of Object.entries(sitelinks ?? {})) links[site] = link.title;
  return links;
}

function toClaims(claims: Record<string, RawStatement[]> | undefined): Record<string, Statement[]> {
  const result: Record<string, Statement[]> = {};
  for (const [pid, statements] of Object.entries(claims ?? {})) {
    result[pid] = statements.map(toStatement);
  }
  return result;
}
