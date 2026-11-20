import { type Year, YearSchema } from "@atlas/schema";
import { unzipSync } from "fflate";
import { cellAt, findColumn, parseCsv } from "./csv.ts";

export interface GlottologLanguage {
  glottocode: string;
  name: string;
  macroarea?: string;
  lat?: number;
  lon?: number;
  familyId?: string;
  lastDocumented?: Year;
}

const MEMBER_SUFFIX = "cldf/languages.csv";

interface Columns {
  level: number;
  code: number;
  name: number;
  macro: number;
  lat: number;
  lon: number;
  family: number;
  last: number;
}

function requireColumn(header: string[], keys: string[], label: string): number {
  const index = findColumn(header, keys);
  if (index < 0) throw new Error(`Glottolog languages.csv has no ${label} column`);
  return index;
}

function optionalString(row: string[], index: number): string | undefined {
  const value = cellAt(row, index);
  return value === "" ? undefined : value;
}

function optionalNumber(row: string[], index: number, label: string): number | undefined {
  const value = cellAt(row, index);
  if (value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Glottolog ${label} is not numeric: ${value}`);
  return parsed;
}

function optionalYear(row: string[], index: number): Year | undefined {
  const value = optionalNumber(row, index, "documentation year");
  if (value === undefined) return undefined;
  const parsed = YearSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function resolveColumns(header: string[]): Columns {
  return {
    level: requireColumn(header, ["level"], "Level"),
    code: requireColumn(header, ["glottocode"], "Glottocode"),
    name: requireColumn(header, ["name"], "Name"),
    macro: findColumn(header, ["macroarea"]),
    lat: findColumn(header, ["latitude", "lat"]),
    lon: findColumn(header, ["longitude", "lon"]),
    family: findColumn(header, ["familyid", "family"]),
    last: findColumn(header, ["lastyearofdocumentation"]),
  };
}

function parseLanguageRow(row: string[], cols: Columns): GlottologLanguage | undefined {
  if (cellAt(row, cols.level).toLowerCase() !== "language") return undefined;
  const glottocode = optionalString(row, cols.code);
  const name = optionalString(row, cols.name);
  if (glottocode === undefined || name === undefined) return undefined;
  const macroarea = optionalString(row, cols.macro);
  const lat = optionalNumber(row, cols.lat, `${glottocode} latitude`);
  const lon = optionalNumber(row, cols.lon, `${glottocode} longitude`);
  const familyId = optionalString(row, cols.family);
  const lastDocumented = optionalYear(row, cols.last);
  return {
    glottocode,
    name,
    ...(macroarea !== undefined ? { macroarea } : {}),
    ...(lat !== undefined ? { lat } : {}),
    ...(lon !== undefined ? { lon } : {}),
    ...(familyId !== undefined ? { familyId } : {}),
    ...(lastDocumented !== undefined ? { lastDocumented } : {}),
  };
}

export function parseGlottolog(zipBytes: Uint8Array): GlottologLanguage[] {
  const files = unzipSync(zipBytes);
  const member = Object.keys(files).find((name) => name.endsWith(MEMBER_SUFFIX));
  if (member === undefined) throw new Error(`Glottolog zip has no ${MEMBER_SUFFIX}`);
  const bytes = files[member];
  if (bytes === undefined) throw new Error(`Glottolog zip reader lost ${member}`);
  const rows = parseCsv(new TextDecoder().decode(bytes));
  const header = rows[0];
  if (header === undefined) throw new Error("Glottolog languages.csv has no header row");

  const cols = resolveColumns(header);
  const languages: GlottologLanguage[] = [];
  for (const row of rows.slice(1)) {
    const lang = parseLanguageRow(row, cols);
    if (lang !== undefined) languages.push(lang);
  }
  return languages;
}
