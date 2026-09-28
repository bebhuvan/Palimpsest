import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Qid } from "@palimpsest/contracts";
import { buildPacket, type Packet, type PacketEntry } from "../src/packets";
import { createHttpClient, type HttpClient, HttpError } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";
const WIKIDATA = "https://www.wikidata.org/w/api.php";

interface EntityOptions {
  /** Wikidata site key (enwiki) → article title, as wbgetentities reports sitelinks. */
  sitelinks?: Record<string, string>;
  label?: string;
}

interface ArticleFixture {
  title: string;
  revision: number;
  html: string;
}

interface Scenario {
  /** Raw wbgetentities objects keyed by QID; every candidate needs one. */
  entities: Record<string, unknown>;
  /** Articles keyed "lang:title", the exact sitelink target the entity names. */
  articles?: Record<string, ArticleFixture>;
  /** A "lang:title" key whose fetch fails with the given message. */
  failures?: Record<string, string>;
}

function entityJson(id: string, options: EntityOptions = {}): Record<string, unknown> {
  const entity: Record<string, unknown> = { id, lastrevid: 7, claims: {} };
  if (options.label !== undefined) entity.labels = { en: { value: options.label } };
  if (options.sitelinks !== undefined) {
    entity.sitelinks = Object.fromEntries(
      Object.entries(options.sitelinks).map(([site, title]) => [site, { title }]),
    );
  }
  return entity;
}

function article(title: string, html: string, revision = 11): ArticleFixture {
  return { title, revision, html };
}

interface FakeHttp extends HttpClient {
  requests: string[];
}

async function bytesOf(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

function wikidataResponse(scenario: Scenario, url: string): Response {
  const ids = (new URL(url).searchParams.get("ids") ?? "").split("|");
  const entities: Record<string, unknown> = {};
  for (const id of ids) {
    const entity = scenario.entities[id];
    if (entity === undefined) throw new Error(`test scenario has no entity ${id}`);
    entities[id] = entity;
  }
  return Response.json({ entities });
}

/** The "lang:title" key a Wikipedia REST url names, with underscores decoded back to spaces. */
function articleKey(url: string): string {
  const parsed = new URL(url);
  const lang = parsed.hostname.split(".")[0] ?? "";
  const match = /\/w\/rest\.php\/v1\/page\/([^/]+)\/with_html$/.exec(parsed.pathname);
  const title = decodeURIComponent(match?.[1] ?? "").replaceAll("_", " ");
  return `${lang}:${title}`;
}

function restResponse(scenario: Scenario, url: string): Response {
  const key = articleKey(url);
  const fixture = scenario.articles?.[key];
  if (fixture === undefined) throw new HttpError(404, url);
  return Response.json({
    key: fixture.title,
    title: fixture.title,
    latest: { id: fixture.revision, timestamp: "2026-01-01T00:00:00Z" },
    license: {
      url: "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
      title: "Creative Commons Attribution-Share Alike 4.0",
    },
    html: fixture.html,
  });
}

function fakeHttp(scenario: Scenario): FakeHttp {
  const requests: string[] = [];
  const resolve = (url: string): Response => {
    if (url.startsWith(WIKIDATA)) return wikidataResponse(scenario, url);
    if (url.includes(".wikipedia.org/w/rest.php/v1/page/")) {
      const failure = scenario.failures?.[articleKey(url)];
      if (failure !== undefined) throw new Error(failure);
      return restResponse(scenario, url);
    }
    throw new HttpError(404, url);
  };
  return {
    requests,
    maxAttempts: 1,
    async sleep() {},
    async getBytes(url) {
      requests.push(url);
      return bytesOf(resolve(url));
    },
  };
}

const vaults: Vault[] = [];
const roots: string[] = [];

async function run(
  scenario: Scenario,
  candidates: { qid: Qid }[],
  languages: string[],
): Promise<Packet> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-packets-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  return buildPacket({ vault, http: fakeHttp(scenario), today: TODAY }, candidates, languages);
}

afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

function entryOf(packet: Packet, qid: Qid, lang: string): PacketEntry {
  const entry = packet.entries.find(
    (candidate) => candidate.qid === qid && candidate.lang === lang,
  );
  if (entry === undefined) throw new Error(`no entry for ${qid}/${lang}`);
  return entry;
}

describe("buildPacket", () => {
  test("renders sections, paragraphs and nested items with ancestor context", async () => {
    const html =
      "<html><body>" +
      "<section><p>Lead text.</p></section>" +
      "<section><h2>History</h2><p>First para.</p><ul>" +
      "<li>March 7 –<ul><li>probable<ul><li>Copernicus dies.</li></ul></li></ul></li>" +
      "</ul></section>" +
      "</body></html>";
    const packet = await run(
      {
        entities: { Q1: entityJson("Q1", { sitelinks: { enwiki: "Article" } }) },
        articles: { "en:Article": article("Article", html) },
      },
      [{ qid: "Q1" }],
      ["en"],
    );

    const entry = entryOf(packet, "Q1", "en");
    expect(entry).toMatchObject({
      label: "e1",
      qid: "Q1",
      lang: "en",
      title: "Article",
      revision: "11",
    });
    expect(entry.text).toBe(
      [
        "Lead text.",
        "## History",
        "First para.",
        "March 7 –",
        "March 7 – › probable",
        "March 7 – › probable › Copernicus dies.",
      ].join("\n"),
    );
  });

  test("keeps a 60,000-character article whole, with no truncation", async () => {
    const body = "x".repeat(60_000);
    const html = `<html><body><section><p>${body}</p></section></body></html>`;
    const packet = await run(
      {
        entities: { Q1: entityJson("Q1", { sitelinks: { enwiki: "Long" } }) },
        articles: { "en:Long": article("Long", html) },
      },
      [{ qid: "Q1" }],
      ["en"],
    );

    const entry = entryOf(packet, "Q1", "en");
    expect(entry.text).toBe(body);
    expect(packet.stats.chars).toBe(60_000);
  });

  test("fetches only languages with a sitelink and reports the absent ones", async () => {
    const packet = await run(
      {
        entities: {
          Q1: entityJson("Q1", { sitelinks: { enwiki: "En", zhwiki: "Zh" } }),
          Q2: entityJson("Q2", {}),
        },
        articles: {
          "en:En": article("En", "<section><p>English.</p></section>"),
          "zh:Zh": article("Zh", "<section><p>中文。</p></section>"),
        },
      },
      [{ qid: "Q1" }, { qid: "Q2" }],
      ["en", "zh", "ar", "es"],
    );

    expect(packet.entries.map((entry) => `${entry.qid}:${entry.lang}`)).toEqual(["Q1:en", "Q1:zh"]);
    expect(packet.missing).toEqual([
      { qid: "Q1", lang: "ar", reason: "no-article" },
      { qid: "Q1", lang: "es", reason: "no-article" },
      { qid: "Q2", lang: "en", reason: "no-article" },
      { qid: "Q2", lang: "zh", reason: "no-article" },
      { qid: "Q2", lang: "ar", reason: "no-article" },
      { qid: "Q2", lang: "es", reason: "no-article" },
    ]);
    expect(packet.stats.languages).toEqual({ en: 1, zh: 1 });
  });

  test("assigns labels in output order stably across identical builds", async () => {
    const scenario: Scenario = {
      entities: {
        Q1: entityJson("Q1", { sitelinks: { enwiki: "A en", zhwiki: "A zh" } }),
        Q2: entityJson("Q2", { sitelinks: { enwiki: "B en" } }),
      },
      articles: {
        "en:A en": article("A en", "<section><p>Alpha.</p></section>"),
        "zh:A zh": article("A zh", "<section><p>甲。</p></section>"),
        "en:B en": article("B en", "<section><p>Bravo.</p></section>"),
      },
    };
    const first = await run(scenario, [{ qid: "Q1" }, { qid: "Q2" }], ["en", "zh"]);
    const second = await run(scenario, [{ qid: "Q1" }, { qid: "Q2" }], ["en", "zh"]);

    expect(first.entries.map((entry) => [entry.label, entry.qid, entry.lang])).toEqual([
      ["e1", "Q1", "en"],
      ["e2", "Q1", "zh"],
      ["e3", "Q2", "en"],
    ]);
    expect(second.entries.map((entry) => entry.label)).toEqual(["e1", "e2", "e3"]);
  });

  test("stats count chars, entries, languages and chars per candidate", async () => {
    const en = "A".repeat(100);
    const zh = "甲".repeat(40);
    const other = "B".repeat(70);
    const packet = await run(
      {
        entities: {
          Q1: entityJson("Q1", { sitelinks: { enwiki: "A en", zhwiki: "A zh" } }),
          Q2: entityJson("Q2", { sitelinks: { enwiki: "B en" } }),
        },
        articles: {
          "en:A en": article("A en", `<section><p>${en}</p></section>`),
          "zh:A zh": article("A zh", `<section><p>${zh}</p></section>`),
          "en:B en": article("B en", `<section><p>${other}</p></section>`),
        },
      },
      [{ qid: "Q1" }, { qid: "Q2" }],
      ["en", "zh"],
    );

    expect(packet.stats).toEqual({
      chars: 210,
      entries: 3,
      languages: { en: 2, zh: 1 },
      perCandidate: { Q1: 140, Q2: 70 },
    });
  });

  test("reports a failing fetch with its message and keeps building", async () => {
    const packet = await run(
      {
        entities: {
          Q1: entityJson("Q1", { sitelinks: { enwiki: "A" } }),
          Q2: entityJson("Q2", { sitelinks: { enwiki: "B", zhwiki: "B zh" } }),
        },
        articles: {
          "en:A": article("A", "<section><p>Alpha.</p></section>"),
          "en:B": article("B", "<section><p>Bravo.</p></section>"),
        },
        failures: { "zh:B zh": "HTTP 503 from zh:B zh" },
      },
      [{ qid: "Q1" }, { qid: "Q2" }],
      ["en", "zh"],
    );

    expect(packet.entries.map((entry) => `${entry.qid}:${entry.lang}`)).toEqual(["Q1:en", "Q2:en"]);
    expect(packet.missing).toEqual([
      { qid: "Q1", lang: "zh", reason: "no-article" },
      { qid: "Q2", lang: "zh", reason: "HTTP 503 from zh:B zh" },
    ]);
  });
});

describe("buildPacket gaps and identities", () => {
  const prose = "<html><body><section><p>Real prose about the subject.</p></section></body></html>";

  test("reports a deleted item as deleted and gives it zero characters", async () => {
    const packet = await run(
      { entities: { Q5: { id: "Q5", missing: "" } } },
      [{ qid: "Q5" }],
      ["en"],
    );
    expect(packet.missing).toEqual([{ qid: "Q5", lang: "en", reason: "deleted" }]);
    expect(packet.stats.perCandidate).toEqual({ Q5: 0 });
  });

  test("reports an article that extracts to nothing instead of adding an empty entry", async () => {
    const scaffolding =
      '<html><body><section><table class="navbox"><tr><td>nav</td></tr></table></section></body></html>';
    const packet = await run(
      {
        entities: { Q1: entityJson("Q1", { sitelinks: { enwiki: "Empty" } }) },
        articles: { "en:Empty": article("Empty", scaffolding) },
      },
      [{ qid: "Q1" }],
      ["en"],
    );
    expect(packet.entries).toEqual([]);
    expect(packet.missing).toEqual([{ qid: "Q1", lang: "en", reason: "no-text" }]);
  });

  test("collapses a language asked for twice", async () => {
    const packet = await run(
      {
        entities: { Q1: entityJson("Q1", { sitelinks: { enwiki: "Thing" } }) },
        articles: { "en:Thing": article("Thing", prose) },
      },
      [{ qid: "Q1" }],
      ["en", "en"],
    );
    expect(packet.entries).toHaveLength(1);
  });

  test("reads a merged item under the item it now redirects to", async () => {
    const packet = await run(
      {
        entities: { Q1: entityJson("Q9", { sitelinks: { enwiki: "Merged" } }) },
        articles: { "en:Merged": article("Merged", prose) },
      },
      [{ qid: "Q1" }],
      ["en"],
    );
    expect(packet.entries.map((entry) => [entry.qid, entry.title])).toEqual([["Q1", "Merged"]]);
  });
});

describe.skipIf(!process.env.LIVE)("buildPacket live", () => {
  test("Q619 and Q170267: en articles over 20,000 chars in en/zh/ar/es", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-packets-live-"));
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      const packet = await buildPacket(
        { vault, http, today: TODAY },
        [{ qid: "Q619" }, { qid: "Q170267" }],
        ["en", "zh", "ar", "es"],
      );

      console.log(JSON.stringify(packet.stats));
      const copernicus = packet.entries.find(
        (entry) => entry.qid === "Q619" && entry.lang === "en",
      );
      const vesalius = packet.entries.find(
        (entry) => entry.qid === "Q170267" && entry.lang === "en",
      );
      expect(copernicus?.text.length ?? 0).toBeGreaterThan(20_000);
      expect(vesalius?.text.length ?? 0).toBeGreaterThan(20_000);
    } finally {
      vault.close();
      await rm(root, { recursive: true, force: true });
    }
  }, 600_000);
});
