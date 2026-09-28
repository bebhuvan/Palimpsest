// Prose-quality machinery (I7b). Truth is not enough: a cell can be perfectly
// closed-world and still say "prosperity, prosperity, prosperity", repeat one
// fact across a dossier, or march through "X is Y. He is Z." sentences. These
// checks refuse that mechanically. They never edit prose; they name what a
// retry must fix.
import { foldDiacritics, nameTokens } from "./closed-world";
import { FUNCTION_WORDS } from "./lexicon";
import { wordCount } from "./style";

/** Three mentions inside a forty-word window read as a tic, not a fact. */
export const OVERUSE_WINDOW_WORDS = 40;
/** Two mentions can be a natural callback; three is a pattern. */
export const OVERUSE_COUNT = 3;
/** Shorter words are mostly grammar and too weak to count as content. */
export const MIN_CONTENT_WORD_LENGTH = 4;
/** A four-word span is long enough to be recognised on its second reading. */
export const PHRASE_LENGTH = 4;
/** A phrase needs two content words, or the repeat is just a stock connector. */
export const PHRASE_MIN_CONTENT_WORDS = 2;
/** Three sentences in one shape is a rut; two can be deliberate. */
export const MONOTONY_RUN = 3;
/** Runs of short declaratives are where "X is Y. He is Z." monotony hides. */
export const SHORT_SENTENCE_WORDS = 8;
/** Five short items in a row is a list being read out; four can be a sentence's rhythm. */
export const LIST_RUN = 5;
/** An item of up to four words is a bare name or noun phrase, not a clause. */
export const LIST_ITEM_MAX_WORDS = 4;
/** Fewer than three names/numbers is too little to call two sentences one fact. */
export const RESTATEMENT_MIN_TOKENS = 3;
/** Overlap this much of the smaller token set and the same fact was told twice. */
export const RESTATEMENT_OVERLAP = 0.6;

// Numbers stay attached to their ordinal letters ("11th") so the suffix is not
// mistaken for a word in its own right; a run with no letter is not a word.
const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

/** Case- and diacritic-folded word tokens, apostrophes kept inside words. */
function foldedWords(text: string): string[] {
  return Array.from(text.matchAll(WORD_PATTERN), (m) => foldDiacritics((m[0] ?? "").toLowerCase()));
}

/** A word the overuse rule counts. It cannot use the corpus lexicon: that list
 * holds ordinary nouns, and "prosperity" is exactly the word a tic repeats. Names
 * are exempt: a chapter about the Ottomans must be free to say "Ottoman". */
function isOverusedWord(word: string, names: ReadonlySet<string>): boolean {
  return (
    /\p{L}/u.test(word) &&
    word.length >= MIN_CONTENT_WORD_LENGTH &&
    !FUNCTION_WORDS.has(word) &&
    !names.has(word)
  );
}

/** Folded words written with a capital somewhere other than a sentence's first word. */
function namesIn(sentences: string[]): Set<string> {
  const names = new Set<string>();
  for (const sentence of sentences) {
    const words = Array.from(sentence.matchAll(WORD_PATTERN), (m) => m[0] ?? "");
    for (const word of words.slice(1)) {
      if (/\p{Lu}/u.test(word.charAt(0))) names.add(foldDiacritics(word.toLowerCase()));
    }
  }
  return names;
}

/** Rule 1: the same word twice in a row once punctuation and the function words
 * between them are set aside — "prosperity, prosperity" and "the fleet. The
 * fleet sailed" both read as a stutter. */
function immediateRepeatReasons(sentences: string[]): string[] {
  const content = sentences.flatMap(foldedWords).filter((word) => !FUNCTION_WORDS.has(word));
  const reasons = new Set<string>();
  for (let i = 1; i < content.length; i++) {
    const previous = content[i - 1];
    const current = content[i];
    if (previous !== undefined && previous === current) reasons.add(`repeat: ${current}`);
  }
  return [...reasons];
}

/** Rule 2: a content word (not a name) three or more times inside a forty-word window. */
function overuseReasons(sentences: string[]): string[] {
  const words = sentences.flatMap(foldedWords);
  const names = namesIn(sentences);
  const positions = new Map<string, number[]>();
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word === undefined || !isOverusedWord(word, names)) continue;
    const seen = positions.get(word);
    if (seen === undefined) positions.set(word, [i]);
    else seen.push(i);
  }
  const reasons: string[] = [];
  for (const [word, seen] of positions) {
    if (hasWindowOf(seen, OVERUSE_COUNT, OVERUSE_WINDOW_WORDS)) reasons.push(`overuse: ${word}`);
  }
  return reasons;
}

function hasWindowOf(positions: number[], wanted: number, window: number): boolean {
  for (let i = 0; i + wanted - 1 < positions.length; i++) {
    const first = positions[i];
    const last = positions[i + wanted - 1];
    if (first !== undefined && last !== undefined && last - first < window) return true;
  }
  return false;
}

/** Rule 3: a four-word span with two non-name content words, seen twice in the chapter. */
function repeatedPhraseReasons(sentences: string[]): string[] {
  const names = namesIn(sentences);
  const words = sentences.flatMap(foldedWords);
  const counts = new Map<string, number>();
  for (let i = 0; i + PHRASE_LENGTH <= words.length; i++) {
    const phrase = words.slice(i, i + PHRASE_LENGTH);
    // Same content test as overuse: names are free to recur, "gradually replaced" is not.
    const content = phrase.filter((word) => isOverusedWord(word, names)).length;
    if (content < PHRASE_MIN_CONTENT_WORDS) continue;
    const key = phrase.join(" ");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].filter(([, count]) => count >= 2).map(([key]) => `phrase: ${key}`);
}

const STATIVE_VERBS: ReadonlySet<string> = new Set(["is", "was", "are", "were"]);

function firstFoldedWord(sentence: string): string | undefined {
  return foldedWords(sentence)[0];
}

function isShortStative(sentence: string): boolean {
  const words = foldedWords(sentence);
  const second = words[1];
  return (
    wordCount(sentence) <= SHORT_SENTENCE_WORDS && second !== undefined && STATIVE_VERBS.has(second)
  );
}

function runLength<T>(items: T[], start: number, predicate: (item: T) => boolean): number {
  let end = start;
  while (end < items.length) {
    const item = items[end];
    if (item === undefined || !predicate(item)) break;
    end++;
  }
  return end;
}

/** Rule 4: three consecutive sentences opening alike, or three consecutive short
 * stative sentences ("X is Y. He is Z."). */
function monotonyReasons(sentences: string[]): string[] {
  const reasons: string[] = [];
  const firsts = sentences.map((sentence) => firstFoldedWord(sentence));
  for (let i = 0; i + MONOTONY_RUN <= sentences.length; i++) {
    const shared = firsts[i];
    if (shared === undefined) continue;
    const end = runLength(firsts, i, (word) => word === shared);
    if (end - i < MONOTONY_RUN) continue;
    reasons.push(`monotony: ${firsts.slice(i, end).join(" ")}`);
    i = end - 1;
  }
  for (let i = 0; i + MONOTONY_RUN <= sentences.length; i++) {
    const end = runLength(sentences, i, isShortStative);
    if (end - i < MONOTONY_RUN) continue;
    const openings = sentences
      .slice(i, end)
      .map((sentence) => foldedWords(sentence).slice(0, 2).join(" "));
    reasons.push(`monotony: ${openings.join(" / ")}`);
    i = end - 1;
  }
  return reasons;
}

/** Rule 5: five or more consecutive short items between top-level commas or
 * semicolons ("Yerevan, Jerusalem, Athens, Konya, Tyre") is a list being read out.
 * Counting commas alone would flag every sentence with an appositive or two.
 * Separators inside brackets or quotes do not split. */
function listNarrationReasons(sentences: string[]): string[] {
  const reasons: string[] = [];
  for (const sentence of sentences) {
    let run = 0;
    let longest = 0;
    for (const segment of topLevelSegments(sentence)) {
      run = wordCount(segment) <= LIST_ITEM_MAX_WORDS ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    if (longest >= LIST_RUN) reasons.push(`list: ${Array.from(sentence).slice(0, 60).join("")}`);
  }
  return reasons;
}

interface SeparatorState {
  depth: number;
  quote: string;
}

/** Advance the bracket/quote state by one character; true for a top-level comma
 * or semicolon. */
function isTopLevelSeparator(char: string, state: SeparatorState): boolean {
  if (state.quote !== "") {
    if (char === state.quote) state.quote = "";
    return false;
  }
  if (char === '"') {
    state.quote = '"';
    return false;
  }
  if (char === "\u201c") {
    state.quote = "\u201d";
    return false;
  }
  if (char === "(" || char === "[") {
    state.depth++;
    return false;
  }
  if (char === ")" || char === "]") {
    if (state.depth > 0) state.depth--;
    return false;
  }
  return state.depth === 0 && (char === "," || char === ";");
}

function topLevelSegments(sentence: string): string[] {
  const state: SeparatorState = { depth: 0, quote: "" };
  const segments: string[] = [];
  let current = "";
  for (const char of sentence) {
    if (isTopLevelSeparator(char, state)) {
      segments.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  segments.push(current);
  return segments;
}

/** Every quality reason a run of sentences earns, in rule order. */
export function qualityReasons(sentences: string[]): string[] {
  return [
    ...immediateRepeatReasons(sentences),
    ...overuseReasons(sentences),
    ...repeatedPhraseReasons(sentences),
    ...monotonyReasons(sentences),
    ...listNarrationReasons(sentences),
  ];
}

function claimTokenSet(sentence: string): Set<string> {
  const numbers = sentence.match(/\d+/g) ?? [];
  return new Set([...nameTokens(sentence), ...numbers]);
}

/** Rule 6: the same fact told in two different chapters — two sentences whose
 * name-and-number sets each hold enough tokens and overlap most of the smaller. */
export function restatementReasons(chapters: string[][]): string[] {
  const rows: Array<{ text: string; chapter: number; tokens: Set<string> }> = [];
  chapters.forEach((sentences, chapter) => {
    for (const text of sentences) {
      const tokens = claimTokenSet(text);
      if (tokens.size >= RESTATEMENT_MIN_TOKENS) rows.push({ text, chapter, tokens });
    }
  });
  const used = new Set<number>();
  const reasons: string[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (used.has(i)) continue;
    for (let j = i + 1; j < rows.length; j++) {
      if (used.has(j)) continue;
      const a = rows[i];
      const b = rows[j];
      if (a === undefined || b === undefined || a.chapter === b.chapter) continue;
      const smaller = Math.min(a.tokens.size, b.tokens.size);
      const overlap = [...a.tokens].filter((token) => b.tokens.has(token)).length;
      if (overlap / smaller >= RESTATEMENT_OVERLAP) {
        reasons.push(`restated: "${a.text}" / "${b.text}"`);
        used.add(i);
        used.add(j);
        break;
      }
    }
  }
  return reasons;
}
