import type { Vault } from "../vault/index.ts";
import {
  collectTagElements,
  decodeHtmlEntities,
  stripBalancedTag,
  stripHtmlTags,
  trimCleanSentences,
} from "./html-clean.ts";
import { fetchWikimediaJson, sleep } from "./wikimedia-fetch.ts";

const WS_REQUEST_GAP_MS = 1200;
const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

const WS_NOEXPORT_DIV_RE =
  /\bclass="[^"]*\b(?:ws-noexport|wst-header|wst-footer|headertemplate|gen_header_backlink|licenseContainer|sister-projects|noprint|ws-summary|toc|mw-editsection)\b/i;
const WS_NOISE_SPAN_RE = /\bclass="[^"]*\b(?:mw-editsection|pagenum|ws-pagenum)\b/i;
const WS_BOILERPLATE_TEXT_RE =
  /^(?:←|→|versions of\b|for works with similar titles|this work is in the public domain|this edition was translated)/i;
const WS_PREFACE_NOISE_RE =
  /(?:was not at .* is certain|\b(?:this (?:translation|edition|volume|work) (?:was|is)|translated (?:by|from)|edited by|facsimile|Ep\.\s*(?:Ind|Carn))\b)|^(?:\(|In (?:his|her|their)\b|(?:The )?(?:author|translator|editor|introduction|preface)\b|(?:Son|Daughter) of a\b|English-language translations of\b)/i;

export interface ParsedWikisourceText {
  title: string;
  revision: number;
  url: string;
  paragraphs: string[];
  excerpt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanWikisourceHtml(html: string): string {
  let out = stripBalancedTag(html, "style");
  out = stripBalancedTag(out, "script");
  out = stripBalancedTag(out, "table");
  out = stripBalancedTag(out, "figure");
  out = stripBalancedTag(out, "sup");
  out = stripBalancedTag(out, "div", (attrs) => WS_NOEXPORT_DIV_RE.test(attrs));
  out = stripBalancedTag(out, "span", (attrs) => WS_NOISE_SPAN_RE.test(attrs));
  return out;
}

function clipExcerpt(text: string, maxChars = 520): string {
  return trimCleanSentences(text, maxChars);
}

function isSubstantivePrimaryParagraph(p: string): boolean {
  return !/\.{5,}/.test(p) && !WS_PREFACE_NOISE_RE.test(p);
}

function selectBestExcerpt(paragraphs: readonly string[], title: string, keyword?: string): string {
  const valid = paragraphs.filter(isSubstantivePrimaryParagraph);
  const pool = valid.length > 0 ? valid : paragraphs.filter((p) => !/\.{5,}/.test(p));
  const fallbackPool = pool.length > 0 ? pool : paragraphs;
  if (keyword) {
    const lower = keyword.toLowerCase();
    const match = fallbackPool.find((p) => p.toLowerCase().includes(lower));
    if (match) return clipExcerpt(match);
  }
  const substantial = fallbackPool.find((p) => p.length >= 160) ?? fallbackPool[0];
  return substantial ? clipExcerpt(substantial) : title;
}

/** Parse a SHA-256-pinned Wikisource bundle into clean paragraphs and a citation-ready excerpt. */
export function parseWikisourceBundle(bytes: Uint8Array, keyword?: string): ParsedWikisourceText {
  const raw: unknown = JSON.parse(DECODER.decode(bytes));
  if (
    !isRecord(raw) ||
    typeof raw.title !== "string" ||
    raw.title === "" ||
    typeof raw.html !== "string"
  ) {
    throw new Error("Invalid Wikisource bundle: missing title or html");
  }
  const revision = typeof raw.revid === "number" && raw.revid > 0 ? raw.revid : 1;
  const url =
    typeof raw.url === "string" && raw.url.startsWith("http")
      ? raw.url
      : `https://en.wikisource.org/w/index.php?title=${encodeURIComponent(raw.title.replace(/ /g, "_"))}&oldid=${revision}`;

  const cleaned = cleanWikisourceHtml(raw.html);
  const paragraphs: string[] = [];
  for (const el of collectTagElements(cleaned, "p")) {
    const plain = decodeHtmlEntities(stripHtmlTags(el.body))
      .replace(/\[\d+\]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (plain.length < 50 || WS_BOILERPLATE_TEXT_RE.test(plain)) continue;
    paragraphs.push(plain);
    if (paragraphs.length >= 160) break;
  }

  return {
    title: raw.title.replace(/_/g, " "),
    revision,
    url,
    paragraphs,
    excerpt: selectBestExcerpt(paragraphs, raw.title, keyword),
  };
}

interface ParseApiResponse {
  error?: { code?: string; info?: string };
  parse?: { title?: string; revid?: number; text?: { "*"?: string } };
}

async function harvestOneWikisourceTitle(
  vault: Vault,
  title: string,
  today: string,
): Promise<"pinned" | "skipped" | string> {
  const existing = await vault.get("wikisource", title);
  if (existing.status === "hit") return "skipped";

  await sleep(WS_REQUEST_GAP_MS);
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const apiUrl = `https://en.wikisource.org/w/api.php?action=parse&page=${enc}&prop=text|revid|displaytitle&redirects=1&format=json`;
  try {
    const data = (await fetchWikimediaJson(apiUrl)) as ParseApiResponse;
    const html = data.parse?.text?.["*"];
    const resolvedTitle = data.parse?.title ?? title;
    const revid = data.parse?.revid ?? 1;
    if (data.error || typeof html !== "string" || html.trim() === "") {
      return `${title}: ${data.error?.info ?? "empty parse output"}`;
    }
    const pageUrl = `https://en.wikisource.org/w/index.php?title=${encodeURIComponent(resolvedTitle.replace(/ /g, "_"))}&oldid=${revid}`;
    const bytes = ENCODER.encode(
      JSON.stringify({ title: resolvedTitle, revid, url: pageUrl, html }),
    );
    if (parseWikisourceBundle(bytes).paragraphs.length === 0) {
      return `${title}: no prose paragraphs found`;
    }
    await vault.put(
      {
        source: "wikisource",
        key: title,
        revision: String(revid),
        retrieved: today,
        licence: "CC-BY-SA-4.0",
      },
      bytes,
    );
    return "pinned";
  } catch (error) {
    return `${title}: ${error instanceof Error ? error.message : String(error)}`;
  }
}

/**
 * Fetch and SHA-256-pin English Wikisource texts into `data/vault` by exact page title.
 */
export async function harvestWikisourceIntoVault(
  vault: Vault,
  titles: readonly string[],
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const summary: { pinned: number; skipped: number; failed: string[] } = {
    pinned: 0,
    skipped: 0,
    failed: [],
  };

  for (const title of titles) {
    const status = await harvestOneWikisourceTitle(vault, title, dateStamp);
    if (status === "pinned") {
      summary.pinned += 1;
    } else if (status === "skipped") {
      summary.skipped += 1;
    } else {
      summary.failed.push(status);
    }
  }

  return summary;
}
