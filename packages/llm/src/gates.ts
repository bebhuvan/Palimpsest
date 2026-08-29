// Prose gates (I7): what a model-written cell must clear before it can be
// published. The style half (word bounds, machine tells, markup residue) and
// the closed-world half (names/numbers/hedges/length against the cell's
// evidence packet) are ports of V1's proven checks. A rejected cell is
// retried with its reasons, never accommodated; a cell whose evidence
// checksum drifts is retired, never rendered (I6).
import { type ClosedWorldFinding, closedWorldReport, hedgeCensus } from "./closed-world";
import { DENIED_PHRASES, MECHANISM_PHRASES } from "./lexicon";

export interface WordBounds {
  minWords: number;
  maxWords: number;
}

export interface GateResult {
  ok: boolean;
  reasons: string[];
  warnings: string[];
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

function hedgeWarnings(text: string, evidence: string): string[] {
  if (hedgeCensus(evidence) > 0 && hedgeCensus(text) === 0) {
    return ["hedge: evidence qualifies its claims and the cell states them flatly"];
  }
  return [];
}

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
  return { ok: reasons.length === 0, reasons, warnings: hedgeWarnings(text, evidence) };
}

// Year-cell bounds, calibrated on the dream dossier (owner-approved at ⑤):
// the dream's own cells sit inside each band with margin on both sides.
export const YEAR_BOUNDS = {
  lede: { minWords: 40, maxWords: 120 },
  throughline: { minWords: 40, maxWords: 120 },
  register: { minWords: 12, maxWords: 60 },
  whyHere: { minWords: 4, maxWords: 25 },
} as const;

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

export interface PlaceChapterCell {
  overview: string;
  shortAnswer: string;
  paragraphs: string[];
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
  const reasons: string[] = [];
  const overviewWords = wordCount(cell.overview);
  if (overviewWords < 1 || overviewWords > 80) reasons.push("overview length");
  if (cell.shortAnswer.trim().length < 40) reasons.push("short answer too short");
  if (cell.paragraphs.length < 2 || cell.paragraphs.length > 3) reasons.push("paragraph count");
  if (cell.paragraphs.some((p) => wordCount(p) < 35 || wordCount(p) > 90)) {
    reasons.push("paragraph length");
  }
  reasons.push(...styleReasons(combined, { minWords: 0, maxWords: Number.MAX_SAFE_INTEGER }));
  if (opts.expectedChecksum != null && bindEvidence(evidence) !== opts.expectedChecksum) {
    reasons.push("checksum: evidence does not match its binding — retire this cell");
  }
  if (!opts.styleOnly) {
    reasons.push(...closedWorldReasons(closedWorldReport(combined, evidence)));
  }
  return {
    ok: reasons.length === 0,
    reasons,
    warnings: [
      ...mechanismReasons(combined).map((r) => `mechanism (frozen cell): ${r}`),
      ...hedgeWarnings(combined, evidence),
    ],
  };
}
