import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { LIBRARY_SCHEMA_SQL, type LibraryBook, type WorldRegion } from "@palimpsest/schema";
import {
  LIBRARY_COLLECTIONS,
  type LibraryCollectionKey,
  readLibraryCollection,
} from "../sources/index.ts";
import { escapeSql, pushChunkStatements } from "./culture-d1.ts";
import {
  decideRecord,
  groupVolumes,
  isUnsignedRun,
  type LibraryRejection,
  scoreImportance,
} from "./library-catalogue.ts";

/**
 * Doing: reads the harvested library catalogues, runs the deciding rules over all of them together
 * (copies with the same title, creator and year become one book, even across libraries), and writes the SQL that loads the separate
 * `palimpsest-library` D1 database plus a report of what was kept and why the rest was left out.
 */

export const LIBRARY_D1_DATABASE = "palimpsest-library";
const ROWS_PER_FILE = 20_000;

const INSERT_PREFIX =
  "INSERT INTO library_books (id, printed_year, year_rank, year_region_rank, about_from, about_to, region, importance, payload_json) VALUES\n";

/** Unplaced books are counted under the empty region. */
const UNPLACED = "";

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

interface Ranks {
  year?: number;
  yearRegion?: number;
}

/** Each dated book's place within its printed year, and within its year and region, best first. */
function rankBooks(books: readonly LibraryBook[]): Map<string, Ranks> {
  const ordered = [...books].sort(
    (a, b) => b.importance - a.importance || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const seen = new Map<string, number>();
  const next = (key: string): number => {
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return n;
  };
  const ranks = new Map<string, Ranks>();
  for (const book of ordered) {
    if (book.printedYearUncertain) continue;
    const r: Ranks = { year: next(`${book.printedYear}`) };
    if (book.region !== undefined) r.yearRegion = next(`${book.printedYear}|${book.region}`);
    ranks.set(book.id, r);
  }
  return ranks;
}

function tuple(book: LibraryBook, ranks: Ranks | undefined): string {
  return `(${[
    book.id,
    book.printedYear,
    ranks?.year,
    ranks?.yearRegion,
    book.aboutFrom,
    book.aboutTo,
    book.region,
    book.importance,
    JSON.stringify(book),
  ]
    .map(escapeSql)
    .join(",")})`;
}

function countStatements(books: readonly LibraryBook[]): string[] {
  const years = new Map<string, number>();
  const periods = new Map<string, number>();
  for (const book of books) {
    const region = book.region ?? UNPLACED;
    if (!book.printedYearUncertain) {
      const key = `${book.printedYear},${escapeSql(region)}`;
      years.set(key, (years.get(key) ?? 0) + 1);
    }
    if (book.aboutFrom !== undefined && book.aboutTo !== undefined) {
      const key = `${book.aboutFrom},${book.aboutTo},${escapeSql(region)}`;
      periods.set(key, (periods.get(key) ?? 0) + 1);
    }
  }
  const lines: string[] = [];
  pushChunkStatements(
    lines,
    "INSERT INTO library_year_counts (printed_year, region, n) VALUES\n",
    [...years].map(([key, n]) => `(${key},${n})`),
  );
  pushChunkStatements(
    lines,
    "INSERT INTO library_period_counts (about_from, about_to, region, n) VALUES\n",
    [...periods].map(([key, n]) => `(${key},${n})`),
  );
  return lines;
}

function writeSeedFiles(outDir: string, books: readonly LibraryBook[]): string[] {
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(outDir)) {
    if (/^(?:schema|seed-library-\d+)\.sql$/.test(name)) unlinkSync(join(outDir, name));
  }
  writeFileSync(
    join(outDir, "schema.sql"),
    `${LIBRARY_SCHEMA_SQL}\n${countStatements(books).join("\n")}\n`,
    "utf8",
  );
  const files = ["schema.sql"];
  const ranks = rankBooks(books);
  for (let start = 0; start < books.length; start += ROWS_PER_FILE) {
    const lines: string[] = [];
    const chunk = books.slice(start, start + ROWS_PER_FILE);
    pushChunkStatements(
      lines,
      INSERT_PREFIX,
      chunk.map((book) => tuple(book, ranks.get(book.id))),
    );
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
  if (report.missingCollections.length > 0) {
    // A partial build would replace the whole live shelf on the next remote seed.
    throw new Error(
      `Library catalogues not harvested: ${report.missingCollections.join(", ")}. Run npm run harvest:library first.`,
    );
  }
  const grouped = groupVolumes(candidates).filter((book) => {
    if (!isUnsignedRun(book)) return true;
    report.rejected.periodical = (report.rejected.periodical ?? 0) + 1;
    return false;
  });
  const books = scoreImportance(grouped).sort((a, b) => b.importance - a.importance);
  return { books, report };
}

interface StagedBookNote {
  id: string;
  model: string;
  verdict: { kept: boolean; description?: string; englishTitle?: string };
}

function loadStagedDescriptions(
  filePath: string,
): Map<string, { description: string; englishTitle?: string; model: string }> {
  const out = new Map<string, { description: string; englishTitle?: string; model: string }>();
  if (!existsSync(filePath)) return out;
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const parsed = JSON.parse(line) as StagedBookNote;
      if (parsed.verdict?.kept && parsed.verdict.description) {
        out.set(parsed.id, {
          description: parsed.verdict.description,
          ...(parsed.verdict.englishTitle ? { englishTitle: parsed.verdict.englishTitle } : {}),
          model: parsed.model,
        });
      }
    } catch {
      // ignore truncated trailing line from an interrupted run
    }
  }
  return out;
}

function mergeStagedDescriptions(books: LibraryBook[], stagedPath: string): LibraryBook[] {
  const notes = loadStagedDescriptions(stagedPath);
  if (notes.size === 0) return books;
  return books.map((book) => {
    const note = notes.get(book.id);
    if (!note) return book;
    const cleanOrig = book.title.trim().toLowerCase();
    const hasNewTitle =
      note.englishTitle !== undefined && note.englishTitle.trim().toLowerCase() !== cleanOrig;
    return {
      ...book,
      ...(hasNewTitle ? { englishTitle: note.englishTitle } : {}),
      description: note.description,
      descriptionModel: note.model,
    };
  });
}

export async function runLibraryBuild(
  rawRoot: string,
  outDir: string,
  descriptionsFile = join(dirname(rawRoot), "research", "library-descriptions-ember.jsonl"),
): Promise<LibraryBuildReport> {
  const { books: rawBooks, report } = await decideLibrary(rawRoot);
  const books = mergeStagedDescriptions(rawBooks, descriptionsFile);
  report.books = books.length;
  report.withAboutPeriod = books.filter((b) => b.aboutFrom !== undefined).length;
  report.uncertainPrintedYear = books.filter((b) => b.printedYearUncertain).length;
  report.byRegion = countBy(books, (b) => b.region ?? "unplaced");
  report.byPrintedCentury = countBy(books, (b) => `${Math.floor(b.printedYear / 100) * 100}s`);
  report.files = writeSeedFiles(outDir, books);
  return report;
}
