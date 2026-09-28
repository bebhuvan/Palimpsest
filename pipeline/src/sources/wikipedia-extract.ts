import { parseHTML } from "linkedom";

interface ArticleLink {
  start: number;
  end: number;
  title: string;
}

interface ArticleParagraph {
  text: string;
  links: ArticleLink[];
}

interface ArticleItem extends ArticleParagraph {
  parent: number | null;
}

interface ArticleSection {
  heading: string | null;
  level: number;
  paragraphs: ArticleParagraph[];
  items: ArticleItem[];
}

export interface Article {
  sections: ArticleSection[];
}

interface TaggedChar {
  char: string;
  link: number | null;
}

const HEADING_TAG = /^H([2-6])$/;
const WIKILINK_REL = "mw:WikiLink";
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const WHITESPACE = /^\s$/u;
const WHITESPACE_RUN = /\s+/gu;
const HIDDEN_STYLE = /display\s*:\s*none/i;

/**
 * Extract a section heading, a section's own paragraphs and list items (never its subsections',
 * which are visited as sections themselves), and the character offsets of every internal wiki
 * link in that text.
 */
export function extractArticle(html: string): Article {
  const { document } = parseHTML(html);
  const sections: ArticleSection[] = [];
  for (const element of Array.from(document.querySelectorAll("section"))) {
    const { paragraphs, items } = readSectionContent(element);
    // A section with neither prose nor its own list items is template scaffolding: a references
    // list lives inside a div and a navbox inside a table, so neither is article content.
    if (paragraphs.length === 0 && items.length === 0) continue;
    sections.push({ ...sectionHeading(element), paragraphs, items });
  }
  return { sections };
}

function readSectionContent(section: Element): {
  paragraphs: ArticleParagraph[];
  items: ArticleItem[];
} {
  const paragraphs: ArticleParagraph[] = [];
  const items: ArticleItem[] = [];
  for (const child of Array.from(section.children)) {
    if (child.tagName === "P") {
      const paragraph = extractParagraph(child);
      if (paragraph !== null) paragraphs.push(paragraph);
    } else if (isList(child) && !isRemoved(child)) {
      collectListItems(child, null, items);
    }
  }
  return { paragraphs, items };
}

function sectionHeading(section: Element): { heading: string | null; level: number } {
  for (const child of Array.from(section.children)) {
    const match = HEADING_TAG.exec(child.tagName);
    if (match === null) continue;
    return { heading: normalizeText(child.textContent ?? ""), level: Number(match[1] ?? 0) };
  }
  // The lead section has no heading of its own; level 1 places it above every numbered one.
  return { heading: null, level: 1 };
}

function extractParagraph(paragraph: Element): ArticleParagraph | null {
  if (isRemoved(paragraph)) return null;
  const titles: string[] = [];
  const tagged: TaggedChar[] = [];
  walk(paragraph, null, titles, tagged);
  return buildParagraph(tagged, titles);
}

// Read one list in document order, pushing each item before its children so `parent` can name
// an index already present. An item with no text of its own is skipped and its children hang
// off the nearest kept ancestor instead.
function collectListItems(list: Element, parent: number | null, items: ArticleItem[]): void {
  for (const item of Array.from(list.children)) {
    if (item.tagName !== "LI" || isRemoved(item)) continue;
    let ancestor = parent;
    const extracted = extractItem(item);
    if (extracted !== null) {
      ancestor = items.length;
      items.push({ ...extracted, parent });
    }
    collectNestedLists(item, ancestor, items);
  }
}

// An item's own text skips every nested list, so every nested list must be collected, even
// one wrapped in a div or span; stopping at a deeper <li> keeps each list with its own item.
function collectNestedLists(node: Element, parent: number | null, items: ArticleItem[]): void {
  for (const child of Array.from(node.children)) {
    if (isRemoved(child) || child.tagName === "LI") continue;
    if (isList(child)) collectListItems(child, parent, items);
    else collectNestedLists(child, parent, items);
  }
}

function isList(element: Element): boolean {
  return element.tagName === "UL" || element.tagName === "OL";
}

function extractItem(item: Element): ArticleParagraph | null {
  const titles: string[] = [];
  const tagged: TaggedChar[] = [];
  // The item owns only its own text; a nested list is walked as its own items afterwards.
  walk(item, null, titles, tagged, SKIP_LISTS);
  return buildParagraph(tagged, titles);
}

const NEVER_SKIP = (): boolean => false;
const SKIP_LISTS = isList;

// Descend the DOM in document order, tagging each visible character with the wiki link it
// belongs to. Removed subtrees (references, scripts, hidden elements) never contribute; nested
// lists are skipped when the caller reads them as items of their own.
function walk(
  node: Node,
  link: number | null,
  titles: string[],
  tagged: TaggedChar[],
  skip: (element: Element) => boolean = NEVER_SKIP,
): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === TEXT_NODE) {
      for (const char of child.textContent ?? "") tagged.push({ char, link });
      continue;
    }
    if (child.nodeType !== ELEMENT_NODE) continue;
    const element = child as Element;
    if (isRemoved(element)) continue;
    if (skip(element)) continue;
    const title = wikiLinkTitle(element);
    if (title === null) {
      walk(element, link, titles, tagged, skip);
      continue;
    }
    titles.push(title);
    walk(element, titles.length - 1, titles, tagged, skip);
  }
}

function buildParagraph(tagged: TaggedChar[], titles: string[]): ArticleParagraph | null {
  let text = "";
  const starts = new Map<number, number>();
  const ends = new Map<number, number>();
  let pendingSpace = false;
  for (const { char, link } of tagged) {
    if (WHITESPACE.test(char)) {
      if (text.length > 0) pendingSpace = true;
      continue;
    }
    if (pendingSpace) {
      text += " ";
      pendingSpace = false;
    }
    const at = text.length;
    text += char;
    if (link === null) continue;
    if (!starts.has(link)) starts.set(link, at);
    // `char` is a full code point, so its length is the UTF-16 width (2 for astral characters);
    // ending at `at + 1` would slice through the low surrogate.
    ends.set(link, at + char.length);
  }
  if (text === "") return null;
  const links: ArticleLink[] = [];
  titles.forEach((title, index) => {
    const start = starts.get(index);
    const end = ends.get(index);
    if (start !== undefined && end !== undefined) links.push({ start, end, title });
  });
  return { text, links };
}

function isRemoved(element: Element): boolean {
  if (element.tagName === "STYLE" || element.tagName === "SCRIPT") return true;
  if (element.tagName === "SUP" && isReference(element)) return true;
  const style = element.getAttribute("style");
  return style !== null && HIDDEN_STYLE.test(style);
}

function isReference(element: Element): boolean {
  const classes = (element.getAttribute("class") ?? "").split(/\s+/);
  return classes.includes("mw-ref") || classes.includes("reference");
}

function wikiLinkTitle(element: Element): string | null {
  if (element.tagName !== "A") return null;
  const rel = element.getAttribute("rel");
  if (rel === null || !rel.split(/\s+/).includes(WIKILINK_REL)) return null;
  const href = element.getAttribute("href");
  // A red link names no article, so its visible text stays but it contributes no link.
  if (isRedLink(element, href)) return null;
  return decodeTarget(href);
}

const RED_LINK_CLASS = "new";

function isRedLink(element: Element, href: string | null): boolean {
  if ((element.getAttribute("class") ?? "").split(/\s+/).includes(RED_LINK_CLASS)) return true;
  const query = href === null ? null : splitHref(href).query;
  return query !== null && /(^|&)redlink=1(&|$)/.test(query);
}

/** An internal href's path and query, with any #fragment dropped. */
function splitHref(href: string): { path: string; query: string | null } {
  const hash = href.indexOf("#");
  const beforeHash = hash === -1 ? href : href.slice(0, hash);
  const questionMark = beforeHash.indexOf("?");
  return questionMark === -1
    ? { path: beforeHash, query: null }
    : { path: beforeHash.slice(0, questionMark), query: beforeHash.slice(questionMark + 1) };
}

// Internal links are hrefs like "./Target_title#Fragment"; the anchor's visible text may be
// piped, so the href target is the link identity, decoded to the article title it names. A link
// into another namespace (Special:, File:) is never an article, whatever query it carries; an
// article link with a query (red links are consumed before this) is a shape we do not
// understand and must not silently turn into a title.
function decodeTarget(href: string | null): string | null {
  if (href === null || !href.startsWith("./")) return null;
  const { path, query } = splitHref(href);
  let title: string;
  try {
    title = decodeURIComponent(path.slice(2)).replaceAll("_", " ");
  } catch {
    throw new Error(`malformed Wikipedia link href "${href}"`);
  }
  if (isOtherNamespace(title)) return null;
  if (query !== null) throw new Error(`unexpected query in Wikipedia link href "${href}"`);
  return title;
}

// A colon before the first space marks a namespace or interwiki prefix (File:, Category:,
// Help:); article titles with a later colon (e.g. "Star Trek: ...") stay links.
function isOtherNamespace(title: string): boolean {
  const colon = title.indexOf(":");
  if (colon === -1) return false;
  const space = title.indexOf(" ");
  return space === -1 || colon < space;
}

function normalizeText(value: string): string {
  return value.replace(WHITESPACE_RUN, " ").trim();
}
