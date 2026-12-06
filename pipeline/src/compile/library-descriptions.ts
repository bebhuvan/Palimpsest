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

/** Lowercase letters and digits only, single-spaced: what two copies of a quote must share. */
function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Whether a quote appears in the source, allowing for OCR: some run of the source's words must match
 * at least 85% of the quote's words in place ("Iq this volume" for "In this volume").
 */
function quoteFound(quote: readonly string[], source: readonly string[]): boolean {
  const needed = Math.ceil(quote.length * 0.85);
  for (let start = 0; start + quote.length <= source.length; start += 1) {
    let same = 0;
    for (let i = 0; i < quote.length; i += 1) if (source[start + i] === quote[i]) same += 1;
    if (same >= needed) return true;
  }
  return false;
}

export const DESCRIPTION_SYSTEM_PROMPT = `You write short notes on old books for a public library of world history.
You get the library's catalogue facts and the OCR text of the book's first pages (title page, preface, contents). OCR errors are common.
Write 2 or 3 sentences, 25 to 70 words in all, in plain English for a curious general reader, saying what the book is and what it covers.
Rules:
- Every sentence must rest on the catalogue facts or on the opening text. Never use what you know about the author, the book or the period from elsewhere.
- For each sentence give "evidence": the word "catalogue" if it rests only on the catalogue facts, otherwise an exact quote of 3 to 15 consecutive words copied from the opening text, in its original language, OCR errors and all.
- At least one sentence must quote the opening text.
- No praise or judgement: never "important", "famous", "remarkable", "classic" or the like.
- Do not start with the book's title.
- If the opening text is unreadable or does not belong to this book, return {"skip": "<short reason>"}.
Answer with JSON only: {"sentences": [{"text": "...", "evidence": "..."}]}`;

/** The writer's user message: catalogue facts first, then the cleaned opening pages. */
export function buildDescriptionPrompt(book: LibraryBook, opening: string): string {
  const facts = [
    `Title: ${book.title}`,
    ...(book.creator ? [`Author: ${book.creator}`] : []),
    `Printed: ${formatYear(book.printedYear)}${book.printedPlace ? `, ${book.printedPlace}` : ""}`,
    ...(book.volumes > 1 ? [`Volumes: ${book.volumes}`] : []),
    ...(libraryBookLine(book) ? [`Catalogue: ${libraryBookLine(book)}`] : []),
  ];
  return `CATALOGUE FACTS\n${facts.join("\n")}\n\nOPENING TEXT (OCR)\n${opening}`;
}

const WriterReplySchema = z.union([
  z.object({ skip: z.string().min(1) }),
  z.object({
    sentences: z
      .array(z.object({ text: z.string().min(1), evidence: z.string().min(1) }))
      .min(1)
      .max(4),
  }),
]);

export type DescriptionVerdict =
  | { kept: true; description: string; quotes: string[] }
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
  return { kept: true, description, quotes };
}
