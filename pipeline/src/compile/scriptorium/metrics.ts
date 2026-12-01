import { checkProse } from "@palimpsest/schema";

/**
 * Free, deterministic prose metrics for the bench (BUILD_PLAN §10.2 part 5). Pure functions:
 * they take the writer's JSON and the evidence text and return numbers, so two prompts can be
 * compared without spending a model call.
 */

const PROSE_KEYS = new Set([
  "headline",
  "paragraphs",
  "watchFor",
  "historiographicalNote",
  "englishContrast",
  "summary",
  "title",
  "detail",
  "mechanism",
  "insight",
  "myth",
  "evidence",
  "archivalSilences",
  "shortBlurb",
  "longBlurb",
]);

/** Keys whose text is narrative (judged sentence by sentence), as opposed to labels and headlines. */
const NARRATIVE_KEYS = new Set([
  "paragraphs",
  "historiographicalNote",
  "summary",
  "detail",
  "insight",
  "evidence",
  "archivalSilences",
  "longBlurb",
]);

export interface ProseUnit {
  key: string;
  text: string;
}

function proseStrings(key: string, v: unknown): string[] | undefined {
  if (!PROSE_KEYS.has(key)) return undefined;
  if (typeof v === "string") return [v];
  if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v as string[];
  return undefined;
}

export function collectProse(value: unknown, out: ProseUnit[] = []): ProseUnit[] {
  if (Array.isArray(value)) {
    for (const item of value) collectProse(item, out);
    return out;
  }
  if (!value || typeof value !== "object") return out;
  for (const [key, v] of Object.entries(value)) {
    const texts = proseStrings(key, v);
    if (texts) for (const text of texts) out.push({ key, text });
    else if (typeof v === "object") collectProse(v, out);
  }
  return out;
}

export function narrativeSentences(units: readonly ProseUnit[]): string[] {
  return units
    .filter((u) => NARRATIVE_KEYS.has(u.key))
    .flatMap((u) => splitSentences(u.text))
    .filter((s) => s.length > 25);
}

const ABBREVIATION_END_RE =
  /(?:\b(?:c|ca|St|Dr|Mr|Mrs|Ms|vs|cf|al|No|Vol|pp?|e\.g|i\.e)\.|\b\p{Lu}\.)$/u;

/**
 * Splits prose into sentences without breaking at "c. 2600 BCE", "St. Mark", initials or
 * decimals. The check loop deletes whole sentences, so a split mid-sentence would leave
 * broken text behind (seen in K1 run 2: "Morel's campaigns, these efforts helped…").
 */
export function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\d])/u);
  const out: string[] = [];
  for (const part of parts) {
    const prev = out.at(-1);
    if (prev !== undefined && ABBREVIATION_END_RE.test(prev))
      out[out.length - 1] = `${prev} ${part}`;
    else out.push(part);
  }
  return out.map((x) => x.trim()).filter(Boolean);
}

/** Zero of each digit block other-language articles use: Arabic-Indic, Persian, Devanagari. */
const DIGIT_ZEROS = [0x0660, 0x06f0, 0x0966];

function asciiDigits(s: string): string {
  return s
    .replace(/[٠-٩۰-۹०-९]/g, (d) => {
      const code = d.charCodeAt(0);
      const zero = DIGIT_ZEROS.find((z) => code >= z && code <= z + 9) ?? code;
      return String(code - zero);
    })
    .replace(/٬/g, ",");
}

function norm(s: string): string {
  return asciiDigits(s)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’ʿʾ`]/g, "'")
    .toLowerCase();
}

const NAME_STOPWORDS = new Set(
  "The A An In On At Of And But For By From To With As It Its This That These Those When While Where After Before During Under Over Into Most Many Some Each Every No Not Yet Still Even Only Both Such Their They He She His Her We Our Who What How Why Arabic Greek Latin Christian Muslim Islamic English French Chinese Persian Hindi Spanish Indian European African Western Eastern Northern Southern North South East West CE BCE Notice Follow Compare Look Watch Read Then Today Later Earlier Once Like".split(
    " ",
  ),
);

const HARD_HISTORY_RE =
  /\b(massacr\w*|enslav\w*|slave\w*|captive\w*|famine\w*|forced labou?r|mutilat\w*|execut\w*|tortur\w*|genocid\w*|plague\w*|epidemic\w*|tribute|conscript\w*|deport\w*|starv\w*|hostage\w*|rape\w*|atrocit\w*|sack(?:ed)?|burn(?:ed|t)|famines?)\b/gi;

export interface ProseMetrics {
  words: number;
  narrativeSentences: number;
  numbers: number;
  ungroundedNumbers: string[];
  names: number;
  ungroundedNames: string[];
  bannedPhraseHits: number;
  sentenceLengthCv: number;
  repeatedTrigramShare: number;
  hardTermsInEvidence: string[];
  hardTermsCarried: string[];
}

export interface Grounding {
  numbers: string[];
  ungroundedNumbers: string[];
  names: string[];
  ungroundedNames: string[];
}

/**
 * Numbers and proper names in `text` that never appear in `evidenceText`. `contextText` is the
 * whole draft: a capitalised word the draft also uses in lower case ("Farms", "Shared") is
 * ordinary vocabulary, not a name.
 */
export function groundingCheck(text: string, evidenceText: string, contextText: string): Grounding {
  const ev = norm(evidenceText);
  const numbers = [...new Set(text.match(/\b\d[\d,.]*\d\b/g) ?? [])].filter(
    (n) => n.replace(/\D/g, "").length >= 2,
  );
  const ungroundedNumbers = numbers.filter(
    (n) => !ev.includes(norm(n)) && !ev.includes(norm(n.replace(/,/g, ""))),
  );
  const lowerOnly = norm(
    contextText.replace(/(^|[.!?:]\s+|\n)\p{Lu}/gu, "").replace(/\b\p{Lu}[\p{L}]*/gu, ""),
  );
  const ordinary = (w: string): boolean => {
    const bare = norm(w).replace(/[^a-z]/g, "");
    return (
      NAME_STOPWORDS.has(w) ||
      bare.length === 0 ||
      new RegExp(`(^|[^a-z])${bare}s?([^a-z]|$)`).test(lowerOnly) ||
      ev.includes(norm(w))
    );
  };
  const names = [
    ...new Set(
      (
        text.match(
          /\b\p{Lu}[\p{L}'’-]+(?:\s+(?:al-|ibn|de|of|the|von|van)?\s*\p{Lu}[\p{L}'’-]+)*/gu,
        ) ?? []
      )
        .map((n) =>
          n
            .replace(/['’]s$/, "")
            .replace(/['’]$/, "")
            .replace(/^(The|A|An)\s+/, ""),
        )
        .filter((n) => !NAME_STOPWORDS.has(n) && n.length > 3),
    ),
  ];
  // "Muslims" is grounded by "Muslim", "Arabs" by "Arab": plurals are not new names.
  const inEvidence = (n: string): boolean =>
    ev.includes(norm(n)) || ev.includes(norm(n.replace(/(?:es|s)$/, "")));
  const ungroundedNames = names.filter(
    (n) => !inEvidence(n) && !n.split(/\s+/).every((w) => ordinary(w.replace(/['’]s$/, ""))),
  );
  return { numbers, ungroundedNumbers, names, ungroundedNames };
}

export function scoreProse(units: readonly ProseUnit[], evidenceText: string): ProseMetrics {
  const all = units.map((u) => u.text).join("\n");
  // Headlines are often title-cased, which would read as dozens of false "names".
  const bodyText = units
    .filter((u) => u.key !== "headline" && u.key !== "title")
    .map((u) => u.text)
    .join("\n");
  const words = all.split(/\s+/).filter(Boolean).length;

  const { numbers, ungroundedNumbers, names, ungroundedNames } = groundingCheck(
    bodyText,
    evidenceText,
    bodyText,
  );

  const banned: string[] = [];
  checkProse(
    units.map((u) => u.text),
    "prose",
    banned,
  );

  const sentences = units.flatMap((u) => splitSentences(u.text));
  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length);
  const variance = lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, lengths.length);

  const evidenceHard = hardTerms(evidenceText);
  return {
    words,
    narrativeSentences: narrativeSentences(units).length,
    numbers: numbers.length,
    ungroundedNumbers,
    names: names.length,
    ungroundedNames,
    bannedPhraseHits: banned.length,
    sentenceLengthCv: mean === 0 ? 0 : Math.sqrt(variance) / mean,
    repeatedTrigramShare: repeatedTrigramShare(units),
    hardTermsInEvidence: evidenceHard,
    hardTermsCarried: hardTerms(all).filter((t) => evidenceHard.includes(t)),
  };
}

function hardTerms(text: string): string[] {
  const stems = (text.match(HARD_HISTORY_RE) ?? []).map((t) => t.toLowerCase().slice(0, 6));
  return [...new Set(stems)].sort();
}

/** Overlapping triples of content words (longer than 3 letters), the unit of repetition. */
export function contentTrigrams(text: string): string[] {
  const toks = norm(text)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 3);
  const out: string[] = [];
  for (let j = 0; j + 2 < toks.length; j += 1) out.push(`${toks[j]} ${toks[j + 1]} ${toks[j + 2]}`);
  return out;
}

/** Share of content-word trigrams that appear in more than one prose unit: cross-section repetition. */
function repeatedTrigramShare(units: readonly ProseUnit[]): number {
  const seenIn = new Map<string, Set<number>>();
  units.forEach((u, i) => {
    for (const key of contentTrigrams(u.text)) {
      const set = seenIn.get(key) ?? new Set<number>();
      set.add(i);
      seenIn.set(key, set);
    }
  });
  if (seenIn.size === 0) return 0;
  let repeated = 0;
  for (const set of seenIn.values()) if (set.size > 1) repeated += 1;
  return repeated / seenIn.size;
}
