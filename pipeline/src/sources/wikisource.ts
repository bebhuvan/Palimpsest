import type { Vault } from "../vault/index.ts";
import {
  collectTagElements,
  decodeHtmlEntities,
  findFirstMatchingElement,
  stripBalancedTag,
  stripHtmlTags,
  stripWikimediaBoilerplate,
  trimCleanSentences,
} from "./html-clean.ts";
import { harvestWikimediaParsePages } from "./wikimedia-fetch.ts";

const WS_REQUEST_GAP_MS = 1800;
const DECODER = new TextDecoder();

const WS_NOEXPORT_DIV_RE =
  /\bclass="[^"]*\b(?:ws-noexport|wst-header|wst-footer|headertemplate|gen_header_backlink|licenseContainer|sister-projects|noprint|ws-summary|toc|mw-editsection)\b/i;
const WS_NOISE_SPAN_RE = /\bclass="[^"]*\b(?:mw-editsection|pagenum|ws-pagenum|wst-sidenote)\b/i;
const WS_BOILERPLATE_TEXT_RE =
  /^(?:←|→|versions of\b|for works with similar titles|this work is in the public domain|this edition was translated)/i;
const WS_STUB_OR_COPYRIGHT_RE =
  /^(?:English-language translations of\b|ALL RIGHTS RESERVED\b|NO PART OF THIS BOOK\b|NOW FIRST PUBLISHED WITH\b|(?:LONDON|NEW YORK|EDINBURGH|CALCUTTA|BOMBAY|MADRAS|OXFORD|CAMBRIDGE|PARIS)\s*:\s*[A-Z0-9\s,&.'-]+(?:MDCC|MDCCC|MCM|\d{4})\.?$)/i;
const WS_IMPRINT_NOISE_RE =
  /\b(?:REGENT STREET|FLEET STREET|PATERNOSTER ROW|PRINTED FOR|PUBLISHED BY)\b/i;
const WS_PREFACE_NOISE_RE =
  /(?:was not at .* is certain|\b(?:this (?:translation|edition|volume|work) (?:was|is)|translated (?:by|from)|edited by|facsimile|Ep\.\s*(?:Ind|Carn))\b|Madame Curie conferred a special honor|The discovery of radium gave Madame Curie|It is therefore fitting that this address)|^(?:\(|In (?:his|her|their)\b|(?:The )?(?:author|translator|editor(?!:)|introduction|preface)\b|(?:Son|Daughter) of a\b|English-language translations of\b|The object of the Editors of this series\b|This (?:story|essay|pamphlet|book)(?:, which|\s+(?:is reprinted|was written|presents))\b|The following pages present\b|Compared with the mass of manuscript\b|Leonardo's eminent place\b|VASARI expressly mentions\b|(?:With some hesitation|One Spring day in \d{4}|Since the appearance of this modest book|A soiled and penciled copy|For the convenience of the reader|ALL RIGHTS RESERVED|NO PART OF THIS BOOK|NOW FIRST PUBLISHED WITH|LONDON\s*[&:.]|The Classic Etexts Series)\b|The\s+["'“]Record of the Buddhistic Kingdoms["'”]\s+is a meagre narrative\b)/i;

export interface ParsedWikisourceText {
  title: string;
  revision: number;
  url: string;
  paragraphs: string[];
  excerpt: string;
}

export interface ParseWikisourceOptions {
  keyword?: string | undefined;
  maxChars?: number | undefined;
  minKeywordChars?: number | undefined;
  lang?: string | undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanWikisourceHtml(html: string): string {
  return stripWikimediaBoilerplate(html, WS_NOEXPORT_DIV_RE, WS_NOISE_SPAN_RE);
}

function clipExcerpt(text: string, maxChars = 520): string {
  const clipped = trimCleanSentences(text, maxChars);
  if (maxChars <= 520 && clipped.endsWith("…")) {
    const extended = trimCleanSentences(text, 800);
    if (!extended.endsWith("…")) return extended;
  }
  return clipped;
}

function restoreDropCapAlts(html: string): string {
  let out = html;
  let cursor = 0;
  while (cursor < out.length) {
    const match = findFirstMatchingElement(out.slice(cursor), "span", (attrs) =>
      /\b(?:dropinitial|dropcap)\b/i.test(attrs),
    );
    if (!match) break;
    const alt = /<img\b[^>]*\balt="([A-Za-z])"[^>]*>/i.exec(match.body)?.[1];
    if (alt && stripHtmlTags(match.body).trim() === "") {
      const absStart = cursor + match.start;
      const absEnd = cursor + match.end;
      out = `${out.slice(0, absStart)}${alt}${out.slice(absEnd)}`;
      cursor = absStart + alt.length;
    } else {
      cursor += match.end;
    }
  }
  return out;
}

function stripUnmatchedLeadingQuote(text: string): string {
  if (text.startsWith('"') && text.indexOf('"', 1) === -1 && !text.includes("”")) {
    return text.slice(1).trimStart();
  }
  if (text.startsWith("“") && !text.includes("”") && !text.includes('"')) {
    return text.slice(1).trimStart();
  }
  return text;
}

function normalizeWsParagraph(body: string): string {
  const withCaps = restoreDropCapAlts(body)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/?(?:p|div)\b[^>]*>/gi, " ");
  const plain = decodeHtmlEntities(stripHtmlTags(withCaps))
    .replace(/\[\d+\]/g, "")
    .replace(/^[}\]]+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  return stripUnmatchedLeadingQuote(plain);
}

export function isSubstantivePrimaryParagraph(p: string, allowNonLatin = false): boolean {
  const validStart = allowNonLatin ? /^[\p{L}\p{N}"“‘'«《「『]/u.test(p) : /^[A-Z0-9"“‘']/.test(p);
  const validEnd = allowNonLatin
    ? p.length > 520 || /[.!?…"”'\]。！？»》」』।॥]$/u.test(p)
    : p.length > 520 || /[.!?…"”'\]]$/.test(p);
  return (
    !/\.{5,}/.test(p) &&
    !WS_STUB_OR_COPYRIGHT_RE.test(p) &&
    !WS_IMPRINT_NOISE_RE.test(p) &&
    validStart &&
    validEnd &&
    !WS_PREFACE_NOISE_RE.test(p)
  );
}

function selectBestExcerpt(
  paragraphs: readonly string[],
  keyword?: string,
  options?: Pick<ParseWikisourceOptions, "maxChars" | "minKeywordChars">,
  allowNonLatin = false,
): string {
  const valid = paragraphs.filter((p) => isSubstantivePrimaryParagraph(p, allowNonLatin));
  if (valid.length === 0) return "";
  const maxChars = options?.maxChars;
  const minKeywordChars = options?.minKeywordChars ?? 0;
  if (keyword) {
    const lower = keyword.toLowerCase();
    const match = valid.find((p) => p.length >= minKeywordChars && p.toLowerCase().includes(lower));
    if (match) return clipExcerpt(match, maxChars);
  }
  const substantial = valid.find((p) => p.length >= Math.max(160, minKeywordChars)) ?? valid[0];
  return substantial ? clipExcerpt(substantial, maxChars) : "";
}

function replaceWstCenterWithBreak(html: string, marker: string): string {
  let out = "";
  let cursor = 0;
  while (cursor < html.length) {
    const match = findFirstMatchingElement(html.slice(cursor), "div", (attrs) =>
      /\bwst-center\b/i.test(attrs),
    );
    if (!match) {
      out += html.slice(cursor);
      break;
    }
    out += html.slice(cursor, cursor + match.start) + marker;
    cursor += match.end;
  }
  return out;
}

export function collectPoemStanzas(cleaned: string, limit = 320): string[] {
  const stanzas: string[] = [];
  const seen = new Set<string>();
  const STANZA_BREAK = "\u0000";
  let cursor = 0;
  while (cursor < cleaned.length && stanzas.length < limit) {
    const poemDiv = findFirstMatchingElement(cleaned.slice(cursor), "div", (attrs) =>
      /\bpoem\b/i.test(attrs),
    );
    if (!poemDiv) break;
    let body = stripBalancedTag(poemDiv.body, "div", (attrs) => /float\s*:\s*right/i.test(attrs));
    body = replaceWstCenterWithBreak(body, STANZA_BREAK)
      .replace(/<p\b[^>]*>(?:\s|<br\s*\/?>)*<\/p>/gi, STANZA_BREAK)
      .replace(/(?:\s*<br\s*\/?>\s*){2,}/gi, STANZA_BREAK);
    for (const chunk of body.split(STANZA_BREAK)) {
      const plain = normalizeWsParagraph(chunk);
      if (plain.length < 25 || WS_BOILERPLATE_TEXT_RE.test(plain) || seen.has(plain)) continue;
      seen.add(plain);
      stanzas.push(plain);
      if (stanzas.length >= limit) break;
    }
    cursor += poemDiv.end;
  }
  return stanzas;
}

function maxSubstantiveLen(items: readonly string[], allowNonLatin: boolean): number {
  return items
    .filter((p) => isSubstantivePrimaryParagraph(p, allowNonLatin))
    .reduce((max, p) => Math.max(max, p.length), 0);
}

function extractPrimaryParagraphs(cleaned: string, allowNonLatin = false): string[] {
  const minLen = allowNonLatin ? 24 : 50;
  const paragraphs = collectTagElements(cleaned, "p")
    .map((el) => normalizeWsParagraph(el.body))
    .filter((plain) => plain.length >= minLen && !WS_BOILERPLATE_TEXT_RE.test(plain))
    .slice(0, 320);
  const threshold = allowNonLatin ? 60 : 160;
  if (maxSubstantiveLen(paragraphs, allowNonLatin) >= threshold) return paragraphs;
  const poemStanzas = collectPoemStanzas(cleaned);
  return maxSubstantiveLen(poemStanzas, allowNonLatin) >= threshold || paragraphs.length === 0
    ? poemStanzas
    : paragraphs;
}

/** Parse a SHA-256-pinned Wikisource bundle into clean paragraphs and a citation-ready excerpt. */
export function parseWikisourceBundle(
  bytes: Uint8Array,
  keywordOrOptions?: string | ParseWikisourceOptions,
  extraOptions?: Omit<ParseWikisourceOptions, "keyword">,
): ParsedWikisourceText {
  const opts: ParseWikisourceOptions =
    typeof keywordOrOptions === "string"
      ? { keyword: keywordOrOptions, ...extraOptions }
      : { ...keywordOrOptions, ...extraOptions };
  const raw: unknown = JSON.parse(DECODER.decode(bytes));
  if (
    !isRecord(raw) ||
    typeof raw.title !== "string" ||
    raw.title === "" ||
    typeof raw.html !== "string"
  ) {
    throw new Error("Invalid Wikisource bundle: missing title or html");
  }
  const lang = opts.lang ?? "en";
  const allowNonLatin = lang !== "en";
  const revision = typeof raw.revid === "number" && raw.revid > 0 ? raw.revid : 1;
  const url =
    typeof raw.url === "string" && raw.url.startsWith("http")
      ? raw.url
      : `https://${lang}.wikisource.org/w/index.php?title=${encodeURIComponent(raw.title.replace(/ /g, "_"))}&oldid=${revision}`;

  const paragraphs = extractPrimaryParagraphs(cleanWikisourceHtml(raw.html), allowNonLatin);
  return {
    title: raw.title.replace(/_/g, " "),
    revision,
    url,
    paragraphs,
    excerpt: selectBestExcerpt(paragraphs, opts.keyword, opts, allowNonLatin),
  };
}

const WIKISOURCE_LANGS = ["en", "zh", "ar", "fr", "es", "sa", "fa", "hi", "ta"] as const;
type WikisourceLang = (typeof WIKISOURCE_LANGS)[number];

/**
 * Fetch and SHA-256-pin English Wikisource texts into `data/vault` by exact page title.
 */
export async function harvestWikisourceIntoVault(
  vault: Vault,
  titles: readonly string[],
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  return harvestWikimediaParsePages(vault, titles, {
    source: "wikisource",
    host: "en.wikisource.org",
    gapMs: WS_REQUEST_GAP_MS,
    validate: (bytes) =>
      parseWikisourceBundle(bytes).paragraphs.filter((p) => isSubstantivePrimaryParagraph(p))
        .length === 0
        ? "no substantive primary prose paragraphs found"
        : undefined,
  });
}

/**
 * Fetch and SHA-256-pin multilingual Wikisource primary texts (`en`, `zh`, `ar`, `fr`, `es`, `sa`, `fa`, `hi`, `ta`).
 */
export async function harvestMultilingualWikisourceIntoVault(
  vault: Vault,
  entries: readonly { lang: WikisourceLang; title: string }[],
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const totals = { pinned: 0, skipped: 0, failed: [] as string[] };
  for (const entry of entries) {
    const res = await harvestWikimediaParsePages(vault, [entry.title], {
      source: "wikisource",
      host: `${entry.lang}.wikisource.org`,
      gapMs: WS_REQUEST_GAP_MS,
      vaultKey: entry.lang === "en" ? entry.title : `${entry.lang}:${entry.title}`,
      validate: (bytes) =>
        parseWikisourceBundle(bytes, { lang: entry.lang }).paragraphs.filter((p) =>
          isSubstantivePrimaryParagraph(p, entry.lang !== "en"),
        ).length === 0
          ? `no substantive ${entry.lang}.wikisource paragraphs found`
          : undefined,
    });
    totals.pinned += res.pinned;
    totals.skipped += res.skipped;
    totals.failed.push(...res.failed);
  }
  return totals;
}
