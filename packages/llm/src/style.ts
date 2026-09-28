// The self-contained half of the truth gate (I7): word bounds, machine tells
// and markup residue, plus hedge preservation. A rejected cell is retried with
// its reasons, never accommodated; a check is never loosened to admit a
// malformed cell.
import { hedgeCensus, nameTokens } from "./closed-world";
import { DENIED_PHRASES, lexiconSection, MECHANISM_PHRASES } from "./lexicon";

export interface WordBounds {
  minWords: number;
  maxWords: number;
}

export interface GateResult {
  ok: boolean;
  reasons: string[];
}

/** Word count over NFC-normalised whitespace-split tokens. */
export function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}

/**
 * Mechanism language (pipeline vocabulary) in reader prose: the writer must
 * never talk about packets, records or evidence to the reader.
 */
export function mechanismReasons(text: string): string[] {
  const lowered = text.toLowerCase();
  const found = MECHANISM_PHRASES.filter((phrase) => lowered.includes(phrase)).slice(0, 3);
  return found.length > 0 ? [`mechanism: ${found.join(", ")}`] : [];
}

/** Self-contained half of the gate: word bounds, machine tells, markup residue. */
export function styleReasons(text: string, bounds: WordBounds): string[] {
  const reasons: string[] = [];
  const count = wordCount(text);
  if (count < bounds.minWords || count > bounds.maxWords) {
    reasons.push(`words: ${count} outside ${bounds.minWords}-${bounds.maxWords}`);
  }
  const lowered = text.toLowerCase();
  const tells = DENIED_PHRASES.filter((phrase) => lowered.includes(phrase)).slice(0, 3);
  if (tells.length > 0) reasons.push(`tell: ${tells.join(", ")}`);
  if (/https?:\/\//.test(text) || /\[\d+\]/.test(text) || /^#/m.test(text) || /\*\*/.test(text)) {
    reasons.push("markup: URLs, citation residue or Markdown in prose");
  }
  return reasons;
}

// A period after one of these words is not the end of a sentence.
const ABBREVIATIONS: ReadonlySet<string> = new Set([
  "al",
  "ca",
  "c",
  "cf",
  "dr",
  "ed",
  "etc",
  "fig",
  "ft",
  "jr",
  "mr",
  "mrs",
  "ms",
  "mt",
  "no",
  "nr",
  "prof",
  "rev",
  "sr",
  "st",
  "vol",
  "vs",
]);
const WORD_BEFORE_PERIOD = /\p{L}+$/u;

/** True when a period ending at this point belongs to an abbreviation or an
 * initial ("c.", "St.", "J."), so the splitter keeps "c. 1350" and "St. Sophia"
 * whole. Decimals are protected separately: a period between digits is never
 * followed by the space-plus-capital a boundary requires. */
function endsWithAbbreviation(before: string): boolean {
  const match = WORD_BEFORE_PERIOD.exec(before);
  if (match === null) return false;
  const word = match[0];
  if (word.length === 1) return true;
  return ABBREVIATIONS.has(word.toLowerCase());
}

interface SentenceBoundary {
  end: number;
  next: number;
}

/** Find a sentence end at `position`, or null when punctuation belongs inside a
 * sentence (no following capital, an abbreviation, a decimal). */
function sentenceBoundaryAt(
  text: string,
  start: number,
  position: number,
): SentenceBoundary | null {
  let lastTerminal = position;
  while (lastTerminal + 1 < text.length && /[.!?]/.test(text.charAt(lastTerminal + 1))) {
    lastTerminal++;
  }
  let cursor = lastTerminal + 1;
  while (cursor < text.length && /["'”’)\]]/.test(text.charAt(cursor))) cursor++;
  if (cursor >= text.length || !/\s/.test(text.charAt(cursor))) return null;
  let next = cursor;
  while (next < text.length && /\s/.test(text.charAt(next))) next++;
  if (next >= text.length || !/[\p{Lu}\u00c0-\u024f"“(]/u.test(text.charAt(next))) return null;
  if (text.charAt(position) === "." && endsWithAbbreviation(text.slice(start, position))) {
    return null;
  }
  return { end: cursor, next };
}

/**
 * Split prose into sentences on terminal punctuation followed by whitespace and
 * a capital or opening quote, keeping abbreviations, initials and decimals whole.
 */
export function splitSentences(prose: string): string[] {
  const text = prose.trim();
  if (text === "") return [];
  const sentences: string[] = [];
  let start = 0;
  let position = 0;
  while (position < text.length) {
    const char = text.charAt(position);
    if (char !== "." && char !== "!" && char !== "?") {
      position++;
      continue;
    }
    const boundary = sentenceBoundaryAt(text, start, position);
    if (boundary === null) {
      position++;
      continue;
    }
    sentences.push(text.slice(start, boundary.end).trim());
    start = boundary.next;
    position = boundary.next;
  }
  const tail = text.slice(start).trim();
  if (tail !== "") sentences.push(tail);
  return sentences;
}

/** Grammar, not identity: months (dates in prose) and bare numerals (Charles V's "V"). */
const NON_SUBJECT_TOKENS: ReadonlySet<string> = new Set(lexiconSection("non-subject-tokens"));

function isSubjectToken(token: string): boolean {
  return token.length >= 4 && !NON_SUBJECT_TOKENS.has(token);
}

/** Named subjects of each evidence sentence that carries a hedge, line-aware
 * because evidence comes with headings and list residue the splitter will not
 * cross. Over-long or name-dense blobs state no single claim and are skipped. */
function hedgedClaimSubjects(evidence: string): string[][] {
  const claims: string[][] = [];
  for (const line of evidence.split(/\n+/)) {
    for (const sentence of splitSentences(line)) {
      if (hedgeCensus(sentence) === 0) continue;
      const names = nameTokens(sentence).filter(isSubjectToken);
      if (wordCount(sentence) > 60 || names.length > 12 || names.length === 0) continue;
      claims.push(names);
    }
  }
  return claims;
}

const HEDGE_REASON = (subject: string) =>
  `hedge: the evidence qualifies ${subject}'s claim and this sentence states it flatly — keep the source's qualification in the sentence (said to, according to, traditionally)`;

/**
 * Hedge preservation (I7): the named subjects of a hedged evidence sentence may
 * not be restated flatly. Nothing in the prose may drop a qualification the
 * evidence kept.
 */
export function hedgeReasons(text: string, evidence: string): string[] {
  const claims = hedgedClaimSubjects(evidence);
  if (claims.length === 0) return [];
  const reasons: string[] = [];
  for (const sentence of splitSentences(text)) {
    if (hedgeCensus(sentence) > 0) continue;
    for (const subjects of claims) {
      const subject = nameTokens(sentence).find((name) => subjects.includes(name));
      if (!subject) continue;
      reasons.push(HEDGE_REASON(subject));
      break;
    }
  }
  return reasons.slice(0, 2);
}
