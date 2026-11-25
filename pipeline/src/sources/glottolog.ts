import { type Year, YearSchema } from "@palimpsest/schema";
import { unzipSync } from "fflate";
import { cellAt, findColumn, parseCsv } from "./csv.ts";

export interface GlottologFamily {
  glottocode: string;
  name: string;
  macroarea?: string;
  lat?: number;
  lon?: number;
}

export interface GlottologLanguage {
  glottocode: string;
  iso639p3?: string;
  name: string;
  macroarea?: string;
  lat?: number;
  lon?: number;
  familyId?: string;
  familyName?: string;
  firstDocumented?: Year;
  lastDocumented?: Year;
}

export interface ParsedGlottolog {
  languages: GlottologLanguage[];
  families: GlottologFamily[];
}

const MEMBER_SUFFIX = "cldf/languages.csv";
const BANNED_FAMILIES = new Set([
  "book1242",
  "sign1238",
  "unat1236",
  "arti1236",
  "spee1234",
  "pidg1258",
  "uncl1493",
  "mixe1287",
]);

interface Columns {
  level: number;
  code: number;
  iso: number;
  name: number;
  macro: number;
  lat: number;
  lon: number;
  family: number;
  first: number;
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

function primaryMacroarea(raw: string | undefined, lon?: number, lat?: number): string | undefined {
  if (raw === undefined) return undefined;
  if (!raw.includes(";")) return raw;
  if (raw.includes("Eurasia") && lon !== undefined && lat !== undefined && lat > 35 && lon > -20) {
    return "Eurasia";
  }
  return raw.split(";")[0]?.trim() || raw;
}

function resolveColumns(header: string[]): Columns {
  return {
    level: requireColumn(header, ["level"], "Level"),
    code: requireColumn(header, ["glottocode"], "Glottocode"),
    iso: findColumn(header, ["iso639p3code"]),
    name: requireColumn(header, ["name"], "Name"),
    macro: findColumn(header, ["macroarea"]),
    lat: findColumn(header, ["latitude", "lat"]),
    lon: findColumn(header, ["longitude", "lon"]),
    family: findColumn(header, ["familyid", "family"]),
    first: findColumn(header, ["firstyearofdocumentation"]),
    last: findColumn(header, ["lastyearofdocumentation"]),
  };
}

function parseFamilyRow(row: string[], cols: Columns): GlottologFamily | undefined {
  if (cellAt(row, cols.level).toLowerCase() !== "family") return undefined;
  const glottocode = optionalString(row, cols.code);
  const name = optionalString(row, cols.name);
  if (!glottocode || !name || BANNED_FAMILIES.has(glottocode)) return undefined;
  const lat = optionalNumber(row, cols.lat, `${glottocode} latitude`);
  const lon = optionalNumber(row, cols.lon, `${glottocode} longitude`);
  const macroarea = primaryMacroarea(optionalString(row, cols.macro), lon, lat);
  return {
    glottocode,
    name,
    ...(macroarea !== undefined ? { macroarea } : {}),
    ...(lat !== undefined ? { lat } : {}),
    ...(lon !== undefined ? { lon } : {}),
  };
}

function parseLanguageRow(
  row: string[],
  cols: Columns,
  familyMap: Map<string, GlottologFamily>,
): GlottologLanguage | undefined {
  if (cellAt(row, cols.level).toLowerCase() !== "language") return undefined;
  const glottocode = optionalString(row, cols.code);
  const name = optionalString(row, cols.name);
  const familyId = optionalString(row, cols.family);
  if (
    !glottocode ||
    !name ||
    (familyId && BANNED_FAMILIES.has(familyId)) ||
    name.endsWith("Sign Language")
  ) {
    return undefined;
  }
  const iso639p3 = optionalString(row, cols.iso);
  const lat = optionalNumber(row, cols.lat, `${glottocode} latitude`);
  const lon = optionalNumber(row, cols.lon, `${glottocode} longitude`);
  const macroarea = primaryMacroarea(optionalString(row, cols.macro), lon, lat);
  const familyName = familyId ? familyMap.get(familyId)?.name : undefined;
  const firstDocumented = optionalYear(row, cols.first);
  const lastDocumented = optionalYear(row, cols.last);
  return {
    glottocode,
    name,
    ...(iso639p3 !== undefined ? { iso639p3 } : {}),
    ...(macroarea !== undefined ? { macroarea } : {}),
    ...(lat !== undefined ? { lat } : {}),
    ...(lon !== undefined ? { lon } : {}),
    ...(familyId !== undefined ? { familyId } : {}),
    ...(familyName !== undefined ? { familyName } : {}),
    ...(firstDocumented !== undefined ? { firstDocumented } : {}),
    ...(lastDocumented !== undefined ? { lastDocumented } : {}),
  };
}

export function parseGlottolog(zipBytes: Uint8Array): ParsedGlottolog {
  const files = unzipSync(zipBytes);
  const member = Object.keys(files).find((name) => name.endsWith(MEMBER_SUFFIX));
  if (member === undefined) throw new Error(`Glottolog zip has no ${MEMBER_SUFFIX}`);
  const bytes = files[member];
  if (bytes === undefined) throw new Error(`Glottolog zip reader lost ${member}`);
  const rows = parseCsv(new TextDecoder().decode(bytes));
  const header = rows[0];
  if (header === undefined) throw new Error("Glottolog languages.csv has no header row");

  const cols = resolveColumns(header);
  const familyMap = new Map<string, GlottologFamily>();
  for (const row of rows.slice(1)) {
    const fam = parseFamilyRow(row, cols);
    if (fam) familyMap.set(fam.glottocode, fam);
  }
  const languages: GlottologLanguage[] = [];
  for (const row of rows.slice(1)) {
    const lang = parseLanguageRow(row, cols, familyMap);
    if (lang) languages.push(lang);
  }
  return { languages, families: [...familyMap.values()] };
}
