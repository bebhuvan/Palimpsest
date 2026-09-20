// Prose gates (I7): what a model-written cell must clear before it can be
// published. The style half (word bounds, machine tells, markup residue) and
// the closed-world half (names/numbers/hedges/length against the cell's
// evidence packet) are ports of V1's proven checks. A rejected cell is
// retried with its reasons, never accommodated; a cell whose evidence
// checksum drifts is retired, never rendered (I6).
import {
  type ClosedWorldFinding,
  closedWorldReport,
  foldDiacritics,
  hedgeCensus,
  nameTokens,
  normaliseForChecking,
} from "./closed-world";
import { splitSentences } from "./fusion";
import {
  DENIED_PHRASES,
  FUSION_FORWARD_TELLS,
  FUSION_JOIN_MARKERS,
  lexiconSection,
  MECHANISM_PHRASES,
} from "./lexicon";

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
 * Mechanism language (packet/records/evidence talk) in reader prose. Blocking
 * on V2-authored cells; a warning on the frozen V1 reference cells, which
 * predate the ban (see lexicon.ts).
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

function closedWorldReasons(finding: ClosedWorldFinding): string[] {
  const reasons: string[] = [];
  if (finding.unsupportedNumbers.length > 0) {
    reasons.push(`unsupported numbers: ${finding.unsupportedNumbers.slice(0, 4).join(", ")}`);
  }
  if (finding.unsupportedNames.length > 0) {
    reasons.push(`unsupported names: ${finding.unsupportedNames.slice(0, 4).join(", ")}`);
  }
  if (finding.longerThanSource) reasons.push("length: output exceeds its evidence");
  return reasons;
}

/** Grammar, not identity: months (dates in prose) and bare numerals (Charles V's "V"). */
const NON_SUBJECT_TOKENS: ReadonlySet<string> = new Set(lexiconSection("non-subject-tokens"));

function isSubjectToken(token: string): boolean {
  return token.length >= 4 && !NON_SUBJECT_TOKENS.has(token);
}

/** The hedge vocabulary's own word tokens, so they never count as claim overlap. */
const HEDGE_WORD_TOKENS: ReadonlySet<string> = new Set(
  lexiconSection("hedge-terms").flatMap((entry) => entry.toLowerCase().split(/[^a-z]+/)),
);

/** Significant tokens for claim overlap: 5+ letter words off the hedge vocabulary. */
function claimTokens(text: string): Set<string> {
  return new Set(
    foldDiacritics(normaliseForChecking(text))
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((token) => token.length >= 5 && !HEDGE_WORD_TOKENS.has(token)),
  );
}

/** One hedged evidence sentence: its named subjects and its claim vocabulary. */
function hedgedClaims(evidence: string): Array<{ subjects: string[]; tokens: Set<string> }> {
  const claims: Array<{ subjects: string[]; tokens: Set<string> }> = [];
  // The evidence is split line-aware: sentence-splitting alone glues a hedged
  // sentence to following "===" headings and list residue (the split never
  // crosses to a non-letter), and the merged blob then escapes the caps below.
  for (const line of evidence.split(/\n+/)) {
    for (const sentence of splitSentences(line)) {
      if (hedgeCensus(sentence) === 0) continue;
      const names = nameTokens(sentence).filter(isSubjectToken);
      if (wordCount(sentence) > 60 || names.length > 12 || names.length === 0) continue;
      claims.push({ subjects: names, tokens: claimTokens(sentence) });
    }
  }
  return claims;
}

const HEDGE_REASON = (subject: string) =>
  `hedge: the evidence qualifies ${subject}'s claim and this sentence states it flatly — keep the source's qualification in the sentence (said to, according to, traditionally)`;

/**
 * Claim-local hedge enforcement (I7, blocking for year cells): the named
 * subjects of a hedged evidence sentence may not be restated flatly. Guards
 * found in live runs: a hedged CLAIM is a sentence (list blobs from the
 * normalizer claim nothing, and over-long or name-dense "sentences" are
 * skipped); months/numerals are dates, never subjects.
 */
export function hedgeReasons(text: string, evidence: string): string[] {
  const claims = hedgedClaims(evidence);
  if (claims.length === 0) return [];
  const reasons: string[] = [];
  for (const sentence of splitSentences(text)) {
    if (hedgeCensus(sentence) > 0) continue;
    for (const claim of claims) {
      const subject = nameTokens(sentence).find((name) => claim.subjects.includes(name));
      if (!subject) continue;
      reasons.push(HEDGE_REASON(subject));
      break;
    }
  }
  return reasons.slice(0, 2);
}

/**
 * The dossier lane's hedge variant (SP4): a flat sentence is refused only when
 * it RESTATES a hedged claim — it names one of the claim's subjects AND shares
 * a significant claim word (the claim's own names excluded, so naming the same
 * cast is not restating the claim). The strict gate above
 * blocks any flat sentence naming a hedged subject, which over-refuses on
 * narrative packets: one "it is said that he rode at once to Hagia Sophia"
 * made every flat sentence naming Constantinople, Mehmed II or Hagia Sophia a
 * violation (the chapter could not be written). The paraphrase gap this
 * widens is the dossier lane's full-sample audit's territory: every sentence
 * ships only after a grader read it (I8), and a floor probe is not a licence
 * to drop hedges.
 */
export function claimLocalHedgeReasons(text: string, evidence: string): string[] {
  const claims = hedgedClaims(evidence).map((claim) => ({
    subjects: claim.subjects,
    tokens: new Set(
      [...claim.tokens].filter(
        (token) => !claim.subjects.some((name) => name.toLowerCase() === token),
      ),
    ),
  }));
  if (claims.length === 0) return [];
  const reasons: string[] = [];
  for (const sentence of splitSentences(text)) {
    if (hedgeCensus(sentence) > 0) continue;
    const sentenceTokens = claimTokens(sentence);
    for (const claim of claims) {
      const subject = nameTokens(sentence).find((name) => claim.subjects.includes(name));
      if (!subject) continue;
      const overlap = [...sentenceTokens].filter((token) => claim.tokens.has(token)).length;
      if (overlap < 1) continue;
      reasons.push(HEDGE_REASON(subject));
      break;
    }
  }
  return reasons.slice(0, 2);
}

/**
 * The mechanical half of the I8 fusion defence: the join classes that can be
 * named exactly are refused at the sentence level — forward narration, and
 * simultaneity/cause markers (matched against a space-padded sentence so
 * sentence-initial "While …, …" joins are caught too). Exemptions: hedge
 * vocabulary is the hedge rule's territory, and an appellation verb ("known
 * as the father of history") is role language, not simultaneity.
 * Coordination fusion ("marries X and passes Y") has no exact mechanical
 * shape — the prompt's worked example owns it and the fusion audit (I8
 * tripwire) grades it; the ⑬ calibrations live in the CHANGELOG.
 */
export function fusionReasons(text: string): string[] {
  const reasons: string[] = [];
  for (const sentence of splitSentences(text)) {
    const sentenceText = ` ${foldDiacritics(normaliseForChecking(sentence)).toLowerCase()} `;
    if (hedgeCensus(sentence) > 0) continue;
    const forward = FUSION_FORWARD_TELLS.filter((tell) => sentenceText.includes(tell)).slice(0, 2);
    if (forward.length > 0) {
      reasons.push(
        `fusion: forward narration (${forward.join(", ")}) — tell this record's story, not its future`,
      );
    }
    const hard = FUSION_JOIN_MARKERS.filter((marker) => {
      if (!sentenceText.includes(marker)) return false;
      if (marker.startsWith(" as ")) {
        const index = sentenceText.indexOf(marker);
        const before = index <= 0 ? "" : (sentenceText.slice(0, index).split(/\s+/).pop() ?? "");
        if (APPELLATION_VERBS.has(before)) return false;
      }
      return true;
    }).slice(0, 2);
    if (hard.length > 0) {
      reasons.push(
        `fusion: two records joined in one sentence (${hard.join(", ")}) — write them as separate sentences`,
      );
    }
  }
  return reasons.slice(0, 3);
}

/** Role language, not a join: "known as the father of history" is one record's fact. */
const APPELLATION_VERBS: ReadonlySet<string> = new Set(lexiconSection("appellation-verbs"));

/** sha256 of the exact evidence bytes a cell was written from (I6/I7 binding). */
export function bindEvidence(evidence: string): string {
  return new Bun.CryptoHasher("sha256").update(evidence).digest("hex");
}

function gateCell(
  text: string,
  bounds: WordBounds,
  evidence: string,
  expectedChecksum?: string,
  extraReasons: string[] = [],
): GateResult {
  const reasons = [...extraReasons, ...styleReasons(text, bounds), ...mechanismReasons(text)];
  if (expectedChecksum != null && bindEvidence(evidence) !== expectedChecksum) {
    reasons.push("checksum: evidence does not match its binding — retire this cell");
  }
  reasons.push(...closedWorldReasons(closedWorldReport(text, evidence)));
  // I7, owner decision at the ⑬-precondition slice: a dropped hedge blocks
  // instead of warning, matched claim-locally.
  reasons.push(...hedgeReasons(text, evidence));
  return { ok: reasons.length === 0, reasons };
}

// Year-cell bounds, calibrated on the dream dossier (owner-approved at ⑤):
// the dream's own cells sit inside each band with margin on both sides.
export const YEAR_BOUNDS = {
  lede: { minWords: 40, maxWords: 120 },
  throughline: { minWords: 40, maxWords: 120 },
  register: { minWords: 12, maxWords: 60 },
  whyHere: { minWords: 4, maxWords: 25 },
} as const;

/** Ship-pass v5 (per-sentence lede lane): the cell is ONE sentence stating
 * ONE evidence row's fact — bounds hold a single clause, not a lede. The I2
 * 150-word prose floor is checked on the assembled whole (compose/place), so
 * nothing here pads or floors a cell. */
export const PLACE_SENTENCE_BOUNDS = { minWords: 8, maxWords: 45 } as const;

export function gatePlaceSentence(
  text: string,
  evidence: string,
  expectedChecksum?: string,
): GateResult {
  return gateCell(text, PLACE_SENTENCE_BOUNDS, evidence, expectedChecksum);
}

/** The v4 run's fused class, made mechanical: a moment-year sentence stating a
 * standing (present-tense) fact — "In <moment year>, the city is …" dates a
 * fact the packet does not date. Sentence scope; the year match is
 * word-bounded (v4 matched only a comma after the year and slipped the rest). */
export function momentAnchoringReasons(text: string, moment: number): string[] {
  const reasons: string[] = [];
  const momentPattern = new RegExp(`^(in|by) (the year )?${Math.abs(moment)}[,s ]`, "i");
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (
      momentPattern.test(sentence.trim()) &&
      /\b(is|are|stands|remains|has|has been|is considered)\b/i.test(sentence)
    ) {
      reasons.push(
        `moment-year anchoring: "${sentence.trim().slice(0, 90)}…" states a standing fact under the moment year — state the dated event instead`,
      );
    }
  }
  return reasons;
}

/** A lede must name its subjects; "assembles N records" openings are banned (§5.2). */
export function gateYearLede(
  text: string,
  evidence: string,
  expectedChecksum?: string,
): GateResult {
  const extra: string[] = [];
  if (/assembl/i.test(text) || /\d+ records/.test(text)) {
    extra.push("lede: must name subjects, never 'assembles N records'");
  }
  return gateCell(text, YEAR_BOUNDS.lede, evidence, expectedChecksum, extra);
}

export function gateThroughline(
  text: string,
  evidence: string,
  expectedChecksum?: string,
): GateResult {
  return gateCell(text, YEAR_BOUNDS.throughline, evidence, expectedChecksum);
}

export function gateRegisterText(
  text: string,
  evidence: string,
  expectedChecksum?: string,
): GateResult {
  return gateCell(text, YEAR_BOUNDS.register, evidence, expectedChecksum);
}

export function gateWhyHere(text: string, evidence: string, expectedChecksum?: string): GateResult {
  return gateCell(text, YEAR_BOUNDS.whyHere, evidence, expectedChecksum);
}

/** Record-blurb bounds (P2 ⑰): a standing line — tighter than a register cell. */
export const BLURB_BOUNDS = { minWords: 10, maxWords: 45 } as const;

export function gateBlurb(text: string, evidence: string, expectedChecksum?: string): GateResult {
  return gateCell(text, BLURB_BOUNDS, evidence, expectedChecksum);
}

export interface PlaceChapterCell {
  overview: string;
  shortAnswer: string;
  paragraphs: string[];
}

/**
 * V1's published place-chapter cell bounds (place_prose.check_prose) — the
 * eight frozen reference cells clear them exactly. One definition: the
 * dossier lane's per-cell shape check and gatePlaceChapterCell both read here,
 * so the numbers cannot drift apart.
 */
export function placeChapterShapeReasons(cell: PlaceChapterCell): string[] {
  const reasons: string[] = [];
  const overviewWords = wordCount(cell.overview);
  if (overviewWords < 1 || overviewWords > 80) reasons.push("overview length");
  if (cell.shortAnswer.trim().length < 40) reasons.push("short answer too short");
  if (cell.paragraphs.length < 2 || cell.paragraphs.length > 3) reasons.push("paragraph count");
  if (cell.paragraphs.some((p) => wordCount(p) < 35 || wordCount(p) > 90)) {
    reasons.push("paragraph length");
  }
  return reasons;
}

/**
 * V1's place-chapter gate (place_prose.check_prose), ported. Bounds are V1's
 * published numbers — the eight frozen reference cells clear them exactly.
 * `styleOnly` runs the self-contained half when the original evidence bytes
 * are not available (golden calibration).
 */
export function gatePlaceChapterCell(
  cell: PlaceChapterCell,
  evidence: string,
  opts: { styleOnly?: boolean; expectedChecksum?: string } = {},
): GateResult {
  const combined = [cell.overview, cell.shortAnswer, ...cell.paragraphs].join("\n\n");
  const reasons: string[] = [...placeChapterShapeReasons(cell)];
  reasons.push(...styleReasons(combined, { minWords: 0, maxWords: Number.MAX_SAFE_INTEGER }));
  if (opts.expectedChecksum != null && bindEvidence(evidence) !== opts.expectedChecksum) {
    reasons.push("checksum: evidence does not match its binding — retire this cell");
  }
  if (!opts.styleOnly) {
    reasons.push(...closedWorldReasons(closedWorldReport(combined, evidence)));
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * The dossier lane's sentence-scope gate (SP4): a chapter cell is a narrative,
 * but every sentence in it must stand alone against the chapter's evidence
 * packet — one sentence per check, so fusion, hedging and moment anchoring are
 * judged at the scope where the claim lives. Bounds are calibrated on V1's
 * frozen published cells (318 of 321 sentences in 6–60 words; the three named
 * outliers are a 5-word fragment and two mechanism-leaking 60+ sentences that
 * the mechanism gate refuses independently). The audit's own grader floor is
 * six words, so a shorter "sentence" could never be graded — the bounds keep
 * the shipped universe auditable.
 */
export const DOSSIER_SENTENCE_BOUNDS = { minWords: 6, maxWords: 60 } as const;

export function gateDossierSentence(text: string, evidence: string, moment: number): GateResult {
  const reasons = [...styleReasons(text, DOSSIER_SENTENCE_BOUNDS), ...mechanismReasons(text)];
  if (splitSentences(text).length !== 1) {
    reasons.push(
      `sentence scope: exactly one sentence — this text carries ${splitSentences(text).length}`,
    );
  }
  if (!/[.!?]["')\]]?$/.test(text.trim())) {
    reasons.push("sentence scope: the sentence has no terminal punctuation");
  }
  reasons.push(...closedWorldReasons(closedWorldReport(text, evidence)));
  reasons.push(...claimLocalHedgeReasons(text, evidence));
  reasons.push(...fusionReasons(text));
  reasons.push(...momentAnchoringReasons(text, moment));
  return { ok: reasons.length === 0, reasons };
}
