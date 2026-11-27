import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type AksharaBookSummary,
  AksharaBookSummarySchema,
  type ArchivalTable,
  type Coords,
  type SourceCitation,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import { z } from "zod";
import { verifyArchiveClearance } from "./clearance.ts";
import { parseCsv } from "./csv.ts";

const CatalogEntrySchema = z.object({
  book_id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  authors: z.array(z.string().min(1)).min(1),
  publication_year: z.number().int(),
  collection: z.string().min(1),
  rubric_score: z.number().min(0).max(100),
  pages: z.number().int().positive(),
  tables_count: z.number().int().nonnegative(),
  archive_id: z.string().optional(),
  path: z.string().min(1),
});

const CatalogSchema = z.object({
  book_count: z.number().int().nonnegative(),
  total_tables: z.number().int().nonnegative(),
  books: z.array(CatalogEntrySchema),
});

const TableEntrySchema = z.object({
  table_id: z.string().min(1),
  csv_file: z.string().min(1),
  caption: z.string().min(1),
  printed_folio: z.string().optional(),
  arithmetic_verified: z.boolean().optional(),
});

const TablesManifestSchema = z.object({
  table_count: z.number().int().nonnegative(),
  tables: z.array(TableEntrySchema),
});

interface AksharaGeoMeta {
  focalYear: Year;
  region: WorldRegion;
  coords: Coords;
  linkedDossierSlug?: string;
}

const COORD_PINS = {
  patna: [85.137, 25.594],
  delhi: [77.209, 28.614],
  gaur: [88.133, 24.867],
  assam: [94.217, 26.75],
  agra: [78.008, 27.177],
  bombay: [72.878, 19.076],
  surat: [72.831, 21.17],
  calcutta: [88.364, 22.573],
  faridpur: [89.84, 23.607],
  allahabad: [81.846, 25.436],
  bantam: [106.154, -6.036],
  lahore: [74.359, 31.52],
  madras: [80.271, 13.083],
  london: [-0.128, 51.507],
  seringapatam: [76.683, 12.423],
  coimbatore: [76.956, 11.017],
  mangalore: [74.856, 12.914],
  pune: [73.857, 18.52],
  muziris: [76.21, 10.16],
} satisfies Record<string, Coords>;

const BOOK_META: Readonly<Record<string, AksharaGeoMeta>> = {
  "early-history-of-india-1924": {
    focalYear: -326,
    region: "south-asia",
    coords: COORD_PINS.patna,
  },
  "mughal-administration": {
    focalYear: 1670,
    region: "south-asia",
    coords: COORD_PINS.delhi,
    linkedDossierSlug: "deccan-surat-1665",
  },
  "palas-of-bengal": { focalYear: 810, region: "south-asia", coords: COORD_PINS.gaur },
  "early-history-tea-industry": { focalYear: 1840, region: "south-asia", coords: COORD_PINS.assam },
  "early-travels-in-india-1583-1619": {
    focalYear: 1608,
    region: "south-asia",
    coords: COORD_PINS.agra,
    linkedDossierSlug: "indian-ocean-1607",
  },
  "east-india-exchange-currency-1920": {
    focalYear: 1920,
    region: "south-asia",
    coords: COORD_PINS.bombay,
  },
  "east-india-trade-17th-century-khan": {
    focalYear: 1670,
    region: "south-asia",
    coords: COORD_PINS.surat,
    linkedDossierSlug: "deccan-surat-1665",
  },
  "economic-causes-of-famines-in-india-ray-1909": {
    focalYear: 1900,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
  },
  "economic-history-india-early-british-dutt": {
    focalYear: 1800,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
    linkedDossierSlug: "mysore-malabar-1792",
  },
  "economic-history-india-victorian-age-dutt": {
    focalYear: 1857,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
    linkedDossierSlug: "year-1857",
  },
  "economic-life-bengal-district-faridpur-1916": {
    focalYear: 1916,
    region: "south-asia",
    coords: COORD_PINS.faridpur,
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "economics-in-india-inaugural-lecture-jevons-1915": {
    focalYear: 1915,
    region: "south-asia",
    coords: COORD_PINS.allahabad,
  },
  "eic-first-letter-book-1600-1619": {
    focalYear: 1607,
    region: "southeast-asia-oceania",
    coords: COORD_PINS.bantam,
    linkedDossierSlug: "indian-ocean-1607",
  },
  "englands-debt-to-india-lajpat-rai-1917": {
    focalYear: 1917,
    region: "south-asia",
    coords: COORD_PINS.lahore,
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "english-factories-india-1618-1621-vol-01": {
    focalYear: 1619,
    region: "south-asia",
    coords: COORD_PINS.surat,
    linkedDossierSlug: "hirado-ayutthaya-1615",
  },
  "english-factories-india-1624-1629-vol-03": {
    focalYear: 1626,
    region: "south-asia",
    coords: COORD_PINS.surat,
  },
  "english-factories-india-1630-1633-vol-04": {
    focalYear: 1631,
    region: "south-asia",
    coords: COORD_PINS.surat,
  },
  "english-factories-india-1634-1636-vol-05": {
    focalYear: 1635,
    region: "south-asia",
    coords: COORD_PINS.surat,
  },
  "english-factories-india-1637-1641-vol-06": {
    focalYear: 1639,
    region: "south-asia",
    coords: COORD_PINS.madras,
  },
  "english-factories-india-1642-1645-vol-07": {
    focalYear: 1643,
    region: "south-asia",
    coords: COORD_PINS.madras,
  },
  "english-factories-india-1661-1664-vol-11": {
    focalYear: 1664,
    region: "south-asia",
    coords: COORD_PINS.surat,
    linkedDossierSlug: "deccan-surat-1665",
  },
  "english-factories-india-1665-1667-vol-12": {
    focalYear: 1666,
    region: "south-asia",
    coords: COORD_PINS.surat,
    linkedDossierSlug: "deccan-surat-1665",
  },
  "essays-speeches-addresses-writings-naoroji-1887": {
    focalYear: 1887,
    region: "south-asia",
    coords: COORD_PINS.bombay,
  },
  "famines-and-land-assessments": {
    focalYear: 1900,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
  },
  "from-akbar-to-aurangzeb": {
    focalYear: 1623,
    region: "south-asia",
    coords: COORD_PINS.agra,
    linkedDossierSlug: "deccan-surat-1665",
  },
  "guide-to-india-office-records-1919": {
    focalYear: 1857,
    region: "europe",
    coords: COORD_PINS.london,
    linkedDossierSlug: "year-1857",
  },
  "history-and-economics-indian-famines-loveday-1914": {
    focalYear: 1877,
    region: "south-asia",
    coords: COORD_PINS.delhi,
  },
  "india-at-the-death-of-akbar": {
    focalYear: 1605,
    region: "south-asia",
    coords: COORD_PINS.agra,
    linkedDossierSlug: "indian-ocean-1607",
  },
  "indian-famines-causes-prevention-dutt-1901": {
    focalYear: 1901,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
  },
  "indian-finance-moxon-1881": { focalYear: 1881, region: "south-asia", coords: COORD_PINS.bombay },
  "journey-from-madras-vol-i": {
    focalYear: 1800,
    region: "south-asia",
    coords: COORD_PINS.seringapatam,
    linkedDossierSlug: "mysore-malabar-1792",
  },
  "journey-from-madras-vol-ii": {
    focalYear: 1800,
    region: "south-asia",
    coords: COORD_PINS.coimbatore,
    linkedDossierSlug: "mysore-malabar-1792",
  },
  "journey-from-madras-vol-iii": {
    focalYear: 1801,
    region: "south-asia",
    coords: COORD_PINS.mangalore,
    linkedDossierSlug: "mysore-malabar-1792",
  },
  "judicial-revenue-systems-india-rammohun-1832": {
    focalYear: 1832,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
  },
  "musalmans-and-money-lenders": {
    focalYear: 1886,
    region: "south-asia",
    coords: COORD_PINS.lahore,
  },
  "peishwas-diaries-intro": { focalYear: 1760, region: "south-asia", coords: COORD_PINS.pune },
  "periplus-erythraean-sea": {
    focalYear: 60,
    region: "south-asia",
    coords: COORD_PINS.muziris,
    linkedDossierSlug: "muziris-red-sea-60",
  },
  "poverty-and-un-british-rule": {
    focalYear: 1901,
    region: "south-asia",
    coords: COORD_PINS.bombay,
  },
  "recent-economic-developments-punjab-wilson-1910": {
    focalYear: 1910,
    region: "south-asia",
    coords: COORD_PINS.lahore,
  },
  "report-past-famines-bombay-etheridge-1868": {
    focalYear: 1868,
    region: "south-asia",
    coords: COORD_PINS.bombay,
  },
  "some-aspects-indian-commerce-industry-shirras-1911": {
    focalYear: 1911,
    region: "south-asia",
    coords: COORD_PINS.calcutta,
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "speeches-and-writings-naoroji-1918": {
    focalYear: 1906,
    region: "south-asia",
    coords: COORD_PINS.bombay,
  },
  "speeches-writings-sarojini-naidu": {
    focalYear: 1917,
    region: "south-asia",
    coords: COORD_PINS.patna,
    linkedDossierSlug: "india-partition-1947",
  },
  "indian-shipping": {
    focalYear: 1025,
    region: "south-asia",
    coords: COORD_PINS.madras,
    linkedDossierSlug: "srivijaya-chola-1025",
  },
  "while-sewing-sandals": {
    focalYear: 1899,
    region: "south-asia",
    coords: COORD_PINS.madras,
    linkedDossierSlug: "mysore-malabar-1792",
  },
  "truth-about-indian-opium": { focalYear: 1895, region: "south-asia", coords: COORD_PINS.patna },
};

function resolveAksharaLibDir(aksharaLib: string): string {
  const nested = join(aksharaLib, "akshara_library");
  return existsSync(join(nested, "catalog.json")) ? nested : aksharaLib;
}

function resolveBookDir(libDir: string, bookId: string): string | undefined {
  const collectionsDir = join(libDir, "collections");
  if (!existsSync(collectionsDir)) return undefined;
  for (const col of readdirSync(collectionsDir)) {
    const candidate = join(collectionsDir, col, bookId);
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

function cleanCsvCell(raw: string, isHeader = false): string {
  const trimmed = raw.trim();
  if (/^(?:\.\s*){3,}$|^(?:-\s*){3,}$/.test(trimmed)) return isHeader ? "" : "—";
  const withoutLeaders = trimmed.replace(/(?:\s*\.\s*){2,}$/, "").trim();
  return withoutLeaders.replace(/\s+/g, " ");
}

function resolveCellDitto(cell: string, above: string): string {
  if (!above) return cell;
  if (/^(?:„|""|''|"|ditto)$/i.test(cell)) return above;
  if (/^„\s+/.test(cell)) {
    const leadWord = above.split(/\s+/)[0] ?? "";
    return leadWord ? cell.replace(/^„/, leadWord) : cell;
  }
  if (/\bditto\b/i.test(cell)) {
    const aboveTokens = above.split(/\s+/);
    const curTokens = cell.split(/\s+/);
    return curTokens
      .map((tok, i) => (/^ditto\.?$/i.test(tok) ? (aboveTokens[i] ?? aboveTokens[0] ?? tok) : tok))
      .join(" ");
  }
  return cell;
}

function trimEmptyTrailingCols(grid: string[][]): string[][] {
  const maxCols = Math.max(...grid.map((r) => r.length));
  let keepCols = maxCols;
  while (keepCols > 2 && grid.every((r) => (r[keepCols - 1] ?? "") === "")) {
    keepCols -= 1;
  }
  return grid.map((r) => r.slice(0, keepCols));
}

function isSubHeaderRow(row: readonly string[] | undefined): boolean {
  if (!row || (row[0] ?? "") !== "") return false;
  return row.some(
    (c) => (c.length > 0 && !/^(?:\d|£|Rs\.?\b|\$)/i.test(c)) || /^(?:Rs\.?|£)$/i.test(c),
  );
}

function mergeTwoHeaderRows(topRow: readonly string[], subRow: readonly string[]): string[] {
  const alignedTop = [...topRow];
  const lastCol = alignedTop.length - 1;
  if (
    lastCol > 0 &&
    (alignedTop[lastCol] ?? "") === "" &&
    (subRow[lastCol] ?? "") === "" &&
    (alignedTop[lastCol - 1] ?? "") !== "" &&
    (subRow[lastCol - 1] ?? "") !== ""
  ) {
    alignedTop[lastCol] = alignedTop[lastCol - 1] ?? "";
    alignedTop[lastCol - 1] = "";
  }
  return alignedTop.map((top, i) => {
    const sub = (subRow[i] ?? "").replace(/\.$/, "");
    const cleanTop = top.replace(/\.$/, "");
    const isSpanGroup =
      cleanTop.length > 0 &&
      (alignedTop[i + 1] ?? "") === "" &&
      sub.length > 0 &&
      (subRow[i + 1] ?? "") !== "";
    if ((!cleanTop || isSpanGroup) && sub) return sub;
    if (cleanTop && sub) return `${cleanTop} (${sub})`;
    return cleanTop;
  });
}

function finalizeHeaders(rawHeaders: readonly string[]): string[] {
  return rawHeaders.map((h, i) => {
    const clean = h.replace(/\.$/, "").trim();
    if (!clean) return i === 0 ? "Item" : `Column ${i + 1}`;
    if (/^Column\s+\d+$/i.test(clean)) return "Value / Detail";
    return clean;
  });
}

function extractDataRows(
  rawGrid: readonly string[][],
  startIdx: number,
  colCount: number,
): string[][] {
  const rows: string[][] = [];
  let prevRow: string[] = [];
  for (const rawRow of rawGrid.slice(startIdx)) {
    const padded = Array.from({ length: colCount }, (_, idx) =>
      resolveCellDitto(rawRow[idx] ?? "", prevRow[idx] ?? ""),
    );
    if (padded.every((c) => c === "")) continue;
    rows.push(padded);
    prevRow = padded;
    if (rows.length >= 16) break;
  }
  return rows;
}

function loadManifestEntry(bookDir: string, tableId: string) {
  const manifestPath = join(bookDir, "datasets/tables_manifest.json");
  if (!existsSync(manifestPath)) return undefined;
  const manifest = TablesManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8")));
  const entry = manifest.tables.find((t) => t.table_id === tableId);
  return entry ? { entry, tableCount: manifest.table_count } : undefined;
}

/**
 * Load and clean an Akshara statistical CSV table via `datasets/tables_manifest.json` + `./csv.ts`.
 */
export function readAksharaCsvTable(
  aksharaLib: string,
  bookId: string,
  tableId: string,
  opts: {
    title: string;
    subtitle?: string;
    citationId: string;
    columns?: readonly string[];
    skipRows?: number;
  },
): ArchivalTable | undefined {
  const bookDir = resolveBookDir(resolveAksharaLibDir(aksharaLib), bookId);
  if (!bookDir) return undefined;
  const found = loadManifestEntry(bookDir, tableId);
  if (!found) return undefined;
  const csvPath = join(bookDir, "datasets", found.entry.csv_file);
  if (!existsSync(csvPath)) return undefined;

  const rawGrid = trimEmptyTrailingCols(
    parseCsv(readFileSync(csvPath, "utf8")).map((r, rowIdx) =>
      r.map((cell) => cleanCsvCell(cell, rowIdx <= 1)),
    ),
  );
  const row0 = rawGrid[0];
  if (!row0) return undefined;
  const hasSubHeader = isSubHeaderRow(rawGrid[1]);
  const mergedHeader = hasSubHeader && rawGrid[1] ? mergeTwoHeaderRows(row0, rawGrid[1]) : row0;
  const startRow = (hasSubHeader ? 2 : 1) + (opts.skipRows ?? 0);
  const columns = opts.columns ? [...opts.columns] : finalizeHeaders(mergedHeader);
  const rows = extractDataRows(rawGrid, startRow, columns.length);
  if (columns.length < 2 || rows.length === 0) return undefined;

  return {
    title: opts.title,
    ...(opts.subtitle !== undefined ? { subtitle: opts.subtitle } : {}),
    columns,
    rows,
    sourceBookId: bookId,
    ...(found.entry.printed_folio ? { printedFolio: found.entry.printed_folio } : {}),
    arithmeticVerified: found.entry.arithmetic_verified ?? false,
    totalBookTables: found.tableCount,
    citationId: opts.citationId,
  };
}

function cleanAksharaMarkdown(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/^>\s*\*\[Margin:[^\]]*\]\*.*$/gm, " ")
    .replace(/^>\s*/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\[p\.\s*\d+\]/gi, "")
    .replace(/<\/?span[^>]*>/gi, "")
    .replace(/\\([.])/g, "$1")
    .replace(/\*+/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extract a clean verbatim historical passage from an Akshara edition markdown file.
 */
export function readAksharaTextExcerpt(
  aksharaLib: string,
  relPath: string,
  marker: string,
  maxChars = 640,
): string | undefined {
  const fullPath = join(resolveAksharaLibDir(aksharaLib), relPath);
  if (!existsSync(fullPath)) return undefined;
  const raw = readFileSync(fullPath, "utf8");
  const idx = raw.indexOf(marker);
  if (idx < 0) return undefined;
  const cleaned = cleanAksharaMarkdown(raw.slice(idx, idx + maxChars + 420));
  if (cleaned.length <= maxChars) return cleaned;
  const window = cleaned.slice(0, maxChars + 1);
  const sentence = /^([\s\S]{150,}[.!?])(?:\s|$)/.exec(window);
  if (sentence?.[1]) return sentence[1].trim();
  const space = window.lastIndexOf(" ");
  return `${(space > 100 ? window.slice(0, space) : cleaned.slice(0, maxChars)).trim()}…`;
}

function pickSampleCaptions(tables: readonly z.infer<typeof TableEntrySchema>[]): string[] {
  const descriptive = tables
    .map((t) => t.caption.trim())
    .filter((c) => c.length > 0 && !/^Table\s+\d+$/i.test(c));
  const pool = descriptive.length > 0 ? descriptive : tables.map((t) => t.caption.trim());
  const first = [...new Set(pool)][0];
  if (!first) return [];
  return [first.length > 80 ? `${first.slice(0, 79).trimEnd()}…` : first];
}

export interface IndexedAksharaTable {
  id: string;
  bookId: string;
  bookTitle: string;
  caption: string;
  printedFolio?: string;
  arithmeticVerified: boolean;
  focalYear: Year;
  region: WorldRegion;
  coords: Coords;
  dossierSlug?: string;
}

export interface AksharaCorpus {
  books: AksharaBookSummary[];
  allTables: IndexedAksharaTable[];
  totalTables: number;
  sources: SourceCitation[];
}

function buildAksharaBookEntry(
  libDir: string,
  entry: z.infer<typeof CatalogEntrySchema>,
): {
  summary: AksharaBookSummary;
  tables: IndexedAksharaTable[];
  citation: SourceCitation;
  tablesCount: number;
} {
  const pdBasis = verifyArchiveClearance({
    id: entry.book_id,
    pubYear: entry.publication_year,
    pdBasis: "cc0",
  });
  const manifestPath = join(libDir, entry.path, "datasets/tables_manifest.json");
  const manifest = existsSync(manifestPath)
    ? TablesManifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8")))
    : undefined;
  const tablesCount = manifest ? manifest.tables.length : entry.tables_count;
  const verifiedTablesCount = manifest
    ? manifest.tables.filter((t) => t.arithmetic_verified === true).length
    : 0;
  const geo: AksharaGeoMeta = BOOK_META[entry.book_id] ?? {
    focalYear: entry.publication_year as Year,
    region: "south-asia",
    coords: COORD_PINS.delhi,
  };
  const subtitle = entry.subtitle?.trim();
  const archiveUrl = entry.archive_id
    ? `https://archive.org/details/${entry.archive_id}`
    : undefined;

  const summary = AksharaBookSummarySchema.parse({
    bookId: entry.book_id,
    collection: entry.collection,
    title: entry.title,
    ...(subtitle ? { subtitle } : {}),
    authors: entry.authors,
    publicationYear: entry.publication_year,
    pages: entry.pages,
    tablesCount,
    verifiedTablesCount,
    rubricScore: entry.rubric_score,
    focalYear: geo.focalYear,
    region: geo.region,
    coords: geo.coords,
    pdBasis,
    sampleTableCaptions: manifest ? pickSampleCaptions(manifest.tables) : [],
    ...(geo.linkedDossierSlug ? { linkedDossierSlug: geo.linkedDossierSlug } : {}),
  });

  const tables: IndexedAksharaTable[] = manifest
    ? manifest.tables.map((t) => {
        const printedFolio = t.printed_folio?.trim();
        return {
          id: `${entry.book_id}:${t.table_id}`,
          bookId: entry.book_id,
          bookTitle: entry.title,
          caption: t.caption.trim(),
          ...(printedFolio ? { printedFolio } : {}),
          arithmeticVerified: t.arithmetic_verified ?? false,
          focalYear: geo.focalYear,
          region: geo.region,
          coords: geo.coords,
          ...(geo.linkedDossierSlug ? { dossierSlug: geo.linkedDossierSlug } : {}),
        };
      })
    : [];

  const citation: SourceCitation = {
    id: `ak-book-${entry.book_id}`,
    source: "akshara",
    title: `Project Akshara — ${entry.authors.join(", ")}, ${entry.title} (${entry.publication_year})`,
    ...(archiveUrl ? { url: archiveUrl } : {}),
    license: "CC0 1.0 Universal (Public Domain Dedication; Project Akshara)",
    pdBasis,
  };
  return { summary, tables, citation, tablesCount };
}

/**
 * Scan and validate all 43 Akshara CC0 editions via `catalog.json` and `tables_manifest.json`.
 */
export function loadAksharaCorpus(archivesRoot: string): AksharaCorpus | undefined {
  const libDir = resolveAksharaLibDir(join(archivesRoot, "akshara_new_portable"));
  const catalogPath = join(libDir, "catalog.json");
  if (!existsSync(catalogPath)) return undefined;

  const catalog = CatalogSchema.parse(JSON.parse(readFileSync(catalogPath, "utf8")));
  const books: AksharaBookSummary[] = [];
  const allTables: IndexedAksharaTable[] = [];
  const sources: SourceCitation[] = [];
  let totalTables = 0;

  for (const entry of catalog.books) {
    const built = buildAksharaBookEntry(libDir, entry);
    books.push(built.summary);
    allTables.push(...built.tables);
    sources.push(built.citation);
    totalTables += built.tablesCount;
  }
  return { books, allTables, totalTables, sources };
}
