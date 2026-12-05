import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CultureWork, YearZeitgeist } from "@palimpsest/schema";

const MAX_ROWS_PER_FILE = 4000;
const INSERT_BATCH_SIZE = 50;
const MAX_STATEMENT_BYTES = 64 * 1024;

const WORK_INSERT_PREFIX =
  "INSERT INTO culture_works (id, title, creator, year, year_end, medium, region, lang, repository, importance, excerpt, description, form, place_label, payload_json) VALUES\n";

const ZEITGEIST_INSERT_PREFIX = "INSERT INTO culture_zeitgeist (year, json) VALUES\n";

export const CULTURE_SCHEMA_SQL = [
  "DROP TABLE IF EXISTS culture_fts;",
  "DROP TABLE IF EXISTS culture_zeitgeist;",
  "DROP TABLE IF EXISTS culture_works;",
  "CREATE TABLE culture_works (id TEXT PRIMARY KEY, title TEXT NOT NULL, creator TEXT NOT NULL, year INTEGER NOT NULL, year_end INTEGER, medium TEXT NOT NULL, region TEXT NOT NULL, lang TEXT NOT NULL, repository TEXT NOT NULL, importance REAL NOT NULL, excerpt TEXT, description TEXT, form TEXT NOT NULL, place_label TEXT, payload_json TEXT NOT NULL);",
  "CREATE INDEX idx_culture_works_year_medium_region ON culture_works(year, medium, region);",
  "CREATE INDEX idx_culture_works_importance ON culture_works(importance DESC, year ASC);",
  "CREATE VIRTUAL TABLE culture_fts USING fts5(title, creator, excerpt, description, form, place_label, content='culture_works', content_rowid='rowid', tokenize='porter unicode61 remove_diacritics 2');",
  "CREATE TABLE culture_zeitgeist (year INTEGER PRIMARY KEY, json TEXT NOT NULL);",
].join("\n");

export function escapeSql(value: string | number | null | undefined): string {
  if (value === undefined || value === null) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  return `'${value.replace(/\0/g, "").replace(/'/g, "''")}'`;
}

function formatWorkTuple(work: CultureWork): string {
  const ftsExcerpt = work.excerpt ?? work.stanzas?.join("\n");
  const fields: Array<string | number | null | undefined> = [
    work.id,
    work.title,
    work.creator,
    work.year,
    work.yearEnd,
    work.medium,
    work.region,
    work.lang,
    work.repository,
    work.importance,
    ftsExcerpt,
    work.description,
    work.form,
    work.placeLabel,
    JSON.stringify(work),
  ];
  return `(${fields.map(escapeSql).join(",")})`;
}

function formatZeitgeistTuple(zeitgeist: YearZeitgeist): string {
  return `(${escapeSql(zeitgeist.year)},${escapeSql(JSON.stringify(zeitgeist))})`;
}

interface SqlRowGroup {
  prefix: string;
  tuples: string[];
}

export function pushChunkStatements(
  lines: string[],
  prefix: string,
  tuples: readonly string[],
): void {
  let batch: string[] = [];
  let bytes = Buffer.byteLength(prefix, "utf8") + 4;
  for (const tuple of tuples) {
    const tupleBytes = Buffer.byteLength(tuple, "utf8") + 2;
    if (
      batch.length > 0 &&
      (batch.length >= INSERT_BATCH_SIZE || bytes + tupleBytes > MAX_STATEMENT_BYTES)
    ) {
      lines.push(`${prefix}${batch.join(",\n")};`);
      batch = [];
      bytes = Buffer.byteLength(prefix, "utf8") + 4;
    }
    batch.push(tuple);
    bytes += tupleBytes;
  }
  if (batch.length > 0) lines.push(`${prefix}${batch.join(",\n")};`);
}

function clearCultureChunks(d1Dir: string): void {
  mkdirSync(d1Dir, { recursive: true });
  for (const name of readdirSync(d1Dir)) {
    if (/^seed-culture-\d+\.sql$/.test(name)) {
      unlinkSync(join(d1Dir, name));
    }
  }
}

/**
 * Write chunked `seed-culture-01.sql`..`seed-culture-NN.sql` files (`<= 4000` rows per file,
 * batched 50-row INSERTs), ending the final file with an FTS5 rebuild of `culture_fts`.
 */
export function writeCultureD1Chunks(
  d1Dir: string,
  works: readonly CultureWork[],
  zeitgeists: readonly YearZeitgeist[],
): string[] {
  clearCultureChunks(d1Dir);
  if (works.length === 0 && zeitgeists.length === 0) return [];

  const groups: SqlRowGroup[] = [];
  if (works.length > 0) {
    groups.push({ prefix: WORK_INSERT_PREFIX, tuples: works.map(formatWorkTuple) });
  }
  if (zeitgeists.length > 0) {
    groups.push({ prefix: ZEITGEIST_INSERT_PREFIX, tuples: zeitgeists.map(formatZeitgeistTuple) });
  }

  const files: string[] = [];
  let fileIndex = 1;
  let currentLines: string[] = [];
  let currentRows = 0;

  const flushFile = (isLast: boolean): void => {
    if (isLast) {
      currentLines.push("INSERT INTO culture_fts(culture_fts) VALUES('rebuild');");
    }
    if (currentLines.length === 0) return;
    const filename = `seed-culture-${String(fileIndex).padStart(2, "0")}.sql`;
    writeFileSync(join(d1Dir, filename), `${currentLines.join("\n")}\n`, "utf8");
    files.push(filename);
    fileIndex += 1;
    currentLines = [];
    currentRows = 0;
  };

  for (const group of groups) {
    let offset = 0;
    while (offset < group.tuples.length) {
      if (currentRows >= MAX_ROWS_PER_FILE) flushFile(false);
      const room = MAX_ROWS_PER_FILE - currentRows;
      const take = Math.min(room, group.tuples.length - offset);
      pushChunkStatements(currentLines, group.prefix, group.tuples.slice(offset, offset + take));
      currentRows += take;
      offset += take;
    }
  }

  flushFile(true);
  return files;
}
