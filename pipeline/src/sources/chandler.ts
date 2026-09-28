import { type Year, YearSchema } from "@palimpsest/contracts";
import { cellAt, findColumn, parseCsv } from "./csv";

type Certainty = 1 | 2 | 3;

interface ChandlerPopulation {
  year: Year;
  population: number;
}

export interface ChandlerCity {
  city: string;
  otherNames: string[];
  country: string;
  lat: number;
  lon: number;
  certainty: Certainty;
  populations: ChandlerPopulation[];
}

// The Reba/Chandler file predates UTF-8 and is published as Windows-1252: "Coruña" is
// byte 0xF1, which a UTF-8 decode turns into a replacement character.
const WINDOWS_1252 = new TextDecoder("windows-1252");

const YEAR_COLUMN = /^(bc|ad)_(\d+)$/;

function requireColumn(header: string[], keys: string[], label: string): number {
  const index = findColumn(header, keys);
  if (index < 0) throw new Error(`Chandler CSV has no ${label} column`);
  return index;
}

function requireNumber(text: string, label: string): number {
  if (text === "") throw new Error(`Chandler ${label} is empty`);
  const value = Number(text);
  if (!Number.isFinite(value)) throw new Error(`Chandler ${label} is not numeric: ${text}`);
  return value;
}

function requireCertainty(text: string): Certainty {
  const value = Number(text);
  if (value !== 1 && value !== 2 && value !== 3) {
    throw new Error(`Chandler certainty is not 1, 2 or 3: ${text}`);
  }
  return value;
}

function splitNames(text: string): string[] {
  return text
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "");
}

function yearColumns(header: string[]): { index: number; year: Year }[] {
  const columns: { index: number; year: Year }[] = [];
  for (let index = 0; index < header.length; index += 1) {
    const match = YEAR_COLUMN.exec((header[index] ?? "").trim().toLowerCase());
    if (match === null) continue;
    const [, era = "", digits = ""] = match;
    const magnitude = Number(digits);
    columns.push({ index, year: YearSchema.parse(era === "bc" ? -magnitude : magnitude) });
  }
  return columns;
}

interface ChandlerColumns {
  city: number;
  otherNames: number;
  country: number;
  lat: number;
  lon: number;
  certainty: number;
  years: { index: number; year: Year }[];
}

function columnsFrom(header: string[]): ChandlerColumns {
  return {
    city: requireColumn(header, ["city"], "City"),
    otherNames: requireColumn(header, ["othername", "othernames"], "OtherName"),
    country: requireColumn(header, ["country"], "Country"),
    lat: requireColumn(header, ["latitude", "lat"], "Latitude"),
    lon: requireColumn(header, ["longitude", "lon", "lng"], "Longitude"),
    certainty: requireColumn(header, ["certainty", "certaintymeasure"], "Certainty"),
    years: yearColumns(header),
  };
}

function populationsOf(
  row: string[],
  columns: ChandlerColumns,
  city: string,
): ChandlerPopulation[] {
  const populations: ChandlerPopulation[] = [];
  for (const { index, year } of columns.years) {
    const cell = cellAt(row, index);
    if (cell === "") continue;
    populations.push({ year, population: requireNumber(cell, `${city} ${year}`) });
  }
  // The columns are ordered by year for the pinned file, but the row's own values define
  // the record, so sort rather than trusting the header order.
  return populations.sort((a, b) => a.year - b.year);
}

function toCity(row: string[], columns: ChandlerColumns): ChandlerCity {
  const city = cellAt(row, columns.city);
  return {
    city,
    otherNames: splitNames(cellAt(row, columns.otherNames)),
    country: cellAt(row, columns.country),
    lat: requireNumber(cellAt(row, columns.lat), `${city} latitude`),
    lon: requireNumber(cellAt(row, columns.lon), `${city} longitude`),
    certainty: requireCertainty(cellAt(row, columns.certainty)),
    populations: populationsOf(row, columns, city),
  };
}

/**
 * Read the Chandlers city table, one city per row with a population column per year. A
 * city keeps every populated year, ascending; an empty year cell is simply no record,
 * not a zero, and a city may come back with no populations at all.
 */
export function parseChandler(csvBytes: Uint8Array): ChandlerCity[] {
  const rows = parseCsv(WINDOWS_1252.decode(csvBytes));
  const header = rows[0];
  if (header === undefined) throw new Error("Chandler CSV has no header row");
  const columns = columnsFrom(header);

  const cities: ChandlerCity[] = [];
  for (const row of rows.slice(1)) {
    if (cellAt(row, columns.city) === "") continue;
    cities.push(toCity(row, columns));
  }
  return cities;
}
