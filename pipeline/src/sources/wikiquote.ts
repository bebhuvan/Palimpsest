import type { Vault } from "../vault/index.ts";
import {
  collectTagElements,
  decodeHtmlEntities,
  stripBalancedTag,
  stripHtmlTags,
  stripWikimediaBoilerplate,
} from "./html-clean.ts";
import { harvestWikimediaParsePages } from "./wikimedia-fetch.ts";

const WQ_REQUEST_GAP_MS = 1500;
const DECODER = new TextDecoder();

const WQ_NOISE_DIV_RE =
  /\bclass="[^"]*\b(?:toc|navbox|sisterproject|metadata|mw-editsection|noprint|catlinks|hatnote|ambox|mbox|sidebar|mw-collapsible)\b/i;
const WQ_KEEP_SECTION_RE =
  /^(?:quotes|attributed|sourced|speeches|writings|letters|works|sayings)\b/i;
const WQ_SKIP_SECTION_RE =
  /^(?:quotes about|misattributed|disputed|about|external links|see also|cast|references|notes|bibliography|further reading)\b/i;
const WQ_REJECT_TEXT_RE =
  /^(?:from\b|see\b|cf\.|quoted in\b|as quoted\b|in\s+(?:his|her|their)\b|attributed\b|variants?:|source:|translated\s+(?:by|from)\b|edited\s+by\b|chapter\s+\d+|book\s+[ivx\d]+)/i;
const CLEAN_END_RE = /[.!?…"”'\]]$/;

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

function collectKeptSectionSlices(cleaned: string): string[] {
  const headings = collectTagElements(cleaned, "h2");
  if (headings.length === 0) return [cleaned];

  const slices: string[] = [];
  for (let i = 0; i < headings.length; i += 1) {
    const h = headings[i];
    if (!h) continue;
    const label = decodeHtmlEntities(stripHtmlTags(h.body)).replace(/\s+/g, " ").trim();
    if (WQ_SKIP_SECTION_RE.test(label) || !WQ_KEEP_SECTION_RE.test(label)) continue;
    const nextStart = headings[i + 1]?.start ?? cleaned.length;
    slices.push(cleaned.slice(h.end, nextStart));
  }
  return slices;
}

function normalizeQuoteCandidate(liBody: string): string | undefined {
  let stripped = stripBalancedTag(liBody, "ul");
  stripped = stripBalancedTag(stripped, "ol");
  stripped = stripBalancedTag(stripped, "dl");
  const plain = decodeHtmlEntities(stripHtmlTags(stripped))
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length < 35 || plain.length > 380) return undefined;
  if (!CLEAN_END_RE.test(plain) || WQ_REJECT_TEXT_RE.test(plain)) return undefined;
  if (/wikiquote|https?:\/\//i.test(plain)) return undefined;
  return plain;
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
  for (const slice of collectKeptSectionSlices(cleanWikiquoteHtml(html))) {
    for (const li of collectTagElements(slice, "li")) {
      const quote = normalizeQuoteCandidate(li.body);
      if (quote) quotes.push(quote);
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
