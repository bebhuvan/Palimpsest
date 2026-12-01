import {
  collectTagElements,
  decodeHtmlEntities,
  findFirstMatchingElement,
  findNextOpenTag,
  stripBalancedTag,
  stripHtmlTags,
  trimCleanSentences,
} from "./html-clean.ts";

export { trimCleanSentences };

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

export interface WikipediaSection {
  heading: string;
  paragraphs: string[];
  paragraphLinks?: WikipediaLinkSpan[][];
}

export interface ParsedWikipediaArticle {
  lang: string;
  title: string;
  revision: number;
  url: string;
  shortDescription?: string;
  infoboxFacts?: string[];
  leadSummary: string;
  leadParagraphs: WikipediaParagraph[];
  sections: WikipediaSection[];
}

const DECODER = new TextDecoder();
const SKIP_NS_PREFIXES = ["File:", "Special:", "Category:", "Help:", "Wikipedia:", "Template:"];
const REF_SUP_RE =
  /\bclass="[^"]*\b(?:mw-ref|reference|noprint|Inline-Template|Template-Fact|mw-ext-cite-error)\b/i;
const CITE_NEEDED_RE =
  /citation[ _]needed|cita[ _]requerida|better[ _]source|clarification[ _]needed|page[ _]needed|failed[ _]verification/i;
const NOISE_DIV_RE =
  /\bclass="[^"]*\b(?:quotebox|pullquote|sisterproject|hatnote|navbox|infobox|ambox|mbox|metadata|sidebar|thumb|gallery|shortdescription|noprint|mw-editsection)\b/i;
const NOISE_SPAN_RE =
  /\bclass="[^"]*\b(?:IPA|IPA-label|ext-phonos|haudio|noexcerpt|noprint|mw-editsection|geo)\b/i;
const RESPELL_LINK_RE = /\bhref="[^"]*(?:Help:Pronunciation_respelling_key|Help:IPA)\b/i;
const RESPELL_ITALIC_RE = /\btitle="English pronunciation respelling"/i;
const QUOTEBOX_BQ_RE = /\bclass="[^"]*\b(?:quotebox|pullquote)\b/i;
const SECTION_ID_RE = /\bdata-mw-section-id="(\d+)"/i;
const BOILERPLATE_HEADING_RE =
  /^(references|notes|notes and references|see also|external links|further reading|bibliography|sources|citations|footnotes|gallery|works cited|annotations|explanatory notes|citations and references)\b/i;
const QUOTEBOX_RESIDUE_RE = /^"[^"]+"\s*\(more on Wikiquote\)/i;
const IMAGE_CAPTION_NOISE_RE = /^(?:thumb|upright|alt=|\d+px\|)/i;

const CLEANUP_RULES: ReadonlyArray<[RegExp, string]> = [
  [/ⓘ/g, ""],
  [
    /\[\s*(?:citation needed|cita requerida|better source needed|clarification needed|who\?|when\?|by whom\?|page needed|failed verification|needs update|dead link)\s*\]/gi,
    "",
  ],
  [/\(\s*(?:listen|pronunciation:?|IPA:?|AFI:?)\s*\)/gi, ""],
  [/\(\s*\/[^/()\n]{1,120}\/\s*\)/g, ""],
  [/\[\s*[^[\]\n]*[ːˈˌəɛɪɔʊʌæɑɒʃʒθðŋɲɾʁχħʕʔ][^[\]\n]*\]\s*/g, ""],
  [/\b(?:[A-Za-zÀ-ÿ]+\s+)?pronunciation:\s*(?=[,;)\s]|$)/gi, ""],
  [/\bpronounced\s*(?=[,;)\s]|$)/gi, ""],
  [/[,;:]\s*(?:AFI|IPA):?\s*(?=[);])/g, ""],
  [/\(\s*[;,:\s]+/g, "("],
  [/（\s*[；，：\s]+/g, "（"],
  [/[;,:\s]+\s*\)/g, ")"],
  [/[；，：\s]+\s*）/g, "）"],
  [/\(\s*\)/g, ""],
  [/（\s*）/g, ""],
  [/,\s*;/g, ";"],
  [/;\s*,/g, ";"],
  [/\s+([.,;:!?])/g, "$1"],
  [/\s{2,}/g, " "],
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBundleMeta(bytes: Uint8Array): { title: string; revision: number; html: string } {
  const parsed: unknown = JSON.parse(DECODER.decode(bytes));
  if (!isRecord(parsed) || typeof parsed.title !== "string" || parsed.title === "") {
    throw new Error("Invalid Wikipedia bundle: missing title");
  }
  const latest = isRecord(parsed.latest) ? parsed.latest : undefined;
  const revision = latest && typeof latest.id === "number" ? latest.id : 1;
  if (typeof parsed.html !== "string" || parsed.html === "") {
    throw new Error(`Invalid Wikipedia bundle for "${parsed.title}": missing html`);
  }
  return { title: parsed.title, revision, html: parsed.html };
}

function cleanSectionMarkup(html: string, isLead = false): string {
  let cleaned = html.includes("<style") ? stripBalancedTag(html, "style") : html;
  if (cleaned.includes("<script")) cleaned = stripBalancedTag(cleaned, "script");
  if (cleaned.includes("<table")) cleaned = stripBalancedTag(cleaned, "table");
  if (cleaned.includes("<figure")) cleaned = stripBalancedTag(cleaned, "figure");
  if (cleaned.includes("<div")) {
    cleaned = stripBalancedTag(cleaned, "div", (attrs) => NOISE_DIV_RE.test(attrs));
  }
  if (cleaned.includes("<blockquote")) {
    cleaned = stripBalancedTag(
      cleaned,
      "blockquote",
      (attrs) => isLead || QUOTEBOX_BQ_RE.test(attrs),
    );
  }
  if (cleaned.includes("<sup")) {
    cleaned = stripBalancedTag(
      cleaned,
      "sup",
      (attrs) => REF_SUP_RE.test(attrs) || CITE_NEEDED_RE.test(attrs),
    );
  }
  if (/(?:IPA|phonos|haudio|noexcerpt|noprint|mw-editsection|\bgeo\b)/.test(cleaned)) {
    cleaned = stripBalancedTag(cleaned, "span", (attrs) => NOISE_SPAN_RE.test(attrs));
  }
  if (cleaned.includes("Help:Pronunciation_respelling_key") || cleaned.includes("Help:IPA")) {
    cleaned = stripBalancedTag(cleaned, "a", (attrs) => RESPELL_LINK_RE.test(attrs));
  }
  if (cleaned.includes("English pronunciation respelling")) {
    cleaned = stripBalancedTag(cleaned, "i", (attrs) => RESPELL_ITALIC_RE.test(attrs));
  }
  return cleaned;
}

function cleanLeadSection(html: string): string {
  const sec0 = findFirstMatchingElement(html, "section", (attrs) =>
    /\bdata-mw-section-id="0"/i.test(attrs),
  );
  return cleanSectionMarkup(sec0?.body ?? html, true);
}

function extractShortDescription(html: string): string | undefined {
  const head = html.slice(0, 24000);
  const div = findFirstMatchingElement(head, "div", (attrs) => /\bshortdescription\b/i.test(attrs));
  if (!div) return undefined;
  const plain = decodeHtmlEntities(stripHtmlTags(div.body)).replace(/\s+/g, " ").trim();
  return plain.length >= 4 && plain !== "none" ? plain : undefined;
}

const INFOBOX_MAX_FACTS = 45;
const INFOBOX_MAX_CHARS = 3200;
const INFOBOX_CSS_NOISE_RE = /\.mw-parser-output|display\s*:\s*none|^(?:File|Image):/i;
const INFOBOX_NOISE_DIV_RE =
  /\bclass="[^"]*\b(?:thumb|gallery|noprint|switcher-container|ib-country-map|mw-collapsible-content)\b/i;

function cleanInfoboxCellText(rawHtml: string): string {
  const spaced = rawHtml.replace(/<br\s*\/?>/gi, ", ").replace(/<\/(?:li|div|p)>/gi, "; ");
  return decodeHtmlEntities(stripHtmlTags(spaced))
    .replace(/\s+/g, " ")
    .replace(/(?:\s*;\s*)+/g, "; ")
    .replace(/^[;,\s]+|[;,\s]+$/g, "")
    .trim();
}

function stripInfoboxNoise(rawBody: string): string {
  let body = rawBody.includes("<style") ? stripBalancedTag(rawBody, "style") : rawBody;
  if (body.includes("<script")) body = stripBalancedTag(body, "script");
  if (body.includes("<figure")) body = stripBalancedTag(body, "figure");
  if (body.includes("<sup")) {
    body = stripBalancedTag(
      body,
      "sup",
      (attrs) => REF_SUP_RE.test(attrs) || CITE_NEEDED_RE.test(attrs),
    );
  }
  if (/(?:IPA|phonos|haudio|noexcerpt|noprint|mw-editsection|\bgeo\b)/.test(body)) {
    body = stripBalancedTag(body, "span", (attrs) => NOISE_SPAN_RE.test(attrs));
  }
  if (body.includes("<div")) {
    body = stripBalancedTag(body, "div", (attrs) => INFOBOX_NOISE_DIV_RE.test(attrs));
  }
  return body;
}

function isInfoboxNoiseValue(text: string): boolean {
  return text.length === 0 || IMAGE_CAPTION_NOISE_RE.test(text) || INFOBOX_CSS_NOISE_RE.test(text);
}

function appendInfoboxFact(
  facts: string[],
  seen: Set<string>,
  totalChars: number,
  entry: string,
): number {
  if (facts.length >= INFOBOX_MAX_FACTS || seen.has(entry)) return totalChars;
  if (totalChars + entry.length > INFOBOX_MAX_CHARS) return totalChars;
  seen.add(entry);
  facts.push(entry);
  return totalChars + entry.length;
}

interface InfoboxParseState {
  facts: string[];
  seen: Set<string>;
  totalChars: number;
  groupLabel: string;
  groupFromHeader: boolean;
}

function formatInfoboxKey(rawKey: string, state: InfoboxParseState): string | undefined {
  const isBullet = /^•\s*/.test(rawKey);
  const cleanKey = rawKey.replace(/^•\s*/, "").trim();
  if (isInfoboxNoiseValue(cleanKey)) return undefined;
  const useGroup = Boolean(state.groupLabel) && (isBullet || state.groupFromHeader);
  if (!isBullet && !state.groupFromHeader) state.groupLabel = "";
  if (!useGroup || cleanKey.toLowerCase().includes(state.groupLabel.toLowerCase())) {
    return cleanKey;
  }
  return `${state.groupLabel} (${cleanKey})`;
}

const INFOBOX_SKIP_TABLE_RE = /\b(?:navbox|vertical-navbox|nowraplinks)\b/i;
const SUCCESSION_TEXT_RE = /\b(?:preceded\s+by|succeeded\s+by)\b/i;
const SUCCESSION_ARROW_RE = /(?:^|\s)[←◄]\s*\S|\S\s*[→►](?:\s|$)/;

function isSuccessionOrNavTable(attrs: string, body: string): boolean {
  if (INFOBOX_SKIP_TABLE_RE.test(attrs)) return true;
  const plain = decodeHtmlEntities(stripHtmlTags(body)).replace(/\s+/g, " ").trim();
  return SUCCESSION_TEXT_RE.test(plain) || SUCCESSION_ARROW_RE.test(plain);
}

function unwrapInfoboxSubtables(
  tdAttrs: string,
  tdBody: string,
  state: InfoboxParseState,
  depth: number,
): void {
  if (depth >= 4) return;
  for (const nested of collectTagElements(tdBody, "table")) {
    if (state.facts.length >= INFOBOX_MAX_FACTS || state.totalChars >= INFOBOX_MAX_CHARS) break;
    if (isSuccessionOrNavTable(nested.attrs, nested.body)) continue;
    const isDataSubtable =
      /\bcolspan\s*=\s*["']?[2-9]\b/i.test(tdAttrs) ||
      /\binfobox(?:-subbox)?\b/i.test(nested.attrs) ||
      /\binfobox-full-data\b/i.test(tdAttrs) ||
      /<th[\s>]/i.test(nested.body);
    if (!isDataSubtable) continue;
    const prevGroup = state.groupLabel;
    const prevFromHeader = state.groupFromHeader;
    state.groupLabel = "";
    state.groupFromHeader = false;
    processInfoboxTableRows(nested.body, state, depth + 1);
    state.groupLabel = prevGroup;
    state.groupFromHeader = prevFromHeader;
  }
}

function processSingleTdInfoboxRow(
  tdAttrs: string,
  tdBody: string,
  state: InfoboxParseState,
  depth: number,
): void {
  if (tdBody.includes("<table")) {
    unwrapInfoboxSubtables(tdAttrs, tdBody, state, depth);
    return;
  }
  if (!/\binfobox-subheader\b/i.test(tdAttrs)) return;
  const val = cleanInfoboxCellText(tdBody);
  if (isInfoboxNoiseValue(val) || val.length < 2 || val.length > 120) return;
  state.totalChars = appendInfoboxFact(
    state.facts,
    state.seen,
    state.totalChars,
    `Span/Subtitle: ${val}`,
  );
}

function updateInfoboxGroupHeader(thAttrs: string, rawKey: string, state: InfoboxParseState): void {
  if (/\binfobox-above\b|\binfobox-title\b/i.test(thAttrs)) return;
  if (rawKey.length < 2 || rawKey.length > 64) return;
  state.groupLabel = rawKey.replace(/^•\s*/, "").trim();
  state.groupFromHeader = /\binfobox-header\b/i.test(thAttrs);
}

function processInfoboxRow(rowBody: string, state: InfoboxParseState, depth: number): void {
  const tds = collectTagElements(rowBody, "td");
  const ths = collectTagElements(rowBody, "th").filter(
    (th) => !tds.some((td) => th.start >= td.start && th.end <= td.end),
  );
  const firstTd = tds[0];
  if (ths.length === 0 && tds.length === 1 && firstTd) {
    processSingleTdInfoboxRow(firstTd.attrs, firstTd.body, state, depth);
    return;
  }
  const firstTh = ths[0];
  if (!firstTh || ths.length > 1) return;
  const rawKey = cleanInfoboxCellText(firstTh.body);
  const val = firstTd ? cleanInfoboxCellText(firstTd.body) : "";
  if (!firstTd || val === "") {
    updateInfoboxGroupHeader(firstTh.attrs, rawKey, state);
    return;
  }
  if (isInfoboxNoiseValue(val)) return;
  const key = formatInfoboxKey(rawKey, state);
  if (!key) return;
  state.totalChars = appendInfoboxFact(state.facts, state.seen, state.totalChars, `${key}: ${val}`);
}

function processInfoboxTableRows(tableBody: string, state: InfoboxParseState, depth = 0): void {
  for (const row of collectTagElements(tableBody, "tr")) {
    if (state.facts.length >= INFOBOX_MAX_FACTS || state.totalChars >= INFOBOX_MAX_CHARS) break;
    processInfoboxRow(row.body, state, depth);
  }
}

function extractInfoboxFacts(html: string): string[] {
  const sec0 = findFirstMatchingElement(html, "section", (attrs) =>
    /\bdata-mw-section-id="0"/i.test(attrs),
  );
  const isInfoboxTable = (attrs: string) => /\binfobox\b/i.test(attrs);
  const infobox =
    (sec0 ? findFirstMatchingElement(sec0.body, "table", isInfoboxTable) : undefined) ??
    findFirstMatchingElement(html.slice(0, 160_000), "table", isInfoboxTable);
  if (!infobox) return [];

  const state: InfoboxParseState = {
    facts: [],
    seen: new Set<string>(),
    totalChars: 0,
    groupLabel: "",
    groupFromHeader: false,
  };
  processInfoboxTableRows(stripInfoboxNoise(infobox.body), state);
  return state.facts;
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
  const plain = decodeHtmlEntities(stripHtmlTags(rawHtmlChunk));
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
  const plain = decodeHtmlEntities(stripHtmlTags(anchorBody));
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

function shiftLink(
  link: WikipediaLinkSpan,
  mStart: number,
  mEnd: number,
  repLen: number,
  delta: number,
): void {
  const origStart = link.start - delta;
  const origEnd = link.end - delta;
  if (origStart >= mEnd) {
    const shift = repLen - (mEnd - mStart);
    link.start += shift;
    link.end += shift;
  } else if (origStart >= mStart && origEnd <= mEnd) {
    link.start = -1;
    link.end = -1;
  } else if (origEnd > mStart && origStart < mEnd) {
    if (origStart < mStart) {
      link.end = Math.min(link.end, mStart + delta + repLen);
    } else {
      link.start = mStart + delta + repLen;
      link.end += repLen - (mEnd - mStart);
    }
  }
}

function replacePreservingLinks(
  input: string,
  links: WikipediaLinkSpan[],
  pattern: RegExp,
  replacement: string,
): { text: string; links: WikipediaLinkSpan[] } {
  let out = "";
  let cursor = 0;
  let delta = 0;
  const nextLinks = links.map((l) => ({ ...l }));

  for (const match of input.matchAll(pattern)) {
    const mStart = match.index;
    const mEnd = mStart + match[0].length;
    const rep = replacement === "$1" ? (match[1] ?? "") : replacement;
    out += input.slice(cursor, mStart) + rep;
    cursor = mEnd;
    for (const link of nextLinks) shiftLink(link, mStart, mEnd, rep.length, delta);
    delta += rep.length - (mEnd - mStart);
  }
  out += input.slice(cursor);
  const valid = nextLinks.filter((l) => l.start >= 0 && l.end > l.start);
  for (const l of valid) l.text = out.slice(l.start, l.end);
  return { text: out, links: valid };
}

function parseParagraphHtml(innerHtml: string, minLength = 45): WikipediaParagraph | undefined {
  const anchors = collectTagElements(innerHtml, "a");
  let text = "";
  let links: WikipediaLinkSpan[] = [];
  let cursor = 0;

  for (const anchor of anchors) {
    text = appendTextChunk(text, innerHtml.slice(cursor, anchor.start));
    text = appendAnchorChunk(text, anchor.attrs, anchor.body, links);
    cursor = anchor.end;
  }
  text = appendTextChunk(text, innerHtml.slice(cursor));

  for (const [pattern, replacement] of CLEANUP_RULES) {
    pattern.lastIndex = 0;
    if (!pattern.test(text)) continue;
    pattern.lastIndex = 0;
    const next = replacePreservingLinks(text, links, pattern, replacement);
    text = next.text;
    links = next.links;
  }
  const trimmed = replacePreservingLinks(text, links, /^\s+|\s+$/g, "");
  const final = trimmed.text;
  if (
    final.length < minLength ||
    QUOTEBOX_RESIDUE_RE.test(final) ||
    IMAGE_CAPTION_NOISE_RE.test(final)
  ) {
    return undefined;
  }
  return { text: final, links: trimmed.links };
}

const REF_LIST_ITEM_RE = /\bid="cite_note|\bclass="[^"]*\b(?:mw-ref|reference|navbox|toclevel)/i;

/** Paragraphs, plus top-level list items in document order when `withLists` is set. */
function blockElements(markup: string, withLists: boolean): ReturnType<typeof collectTagElements> {
  const paragraphs = collectTagElements(markup, "p");
  if (!withLists) return paragraphs;
  const items = collectTagElements(markup, "li").filter(
    (li) =>
      !REF_LIST_ITEM_RE.test(li.attrs) &&
      !paragraphs.some((p) => li.start > p.start && li.start < p.end),
  );
  return [...paragraphs, ...items].sort((a, b) => a.start - b.start);
}

function extractParagraphsFromMarkup(
  markup: string,
  limit: number,
  minLength: number,
  withLists = false,
): WikipediaParagraph[] {
  const paragraphs: WikipediaParagraph[] = [];
  for (const el of blockElements(markup, withLists)) {
    if (/mw-empty-elt/i.test(el.attrs) || /display\s*:\s*none/i.test(el.attrs)) continue;
    const parsed = parseParagraphHtml(el.body, minLength);
    if (parsed) paragraphs.push(parsed);
    if (paragraphs.length >= limit) break;
  }
  return paragraphs;
}

function pickHeadingElement(slice: string): { body: string; isH2: boolean } | undefined {
  const h2 = collectTagElements(slice, "h2")[0];
  const h3 = collectTagElements(slice, "h3")[0];
  if (h2 && (!h3 || h2.start < h3.start)) return { body: h2.body, isH2: true };
  if (h3) return { body: h3.body, isH2: false };
  const sub = collectTagElements(slice, "h4")[0] ?? collectTagElements(slice, "h5")[0];
  return sub ? { body: sub.body, isH2: false } : undefined;
}

function extractHeading(slice: string): { isH2: boolean; text: string } | undefined {
  const chosen = pickHeadingElement(slice);
  if (!chosen) return undefined;
  const text = decodeHtmlEntities(stripHtmlTags(chosen.body)).replace(/\s+/g, " ").trim();
  return text.length >= 2 ? { isH2: chosen.isH2, text } : undefined;
}

function findSectionSliceEnd(html: string, cursor: number, closeSectionRe: RegExp): number {
  const nextOpen = findNextOpenTag(html, "section", cursor);
  closeSectionRe.lastIndex = cursor;
  const closeMatch = closeSectionRe.exec(html);
  return Math.min(
    nextOpen ? nextOpen.openStart : html.length,
    closeMatch ? closeMatch.index : html.length,
  );
}

function parseBodySectionId(attrs: string): number {
  const secId = Number(SECTION_ID_RE.exec(attrs)?.[1] ?? "-1");
  return Number.isInteger(secId) ? secId : -1;
}

interface ParseOptions {
  /**
   * Whole sections: every paragraph instead of the first three, and list items too. Off by
   * default so every existing caller, and every evidence hash built from it, stays the same;
   * the Scriptorium packet turns it on (BUILD_PLAN §10.6 finding 5: the Baqt's terms are a list).
   */
  full?: boolean;
}

function sectionParagraphs(slice: string, opts: ParseOptions): WikipediaParagraph[] {
  const markup = cleanSectionMarkup(slice);
  return opts.full
    ? extractParagraphsFromMarkup(markup, 60, 25, true)
    : extractParagraphsFromMarkup(markup, 3, 40);
}

function extractBodySections(html: string, opts: ParseOptions = {}): WikipediaSection[] {
  const sections: WikipediaSection[] = [];
  const closeSectionRe = /<\/section>/gi;
  let cursor = 0;
  let inBoilerplateH2 = false;

  while (cursor < html.length && sections.length < 48) {
    const open = findNextOpenTag(html, "section", cursor);
    if (!open) break;
    cursor = open.openEnd + 1;
    if (parseBodySectionId(open.attrs) < 1) continue;

    const slice = html.slice(cursor, findSectionSliceEnd(html, cursor, closeSectionRe));
    const heading = extractHeading(slice);
    if (!heading) continue;
    if (heading.isH2) inBoilerplateH2 = BOILERPLATE_HEADING_RE.test(heading.text);
    if (inBoilerplateH2 || BOILERPLATE_HEADING_RE.test(heading.text)) continue;

    const parsedParagraphs = sectionParagraphs(slice, opts);
    if (parsedParagraphs.length > 0) {
      sections.push({
        heading: heading.text,
        paragraphs: parsedParagraphs.map((p) => p.text),
        paragraphLinks: parsedParagraphs.map((p) => p.links),
      });
    }
  }
  return sections;
}

function summarizeLead(paragraphs: readonly WikipediaParagraph[], fallbackTitle: string): string {
  const first = paragraphs[0]?.text ?? fallbackTitle;
  return trimCleanSentences(first, 280);
}

export function parseWikipediaBundle(
  bytes: Uint8Array,
  lang: string,
  opts: ParseOptions = {},
): ParsedWikipediaArticle {
  const bundle = parseBundleMeta(bytes);
  const title = bundle.title.replace(/_/g, " ");
  const shortDescription = extractShortDescription(bundle.html);
  const infoboxFacts = extractInfoboxFacts(bundle.html);
  const leadParagraphs = extractParagraphsFromMarkup(cleanLeadSection(bundle.html), 4, 45);
  const sections = extractBodySections(bundle.html, opts);

  return {
    lang,
    title,
    revision: bundle.revision,
    url: `https://${lang}.wikipedia.org/w/index.php?title=${encodeURIComponent(bundle.title.replace(/ /g, "_"))}&oldid=${bundle.revision}`,
    ...(shortDescription !== undefined ? { shortDescription } : {}),
    ...(infoboxFacts.length > 0 ? { infoboxFacts } : {}),
    leadSummary: summarizeLead(leadParagraphs, title),
    leadParagraphs,
    sections,
  };
}
