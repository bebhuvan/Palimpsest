// Closed-world machinery (I7), ported faithfully from V1's proven
// implementation (History Joice history_pipeline/restatement.py) — do not
// re-derive. Every name and number a cell states must exist in the evidence
// packet it was written from; capitals that grammar forces are exempt; output
// may not exceed its source.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FUNCTION_WORDS } from "./lexicon";

export interface ClosedWorldFinding {
  unsupportedNumbers: string[];
  unsupportedNames: string[];
  longerThanSource: boolean;
}

const WORD_PATTERN = /\p{L}+/gu;
const OPENING_MARKS = new Set(["'", '"', "(", "[", "\u201c", "\u2018"]);

export function normaliseForChecking(text: string): string {
  // NFC, then drop format characters (soft hyphens, zero-width spaces) that
  // invisibly split a word and would report fragments as invented names.
  return text.normalize("NFC").replace(/\p{Cf}/gu, "");
}

export function foldDiacritics(word: string): string {
  return word.normalize("NFD").replace(/\p{Mn}/gu, "");
}

function words(text: string): string[] {
  return text.match(WORD_PATTERN) ?? [];
}

function sourceVocabulary(sourceText: string): ReadonlySet<string> {
  const found = words(sourceText);
  const set = new Set<string>();
  for (const word of found) {
    const folded = word.toLowerCase();
    set.add(folded);
    set.add(foldDiacritics(folded));
  }
  return set;
}

// Words English writes in lower case (V1's corpus-derived lexicon, checked in
// for hermetic determinism). Used ONLY for the sentence-start exemption: a
// capital there is grammar, not a name.
let lexiconCache: ReadonlySet<string> | null = null;
function commonWords(): ReadonlySet<string> {
  if (lexiconCache == null) {
    try {
      const text = readFileSync(join(import.meta.dir, "common-words.txt"), "utf8");
      lexiconCache = new Set(
        text
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0 && !line.startsWith("#")),
      );
    } catch {
      lexiconCache = new Set();
    }
  }
  return lexiconCache;
}

/** Offsets where a capital is required by grammar rather than chosen to mark a name. */
function sentenceInitialOffsets(text: string): ReadonlySet<number> {
  const offsets = new Set<number>();
  let expecting = true;
  for (let position = 0; position < text.length; position++) {
    const character = text.charAt(position);
    if (expecting && !/\s/.test(character) && !OPENING_MARKS.has(character)) {
      offsets.add(position);
      expecting = false;
    }
    if (character === "." || character === "!" || character === "?" || character === "\n") {
      expecting = true;
    }
  }
  return offsets;
}

function nameIsSupported(token: string, vocabulary: ReadonlySet<string>): boolean {
  const folded = token.toLowerCase();
  if (FUNCTION_WORDS.has(folded) || vocabulary.has(folded)) return true;
  if (vocabulary.has(foldDiacritics(folded))) return true;
  for (const suffix of ["'s", "\u2019s", "es", "s"]) {
    if (folded.endsWith(suffix) && vocabulary.has(folded.slice(0, folded.length - suffix.length))) {
      return true;
    }
  }
  // A source plural restated as a singular, or vice versa, is not a new name.
  for (const candidate of vocabulary) {
    if (candidate === `${folded}s` || `${candidate}s` === folded) return true;
  }
  // "a Thracian town" for "a town of Thrace" renames nothing: the demonym is built
  // on a stem the source already contains. The rule runs one direction only, and
  // deliberately — the reverse (Rome from Roman) stays rejected.
  for (const suffix of ["ian", "ean", "ese", "ish", "ic", "an"]) {
    if (!folded.endsWith(suffix)) continue;
    const stem = folded.slice(0, folded.length - suffix.length);
    if (stem.length < 4) continue;
    for (const candidate of vocabulary) {
      if (candidate.length < 4) continue;
      if (candidate.startsWith(stem) || stem.startsWith(candidate)) return true;
    }
  }
  return false;
}

/**
 * Report every way generated text stepped outside its evidence. Empty arrays
 * and false mean it stayed inside.
 */
export function closedWorldReport(generated: string, sourceText: string): ClosedWorldFinding {
  const out = normaliseForChecking(generated);
  const source = normaliseForChecking(sourceText);

  const sourceNumbers = new Set(source.match(/\d+/g) ?? []);
  const unsupportedNumbers = Array.from(
    new Set((out.match(/\d+/g) ?? []).filter((n) => !sourceNumbers.has(n))),
  ).sort();

  const vocabulary = sourceVocabulary(source);
  const lexicon = commonWords();
  const sentenceStarts = sentenceInitialOffsets(out);
  const unsupportedNames = Array.from(
    new Set(
      Array.from(out.matchAll(WORD_PATTERN), (m) => ({ token: m[0], start: m.index ?? -1 }))
        .filter(({ token }) => /\p{Lu}/u.test(token.charAt(0)))
        .filter(
          ({ token, start }) => !(sentenceStarts.has(start) && lexicon.has(token.toLowerCase())),
        )
        .filter(({ token }) => !nameIsSupported(token, vocabulary))
        .map(({ token }) => token),
    ),
  ).sort();

  return {
    unsupportedNumbers,
    unsupportedNames,
    longerThanSource: out.length > source.length,
  };
}

/**
 * The text's capitalized name tokens (folded, lowercased, deduplicated) with
 * the same sentence-start grammar exemption closedWorldReport applies. Used by
 * the claim-local hedge rule: who a hedged evidence sentence is about.
 */
export function nameTokens(text: string): string[] {
  const source = normaliseForChecking(text);
  const lexicon = commonWords();
  const sentenceStarts = sentenceInitialOffsets(source);
  return Array.from(
    new Set(
      Array.from(source.matchAll(WORD_PATTERN), (m) => ({ token: m[0], start: m.index ?? -1 }))
        .filter(({ token }) => /\p{Lu}/u.test(token.charAt(0)))
        // grammar capitals: function words anywhere, lexicon words at sentence starts
        .filter(({ token }) => !FUNCTION_WORDS.has(token.toLowerCase()))
        .filter(
          ({ token, start }) => !(sentenceStarts.has(start) && lexicon.has(token.toLowerCase())),
        )
        .map(({ token }) => foldDiacritics(token.toLowerCase())),
    ),
  );
}

/** Hedge vocabulary — the mechanical half of hedge preservation (I7). The
 * graded half (hedge_dropped) lives in the fusion audit (I8).
 */
export const HEDGE_TERMS: readonly string[] = [
  "possibly",
  "perhaps",
  "probably",
  "arguably",
  "traditionally",
  "reportedly",
  "allegedly",
  "supposedly",
  "reputedly",
  "apparently",
  "seemingly",
  "ostensibly",
  "purportedly",
  "according to",
  "legend",
  "legendary",
  "myth",
  "mythical",
  "said to",
  "thought to",
  "believed to",
  "claimed to",
  "some sources",
  "it is said",
  "may have",
  "might have",
  "could have",
  "attributed to",
  "ascribed to",
];

export function hedgeCensus(text: string): number {
  const lowered = text.toLowerCase();
  let count = 0;
  for (const term of HEDGE_TERMS) {
    let index = lowered.indexOf(term);
    while (index !== -1) {
      count++;
      index = lowered.indexOf(term, index + term.length);
    }
  }
  return count;
}
