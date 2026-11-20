import { z } from "zod";

interface WikipediaLinkSpan {
  text: string;
  targetTitle: string;
  start: number;
  end: number;
}

interface WikipediaParagraph {
  text: string;
  links: WikipediaLinkSpan[];
}

interface ParsedWikipediaArticle {
  lang: string;
  title: string;
  revision: number;
  url: string;
  shortDescription?: string;
  leadSummary: string;
  leadParagraphs: WikipediaParagraph[];
}

const DECODER = new TextDecoder();
const BundleSchema = z.looseObject({
  title: z.string().min(1),
  latest: z.object({ id: z.number().int().positive() }),
  html: z.string().min(1),
});

const SKIP_NS_PREFIXES = ["File:", "Special:", "Category:", "Help:", "Wikipedia:", "Template:"];
const ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&quot;": '"',
  "&#039;": "'",
  "&#39;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&nbsp;": " ",
};

function decodeEntities(text: string): string {
  return text
    .replace(/&(amp|quot|#0?39|lt|gt|nbsp);/g, (m) => ENTITY_MAP[m] ?? m)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function stripBalancedTag(html: string, tagName: string): string {
  const openRe = new RegExp(`<${tagName}\\b[^>]*>`, "gi");
  const closeRe = new RegExp(`</${tagName}>`, "gi");
  let out = "";
  let cursor = 0;

  while (cursor < html.length) {
    openRe.lastIndex = cursor;
    const open = openRe.exec(html);
    if (!open) {
      out += html.slice(cursor);
      break;
    }
    out += html.slice(cursor, open.index);
    let depth = 1;
    let scan = open.index + open[0].length;
    while (depth > 0 && scan < html.length) {
      openRe.lastIndex = scan;
      closeRe.lastIndex = scan;
      const nextOpen = openRe.exec(html);
      const nextClose = closeRe.exec(html);
      if (!nextClose) {
        scan = html.length;
        break;
      }
      if (nextOpen && nextOpen.index < nextClose.index) {
        depth += 1;
        scan = nextOpen.index + nextOpen[0].length;
      } else {
        depth -= 1;
        scan = nextClose.index + nextClose[0].length;
      }
    }
    cursor = scan;
  }
  return out;
}

function cleanLeadSection(html: string): string {
  const sec0Match = /<section[^>]*data-mw-section-id="0"[^>]*>([\s\S]*?)<\/section>/i.exec(html);
  const raw = sec0Match?.[1] ?? html;
  let cleaned = stripBalancedTag(raw, "style");
  cleaned = stripBalancedTag(cleaned, "script");
  cleaned = stripBalancedTag(cleaned, "table");
  cleaned = cleaned.replace(
    /<sup\b[^>]*class="[^"]*\b(?:mw-ref|reference)\b[^"]*"[^>]*>[\s\S]*?<\/sup>/gi,
    "",
  );
  return cleaned;
}

function extractShortDescription(html: string): string | undefined {
  const match = /<div\b[^>]*class="[^"]*\bshortdescription\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(
    html,
  );
  if (!match?.[1]) return undefined;
  const plain = decodeEntities(match[1].replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
  return plain.length >= 4 && plain !== "none" ? plain : undefined;
}

function decodeWikiTitle(href: string): string | undefined {
  const cleanHref = href.split("#")[0] ?? "";
  if (!cleanHref.startsWith("./") || cleanHref.includes("redlink=1")) return undefined;
  let decoded: string;
  try {
    decoded = decodeURIComponent(cleanHref.slice(2)).replace(/_/g, " ");
  } catch {
    return undefined;
  }
  if (decoded === "" || SKIP_NS_PREFIXES.some((p) => decoded.startsWith(p))) return undefined;
  return decoded;
}

function appendNormalized(
  target: string,
  addition: string,
): { text: string; start: number; end: number } {
  let out = target;
  let start = out.length;
  for (const part of addition.split(/\s+/)) {
    if (part === "") continue;
    if (out.length > 0 && !out.endsWith(" ")) out += " ";
    if (start === out.length - 1 && target.length > 0) start = out.length - 1;
    out += part;
  }
  return { text: out, start, end: out.length };
}

function appendTextChunk(cur: string, rawHtmlChunk: string): string {
  const plain = decodeEntities(rawHtmlChunk.replace(/<[^>]+>/g, ""));
  if (plain.trim() === "") return cur;
  let next = cur;
  if (next.length > 0 && /^\s/.test(plain) && !next.endsWith(" ")) next += " ";
  next = appendNormalized(next, plain).text;
  return /\s$/.test(plain) ? `${next} ` : next;
}

function appendAnchorChunk(
  cur: string,
  attrs: string,
  anchorBody: string,
  links: WikipediaLinkSpan[],
): string {
  const plain = decodeEntities(anchorBody.replace(/<[^>]+>/g, ""));
  if (plain.trim() === "") return cur;
  let next = cur;
  if (next.length > 0 && !next.endsWith(" ") && /^\s/.test(plain)) next += " ";
  const beforeLen = next.length;
  next = appendNormalized(next, plain).text;
  const start = next[beforeLen] === " " ? beforeLen + 1 : beforeLen;
  const href = /\bhref="([^"]+)"/i.exec(attrs)?.[1];
  const isWiki = /\brel="[^"]*\bmw:WikiLink\b/i.test(attrs);
  const isNew = /\bclass="[^"]*\bnew\b/i.test(attrs);
  const title = isWiki && !isNew && href ? decodeWikiTitle(href) : undefined;
  if (title && next.length > start) {
    links.push({ text: next.slice(start), targetTitle: title, start, end: next.length });
  }
  return /\s$/.test(plain) ? `${next} ` : next;
}

function parseParagraphHtml(innerHtml: string): WikipediaParagraph | undefined {
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let text = "";
  const links: WikipediaLinkSpan[] = [];
  let cursor = 0;

  while (cursor < innerHtml.length) {
    anchorRe.lastIndex = cursor;
    const match = anchorRe.exec(innerHtml);
    text = appendTextChunk(
      text,
      match ? innerHtml.slice(cursor, match.index) : innerHtml.slice(cursor),
    );
    if (!match) break;
    text = appendAnchorChunk(text, match[1] ?? "", match[2] ?? "", links);
    cursor = match.index + match[0].length;
  }

  const final = text
    .replace(/\(\s*[;,]?\s*\)/g, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return final.length >= 45 ? { text: final, links } : undefined;
}

function summarizeLead(paragraphs: readonly WikipediaParagraph[], fallbackTitle: string): string {
  const first = paragraphs[0]?.text ?? fallbackTitle;
  if (first.length <= 280) return first;
  const slice = first.slice(0, 281);
  const stop = slice.lastIndexOf(". ");
  if (stop >= 100) return slice.slice(0, stop + 1);
  const space = slice.lastIndexOf(" ");
  return `${(space > 80 ? slice.slice(0, space) : slice.slice(0, 275)).trim()}…`;
}

export function parseWikipediaBundle(bytes: Uint8Array, lang: string): ParsedWikipediaArticle {
  const bundle = BundleSchema.parse(JSON.parse(DECODER.decode(bytes)));
  const title = bundle.title.replace(/_/g, " ");
  const shortDescription = extractShortDescription(bundle.html);
  const leadHtml = cleanLeadSection(bundle.html);

  const paragraphs: WikipediaParagraph[] = [];
  const pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
  for (const m of leadHtml.matchAll(pRe)) {
    const attrs = m[1] ?? "";
    if (/mw-empty-elt/i.test(attrs) || /display\s*:\s*none/i.test(attrs)) continue;
    const parsed = parseParagraphHtml(m[2] ?? "");
    if (parsed) paragraphs.push(parsed);
    if (paragraphs.length >= 3) break;
  }

  return {
    lang,
    title,
    revision: bundle.latest.id,
    url: `https://${lang}.wikipedia.org/w/index.php?title=${encodeURIComponent(bundle.title.replace(/ /g, "_"))}&oldid=${bundle.latest.id}`,
    ...(shortDescription !== undefined ? { shortDescription } : {}),
    leadSummary: summarizeLead(paragraphs, title),
    leadParagraphs: paragraphs,
  };
}
