import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LibraryBook, WorldRegion } from "@palimpsest/schema";
import {
  LIBRARY_COLLECTIONS,
  type LibraryCollectionKey,
  readLibraryCollection,
} from "../sources/index.ts";
import { escapeSql, pushChunkStatements } from "./culture-d1.ts";
import {
  decideRecord,
  groupVolumes,
  type LibraryRejection,
  scoreImportance,
} from "./library-catalogue.ts";

/**
 * Doing: reads the harvested library catalogues, runs the deciding rules over all of them together
 * (so a book scanned by two libraries becomes one book), and writes the SQL that loads the separate
 * `palimpsest-library` D1 database plus a report of what was kept and why the rest was left out.
 */

export const LIBRARY_D1_DATABASE = "palimpsest-library";
const ROWS_PER_FILE = 20_000;

const LIBRARY_SCHEMA_SQL = [
  "DROP TABLE IF EXISTS library_fts;",
  "DROP TABLE IF EXISTS library_books;",
  "CREATE TABLE library_books (id TEXT PRIMARY KEY, printed_year INTEGER NOT NULL, printed_uncertain INTEGER NOT NULL, about_from INTEGER, about_to INTEGER, region TEXT, importance REAL NOT NULL, title TEXT NOT NULL, creator TEXT, subjects TEXT NOT NULL, payload_json TEXT NOT NULL);",
  "CREATE INDEX idx_library_printed ON library_books(printed_year, importance DESC);",
  "CREATE INDEX idx_library_about ON library_books(about_from, about_to);",
  "CREATE VIRTUAL TABLE library_fts USING fts5(title, creator, subjects, content='library_books', content_rowid='rowid', tokenize='unicode61 remove_diacritics 2');",
].join("\n");

const INSERT_PREFIX =
  "INSERT INTO library_books (id, printed_year, printed_uncertain, about_from, about_to, region, importance, title, creator, subjects, payload_json) VALUES\n";

export interface LibraryBuildReport {
  generatedAt: string;
  collections: Array<{ key: LibraryCollectionKey; retrieved: string; records: number }>;
  missingCollections: LibraryCollectionKey[];
  rejected: Partial<Record<LibraryRejection, number>>;
  books: number;
  withAboutPeriod: number;
  uncertainPrintedYear: number;
  byRegion: Partial<Record<WorldRegion | "unplaced", number>>;
  byPrintedCentury: Record<string, number>;
  files: string[];
}

function tuple(book: LibraryBook): string {
  return `(${[
    book.id,
    book.printedYear,
    book.printedYearUncertain ? 1 : 0,
    book.aboutFrom,
    book.aboutTo,
    book.region,
    book.importance,
    book.title,
    book.creator,
    book.subjects.join(" ; "),
    JSON.stringify(book),
  ]
    .map(escapeSql)
    .join(",")})`;
}

function writeSeedFiles(outDir: string, books: readonly LibraryBook[]): string[] {
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(outDir)) {
    if (/^(?:schema|seed-library-\d+)\.sql$/.test(name)) unlinkSync(join(outDir, name));
  }
  writeFileSync(join(outDir, "schema.sql"), `${LIBRARY_SCHEMA_SQL}\n`, "utf8");
  const files = ["schema.sql"];
  for (let start = 0; start < books.length; start += ROWS_PER_FILE) {
    const lines: string[] = [];
    pushChunkStatements(lines, INSERT_PREFIX, books.slice(start, start + ROWS_PER_FILE).map(tuple));
    if (start + ROWS_PER_FILE >= books.length) {
      lines.push("INSERT INTO library_fts(library_fts) VALUES('rebuild');");
    }
    const name = `seed-library-${String(files.length).padStart(2, "0")}.sql`;
    writeFileSync(join(outDir, name), `${lines.join("\n")}\n`, "utf8");
    files.push(name);
  }
  writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify({ files }, null, 2)}\n`, "utf8");
  return files;
}

function countBy<T>(items: readonly T[], keyOf: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = keyOf(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/** Every harvested collection decided together, most important book first. */
export async function decideLibrary(
  rawRoot: string,
): Promise<{ books: LibraryBook[]; report: LibraryBuildReport }> {
  const report: LibraryBuildReport = {
    generatedAt: new Date().toISOString(),
    collections: [],
    missingCollections: [],
    rejected: {},
    books: 0,
    withAboutPeriod: 0,
    uncertainPrintedYear: 0,
    byRegion: {},
    byPrintedCentury: {},
    files: [],
  };
  const candidates = [];
  for (const { key } of LIBRARY_COLLECTIONS) {
    const harvested = await readLibraryCollection(rawRoot, key);
    if (harvested === undefined) {
      report.missingCollections.push(key);
      continue;
    }
    report.collections.push({
      key,
      retrieved: harvested.manifest.retrieved,
      records: harvested.records.length,
    });
    for (const record of harvested.records) {
      const decision = decideRecord(record, key);
      if ("rejected" in decision) {
        report.rejected[decision.rejected] = (report.rejected[decision.rejected] ?? 0) + 1;
      } else {
        candidates.push(decision);
      }
    }
  }
  const books = scoreImportance(groupVolumes(candidates)).sort(
    (a, b) => b.importance - a.importance,
  );
  return { books, report };
}

export async function runLibraryBuild(
  rawRoot: string,
  outDir: string,
): Promise<LibraryBuildReport> {
  const { books, report } = await decideLibrary(rawRoot);
  report.books = books.length;
  report.withAboutPeriod = books.filter((b) => b.aboutFrom !== undefined).length;
  report.uncertainPrintedYear = books.filter((b) => b.printedYearUncertain).length;
  report.byRegion = countBy(books, (b) => b.region ?? "unplaced");
  report.byPrintedCentury = countBy(books, (b) => `${Math.floor(b.printedYear / 100) * 100}s`);
  report.files = writeSeedFiles(outDir, books);
  return report;
}
