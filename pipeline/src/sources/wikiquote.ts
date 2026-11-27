import type { Vault } from "../vault/index.ts";
import {
  collectTagElements,
  decodeHtmlEntities,
  stripBalancedTag,
  stripHtmlTags,
  stripWikimediaBoilerplate,
  trimCleanSentences,
} from "./html-clean.ts";
import { harvestWikimediaParsePages } from "./wikimedia-fetch.ts";

const WQ_REQUEST_GAP_MS = 1500;
const DECODER = new TextDecoder();

const WQ_NOISE_DIV_RE =
  /\bclass="[^"]*\b(?:toc|navbox|sisterproject|metadata|mw-editsection|noprint|catlinks|hatnote|ambox|mbox|sidebar|mw-collapsible)\b/i;
const WQ_ALPHABET_HEADING_RE = /^(?:[A-Z]|[A-Z]\s*[-–—]\s*[A-Z])$/;
const WQ_KEEP_SECTION_RE =
  /^(?:quotes|quotations|attributed|sourced|speeches|writings|letters|works|sayings)\b/i;
const WQ_SKIP_SECTION_RE =
  /^(?:quotes\s+(?:about|on)|misattributed(?:\s+(?:to|about))?|disputed|unsourced|dubious|about|external links|see also|cast|characters|references|notes|bibliography|further reading|sources|biography|introduction|overview|context|background|timeline|legacy|tributes|criticism|commentary|dialogue|taglines|lyrics|editions|translations|publications|contents|filmography|discography|plot|synopsis|reception|adaptations|awards|in\s+fiction|in\s+popular(?:\s+culture)?|(?:the\s+)?dictionary\s+of\b)\b/i;
const WQ_REJECT_TEXT_RE =
  /^(?:from\b|see\b|cf\.|quoted in\b|as quoted\b|in\s+(?:his|her|their)\b|attributed\b|variants?:|source:|translated\s+(?:by|from)\b|edited\s+by\b|chapter\s+\d+|book\s+[ivx\d]+)/i;
const WQ_THIRD_PERSON_OPEN_RE = /^(?:Mr\.|Mrs\.|Ms\.|Dr\.|Sir\s|[A-Z][a-z]+\s+[–-]\s+)/;
const WQ_BIO_OR_META_RE =
  /\b(?:was born|after many years study|was a native of|the author concludes|in this paper|random chance coincidence|propose a hypothesis)\b/i;
const WQ_INLINE_TITLE_RE = /\b(?:Mr|Mrs|Ms|Dr)\.\s+[A-Z]/;
const WQ_LEADING_TRANS_TAG_RE = /^[{([]\s*(?:translation|trans\.?|literally)\s*[)\]}]:?\s*/i;
const WQ_NESTED_TRANS_PREFIX_RE = /^(?:translation|trans\.?)\s*:\s*/i;
const WQ_TRAILING_PAGE_REF_RE =
  /\s*\((?:p{1,2}\.?\s*\d+(?:[–-]\d+)?|ch\.?\s*\d+(?:[.:]\d+)?)\)\s*$/i;
const WQ_ATTRIBUTION_LINE_RE =
  /^(?:quoted in|as quoted|letter to|speech\b|on a placard|motto of|initial letters|first appeared|reported in|chapter\s+|ch\.\s*\d|book\s+|act\s+|scene\s+|from\s+|see\b|cf\.|source:|partial translations?:|variants?:|original\b)/i;
const WQ_BIBLIO_CITE_RE = /\bISBN\b|\bpp?\.\s*\d+\b|\bVol\.\s*\d+\b|\bchap\.\b|^[A-Z]\.\s+[A-Z]\./;
const WQ_INLINE_FOOTNOTE_RE =
  /[”"']\d{1,3}(?=\s|$|[A-Za-z])|[A-Za-z][.,;?!]\d{1,3}(?=\s|$|[A-Za-z])/;
const WQ_OCR_MIDWORD_I_RE = /\b(?![A-Z]?[a-z]*(?:Mc|Mac))[a-z]+I[a-z]+\b/;
const EN_FUNCTION_WORDS_RE =
  /\b(?:the|and|of|to|in|is|it|you|that|for|with|was|are|be|not|have|this|from|or|by|as|on|at|my|his|her|their|we|our|who|which|will|can|but|all|one|no|so|if|do|an|they|he|she|there|what|when|would|were|been|more|than|into|only|i|me|your|its|has|had|did|am|may|shall|must|also|here|now|against|over|under|between|through|without)\b/gi;
const CLEAN_END_RE = /[.!?]["”'\]]?$/;

export interface ParsedWikiquoteText {
  title: string;
  revision: number;
  url: string;
  quotes: string[];
  excerpt: string;
}

const WQ_NOISE_SPAN_RE = /\bclass="[^"]*\bmw-editsection\b/i;

function cleanWikiquoteHtml(html: string): string {
  return stripWikimediaBoilerplate(html, WQ_NOISE_DIV_RE, WQ_NOISE_SPAN_RE);
}

function stripSkippedSubsections(slice: string): string {
  const h3s = collectTagElements(slice, "h3");
  if (h3s.length === 0) return slice;
  let out = slice.slice(0, h3s[0]?.start ?? slice.length);
  for (let i = 0; i < h3s.length; i += 1) {
    const h = h3s[i];
    if (!h) continue;
    const label = decodeHtmlEntities(stripHtmlTags(h.body)).replace(/\s+/g, " ").trim();
    if (WQ_SKIP_SECTION_RE.test(label)) continue;
    const nextStart = h3s[i + 1]?.start ?? slice.length;
    out += slice.slice(h.end, nextStart);
  }
  return out;
}

function collectKeptSectionSlices(cleaned: string): string[] {
  const headings = collectTagElements(cleaned, "h2");
  if (headings.length === 0) return [stripSkippedSubsections(cleaned)];

  const preferred: string[] = [];
  const secondary: string[] = [];
  for (let i = 0; i < headings.length; i += 1) {
    const h = headings[i];
    if (!h) continue;
    const label = decodeHtmlEntities(stripHtmlTags(h.body)).replace(/\s+/g, " ").trim();
    if (WQ_ALPHABET_HEADING_RE.test(label) || WQ_SKIP_SECTION_RE.test(label)) continue;
    const nextStart = headings[i + 1]?.start ?? cleaned.length;
    const slice = stripSkippedSubsections(cleaned.slice(h.end, nextStart));
    if (WQ_KEEP_SECTION_RE.test(label)) preferred.push(slice);
    else secondary.push(slice);
  }
  return [...preferred, ...secondary];
}

function isLikelyEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  const asciiLetters = text.match(/[A-Za-z]/g) ?? [];
  if (asciiLetters.length < 15) return false;
  if (letters.length > 0 && asciiLetters.length / letters.length < 0.85) return false;
  const words = text.match(/[A-Za-zÀ-ÿ']+/g) ?? [];
  const hits = text.match(EN_FUNCTION_WORDS_RE) ?? [];
  return hits.length >= 2 && words.length > 0 && hits.length / words.length >= 0.16;
}

function hasBalancedDoubleQuotes(text: string): boolean {
  const straight = (text.match(/"/g) ?? []).length;
  const leftCurly = (text.match(/“/g) ?? []).length;
  const rightCurly = (text.match(/”/g) ?? []).length;
  return straight % 2 === 0 && leftCurly === rightCurly;
}

function stripNestedListTags(html: string): string {
  let out = stripBalancedTag(html, "ul");
  out = stripBalancedTag(out, "ol");
  return stripBalancedTag(out, "dl");
}

function passesCandidateGuards(candidate: string): boolean {
  if (candidate.length < 35 || candidate.length > 380 || /^[a-z]/.test(candidate)) return false;
  if (!isLikelyEnglish(candidate)) return false;
  if (/\.{2,}|…|\.\s+\.\s+\./.test(candidate) || /\*/.test(candidate)) return false;
  if (!hasBalancedDoubleQuotes(candidate) || WQ_INLINE_FOOTNOTE_RE.test(candidate)) return false;
  if (WQ_OCR_MIDWORD_I_RE.test(candidate)) return false;
  if (!CLEAN_END_RE.test(candidate) || /wikiquote|https?:\/\//i.test(candidate)) return false;
  return (
    !WQ_REJECT_TEXT_RE.test(candidate) &&
    !WQ_THIRD_PERSON_OPEN_RE.test(candidate) &&
    !WQ_BIO_OR_META_RE.test(candidate) &&
    !WQ_INLINE_TITLE_RE.test(candidate)
  );
}

function normalizeQuoteCandidate(rawBody: string, stripNestedLists = true): string | undefined {
  const stripped = (stripNestedLists ? stripNestedListTags(rawBody) : rawBody).replace(
    /<br\s*\/?>/gi,
    " ",
  );
  const plain = decodeHtmlEntities(stripHtmlTags(stripped))
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(WQ_LEADING_TRANS_TAG_RE, "")
    .replace(WQ_TRAILING_PAGE_REF_RE, "")
    .trim();
  if (plain.length < 35 || plain.length > 1200) return undefined;
  const candidate = plain.length > 380 ? trimCleanSentences(plain, 380) : plain;
  if (plain.length > 380 && candidate.endsWith("…")) return undefined;
  return passesCandidateGuards(candidate) ? candidate : undefined;
}

function isNonEnglishParentLine(liBody: string): boolean {
  const plain = decodeHtmlEntities(
    stripHtmlTags(stripNestedListTags(liBody).replace(/<br\s*\/?>/gi, " ")),
  )
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length >= 12 && !WQ_REJECT_TEXT_RE.test(plain) && !isLikelyEnglish(plain);
}

function extractInlineBreakTranslation(liBody: string): string | undefined {
  const segs = stripNestedListTags(liBody).split(/<br\s*\/?>/i);
  if (segs.length < 2) return undefined;
  for (const seg of segs.slice(1)) {
    const quote = normalizeQuoteCandidate(seg, false);
    if (quote) return quote;
  }
  return undefined;
}

function extractNestedElementTranslation(
  elBody: string,
  nonEnglishParent: boolean,
): string | undefined {
  const ownBody = stripNestedListTags(elBody).replace(/<br\s*\/?>/gi, " ");
  const text = decodeHtmlEntities(stripHtmlTags(ownBody))
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (WQ_NESTED_TRANS_PREFIX_RE.test(text)) {
    return normalizeQuoteCandidate(text.replace(WQ_NESTED_TRANS_PREFIX_RE, ""), false);
  }
  if (nonEnglishParent && !WQ_ATTRIBUTION_LINE_RE.test(text) && !WQ_BIBLIO_CITE_RE.test(text)) {
    return normalizeQuoteCandidate(elBody, true);
  }
  return undefined;
}

function extractNestedTranslationQuote(liBody: string): string | undefined {
  const nonEnglishParent = isNonEnglishParentLine(liBody);
  if (nonEnglishParent) {
    const inlineQuote = extractInlineBreakTranslation(liBody);
    if (inlineQuote) return inlineQuote;
  }
  for (const tag of ["li", "dd"] as const) {
    for (const el of collectTagElements(liBody, tag)) {
      const quote = extractNestedElementTranslation(el.body, nonEnglishParent);
      if (quote) return quote;
    }
  }
  return undefined;
}

function parseWikiquoteMeta(bytes: Uint8Array): {
  title: string;
  revision: number;
  url: string;
  html: string;
} {
  const raw = JSON.parse(DECODER.decode(bytes)) as {
    title?: unknown;
    revid?: unknown;
    url?: unknown;
    html?: unknown;
  };
  if (typeof raw.title !== "string" || raw.title === "" || typeof raw.html !== "string") {
    throw new Error("Invalid Wikiquote bundle: missing title or html");
  }
  const revision = typeof raw.revid === "number" && raw.revid > 0 ? raw.revid : 1;
  const url =
    typeof raw.url === "string" && raw.url.startsWith("http")
      ? raw.url
      : `https://en.wikiquote.org/w/index.php?title=${encodeURIComponent(raw.title.replace(/ /g, "_"))}&oldid=${revision}`;
  return { title: raw.title.replace(/_/g, " "), revision, url, html: raw.html };
}

function collectQuotesFromHtml(html: string): string[] {
  const quotes: string[] = [];
  const seen = new Set<string>();
  const pushQuote = (quote: string | undefined) => {
    if (!quote || seen.has(quote)) return;
    seen.add(quote);
    quotes.push(quote);
  };
  for (const slice of collectKeptSectionSlices(cleanWikiquoteHtml(html))) {
    for (const li of collectTagElements(slice, "li")) {
      const quote = normalizeQuoteCandidate(li.body) ?? extractNestedTranslationQuote(li.body);
      pushQuote(quote);
      if (quotes.length >= 24) return quotes;
    }
    for (const bq of collectTagElements(slice, "blockquote")) {
      pushQuote(normalizeQuoteCandidate(bq.body));
      if (quotes.length >= 24) return quotes;
    }
  }
  return quotes;
}

/** Parse a SHA-256-pinned Wikiquote bundle into verified verbatim quotes. */
export function parseWikiquoteBundle(bytes: Uint8Array): ParsedWikiquoteText {
  const meta = parseWikiquoteMeta(bytes);
  const quotes = collectQuotesFromHtml(meta.html);
  return {
    title: meta.title,
    revision: meta.revision,
    url: meta.url,
    quotes,
    excerpt: quotes[0] ?? "",
  };
}

/** Fetch and SHA-256-pin English Wikiquote pages into `data/vault` by exact page title. */
export async function harvestWikiquoteIntoVault(
  vault: Vault,
  titles: readonly string[],
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  return harvestWikimediaParsePages(vault, titles, {
    source: "wikiquote",
    host: "en.wikiquote.org",
    gapMs: WQ_REQUEST_GAP_MS,
    validate: (bytes) =>
      parseWikiquoteBundle(bytes).quotes.length === 0 ? "no valid quotes found" : undefined,
  });
}
