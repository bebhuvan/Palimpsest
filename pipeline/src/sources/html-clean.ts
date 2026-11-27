const NAMED_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&quot;": '"',
  "&apos;": "'",
  "&#039;": "'",
  "&#39;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
};

const ENTITY_RE = /&(amp|quot|apos|#0?39|lt|gt|nbsp|ndash|mdash);|&#(\d+);|&#x([0-9a-f]+);/gi;

/** Decode common HTML named and numeric character entities in one pass. */
export function decodeHtmlEntities(text: string): string {
  return text.replace(ENTITY_RE, (full, named?: string, dec?: string, hex?: string) => {
    if (named) return NAMED_ENTITIES[`&${named.toLowerCase()};`] ?? full;
    const code = dec ? Number.parseInt(dec, 10) : hex ? Number.parseInt(hex, 16) : -1;
    if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return full;
    return String.fromCodePoint(code);
  });
}

function isTagStartChar(ch: string | undefined): boolean {
  return ch !== undefined && /[a-zA-Z!/?]/.test(ch);
}

/**
 * Find the closing `>` of an HTML tag starting at `openIndex`, respecting single/double quoted
 * attributes so `>` inside Parsoid `data-mw='...'` JSON payloads never terminates early.
 */
function findHtmlTagEnd(html: string, openIndex: number): number {
  let quote: '"' | "'" | null = null;
  for (let i = openIndex + 1; i < html.length; i += 1) {
    const ch = html[i];
    if (quote !== null) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i;
    }
  }
  return -1;
}

/** Strip HTML tags from markup while respecting quoted attributes containing `>`. */
export function stripHtmlTags(html: string): string {
  let out = "";
  let cursor = 0;
  while (cursor < html.length) {
    const lt = html.indexOf("<", cursor);
    if (lt === -1) {
      out += html.slice(cursor);
      break;
    }
    out += html.slice(cursor, lt);
    if (!isTagStartChar(html[lt + 1])) {
      out += "<";
      cursor = lt + 1;
      continue;
    }
    const gt = findHtmlTagEnd(html, lt);
    if (gt === -1) {
      out += html.slice(lt);
      break;
    }
    cursor = gt + 1;
  }
  return out;
}

function isTagBoundary(ch: string | undefined, allowSlash: boolean): boolean {
  if (ch === ">" || (ch !== undefined && /\s/.test(ch))) return true;
  return allowSlash && ch === "/";
}

function matchesTagName(
  html: string,
  namePos: number,
  tagLower: string,
  allowSlash: boolean,
): boolean {
  if (html.slice(namePos, namePos + tagLower.length).toLowerCase() !== tagLower) return false;
  return isTagBoundary(html[namePos + tagLower.length], allowSlash);
}

function nextTagSpan(html: string, from: number): { lt: number; gt: number } | undefined {
  let cursor = from;
  while (cursor < html.length) {
    const lt = html.indexOf("<", cursor);
    if (lt === -1) return undefined;
    if (!isTagStartChar(html[lt + 1])) {
      cursor = lt + 1;
      continue;
    }
    const gt = findHtmlTagEnd(html, lt);
    if (gt === -1) return undefined;
    return { lt, gt };
  }
  return undefined;
}

export function findNextOpenTag(
  html: string,
  tagLower: string,
  from: number,
): { openStart: number; openEnd: number; attrs: string; selfClosing: boolean } | undefined {
  let cursor = from;
  while (cursor < html.length) {
    const span = nextTagSpan(html, cursor);
    if (!span) return undefined;
    const { lt, gt } = span;
    if (matchesTagName(html, lt + 1, tagLower, true)) {
      const attrsStart = lt + 1 + tagLower.length;
      const selfClosing = html[gt - 1] === "/";
      const attrsEnd = selfClosing ? gt - 1 : gt;
      return {
        openStart: lt,
        openEnd: gt,
        attrs: html.slice(attrsStart, attrsEnd),
        selfClosing,
      };
    }
    cursor = gt + 1;
  }
  return undefined;
}

function tagDepthDelta(html: string, lt: number, gt: number, tagLower: string): -1 | 0 | 1 {
  if (html[lt + 1] === "/" && matchesTagName(html, lt + 2, tagLower, false)) return -1;
  if (matchesTagName(html, lt + 1, tagLower, true) && html[gt - 1] !== "/") return 1;
  return 0;
}

function findMatchingCloseTag(
  html: string,
  tagLower: string,
  afterOpen: number,
): { bodyEnd: number; closeEnd: number } | undefined {
  let depth = 1;
  let cursor = afterOpen;
  while (cursor < html.length) {
    const span = nextTagSpan(html, cursor);
    if (!span) return undefined;
    const { lt, gt } = span;
    depth += tagDepthDelta(html, lt, gt, tagLower);
    if (depth === 0) return { bodyEnd: lt, closeEnd: gt + 1 };
    cursor = gt + 1;
  }
  return undefined;
}

/** Remove balanced `<tagName ...>...</tagName>` blocks (optionally filtered by attributes). */
export function stripBalancedTag(
  html: string,
  tagName: string,
  attrPredicate?: (attrs: string) => boolean,
): string {
  const tagLower = tagName.toLowerCase();
  let out = "";
  let cursor = 0;
  while (cursor < html.length) {
    const open = findNextOpenTag(html, tagLower, cursor);
    if (!open) {
      out += html.slice(cursor);
      break;
    }
    if (attrPredicate && !attrPredicate(open.attrs)) {
      out += html.slice(cursor, open.openEnd + 1);
      cursor = open.openEnd + 1;
      continue;
    }
    out += html.slice(cursor, open.openStart);
    if (open.selfClosing) {
      cursor = open.openEnd + 1;
      continue;
    }
    const close = findMatchingCloseTag(html, tagLower, open.openEnd + 1);
    cursor = close ? close.closeEnd : html.length;
  }
  return out;
}

/** Strip common non-prose Wikimedia wrapper tags (`style`, `script`, `table`, `figure`, `sup`, filtered `div`/`span`). */
export function stripWikimediaBoilerplate(
  html: string,
  noiseDivRe: RegExp,
  noiseSpanRe: RegExp,
): string {
  let out = stripBalancedTag(html, "style");
  out = stripBalancedTag(out, "script");
  out = stripBalancedTag(out, "table");
  out = stripBalancedTag(out, "figure");
  out = stripBalancedTag(out, "sup");
  out = stripBalancedTag(out, "div", (attrs) => noiseDivRe.test(attrs));
  return stripBalancedTag(out, "span", (attrs) => noiseSpanRe.test(attrs));
}

const ABBREV_TOKEN_RE =
  /^(?:c|ca|cf|e\.g|i\.e|etc|vs|al|ed|rev|vol|no|nos|pp|fig|ch|sec|pt|st|dr|mr|mrs|ms|prof|jr|sr|mt|ft|gen|col|lt|capt|maj|sgt|b\.c|b\.c\.e|a\.d|c\.e|fl|lit|est|approx|jan|feb|mar|apr|aug|sept|sep|oct|nov|dec|skt|trans|tr|ibid|op|cit|viz|sc|i\.a)$/i;

function isAbbreviationEnd(text: string, dotIndex: number): boolean {
  let start = dotIndex - 1;
  while (start >= 0 && !/[\s(["'“]/.test(text[start] ?? "")) start -= 1;
  const token = text.slice(start + 1, dotIndex);
  if (token === "") return true;
  if (ABBREV_TOKEN_RE.test(token)) return true;
  if (/^(?:[A-Z]\.){2,}$/.test(`${token}.`)) return true;
  if (/^[a-z]$/.test(token)) return true;
  // Single uppercase initial (e.g. "J. M. Rigg") except Roman numerals / pronoun "I." ending a sentence before uppercase
  if (/^[A-Z]$/.test(token)) {
    const after = text.slice(dotIndex + 1).trimStart();
    if (!/^[IVX]$/.test(token) || /^[A-Z]\.|^[a-z0-9]/.test(after)) return true;
  }
  return false;
}

/**
 * Trim prose to at most `maxChars` on a clean sentence boundary without splitting on abbreviations
 * (`c.`, `ca.`, `St.`, `Dr.`, `Mr.`, `Vol.`, `No.`, `B.C.`, `A.D.`, single initials).
 */
export function trimCleanSentences(raw: string, maxChars: number): string {
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length <= maxChars) return text;

  const minSentenceEnd = Math.min(40, Math.floor(maxChars * 0.35));
  const termRe = /([.!?])(?:["”’')]*)(?=\s|$)/g;
  let bestEnd: number | undefined;
  for (const match of text.matchAll(termRe)) {
    const idx = match.index;
    if (idx > maxChars) break;
    if (match[1] === "." && isAbbreviationEnd(text, idx)) continue;
    const endPos = idx + match[0].length;
    if (endPos <= maxChars && endPos >= minSentenceEnd) bestEnd = endPos;
  }
  if (bestEnd !== undefined) return text.slice(0, bestEnd).trim();

  const slice = text.slice(0, Math.max(1, maxChars - 1));
  const space = slice.lastIndexOf(" ");
  const cut = space > Math.floor(maxChars * 0.4) ? slice.slice(0, space) : slice;
  const cleaned = cut.replace(/[,;:\-–—\s]+$/, "").trim();
  return `${cleaned}…`;
}

export interface HtmlElementMatch {
  start: number;
  end: number;
  attrs: string;
  body: string;
}

function resolveOpenTagElement(
  html: string,
  tagLower: string,
  open: NonNullable<ReturnType<typeof findNextOpenTag>>,
): HtmlElementMatch | undefined {
  if (open.selfClosing) {
    return { start: open.openStart, end: open.openEnd + 1, attrs: open.attrs, body: "" };
  }
  const close = findMatchingCloseTag(html, tagLower, open.openEnd + 1);
  if (!close) return undefined;
  return {
    start: open.openStart,
    end: close.closeEnd,
    attrs: open.attrs,
    body: html.slice(open.openEnd + 1, close.bodyEnd),
  };
}

function nextTagElement(
  html: string,
  tagLower: string,
  from: number,
): HtmlElementMatch | undefined {
  const open = findNextOpenTag(html, tagLower, from);
  return open ? resolveOpenTagElement(html, tagLower, open) : undefined;
}

/** Find the first balanced `<tagName>` element whose attributes satisfy `attrPredicate`, descending into non-matching elements. */
export function findFirstMatchingElement(
  html: string,
  tagName: string,
  attrPredicate: (attrs: string) => boolean,
): HtmlElementMatch | undefined {
  const tagLower = tagName.toLowerCase();
  let cursor = 0;
  while (cursor < html.length) {
    const open = findNextOpenTag(html, tagLower, cursor);
    if (!open) return undefined;
    if (!attrPredicate(open.attrs)) {
      cursor = open.openEnd + 1;
      continue;
    }
    return resolveOpenTagElement(html, tagLower, open);
  }
  return undefined;
}

/** Extract non-overlapping balanced `<tagName>` elements while respecting quoted `>` attributes. */
export function collectTagElements(html: string, tagName: string): HtmlElementMatch[] {
  const tagLower = tagName.toLowerCase();
  const out: HtmlElementMatch[] = [];
  let cursor = 0;
  while (cursor < html.length) {
    const el = nextTagElement(html, tagLower, cursor);
    if (!el) break;
    out.push(el);
    cursor = el.end;
  }
  return out;
}

/** Generate a unique URL-safe slug (`[a-z0-9-]+`) from `name` and register it in `used`. */
export function slugifyUnique(name: string, used: Set<string>, fallback = "entry"): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  const base = cleaned || fallback;
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  for (let n = 2; n < 10000; n += 1) {
    const candidate = `${base}-${n}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  const extra = `${base}-${used.size + 1}`;
  used.add(extra);
  return extra;
}
