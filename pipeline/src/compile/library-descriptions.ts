import { formatYear, type LibraryBook, libraryBookLine } from "@palimpsest/schema";
import { z } from "zod";

/**
 * Deciding only: short descriptions of library books written by a model from the book's own opening
 * pages, and the mechanical check every description must pass before it is kept. A description is
 * kept whole or not at all.
 */

/** Characters of cleaned opening text the writer sees. */
const OPENING_CHARS = 10_000;
const BOILERPLATE_RE =
  /digitized\s+by\s+the\s+internet\s+archive|with\s+funding\s+from|https?:\/\//i;
const PRAISE_RE =
  /\b(?:famous|important|remarkable|renowned|seminal|masterpiece|landmark|celebrated|influential|groundbreaking|classic)\b/i;

/**
 * OCR of old scans opens with noise from covers and plates. Keep lines that read as words: at least
 * two words and mostly letters. Drops archive.org's own boilerplate.
 * @internal exported for tests
 */
export function cleanOpeningText(raw: string): string {
  const kept: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const text = line.replace(/\s+/g, " ").trim();
    if (text.split(" ").filter((w) => /\p{L}{2,}/u.test(w)).length < 2) continue;
    const letters = (text.match(/[\p{L}\s]/gu) ?? []).length;
    if (letters / text.length < 0.75 || BOILERPLATE_RE.test(text)) continue;
    kept.push(text);
  }
  return kept.join("\n").slice(0, OPENING_CHARS);
}

/**
 * Signs that a scan is a modern printing: any year after 1930 near the start (outside the
 * digitizer's own credit line), an ISBN. Trial scans dated 1953, 1970 and 1982 carried no
 * "printed" or "copyright" word, and a library stamp's year costs only one lost description.
 */
const MODERN_YEAR_RE = /\b(?:19[3-9]\d|20[0-2]\d)\b/;
const MODERN_MARK_RE = /\bisbn\b|cataloging[- ]in[- ]publication/i;
const DIGITIZER_LINE_RE = /digiti[sz]ed|internet arch|microsoft|funding/i;
const MODERN_SEARCH_CHARS = 3000;

function looksModern(opening: string): boolean {
  if (MODERN_MARK_RE.test(opening)) return true;
  return opening
    .slice(0, MODERN_SEARCH_CHARS)
    .split("\n")
    .some((line) => MODERN_YEAR_RE.test(line) && !DIGITIZER_LINE_RE.test(line));
}

/**
 * Why an opening cannot be described, if it cannot: OCR of non-Latin scripts is too unreliable to
 * check quotes against (the writer copies noise and passes), and a modern printing is not the
 * pre-1931 book the catalogue names.
 * @internal exported for tests
 */
export function openingProblem(opening: string): string | undefined {
  const letters = opening.match(/\p{L}/gu) ?? [];
  const latin = opening.match(/\p{Script=Latin}/gu) ?? [];
  if (letters.length > 0 && latin.length / letters.length < 0.6)
    return "opening not in Latin script";
  if (looksModern(opening)) return "scan is a modern printing";
  return undefined;
}

/** Lowercase letters and digits only, single-spaced: what two copies of a quote must share. */
function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Length of the longest run of `quote` words found in order in `window`. */
function wordsInOrder(quote: readonly string[], window: readonly string[]): number {
  let prev = new Array<number>(window.length + 1).fill(0);
  for (const word of quote) {
    const row = [0];
    for (let j = 1; j <= window.length; j += 1) {
      row[j] =
        window[j - 1] === word ? (prev[j - 1] ?? 0) + 1 : Math.max(prev[j] ?? 0, row[j - 1] ?? 0);
    }
    prev = row;
  }
  return prev[window.length] ?? 0;
}

/**
 * Whether a quote appears in the source, allowing for OCR: 80% of its words must occur in order
 * within a stretch of the source at most half as long again as the quote ("Tables of the M pny
 * Satellites" for "Tables of the Satellites"; "Iq this volume" for "In this volume").
 */
function quoteFound(quote: readonly string[], source: readonly string[]): boolean {
  const needed = Math.ceil(quote.length * 0.8);
  const span = Math.ceil(quote.length * 1.5);
  const first = new Set(quote.slice(0, quote.length - needed + 1));
  for (let start = 0; start < source.length; start += 1) {
    if (!first.has(source[start] ?? "")) continue;
    if (wordsInOrder(quote, source.slice(start, start + span)) >= needed) return true;
  }
  return false;
}

export const DESCRIPTION_SYSTEM_PROMPT = `You write concise, inviting catalogue notes and clean English display titles for pre-1931 books in a world-history library.
You get the library's catalogue facts and the OCR text of the book's first pages (title page, preface, contents). OCR errors are common.
Write 1 or 2 crisp sentences, 20 to 65 words in all, in calm, plain English for a curious general reader, saying what the book actually is and covers.
Rules:
- Also return "englishTitle": a clean, concise English display title (<= 110 chars). If the original title is non-English, translate it faithfully into natural English. If the original is archaic or overlong English, shorten cleanly to the core title.
- Every sentence must rest strictly on the catalogue facts or on the opening text. Never use outside knowledge about the author, the book, or the period.
- For each sentence give "evidence": the word "catalogue" if it rests only on the catalogue facts, otherwise an exact quote of 3 to 15 consecutive words copied verbatim from the opening text, in its original language, OCR errors and all.
- Write clean plain English in "text": NEVER paste raw OCR typos, ALL-CAPS lines, or untranslated foreign fragments into "text"; keep verbatim OCR quotes in "evidence" only.
- At least one sentence must quote the opening text.
- No praise or judgement: never "important", "famous", "remarkable", "seminal", "classic", "masterpiece", "landmark", "celebrated", "influential", or "groundbreaking".
- Do not start the description with the book's title.
- If the opening text is unreadable or does not belong to this book, return {"skip": "<short reason>"}.
Answer with JSON only: {"englishTitle": "...", "sentences": [{"text": "...", "evidence": "..."}]}`;

/** The writer's user message: catalogue facts first, then the cleaned opening pages. */
export function buildDescriptionPrompt(book: LibraryBook, opening: string): string {
  const facts = [
    `Title: ${book.title}`,
    ...(book.creator ? [`Author: ${book.creator}`] : []),
    `Printed: ${formatYear(book.printedYear)}${book.printedPlace ? `, ${book.printedPlace}` : ""}`,
    ...(libraryBookLine(book) ? [`Catalogue: ${libraryBookLine(book)}`] : []),
  ];
  return `CATALOGUE FACTS\n${facts.join("\n")}\n\nOPENING TEXT (OCR)\n${opening}`;
}

const WriterReplySchema = z.union([
  z.object({ skip: z.string().min(1) }),
  z.object({
    englishTitle: z.string().min(1).max(160).optional(),
    sentences: z
      .array(z.object({ text: z.string().min(1), evidence: z.string().min(1) }))
      .min(1)
      .max(4),
  }),
]);

export type DescriptionVerdict =
  | { kept: true; description: string; quotes: string[]; englishTitle?: string | undefined }
  | { kept: false; reason: string };

/**
 * Keep a description only if every quote is really in the opening text, at least one sentence
 * quotes it, it has no praise words and it is the right length.
 */
export function checkDescription(reply: unknown, opening: string): DescriptionVerdict {
  const parsed = WriterReplySchema.safeParse(reply);
  if (!parsed.success) return { kept: false, reason: "malformed reply" };
  if ("skip" in parsed.data) return { kept: false, reason: `writer skipped: ${parsed.data.skip}` };
  const sentences = parsed.data.sentences;
  const source = normalise(opening).split(" ");
  const quotes: string[] = [];
  for (const s of sentences) {
    if (s.evidence.trim().toLowerCase() === "catalogue") continue;
    const quote = normalise(s.evidence).split(" ");
    if (quote.length < 3 || !quoteFound(quote, source)) {
      return { kept: false, reason: `quote not in the opening text: "${s.evidence.slice(0, 80)}"` };
    }
    quotes.push(s.evidence);
  }
  if (quotes.length === 0) return { kept: false, reason: "no sentence quotes the opening text" };
  const description = sentences.map((s) => s.text.trim()).join(" ");
  if (PRAISE_RE.test(description)) return { kept: false, reason: "praise word" };
  const words = description.split(/\s+/).length;
  if (words < 15 || words > 90) return { kept: false, reason: `length ${words} words` };
  const rawTitle = parsed.data.englishTitle?.replace(/\s+/g, " ").trim();
  const englishTitle =
    rawTitle && rawTitle.length >= 3 && rawTitle.length <= 140 ? rawTitle : undefined;
  return { kept: true, description, quotes, ...(englishTitle ? { englishTitle } : {}) };
}
