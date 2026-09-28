import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseHTML } from "linkedom";
import { type Article, extractArticle, fetchArticle, type HttpClient } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";

interface Fixture {
  html: string;
  bytes: Uint8Array;
  document: Document;
}

async function loadFixture(name: string): Promise<Fixture> {
  const file = Bun.file(new URL(`../../fixtures/wikipedia/${name}.json`, import.meta.url));
  const bytes = new Uint8Array(await file.arrayBuffer());
  const html = (JSON.parse(new TextDecoder().decode(bytes)) as { html: string }).html;
  return { html, bytes, document: parseHTML(html).document };
}

function handBuilt(body: string): { html: string; document: Document } {
  const html = `<html><body>${body}</body></html>`;
  return { html, document: parseHTML(html).document };
}

function normalize(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

function decodeTarget(anchor: Element): string {
  const href = anchor.getAttribute("href") ?? "";
  const hash = href.indexOf("#");
  const path = hash === -1 ? href : href.slice(0, hash);
  try {
    return decodeURIComponent(path.slice(2)).replaceAll("_", " ");
  } catch {
    return "";
  }
}

function isRemovedAncestor(element: Element): boolean {
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    if (node.tagName === "STYLE" || node.tagName === "SCRIPT") return true;
    if (node.tagName === "SUP") {
      const classes = (node.getAttribute("class") ?? "").split(/\s+/);
      if (classes.includes("mw-ref") || classes.includes("reference")) return true;
    }
    const style = node.getAttribute("style");
    if (style !== null && /display\s*:\s*none/i.test(style)) return true;
  }
  return false;
}

function isOtherNamespace(title: string): boolean {
  const colon = title.indexOf(":");
  if (colon === -1) return false;
  const space = title.indexOf(" ");
  return space === -1 || colon < space;
}

// Mirror the extractor's removals: an anchor's visible text excludes removed descendants, so a
// citation marker nested inside a link must not appear in the oracle either.
function visibleText(element: Element): string {
  let text = "";
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === 3) {
      text += child.textContent ?? "";
      continue;
    }
    if (child.nodeType !== 1) continue;
    const node = child as Element;
    if (isRemovedAncestor(node)) continue;
    text += visibleText(node);
  }
  return text;
}

interface LinkExpectation {
  title: string;
  text: string;
}

function isRedLink(anchor: Element): boolean {
  if ((anchor.getAttribute("class") ?? "").split(/\s+/).includes("new")) return true;
  const href = anchor.getAttribute("href") ?? "";
  const hash = href.indexOf("#");
  const path = hash === -1 ? href : href.slice(0, hash);
  const query = path.indexOf("?");
  return query !== -1 && /(^|&)redlink=1(&|$)/.test(path.slice(query + 1));
}

function linkExpectation(anchor: Element): LinkExpectation | null {
  if (isRemovedAncestor(anchor) || isRedLink(anchor)) return null;
  const title = decodeTarget(anchor);
  if (title === "" || isOtherNamespace(title)) return null;
  const text = normalize(visibleText(anchor));
  if (text === "") return null;
  return { title, text };
}

function pushAnchors(container: Element, links: LinkExpectation[]): void {
  for (const anchor of Array.from(container.querySelectorAll("a[rel~='mw:WikiLink']"))) {
    const expectation = linkExpectation(anchor);
    if (expectation !== null) links.push(expectation);
  }
}

// An item owns every anchor under it whose nearest list ancestor is its own list; anchors in a
// nested list belong to that nested item and are read when the recursion reaches it.
function pushItemAnchors(list: Element, links: LinkExpectation[]): void {
  for (const item of Array.from(list.children)) {
    if (item.tagName !== "LI") continue;
    pushOwnAnchors(item, list, links);
    for (const child of Array.from(item.children)) {
      if (child.tagName === "UL" || child.tagName === "OL") pushItemAnchors(child, links);
    }
  }
}

function pushOwnAnchors(item: Element, list: Element, links: LinkExpectation[]): void {
  for (const anchor of Array.from(item.querySelectorAll("a[rel~='mw:WikiLink']"))) {
    if (anchor.closest("ul,ol") !== list) continue;
    const expectation = linkExpectation(anchor);
    if (expectation !== null) links.push(expectation);
  }
}

// Mirror the extractor's order: per section, paragraph links then item links.
function expectedLinks(document: Document): LinkExpectation[] {
  const links: LinkExpectation[] = [];
  for (const section of Array.from(document.querySelectorAll("section"))) {
    for (const child of Array.from(section.children)) {
      if (child.tagName === "P") pushAnchors(child, links);
    }
    for (const child of Array.from(section.children)) {
      if (child.tagName === "UL" || child.tagName === "OL") pushItemAnchors(child, links);
    }
  }
  return links;
}

function actualLinks(article: Article): LinkExpectation[] {
  const links: LinkExpectation[] = [];
  for (const section of article.sections) {
    for (const paragraph of section.paragraphs) {
      for (const link of paragraph.links) {
        links.push({ title: link.title, text: paragraph.text.slice(link.start, link.end) });
      }
    }
    for (const item of section.items) {
      for (const link of item.links) {
        links.push({ title: link.title, text: item.text.slice(link.start, link.end) });
      }
    }
  }
  return links;
}

function assertCleanArticle(article: Article, document: Document): void {
  const keys = new Set<string>();
  expect(article.sections.length).toBeGreaterThan(0);
  for (const section of article.sections) {
    expect(section.paragraphs.length + section.items.length).toBeGreaterThan(0);
    const first = section.paragraphs[0]?.text ?? section.items[0]?.text;
    if (first === undefined) throw new Error("section carries no paragraphs or items");
    const key = `${section.heading ?? "lead"}\u0000${first}`;
    expect(keys.has(key)).toBe(false);
    keys.add(key);
    for (const paragraph of section.paragraphs) {
      expect(paragraph.text).not.toBe("");
      expect(paragraph.text).not.toMatch(/\[\d+\]/);
    }
    for (const item of section.items) {
      expect(item.text).not.toBe("");
    }
  }
  const actual = actualLinks(article);
  for (const link of actual) expect(link.text.length).toBeGreaterThan(0);
  expect(actual).toEqual(expectedLinks(document));
}

describe("extractArticle", () => {
  test("en: the lead introduces Timbuktu, History survives, offsets verify", async () => {
    const fixture = await loadFixture("en-Q9427");
    const article = extractArticle(fixture.html);

    const lead = article.sections[0];
    if (lead === undefined) throw new Error("expected a lead section");
    expect(lead.heading).toBeNull();
    expect(lead.level).toBe(1);
    const first = lead.paragraphs[0];
    if (first === undefined) throw new Error("expected a lead paragraph");
    expect(first.text).toContain("Timbuktu");
    expect(first.links.some((link) => link.title === "Mali")).toBe(true);
    expect(article.sections.some((section) => section.heading === "History")).toBe(true);

    assertCleanArticle(article, fixture.document);
  });

  for (const name of ["fr-Q9427", "ar-Q9427", "zh-Q9427"] as const) {
    test(`${name}: ten-plus paragraphs in the source script, offsets verify`, async () => {
      const fixture = await loadFixture(name);
      const article = extractArticle(fixture.html);
      const paragraphs = article.sections.flatMap((section) => section.paragraphs);
      expect(paragraphs.length).toBeGreaterThanOrEqual(10);

      const text = paragraphs.map((paragraph) => paragraph.text).join(" ");
      if (name === "zh-Q9427") expect(/[\u4e00-\u9fff]/u.test(text)).toBe(true);
      if (name === "ar-Q9427") expect(/[\u0600-\u06ff]/u.test(text)).toBe(true);

      assertCleanArticle(article, fixture.document);
    });
  }

  test("link offsets cut on code-point boundaries, including astral characters", () => {
    const fixture = handBuilt(
      `<section><p>` +
        `<a rel="mw:WikiLink" href="./Emoji_tail">hi😀</a> ` +
        `<a rel="mw:WikiLink" href="./Cjk_tail">x𰻝</a> ` +
        `<a rel="mw:WikiLink" href="./Emoji_head">😀abc</a>.</p></section>`,
    );
    const article = extractArticle(fixture.html);

    const paragraph = article.sections[0]?.paragraphs[0];
    if (paragraph === undefined) throw new Error("expected a paragraph");
    expect(paragraph.links.map((link) => paragraph.text.slice(link.start, link.end))).toEqual([
      "hi😀",
      "x𰻝",
      "😀abc",
    ]);

    assertCleanArticle(article, fixture.document);
  });

  test("a citation marker nested inside a link is not part of its text", () => {
    const fixture = handBuilt(
      `<section><p>before <a rel="mw:WikiLink" href="./Mali">Mali<sup class="mw-ref">[1]</sup></a> after</p></section>`,
    );
    const article = extractArticle(fixture.html);

    const paragraph = article.sections[0]?.paragraphs[0];
    if (paragraph === undefined) throw new Error("expected a paragraph");
    expect(paragraph.text).toBe("before Mali after");

    assertCleanArticle(article, fixture.document);
  });

  test("numbered headings carry their level", () => {
    const fixture = handBuilt(
      `<section><h2>History</h2><p>A History paragraph.</p></section>` +
        `<section><h3>Subsection</h3><p>A Subsection paragraph.</p></section>`,
    );
    const article = extractArticle(fixture.html);

    expect(article.sections[0]).toMatchObject({ heading: "History", level: 2 });
    expect(article.sections[1]).toMatchObject({ heading: "Subsection", level: 3 });
  });

  test("style, script and display:none inside a kept paragraph never reach the text", () => {
    const fixture = handBuilt(
      `<section>` +
        `<p>alpha <style>.x{color:red}</style> omega</p>` +
        `<p>beta <script>evil()</script> omega</p>` +
        `<p>gamma <span style="display:none">hidden</span> omega</p>` +
        `</section>`,
    );
    const article = extractArticle(fixture.html);

    expect(article.sections[0]?.paragraphs.map((paragraph) => paragraph.text)).toEqual([
      "alpha omega",
      "beta omega",
      "gamma omega",
    ]);
  });

  test("a direct-child list is read as items, a list-only section survives", () => {
    const fixture = handBuilt(
      `<section><h2>Events</h2><ul>` +
        `<li>First event</li><li>Second event</li>` +
        `</ul></section>`,
    );
    const article = extractArticle(fixture.html);

    const section = article.sections[0];
    if (section === undefined) throw new Error("expected a section");
    expect(section.paragraphs).toHaveLength(0);
    expect(section.items.map((item) => item.text)).toEqual(["First event", "Second event"]);
    expect(section.items.map((item) => item.parent)).toEqual([null, null]);

    assertCleanArticle(article, fixture.document);
  });

  test("lists inside a table or an unrelated div are not article content", () => {
    const fixture = handBuilt(
      `<section><h2>Events</h2>` +
        `<table><tr><td><ul><li>table item</li></ul></td></tr></table>` +
        `<div class="navbox"><ul><li>navbox item</li></ul></div>` +
        `<p>Prose only.</p>` +
        `</section>`,
    );
    const article = extractArticle(fixture.html);

    expect(article.sections[0]?.items).toEqual([]);
    expect(article.sections[0]?.paragraphs.map((paragraph) => paragraph.text)).toEqual([
      "Prose only.",
    ]);
  });

  test("nested list items carry their parent index and exclude the child's text", () => {
    const fixture = handBuilt(
      `<section><h2>Events</h2><ul>` +
        `<li>March 7 – <ul><li>Child A</li><li>Child B <ul><li>Grandchild</li></ul></li></ul></li>` +
        `<li>March 8 – Sibling</li>` +
        `</ul></section>`,
    );
    const article = extractArticle(fixture.html);
    const items = article.sections[0]?.items ?? [];

    expect(items.map((item) => item.text)).toEqual([
      "March 7 –",
      "Child A",
      "Child B",
      "Grandchild",
      "March 8 – Sibling",
    ]);
    expect(items.map((item) => item.parent)).toEqual([null, 0, 0, 2, null]);
  });

  test("an empty item is skipped and its children attach to the nearest kept ancestor", () => {
    const fixture = handBuilt(
      `<section><h2>Events</h2><ul>` +
        `<li>Top<ul><li><ul><li>Grandchild</li></ul></li></ul></li>` +
        `<li><ul><li>Orphan</li></ul></li>` +
        `</ul></section>`,
    );
    const article = extractArticle(fixture.html);
    const items = article.sections[0]?.items ?? [];

    expect(items.map((item) => item.text)).toEqual(["Top", "Grandchild", "Orphan"]);
    expect(items.map((item) => item.parent)).toEqual([null, 0, null]);
  });

  test("item link offsets cut on code-point boundaries, including astral characters", () => {
    const fixture = handBuilt(
      `<section><ul>` +
        `<li>before <a rel="mw:WikiLink" href="./Emoji_tail">hi😀</a> after</li>` +
        `<li><a rel="mw:WikiLink" href="./Emoji_head">😀abc</a> tail</li>` +
        `</ul></section>`,
    );
    const article = extractArticle(fixture.html);
    const items = article.sections[0]?.items ?? [];

    expect(items[0]?.links.map((link) => items[0]?.text.slice(link.start, link.end))).toEqual([
      "hi😀",
    ]);
    expect(items[1]?.links.map((link) => items[1]?.text.slice(link.start, link.end))).toEqual([
      "😀abc",
    ]);

    assertCleanArticle(article, fixture.document);
  });

  test("a red link keeps its text but contributes no link", () => {
    const fixture = handBuilt(
      `<section><ul><li>` +
        `<a rel="mw:WikiLink" href="./火器傳入日本?action=edit&redlink=1" class="new">火器傳入日本</a>。` +
        `</li></ul></section>`,
    );
    const article = extractArticle(fixture.html);
    const item = article.sections[0]?.items[0];
    if (item === undefined) throw new Error("expected an item");

    expect(item.text).toBe("火器傳入日本。");
    expect(item.links).toEqual([]);

    assertCleanArticle(article, fixture.document);
  });

  test("throws when an internal link carries an unexpected query", () => {
    const html = `<html><body><section><ul><li>see <a rel="mw:WikiLink" href="./X?foo=1">X</a></li></ul></section></body></html>`;

    expect(() => extractArticle(html)).toThrow(/unexpected query in Wikipedia link href/);
  });

  test("never reads a hidden list", () => {
    const html = `<html><body><section><p>Prose.</p><ul style="display:none"><li>ghost</li></ul><ul><li>seen<ul style="display: none"><li>ghost child</li></ul></li></ul></section></body></html>`;
    const [section] = extractArticle(html).sections;
    expect(section?.items.map((item) => item.text)).toEqual(["seen"]);
  });

  test("collects a nested list wrapped in a div inside an item", () => {
    const html = `<html><body><section><ul><li>A<div><ul><li>B</li></ul></div></li></ul></section></body></html>`;
    const [section] = extractArticle(html).sections;
    expect(section?.items).toMatchObject([
      { text: "A", parent: null },
      { text: "B", parent: 0 },
    ]);
  });

  test("treats a link as red on its class alone and on its query alone", () => {
    const byClass = `<html><body><section><ul><li><a rel="mw:WikiLink" class="new" href="./Ghost">Ghost</a></li></ul></section></body></html>`;
    const byQuery = `<html><body><section><ul><li><a rel="mw:WikiLink" href="./Ghost?action=edit&amp;redlink=1">Ghost</a></li></ul></section></body></html>`;
    for (const html of [byClass, byQuery]) {
      const [section] = extractArticle(html).sections;
      expect(section?.items[0]?.text).toBe("Ghost");
      expect(section?.items[0]?.links).toEqual([]);
    }
  });

  test("drops a link into another namespace even when it carries a query", () => {
    const html = `<html><body><section><ul><li>see <a rel="mw:WikiLink" href="./Special:Search?search=x">search</a></li></ul></section></body></html>`;
    const [section] = extractArticle(html).sections;
    expect(section?.items[0]?.text).toBe("see search");
    expect(section?.items[0]?.links).toEqual([]);
  });

  test("throws naming the href when a wiki link has malformed percent-encoding", () => {
    const html = `<html><body><section><p>see <a rel="mw:WikiLink" href="./Bad%ZZ_title">bad</a></p></section></body></html>`;

    expect(() => extractArticle(html)).toThrow(/malformed Wikipedia link href "\.\/Bad%ZZ_title"/);
  });
});

describe("extractArticle year articles (lists)", () => {
  function sectionByHeading(article: Article, heading: string) {
    const section = article.sections.find((candidate) => candidate.heading === heading);
    if (section === undefined) throw new Error(`missing section ${heading}`);
    return section;
  }

  function assertItemOffsets(article: Article): void {
    for (const section of article.sections) {
      for (const item of section.items) {
        for (const link of item.links) {
          expect(item.text.slice(link.start, link.end)).not.toBe("");
        }
      }
    }
  }

  async function extract(name: string) {
    const fixture = await loadFixture(name);
    return { article: extractArticle(fixture.html), document: fixture.document };
  }

  test("en 1543: Events subsections, Births and Deaths carry items", async () => {
    const { article, document } = await extract("year-1543-en");

    for (const heading of [
      "January–March",
      "April–June",
      "July–September",
      "October–December",
      "Date unknown",
    ]) {
      expect(sectionByHeading(article, heading).items.length).toBeGreaterThan(0);
    }

    const march = sectionByHeading(article, "January–March").items.find((item) =>
      item.text.startsWith("March 21"),
    );
    if (march === undefined) throw new Error("expected the March 21 item");
    const titles = march.links.map((link) => link.title);
    expect(titles).toContain("Nuremberg");
    expect(titles).toContain("De revolutionibus orbium coelestium");

    expect(sectionByHeading(article, "Births").items.length).toBeGreaterThanOrEqual(20);
    expect(sectionByHeading(article, "Deaths").items.length).toBeGreaterThanOrEqual(20);

    for (const item of article.sections.flatMap((section) => section.items)) {
      expect(item.text).not.toContain("action=edit");
    }

    assertItemOffsets(article);
    assertCleanArticle(article, document);
  });

  test("zh 1543: 大事记, 出生 and 逝世 carry items, link titles carry no query", async () => {
    const { article, document } = await extract("year-1543-zh");

    for (const heading of ["大事记", "出生", "逝世"]) {
      expect(sectionByHeading(article, heading).items.length).toBeGreaterThan(0);
    }

    for (const item of article.sections.flatMap((section) => section.items)) {
      expect(item.text).not.toContain("action=edit");
      for (const link of item.links) expect(link.title).not.toContain("?");
    }

    assertItemOffsets(article);
    assertCleanArticle(article, document);
  });

  test("ar 1543: أحداث, مواليد and وفيات carry items without navbox chrome", async () => {
    const { article, document } = await extract("year-1543-ar");

    for (const heading of ["أحداث", "مواليد", "وفيات"]) {
      expect(sectionByHeading(article, heading).items.length).toBeGreaterThan(0);
    }

    for (const item of article.sections.flatMap((section) => section.items)) {
      expect(item.text).not.toContain("اعرض");
      expect(item.text).not.toContain("ناقش");
    }

    assertItemOffsets(article);
    assertCleanArticle(article, document);
  });

  test("es 1543: Acontecimientos and Nacimientos carry items", async () => {
    const { article, document } = await extract("year-1543-es");

    for (const heading of ["Acontecimientos", "Nacimientos"]) {
      expect(sectionByHeading(article, heading).items.length).toBeGreaterThan(0);
    }

    assertItemOffsets(article);
    assertCleanArticle(article, document);
  });
});

interface FakeHttp extends HttpClient {
  requests: string[];
}

function fakeHttp(handler: (url: string) => Uint8Array | Promise<Uint8Array>): FakeHttp {
  const requests: string[] = [];
  return {
    async getBytes(url) {
      requests.push(url);
      return handler(url);
    },
    async sleep() {},
    maxAttempts: 1,
    requests,
  };
}

function jsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(value));
}

function minimalPage(): Record<string, unknown> {
  return {
    key: "United_Kingdom",
    title: "United_Kingdom",
    latest: { id: 123, timestamp: "2026-05-05T17:46:07Z" },
    license: {
      url: "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
      title: "Creative Commons Attribution-Share Alike 4.0",
    },
    html: "<html><body></body></html>",
  };
}

describe("fetchArticle", () => {
  let root: string;
  let vault: Vault;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "palimpsest-wikipedia-"));
    vault = new Vault(root);
  });

  afterEach(async () => {
    vault.close();
    await rm(root, { recursive: true, force: true });
  });

  test("stores en:Timbuktu pinned to the revision, licence and exact bytes", async () => {
    const fixture = await loadFixture("en-Q9427");
    const http = fakeHttp(() => fixture.bytes);

    const result = await fetchArticle({ vault, http, today: TODAY }, "en", "Timbuktu");

    expect(result.status).toBe("fetched");
    expect(result.resolvedTitle).toBe("Timbuktu");
    expect(result.pin).toMatchObject({
      source: "wikipedia",
      key: "en:Timbuktu",
      revision: "1376968761",
      retrieved: TODAY,
      licence: "CC-BY-SA-4.0",
    });
    expect(http.requests).toHaveLength(1);

    const stored = await vault.get("wikipedia", "en:Timbuktu");
    expect(stored.status).toBe("hit");
    if (stored.status !== "hit") throw new Error("expected a vault hit");
    expect(Buffer.from(stored.bytes).equals(Buffer.from(fixture.bytes))).toBe(true);
  });

  test("returns a cache hit without a request and re-requests only on refresh", async () => {
    const fixture = await loadFixture("en-Q9427");
    const http = fakeHttp(() => fixture.bytes);

    await fetchArticle({ vault, http, today: TODAY }, "en", "Timbuktu");
    const cached = await fetchArticle({ vault, http, today: TODAY }, "en", "Timbuktu");

    expect(cached.status).toBe("cached");
    expect(cached.resolvedTitle).toBe("Timbuktu");
    expect(http.requests).toHaveLength(1);

    const refreshed = await fetchArticle({ vault, http, today: TODAY }, "en", "Timbuktu", {
      refresh: true,
    });
    expect(refreshed.status).toBe("fetched");
    expect(http.requests).toHaveLength(2);
  });

  test("follows the UK redirect once and stores only the target", async () => {
    const redirect = await loadFixture("en-UK-redirect");
    const target = jsonBytes(minimalPage());
    const http = fakeHttp((url) => (url.includes("United_Kingdom") ? target : redirect.bytes));

    const result = await fetchArticle({ vault, http, today: TODAY }, "en", "UK");

    expect(result.resolvedTitle).toBe("United_Kingdom");
    expect(result.pin.key).toBe("en:United_Kingdom");
    expect(result.pin.revision).toBe("123");
    expect(http.requests).toHaveLength(2);
    expect(await vault.get("wikipedia", "en:UK")).toEqual({ status: "unpinned" });
    expect(vault.pins("wikipedia")).toHaveLength(1);
  });

  test("throws when a redirect points at another redirect and stores nothing", async () => {
    const redirect = await loadFixture("en-UK-redirect");
    const http = fakeHttp(() => redirect.bytes);

    await expect(fetchArticle({ vault, http, today: TODAY }, "en", "UK")).rejects.toThrow(
      /another redirect/,
    );
    expect(vault.pins("wikipedia")).toHaveLength(0);
  });

  test("refuses a redirect target that is not a path and stores nothing", async () => {
    const bad = jsonBytes({
      ...minimalPage(),
      redirect_target: "https://example.org/United_Kingdom",
    });
    const http = fakeHttp(() => bad);

    await expect(fetchArticle({ vault, http, today: TODAY }, "en", "UK")).rejects.toThrow(
      /redirect target is not a path/,
    );
    expect(http.requests).toHaveLength(1);
    expect(vault.pins("wikipedia")).toHaveLength(0);
  });

  test("refuses a licence that is not CC BY-SA 4.0 and stores nothing", async () => {
    const bad = jsonBytes({
      key: "Timbuktu",
      title: "Timbuktu",
      latest: { id: 1, timestamp: "2026-01-01T00:00:00Z" },
      license: { url: "https://example.org/all-rights-reserved", title: "All rights reserved" },
      html: "<html></html>",
    });
    const http = fakeHttp(() => bad);

    await expect(fetchArticle({ vault, http, today: TODAY }, "en", "Timbuktu")).rejects.toThrow(
      /CC-BY-SA-4.0/,
    );
    expect(vault.pins("wikipedia")).toHaveLength(0);
  });

  test("rejects an invalid language before any request", async () => {
    const http = fakeHttp(() => new Uint8Array());

    await expect(fetchArticle({ vault, http, today: TODAY }, "EN", "Timbuktu")).rejects.toThrow(
      /language/,
    );
    await expect(
      fetchArticle({ vault, http, today: TODAY }, "en/../x", "Timbuktu"),
    ).rejects.toThrow(/language/);
    expect(http.requests).toHaveLength(0);
  });

  test("names the language, title and url when the response is malformed", async () => {
    const http = fakeHttp(() => jsonBytes({ title: "Timbuktu" }));

    const error: unknown = await fetchArticle(
      { vault, http, today: TODAY },
      "en",
      "Timbuktu",
    ).catch((cause: unknown) => cause);

    expect(http.requests).toHaveLength(1);
    const message = error instanceof Error ? error.message : "";
    expect(message).toContain("en:Timbuktu");
    expect(message).toContain(http.requests[0] ?? "");
  });
});
