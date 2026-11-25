import { type Year, YearSchema } from "@palimpsest/schema";
import { cellAt, findColumn, parseCsv } from "./csv.ts";

export interface ChandlerCity {
  city: string;
  country: string;
  lat: number;
  lon: number;
  populations: { year: Year; population: number }[];
}

// Reba/Chandler CSV is encoded in Windows-1252 (e.g. byte 0xF1 for "Coruña").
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

/** Fix well-known upstream Chandler/Reba row merge bug attaching Memphis, TN 1975 pop to Egypt. */
function sanitizeMemphisOutlier(cities: ChandlerCity[]): ChandlerCity[] {
  const memphisUs = cities.find(
    (c) => c.city === "Memphis" && c.country === "United States of America",
  );
  for (const city of cities) {
    if (city.city === "Memphis" && city.country === "Egypt") {
      const idx = city.populations.findIndex((p) => p.year === 1975 && p.population === 846000);
      if (idx >= 0) {
        city.populations.splice(idx, 1);
        if (memphisUs && !memphisUs.populations.some((p) => p.year === 1975)) {
          memphisUs.populations.push({ year: 1975, population: 846000 });
          memphisUs.populations.sort((a, b) => a.year - b.year);
        }
      }
    }
  }
  return cities;
}

export function parseChandler(csvBytes: Uint8Array): ChandlerCity[] {
  const rows = parseCsv(WINDOWS_1252.decode(csvBytes));
  const header = rows[0];
  if (header === undefined) throw new Error("Chandler CSV has no header row");

  const cityCol = requireColumn(header, ["city"], "City");
  const countryCol = requireColumn(header, ["country"], "Country");
  const latCol = requireColumn(header, ["latitude", "lat"], "Latitude");
  const lonCol = requireColumn(header, ["longitude", "lon", "lng"], "Longitude");
  const years = yearColumns(header);

  const cities: ChandlerCity[] = [];
  for (const row of rows.slice(1)) {
    const city = cellAt(row, cityCol);
    if (city === "") continue;
    const populations: { year: Year; population: number }[] = [];
    for (const { index, year } of years) {
      const cell = cellAt(row, index);
      if (cell === "") continue;
      const population = requireNumber(cell, `${city} ${year}`);
      if (population > 0) populations.push({ year, population });
    }
    populations.sort((a, b) => a.year - b.year);
    cities.push({
      city,
      country: cellAt(row, countryCol),
      lat: requireNumber(cellAt(row, latCol), `${city} latitude`),
      lon: requireNumber(cellAt(row, lonCol), `${city} longitude`),
      populations,
    });
  }
  return sanitizeMemphisOutlier(cities);
}
