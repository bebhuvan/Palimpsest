import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import type { LibraryBook } from "@palimpsest/schema";
import { completeJsonObject, fetchOpeningText } from "../sources/index.ts";
import { decideLibrary } from "./library-build.ts";
import {
  buildDescriptionPrompt,
  checkDescription,
  cleanOpeningText,
  DESCRIPTION_SYSTEM_PROMPT,
  type DescriptionVerdict,
  openingProblem,
} from "./library-descriptions.ts";

/**
 * Doing: writes descriptions for a sample of library books and records every outcome, kept or not,
 * one JSON line per book. Books already in the output file are skipped, so a run can be resumed.
 */

const CENTURY_BUCKETS = [1600, 1700, 1800, 1900, 1931];

/**
 * A spread sample: the most-read books of each region (and "unplaced") in each period, taken in
 * turn until the sample is full. Books without enough pages to have a preface are passed over.
 * @internal exported for tests
 */
export function sampleBooks(books: readonly LibraryBook[], size: number): LibraryBook[] {
  const cells = new Map<string, LibraryBook[]>();
  for (const book of books) {
    if ((book.pages ?? 0) < 24) continue;
    const period = CENTURY_BUCKETS.findIndex((end) => book.printedYear < end);
    const key = `${book.region ?? "unplaced"}|${period}`;
    const cell = cells.get(key) ?? [];
    cell.push(book);
    cells.set(key, cell);
  }
  const queues = [...cells.values()].map((cell) =>
    cell.toSorted((a, b) => b.importance - a.importance),
  );
  const longest = Math.max(0, ...queues.map((q) => q.length));
  const sample: LibraryBook[] = [];
  for (let round = 0; round < longest; round += 1) {
    for (const queue of queues) {
      const book = queue[round];
      if (book !== undefined) sample.push(book);
    }
    if (sample.length >= size) break;
  }
  return sample.slice(0, size);
}

interface TrialLine {
  id: string;
  iaId: string;
  title: string;
  printedYear: number;
  region: string;
  lang?: string;
  model: string;
  verdict: DescriptionVerdict;
  /** The model's reply exactly as parsed, so every kept description can be audited later. */
  reply?: unknown;
  generatedAt: string;
}

async function describeOne(rawRoot: string, book: LibraryBook, model: string): Promise<TrialLine> {
  const base = {
    id: book.id,
    iaId: book.iaId,
    title: book.title,
    printedYear: book.printedYear,
    region: book.region ?? "unplaced",
    ...(book.lang !== undefined ? { lang: book.lang } : {}),
    model,
    generatedAt: new Date().toISOString(),
  };
  let raw: string | undefined;
  try {
    raw = await fetchOpeningText(rawRoot, book.iaId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ...base,
      verdict: { kept: false, reason: `download failed: ${message.slice(0, 160)}` },
    };
  }
  const opening = raw === undefined ? "" : cleanOpeningText(raw);
  if (opening.length < 400) {
    return { ...base, verdict: { kept: false, reason: "no readable opening text" } };
  }
  const problem = openingProblem(opening);
  if (problem !== undefined) return { ...base, verdict: { kept: false, reason: problem } };
  try {
    const { parsed } = await completeJsonObject({
      modelSpec: model,
      systemPrompt: DESCRIPTION_SYSTEM_PROMPT,
      userPrompt: buildDescriptionPrompt(book, opening),
      temperature: 0.2,
      // Reasoning models (e.g. Tinsel) spend tokens thinking first; 900 left no room for the answer.
      maxTokens: 6000,
      timeoutMs: 120_000,
      retries: 5,
      retryDelayMs: 8_000,
    });
    return { ...base, verdict: checkDescription(parsed, opening), reply: parsed };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ...base, verdict: { kept: false, reason: `model error: ${message.slice(0, 160)}` } };
  }
}

export async function runLibraryDescribeTrial(
  rawRoot: string,
  outFile: string,
  size: number,
  model: string,
  sameBooksAs?: string,
  concurrency = model.startsWith("subq/") ? 1 : model.startsWith("meta/") ? 4 : 2,
): Promise<{ attempted: number; kept: number; reasons: Record<string, number> }> {
  const { books } = await decideLibrary(rawRoot);
  // Comparing writers is only fair on the same books, so a run can reuse an earlier run's sample.
  const earlier =
    sameBooksAs === undefined ? undefined : new Set(readTrial(sameBooksAs).map((l) => l.id));
  // Technical failures (rate limits, downloads) are tried again on the next run; verdicts are not.
  const done = new Set(
    readTrial(outFile)
      .filter((l) => l.verdict.kept || !/^(?:model error|download failed)/.test(l.verdict.reason))
      .map((l) => l.id),
  );
  const sample = (
    earlier === undefined ? sampleBooks(books, size) : books.filter((b) => earlier.has(b.id))
  ).slice(0, size);
  const todo = sample.filter((b) => !done.has(b.id));
  mkdirSync(dirname(outFile), { recursive: true });
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < todo.length) {
      const book = todo[next++] as LibraryBook;
      const line = await describeOne(rawRoot, book, model);
      appendFileSync(outFile, `${JSON.stringify(line)}\n`);
      console.log(`  ${line.verdict.kept ? "kept" : "left out"}: ${book.title.slice(0, 60)}`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  const latest = [...new Map(readTrial(outFile).map((l) => [l.id, l])).values()];
  const reasons: Record<string, number> = {};
  for (const l of latest) {
    if (!l.verdict.kept) {
      const key = l.verdict.reason.split(":")[0] ?? l.verdict.reason;
      reasons[key] = (reasons[key] ?? 0) + 1;
    }
  }
  return { attempted: latest.length, kept: latest.filter((l) => l.verdict.kept).length, reasons };
}

function readTrial(outFile: string): TrialLine[] {
  if (!existsSync(outFile)) return [];
  return readFileSync(outFile, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as TrialLine);
}
