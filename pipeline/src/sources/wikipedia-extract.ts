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

interface ArticleSection {
  heading: string | null;
  level: number;
  paragraphs: ArticleParagraph[];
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
 * Extract a section heading, a section's own paragraphs (never its subsections', which are
 * visited as sections themselves), and paragraph text with the character offsets of every
 * internal wiki link.
 */
export function extractArticle(html: string): Article {
  const { document } = parseHTML(html);
  const sections: ArticleSection[] = [];
  for (const element of Array.from(document.querySelectorAll("section"))) {
    const paragraphs: ArticleParagraph[] = [];
    for (const child of Array.from(element.children)) {
      if (child.tagName !== "P") continue;
      const paragraph = extractParagraph(child);
      if (paragraph !== null) paragraphs.push(paragraph);
    }
    // A section whose only child paragraphs were template metadata or citations carries no
    // article prose; dropping it is what removes References, See also and External links.
    if (paragraphs.length === 0) continue;
    sections.push({ ...sectionHeading(element), paragraphs });
  }
  return { sections };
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

// Descend the DOM in document order, tagging each visible character with the wiki link it
// belongs to. Removed subtrees (references, scripts, hidden elements) never contribute.
function walk(node: Node, link: number | null, titles: string[], tagged: TaggedChar[]): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === TEXT_NODE) {
      for (const char of child.textContent ?? "") tagged.push({ char, link });
      continue;
    }
    if (child.nodeType !== ELEMENT_NODE) continue;
    const element = child as Element;
    if (isRemoved(element)) continue;
    const title = wikiLinkTitle(element);
    if (title === null || isOtherNamespace(title)) {
      walk(element, link, titles, tagged);
      continue;
    }
    titles.push(title);
    walk(element, titles.length - 1, titles, tagged);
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
  return decodeTarget(element.getAttribute("href"));
}

// Internal links are hrefs like "./Target_title#Fragment"; the anchor's visible text may be
// piped, so the href target is the link identity, decoded to the article title it names.
function decodeTarget(href: string | null): string | null {
  if (href === null || !href.startsWith("./")) return null;
  const hash = href.indexOf("#");
  const path = hash === -1 ? href : href.slice(0, hash);
  try {
    return decodeURIComponent(path.slice(2)).replaceAll("_", " ");
  } catch {
    throw new Error(`malformed Wikipedia link href "${href}"`);
  }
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
