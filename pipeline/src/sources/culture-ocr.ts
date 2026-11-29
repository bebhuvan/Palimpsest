import type { Vault } from "../vault/index.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import { parseDateYearWithPrecision } from "./culture-wikisource.ts";
import { stripGutenbergBoilerplate } from "./gutendex.ts";
import { isBannedTierDWork, stripVictorianPreface } from "./internet-archive.ts";

const USER_AGENT =
  "Palimpsest/3.0 (https://palimpsest-beta.workers.dev; atlas@palimpsest-beta.workers.dev)";
const ENCODER = new TextEncoder();

export interface OcrChapterSlice {
  chapterIndex: number;
  heading: string;
  pageHint?: string;
  text: string;
}

export interface OcrBookPayload {
  iaId: string;
  title: string;
  author: string;
  year: number;
  url: string;
  readabilityScore: number;
  chapters: OcrChapterSlice[];
}

interface HarvestOcrOptions {
  fetchImpl?: typeof fetch;
  minReadability?: number;
  maxChapters?: number;
}

const SCANNER_STAMP_RE =
  /^(?:digitized by (?:google|the internet archive)|original from\b|university of \w+\s+library|harvard college library|cornell university library|princeton university|boston public library|library of congress|microfilmed\b|bound by\b|ex libris\b|google-digitized|archive\.org\/details\/)/i;

const PAGE_MARKER_RE = /^(?:\[\s*p\.?\s*(\d+)\s*\]|page\s+(\d+)|-\s*(\d+)\s*-|(\d{1,4}))$/i;

const CHAPTER_HEADING_RE =
  /^(?:CHAPTER|BOOK|PART|CANTO|ACT|LETTER|SECTION|VOLUME)\s+(?:[IVXLCDM]+|\d+)(?:[.:—\-\s]+.*)?$/i;

const VOWEL_RE = /[aeiouy\u00C0-\u024F]/i;

function isScannerNoiseLine(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length === 0) return false;
  if (SCANNER_STAMP_RE.test(trimmed)) return true;
  if (/^[|_~=*•·.,:;`'"\\/]{3,}$/.test(trimmed)) return true;
  return false;
}

function collectRepeatedHeaders(lines: readonly string[]): Set<string> {
  const counts = new Map<string, number>();
  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (t.length < 4 || t.length > 65 || /[.!?]$/.test(t)) continue;
    if (CHAPTER_HEADING_RE.test(t)) continue;
    const isUpperHeader = t === t.toUpperCase() && /[A-Z]{3}/.test(t);
    if (!isUpperHeader) continue;
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const repeated = new Set<string>();
  for (const [header, count] of counts) {
    if (count >= 3) repeated.add(header);
  }
  return repeated;
}

function filterOcrLines(raw: string): string[] {
  const normalized = stripGutenbergBoilerplate(raw).replace(/\r\n/g, "\n").replace(/\f/g, "\n\n");
  const lines = normalized.split("\n");
  const repeatedHeaders = collectRepeatedHeaders(lines);
  const kept: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (isScannerNoiseLine(trimmed)) continue;
    if (repeatedHeaders.has(trimmed)) continue;
    if (PAGE_MARKER_RE.test(trimmed)) {
      const m = PAGE_MARKER_RE.exec(trimmed);
      const pageNum = m?.[1] ?? m?.[2];
      if (pageNum) kept.push(`[[PAGE:${pageNum}]]`);
      continue;
    }
    if (CHAPTER_HEADING_RE.test(trimmed) && trimmed.length <= 120) {
      kept.push("", trimmed, "");
      continue;
    }
    kept.push(line.replace(/\s+$/g, ""));
  }
  return kept;
}

function unwrapParagraphs(text: string): string {
  const rejoined = text.replace(/([A-Za-z]{2,})-\s*\n\s*([a-z]{2,})/g, "$1$2");
  const blocks = rejoined
    .split(/\n{2,}/)
    .map((block) => block.replace(/\n+/g, " ").replace(/\s+/g, " ").trim())
    .filter((block) => block.length > 0);
  const firstHeading = blocks.slice(0, 40).find((b) => CHAPTER_HEADING_RE.test(b));
  const stripped = stripVictorianPreface(blocks.join("\n\n"));
  if (firstHeading && !stripped.startsWith(firstHeading)) {
    return `${firstHeading}\n\n${stripped}`;
  }
  return stripped;
}

/**
 * @internal exported for tests
 * Strip Internet Archive scanning covers, library stamps, Victorian prefaces, and running
 * headers/footers while rejoining hyphenated line-breaks and preserving `[[PAGE:N]]` markers.
 */
export function cleanArchiveOcrText(raw: string): string {
  const filtered = filterOcrLines(raw);
  return unwrapParagraphs(filtered.join("\n")).trim();
}

/**
 * @internal exported for tests
 * Score OCR readability in `[0, 1]`. Rejects short, non-alphabetic, or symbol-garbled OCR (`< 0.72`).
 */
export function scoreOcrReadability(text: string): number {
  const stripped = text.replace(/\[\[PAGE:\d+\]\]/g, "");
  const nonWs = stripped.replace(/\s+/g, "");
  if (nonWs.length < 80) return 0;

  let alpha = 0;
  let noise = 0;
  for (const ch of nonWs) {
    if (/\p{L}/u.test(ch)) alpha += 1;
    else if (!/[0-9.,;:!?'"()\-–—[\]]/.test(ch)) noise += 1;
  }
  const alphaRatio = alpha / nonWs.length;
  const noiseRatio = noise / nonWs.length;
  const words = stripped.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length < 12) return 0;

  const vowelWords = words.filter((w) => VOWEL_RE.test(w)).length / words.length;
  const score = alphaRatio * 0.75 + vowelWords * 0.25 - noiseRatio * 1.5;
  if (alphaRatio < 0.72 || noiseRatio > 0.08) {
    return Math.max(0, Math.min(0.69, Math.round(score * 1000) / 1000));
  }
  return Math.max(0, Math.min(1, Math.round(score * 1000) / 1000));
}

function stripPageTags(text: string): { clean: string; pageHint?: string } {
  const match = /\[\[PAGE:(\d+)\]\]/.exec(text);
  const clean = text
    .replace(/\s*\[\[PAGE:\d+\]\]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return match?.[1] ? { clean, pageHint: `p. ${match[1]}` } : { clean };
}

function buildChapterSlice(
  chapterIndex: number,
  heading: string,
  paras: readonly string[],
): OcrChapterSlice | undefined {
  const joined = paras.join("\n\n");
  const { clean, pageHint } = stripPageTags(joined);
  if (clean.length < 80) return undefined;
  return {
    chapterIndex,
    heading: heading.slice(0, 120),
    ...(pageHint !== undefined ? { pageHint } : {}),
    text: clean,
  };
}

function sliceByParagraphBudget(
  paragraphs: readonly string[],
  maxChapters: number,
): OcrChapterSlice[] {
  const slices: OcrChapterSlice[] = [];
  let buffer: string[] = [];
  let charCount = 0;
  const targetChars = 5500;
  for (const para of paragraphs) {
    buffer.push(para);
    charCount += para.length;
    if (charCount >= targetChars && slices.length + 1 < maxChapters) {
      const slice = buildChapterSlice(slices.length + 1, `Section ${slices.length + 1}`, buffer);
      if (slice) slices.push(slice);
      buffer = [];
      charCount = 0;
    }
  }
  if (buffer.length > 0 && slices.length < maxChapters) {
    const slice = buildChapterSlice(slices.length + 1, `Section ${slices.length + 1}`, buffer);
    if (slice) slices.push(slice);
  }
  return slices;
}

function pushSliceIfValid(
  slices: OcrChapterSlice[],
  heading: string,
  paras: readonly string[],
  maxChapters: number,
): void {
  if (paras.length === 0 || slices.length >= maxChapters) return;
  const built = buildChapterSlice(slices.length + 1, heading, paras);
  if (built) slices.push(built);
}

/**
 * @internal exported for tests
 * Slice cleaned OCR text into chapter-bounded segments with optional `pageHint`.
 */
export function sliceOcrChapters(cleanedText: string, maxChapters = 40): OcrChapterSlice[] {
  const paragraphs = cleanedText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (paragraphs.length === 0) return [];

  const slices: OcrChapterSlice[] = [];
  let currentHeading = "Opening";
  let currentParas: string[] = [];
  let sawHeading = false;

  for (const para of paragraphs) {
    const { clean: plainPara } = stripPageTags(para);
    if (CHAPTER_HEADING_RE.test(plainPara) && plainPara.length <= 120) {
      sawHeading = true;
      pushSliceIfValid(slices, currentHeading, currentParas, maxChapters);
      currentHeading = plainPara;
      currentParas = [];
    } else {
      currentParas.push(para);
    }
  }

  if (!sawHeading) return sliceByParagraphBudget(paragraphs, maxChapters);
  pushSliceIfValid(slices, currentHeading, currentParas, maxChapters);
  return slices;
}

function extractIaBookYear(raw: unknown): number | undefined {
  if (typeof raw === "number") {
    return Number.isInteger(raw) ? raw : undefined;
  }
  return typeof raw === "string" ? parseDateYearWithPrecision(raw)?.year : undefined;
}

function selectOcrTextFile(files: Array<{ name?: string }> | undefined): string | undefined {
  return (
    files?.find((f) => f.name?.endsWith("_djvu.txt"))?.name ??
    files?.find((f) => f.name?.endsWith(".txt"))?.name
  );
}

function validateIaBookMetadata(
  iaId: string,
  data: { metadata?: Record<string, unknown>; files?: Array<{ name?: string }> },
):
  | { ok: true; title: string; author: string; year: number; textFile: string }
  | { ok: false; reason: string } {
  const meta = data.metadata ?? {};
  const mediatype = String(meta.mediatype ?? "");
  if (mediatype !== "texts") {
    return { ok: false, reason: `${iaId}: non-text mediatype "${mediatype}"` };
  }
  const title = String(meta.title ?? iaId).trim();
  const author = Array.isArray(meta.creator)
    ? meta.creator.join(", ").trim()
    : String(meta.creator ?? "Unknown").trim() || "Unknown";
  if (isBannedTierDWork(title, author)) {
    return { ok: false, reason: `${iaId}: rejected by Tier D colonial/secondary ban` };
  }
  const year = extractIaBookYear(meta.year ?? meta.date);
  if (year === undefined || year > 1928) {
    return { ok: false, reason: `${iaId}: missing or post-1928 year (${String(year)})` };
  }
  verifyArchiveClearance({ id: iaId, pubYear: year, pdBasis: "pd-us" });
  const textFile = selectOcrTextFile(data.files);
  if (!textFile) {
    return { ok: false, reason: `${iaId}: no _djvu.txt or .txt file available` };
  }
  return { ok: true, title, author, year, textFile };
}

/**
 * Fetch, clean, readability-gate, chapter-slice, and SHA-256-pin an Internet Archive OCR book
 * under `("internet-archive", "ocr:<iaId>")`.
 */
export async function harvestArchiveOcrBookIntoVault(
  vault: Vault,
  iaId: string,
  options?: HarvestOcrOptions,
): Promise<{
  status: "pinned" | "skipped" | "rejected";
  reason?: string;
  payload?: OcrBookPayload;
}> {
  const key = `ocr:${iaId}`;
  if ((await vault.get("internet-archive", key)).status === "hit") {
    return { status: "skipped" };
  }
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const minReadability = options?.minReadability ?? 0.72;

  const metaRes = await fetchImpl(`https://archive.org/metadata/${encodeURIComponent(iaId)}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  if (!metaRes.ok) {
    return { status: "rejected", reason: `${iaId}: metadata HTTP ${metaRes.status}` };
  }
  const data = (await metaRes.json()) as {
    metadata?: Record<string, unknown>;
    files?: Array<{ name?: string }>;
  };
  const checked = validateIaBookMetadata(iaId, data);
  if (!checked.ok) return { status: "rejected", reason: checked.reason };

  const txtRes = await fetchImpl(
    `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(checked.textFile)}`,
    { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(30_000) },
  );
  if (!txtRes.ok) {
    return { status: "rejected", reason: `${iaId}: OCR text HTTP ${txtRes.status}` };
  }
  const cleaned = cleanArchiveOcrText(await txtRes.text());
  const readabilityScore = scoreOcrReadability(cleaned);
  if (readabilityScore < minReadability) {
    return {
      status: "rejected",
      reason: `${iaId}: OCR readability ${readabilityScore} < ${minReadability}`,
    };
  }
  const chapters = sliceOcrChapters(cleaned, options?.maxChapters ?? 40);
  if (chapters.length === 0) {
    return { status: "rejected", reason: `${iaId}: zero readable chapters extracted` };
  }

  const payload: OcrBookPayload = {
    iaId,
    title: checked.title,
    author: checked.author,
    year: checked.year,
    url: `https://archive.org/details/${encodeURIComponent(iaId)}`,
    readabilityScore,
    chapters,
  };
  await vault.put(
    {
      source: "internet-archive",
      key,
      revision: `ia-ocr-${checked.year}`,
      retrieved: new Date().toISOString().slice(0, 10),
      licence: "PD-US",
    },
    ENCODER.encode(JSON.stringify(payload)),
  );
  return { status: "pinned", payload };
}
