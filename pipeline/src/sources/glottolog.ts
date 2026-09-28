import { type Year, YearSchema } from "@palimpsest/contracts";
import { unzipSync } from "fflate";
import { cellAt, findColumn, parseCsv } from "./csv";

export interface GlottologLanguage {
  glottocode: string;
  name: string;
  macroarea?: string;
  lat?: number;
  lon?: number;
  iso?: string;
  familyId?: string;
  firstDocumented?: Year;
  lastDocumented?: Year;
  isolate: boolean;
}

// The CLDF release nests the table under a versioned directory; match the stable suffix.
const MEMBER_SUFFIX = "cldf/languages.csv";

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
  if (!Number.isFinite(parsed)) {
    throw new Error(`Glottolog ${label} is not numeric: ${value}`);
  }
  return parsed;
}

// A documented year outside the history span is dropped rather than clamped to its edge,
// which would claim a documentation date the source never stated.
function optionalYear(row: string[], index: number): Year | undefined {
  const value = optionalNumber(row, index, "documentation year");
  if (value === undefined) return undefined;
  const parsed = YearSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function requireIsolate(row: string[], index: number): boolean {
  const value = cellAt(row, index).toLowerCase();
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0" || value === "") return false;
  throw new Error(`Glottolog Is_Isolate is not a boolean: ${value}`);
}

interface GlottologColumns {
  level: number;
  code: number;
  name: number;
  macroarea: number;
  lat: number;
  lon: number;
  iso: number;
  family: number;
  first: number;
  last: number;
  isolate: number;
}

function columnsFrom(header: string[]): GlottologColumns {
  // Glottocode is the language code; ID is the CLDF row id and must never stand in for it.
  return {
    level: requireColumn(header, ["level"], "Level"),
    code: requireColumn(header, ["glottocode"], "Glottocode"),
    name: requireColumn(header, ["name"], "Name"),
    macroarea: findColumn(header, ["macroarea"]),
    lat: findColumn(header, ["latitude", "lat"]),
    lon: findColumn(header, ["longitude", "lon"]),
    iso: findColumn(header, ["iso639p3code", "iso6393", "iso"]),
    family: findColumn(header, ["familyid", "family"]),
    first: findColumn(header, ["firstyearofdocumentation"]),
    last: findColumn(header, ["lastyearofdocumentation"]),
    isolate: requireColumn(header, ["isisolate", "isolate"], "Is_Isolate"),
  };
}

function optionalFields(
  row: string[],
  columns: GlottologColumns,
  glottocode: string,
): Partial<GlottologLanguage> {
  const fields: Partial<GlottologLanguage> = {};
  const macroarea = optionalString(row, columns.macroarea);
  if (macroarea !== undefined) fields.macroarea = macroarea;
  const lat = optionalNumber(row, columns.lat, `${glottocode} latitude`);
  if (lat !== undefined) fields.lat = lat;
  const lon = optionalNumber(row, columns.lon, `${glottocode} longitude`);
  if (lon !== undefined) fields.lon = lon;
  const iso = optionalString(row, columns.iso);
  if (iso !== undefined) fields.iso = iso;
  const familyId = optionalString(row, columns.family);
  if (familyId !== undefined) fields.familyId = familyId;
  const firstDocumented = optionalYear(row, columns.first);
  if (firstDocumented !== undefined) fields.firstDocumented = firstDocumented;
  const lastDocumented = optionalYear(row, columns.last);
  if (lastDocumented !== undefined) fields.lastDocumented = lastDocumented;
  return fields;
}

function toLanguage(row: string[], columns: GlottologColumns): GlottologLanguage {
  const glottocode = optionalString(row, columns.code);
  if (glottocode === undefined) throw new Error("Glottolog language row has no glottocode");
  const name = optionalString(row, columns.name);
  if (name === undefined) throw new Error(`Glottolog language ${glottocode} has no name`);
  return {
    glottocode,
    name,
    isolate: requireIsolate(row, columns.isolate),
    ...optionalFields(row, columns, glottocode),
  };
}

/**
 * Read the language table out of the pinned Glottolog CLDF zip. Families and dialects are
 * not languages and are dropped; empty cells become undefined so a missing coordinate is
 * visibly missing rather than a false zero.
 */
export function parseGlottolog(zipBytes: Uint8Array): GlottologLanguage[] {
  const files = unzipSync(zipBytes);
  const member = Object.keys(files).find((name) => name.endsWith(MEMBER_SUFFIX));
  if (member === undefined) throw new Error(`Glottolog zip has no ${MEMBER_SUFFIX}`);
  const bytes = files[member];
  if (bytes === undefined) throw new Error(`Glottolog zip reader lost ${member}`);
  const rows = parseCsv(new TextDecoder().decode(bytes));
  const header = rows[0];
  if (header === undefined) throw new Error("Glottolog languages.csv has no header row");
  const columns = columnsFrom(header);

  const languages: GlottologLanguage[] = [];
  for (const row of rows.slice(1)) {
    // The CLDF spec writes "language" lowercase, but a differently-cased release is still
    // the language level, not a family to drop.
    if (cellAt(row, columns.level).toLowerCase() !== "language") continue;
    languages.push(toLanguage(row, columns));
  }
  return languages;
}
