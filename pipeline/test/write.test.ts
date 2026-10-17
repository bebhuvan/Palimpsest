import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DossierUnit } from "@palimpsest/contracts";
import {
  BudgetExhausted,
  type ChatArgs,
  type ChatClient,
  type ChatOutcome,
  createChatClient,
} from "@palimpsest/llm";
import {
  CHAPTER_PROMPT,
  type ChapterDraft,
  type DraftParagraph,
  type Drafts,
  type EvidenceSource,
  IN_VIEW_PROMPT,
  type NoteDraft,
  REGISTER_PROMPT,
  type ScoutPlan,
  writeDrafts,
} from "../src/prose";
import { createHttpClient, type HttpClient, HttpError } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";
const WIKIDATA = "https://www.wikidata.org/w/api.php";
const YEAR: DossierUnit = { kind: "year", year: 1543 };

/** A clean, gated note: 74 words, no repeat, its own article text below. */
const NOTE_TEXT =
  "Roxelana advised the sultan through a long season of campaigns. Suleiman trusted her " +
  "judgement in matters of the court, and envoys carried her letters across the sea. She " +
  "funded mosques, baths and schools, drawing on revenues from distant provinces. Her " +
  "influence endured after the fleet returned, shaping the household for years. Traders " +
  "brought silk and spice to the harbour, and scribes copied treaties in three scripts. " +
  "Winter passed quietly, yet the frontier stayed tense.";

/** 221 words, no names or numbers outside the source that carries the same text. */
const LONG_PARAGRAPH = `${Array.from({ length: 221 }, (_, index) => `w${index}`).join(" ")}.`;

const BASE_TEXT: Record<string, string> = {
  Q1: "Roxelana commanded the Suleiman fleet through a long season, and the ships carried grain and timber across the water in 1543. Sailors repaired the hulls while envoys waited on the shore.",
  Q2: "Suleiman besieged Esztergom in 1543 and the garrison surrendered after a short season. Scribes recorded the terms and the army withdrew toward the frontier.",
  Q3: NOTE_TEXT,
  Q4: NOTE_TEXT,
  Q5: NOTE_TEXT,
  Q6: NOTE_TEXT,
};

interface EntityOptions {
  sitelinks?: Record<string, string>;
}

interface ArticleFixture {
  title: string;
  revision: number;
  html: string;
}

interface Scenario {
  entities: Record<string, unknown>;
  articles?: Record<string, ArticleFixture>;
  failures?: Record<string, string>;
}

function entityJson(id: string, options: EntityOptions = {}): Record<string, unknown> {
  const entity: Record<string, unknown> = { id, lastrevid: 7, claims: {} };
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

/** One article per QID, the title being the QID, so the scenario stays readable. */
function fixture(texts: Record<string, string> = BASE_TEXT): Scenario {
  const entities: Record<string, unknown> = {};
  const articles: Record<string, ArticleFixture> = {};
  for (const [qid, text] of Object.entries(texts)) {
    entities[qid] = entityJson(qid, { sitelinks: { enwiki: qid } });
    articles[`en:${qid}`] = article(
      qid,
      `<html><body><section><p>${text}</p></section></body></html>`,
    );
  }
  return { entities, articles };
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

function articleKey(url: string): string {
  const parsed = new URL(url);
  const lang = parsed.hostname.split(".")[0] ?? "";
  const match = /\/w\/rest\.php\/v1\/page\/([^/]+)\/with_html$/.exec(parsed.pathname);
  const title = decodeURIComponent(match?.[1] ?? "").replaceAll("_", " ");
  return `${lang}:${title}`;
}

function restResponse(scenario: Scenario, url: string): Response {
  const fixtureArticle = scenario.articles?.[articleKey(url)];
  if (fixtureArticle === undefined) throw new HttpError(404, url);
  return Response.json({
    key: fixtureArticle.title,
    title: fixtureArticle.title,
    latest: { id: fixtureArticle.revision, timestamp: "2026-01-01T00:00:00Z" },
    license: {
      url: "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
      title: "Creative Commons Attribution-Share Alike 4.0",
    },
    html: fixtureArticle.html,
  });
}

async function bytesOf(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

function fakeHttp(scenario: Scenario): HttpClient {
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
    maxAttempts: 1,
    async sleep() {},
    async getBytes(url) {
      return bytesOf(resolve(url));
    },
  };
}

type ReplyFn = (call: { index: number; user: string }) => unknown;

class ScriptedClient implements ChatClient {
  readonly calls: {
    system: string;
    user: string;
    reasoningEffort: string | null;
    maxTokens: number;
  }[] = [];
  peak = 0;
  private active = 0;

  constructor(private readonly reply: ReplyFn) {}

  async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
    const index = this.calls.length;
    this.calls.push({
      system: args.system,
      user: args.user,
      reasoningEffort: args.reasoningEffort ?? null,
      maxTokens: args.maxTokens,
    });
    this.active += 1;
    this.peak = Math.max(this.peak, this.active);
    try {
      // Yield once so the concurrency limiter's in-flight calls are observable.
      await new Promise<void>((resolve) => queueMicrotask(resolve));
      return {
        value: args.schema.parse(this.reply({ index, user: args.user })),
        usage: { promptTokens: 1, completionTokens: 1, costUsd: null, latencyMs: 1 },
        responseId: `scripted-${index + 1}`,
        model: "scripted",
      };
    } finally {
      this.active -= 1;
    }
  }
}

/** The first evidence label a request offers, so a scripted reply cites real evidence. */
function firstLabel(user: string): string {
  return /\[(e\d+)\]/.exec(user)?.[1] ?? "e1";
}

function classify(user: string): string {
  if (user.includes("In view")) return "inview";
  if (user.includes("register note")) return "register";
  return /dimension "([^"]+)"/.exec(user)?.[1] ?? "other";
}

/** One handler per request kind, each seeing how many times that kind has been called. */
function keyed(
  handlers: Record<string, (attempt: number, label: string) => unknown>,
  fallback: (label: string) => unknown,
): ReplyFn {
  const counts = new Map<string, number>();
  return ({ user }) => {
    const kind = classify(user);
    const attempt = (counts.get(kind) ?? 0) + 1;
    counts.set(kind, attempt);
    const handler = handlers[kind];
    const label = firstLabel(user);
    return handler === undefined ? fallback(label) : handler(attempt, label);
  };
}

function chapter(title: string, text: string, label: string): unknown {
  return { title, paragraphs: [{ text, evidence: [label] }] };
}

function note(label: string): unknown {
  return { paragraphs: [{ text: NOTE_TEXT, evidence: [label] }] };
}

/** The three supported openings In view's gate needs; a test may replace the first. */
const IN_VIEW_TEXTS = [
  "Roxelana held the fleet as winter passed.",
  "Suleiman trusted her judgement in matters of the court.",
  "Traders brought silk and spice to the harbour.",
];

function inView(label: string, first = IN_VIEW_TEXTS[0] ?? "", count = 3): unknown {
  const texts = [first, ...IN_VIEW_TEXTS.slice(1)].slice(0, count);
  return { paragraphs: texts.map((text) => ({ text, evidence: [label] })) };
}

function twoChapters(): ScoutPlan {
  return {
    opening: ["Q3", "Q4"],
    chapters: [
      {
        dimension: "war",
        threads: [{ ids: ["Q1"], note: "The fleet of the season." }],
        featured: ["Q1"],
      },
      { dimension: "science", threads: [{ ids: ["Q2"], note: "One siege." }], featured: [] },
    ],
    curiosities: [],
    flowedIn: [],
    register: ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"],
    normalized: [],
  };
}

function cleanHandlers(): Record<string, (attempt: number, label: string) => unknown> {
  return {
    war: (_attempt, label) =>
      chapter("The fleet of 1543", "Roxelana sailed with the fleet in 1543.", label),
    science: (_attempt, label) => chapter("A siege in 1543", "The siege ended in 1543.", label),
    register: (_attempt, label) => note(label),
    inview: (_attempt, label) => inView(label),
  };
}

const vaults: Vault[] = [];
const roots: string[] = [];

async function runWrite(
  scenario: Scenario,
  plan: ScoutPlan,
  client: ChatClient,
  languages: string[] = ["en"],
): Promise<Drafts> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-write-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  return writeDrafts(
    { vault, http: fakeHttp(scenario), today: TODAY, client },
    YEAR,
    plan,
    languages,
  );
}

/** The first paragraph of a chapter or register draft, for tests that only need one. */
function firstParagraph(draft: ChapterDraft | NoteDraft): DraftParagraph {
  const paragraph = draft.paragraphs[0];
  if (paragraph === undefined) throw new Error("draft has no paragraphs");
  return paragraph;
}

afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

describe("prompts", () => {
  test("carry the house rules from the trial", () => {
    for (const prompt of [CHAPTER_PROMPT, REGISTER_PROMPT, IN_VIEW_PROMPT]) {
      expect(prompt).toContain("facts that appear in the evidence");
      expect(prompt).toContain("hedge");
      expect(prompt).toContain("discovered");
      expect(prompt).toContain("evidence, sources or packets");
      expect(prompt).toContain("Translate");
    }
    expect(CHAPTER_PROMPT).toContain("at most 220 words");
    expect(REGISTER_PROMPT).toContain("60 to 220 words");
    expect(IN_VIEW_PROMPT).toContain("not a retelling");
  });
});

describe("writeDrafts chapters", () => {
  test("writes each chapter, gates it first time and records every cited label", async () => {
    const client = new ScriptedClient(keyed(cleanHandlers(), note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.chapters).toHaveLength(2);
    const war: ChapterDraft | undefined = drafts.chapters[0];
    expect(war?.dimension).toBe("war");
    expect(war?.title).toBe("The fleet of 1543");
    expect(war?.attempts).toBe(1);
    expect(war?.residual).toEqual([]);
    expect(drafts.chapters[1]?.dimension).toBe("science");
    expect(client.calls.every((call) => call.reasoningEffort === "low")).toBe(true);
    if (war === undefined) throw new Error("no war chapter");

    const cited = [
      ...drafts.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.evidence)),
      ...drafts.register.flatMap((draft) => draft.paragraphs.flatMap((p) => p.evidence)),
      ...drafts.inView.flatMap((p) => p.evidence),
    ];
    expect(cited.length).toBeGreaterThan(0);
    for (const label of cited) {
      const source: EvidenceSource | undefined = drafts.evidence[label];
      expect(source).toBeDefined();
      expect(source?.qid).toBeString();
      expect(source?.title).toBeString();
      expect(source?.revision).toBe("11");
    }
    const noteDraft: NoteDraft | undefined = drafts.register[0];
    if (noteDraft === undefined) throw new Error("no register note");
    expect(firstParagraph(noteDraft).evidence).toHaveLength(1);
  });

  test("retries a chapter whose paragraph cites a label not in its packet", async () => {
    const handlers = cleanHandlers();
    handlers.war = (attempt, label) =>
      attempt === 1
        ? {
            title: "Bad",
            paragraphs: [{ text: "Roxelana sailed with the fleet in 1543.", evidence: ["e99"] }],
          }
        : chapter("The fleet of 1543", "Roxelana sailed with the fleet in 1543.", label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.chapters[0]?.attempts).toBe(2);
    expect(drafts.chapters[0]?.residual).toEqual([]);
    expect(client.calls[1]?.user).toContain("e99");
    expect(client.calls[1]?.user).toContain("not in this packet");
  });

  test("a reply that spent its whole budget reasoning is a failed attempt, retried", async () => {
    const handlers = cleanHandlers();
    handlers.war = (attempt, label) => {
      if (attempt === 1) throw new BudgetExhausted("scripted");
      return chapter("The fleet of 1543", "Roxelana sailed with the fleet in 1543.", label);
    };
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.chapters[0]?.attempts).toBe(2);
    expect(drafts.chapters[0]?.residual).toEqual([]);
    expect(client.calls[1]?.user).toContain("ran out of room");
  });

  test("retries a chapter that states a name outside its evidence", async () => {
    const handlers = cleanHandlers();
    handlers.war = (attempt, label) =>
      attempt === 1
        ? chapter("The fleet of 1543", "Hannibal sailed with the fleet in 1543.", label)
        : chapter("The fleet of 1543", "Roxelana sailed with the fleet in 1543.", label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.chapters[0]?.attempts).toBe(2);
    expect(client.calls[1]?.user).toContain("Hannibal");
  });

  test("keeps the best of three attempts and records the residual", async () => {
    const handlers = cleanHandlers();
    handlers.war = (attempt, label) => {
      if (attempt === 1) return chapter("Bad", "Hannibal killed 999 people.", label);
      if (attempt === 2) return chapter("Better", "Hannibal sailed with the fleet in 1543.", label);
      return chapter("Worse", "Roxelana killed 999 people.", label);
    };
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.chapters[0]?.attempts).toBe(3);
    expect(drafts.chapters[0]?.paragraphs[0]?.text).toContain("Hannibal sailed");
    expect(drafts.chapters[0]?.residual).toHaveLength(1);
    expect(drafts.chapters[0]?.residual[0]).toContain("Hannibal");
  });

  test("refuses a paragraph over 220 words and feeds the reason back", async () => {
    const handlers = cleanHandlers();
    handlers.war = (attempt, label) =>
      attempt === 1 ? chapter("Long", LONG_PARAGRAPH, label) : chapter("Short", "w5 w6 w7.", label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(
      fixture({ ...BASE_TEXT, Q1: LONG_PARAGRAPH }),
      twoChapters(),
      client,
    );

    expect(drafts.chapters[0]?.attempts).toBe(2);
    expect(client.calls[1]?.user).toContain("words: 221 outside 1-220");
  });
});

describe("writeDrafts restatement across chapters", () => {
  test("retries the later chapter once when two chapters tell the same fact", async () => {
    const text = "Suleiman captured Esztergom with the fleet in 1543 and the garrison surrendered.";
    const handlers = cleanHandlers();
    handlers.war = (_attempt, label) =>
      chapter("The campaign", "Suleiman captured Esztergom in 1543.", label);
    handlers.science = (attempt, label) =>
      attempt === 1
        ? chapter("Another account", "In 1543 Suleiman took Esztergom.", label)
        : chapter("A siege in 1543", "The siege ended in 1543.", label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(
      fixture({ ...BASE_TEXT, Q1: text, Q2: text }),
      twoChapters(),
      client,
    );

    expect(drafts.chapters[1]?.attempts).toBe(2);
    expect(drafts.chapters[1]?.paragraphs[0]?.text).toContain("siege ended");
    expect(client.calls.some((call) => call.user.includes("restated"))).toBe(true);
    expect(drafts.chapters[1]?.residual).toEqual([]);
  });
});

describe("writeDrafts restatement said verbatim", () => {
  test("retries the later chapter, not the earlier, when both say the same sentence", async () => {
    const text = "Suleiman captured Esztergom with the fleet in 1543 and the garrison surrendered.";
    const same = "Suleiman captured Esztergom in 1543.";
    const handlers = cleanHandlers();
    handlers.war = (_attempt, label) => chapter("The campaign", same, label);
    handlers.science = (attempt, label) =>
      attempt === 1
        ? chapter("Another account", same, label)
        : chapter("A siege in 1543", "The siege ended in 1543.", label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(
      fixture({ ...BASE_TEXT, Q1: text, Q2: text }),
      twoChapters(),
      client,
    );

    expect(drafts.chapters[0]?.attempts).toBe(1);
    expect(drafts.chapters[1]?.attempts).toBe(2);
  });
});

describe("writeDrafts empty drafts", () => {
  test("a chapter reply with no paragraphs is a reason, never a clean draft", async () => {
    const handlers = cleanHandlers();
    const original = handlers.war;
    if (original === undefined) throw new Error("the clean handlers include war");
    handlers.war = (attempt, label) =>
      attempt === 1 ? { title: "The campaign", paragraphs: [] } : original(attempt, label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.chapters[0]?.attempts).toBe(2);
    expect(client.calls.some((call) => call.user.includes("the draft has no paragraphs"))).toBe(
      true,
    );
  });
});

describe("writeDrafts multi-pass", () => {
  test("writes a chapter too heavy for one pass thread by thread, each pass under the limit", async () => {
    // Two items of ~700,000 characters: together over the 1,200,000-character pass limit.
    const heavy = (seed: string) => `${seed} `.repeat(Math.ceil(700_000 / (seed.length + 1)));
    const texts = {
      ...BASE_TEXT,
      Q1: heavy("Roxelana sailed with the fleet in 1543."),
      Q7: heavy("Suleiman besieged Esztergom in 1543."),
    };
    const plan = twoChapters();
    const war = plan.chapters[0];
    if (war === undefined) throw new Error("the plan has a war chapter");
    war.threads = [
      { ids: ["Q1"], note: "The fleet." },
      { ids: ["Q7"], note: "The siege." },
    ];
    const client = new ScriptedClient(keyed(cleanHandlers(), note));
    const drafts = await runWrite(fixture(texts), plan, client);

    const warCalls = client.calls.filter((call) => call.user.includes('dimension "war"'));
    // One pass per thread (a pass whose draft names what its evidence lacks is rightly retried).
    expect(warCalls.some((call) => call.user.includes("- The fleet."))).toBe(true);
    expect(warCalls.some((call) => call.user.includes("- The siege."))).toBe(true);
    expect(
      warCalls.some(
        (call) => call.user.includes("- The fleet.") && call.user.includes("- The siege."),
      ),
    ).toBe(false);
    for (const call of warCalls) expect(call.user.length).toBeLessThan(1_300_000);
    expect(drafts.chapters[0]?.packetChars).toBeGreaterThan(1_200_000);
  }, 60_000);
});

describe("writeDrafts register", () => {
  test("writes a note for every register entry, chapter-thread items included, four at once", async () => {
    const client = new ScriptedClient(keyed(cleanHandlers(), note));
    // The thread items' evidence also carries the note's text, so their notes pass the gates.
    const texts = {
      ...BASE_TEXT,
      Q1: `${BASE_TEXT.Q1} ${NOTE_TEXT}`,
      Q2: `${BASE_TEXT.Q2} ${NOTE_TEXT}`,
    };
    const drafts = await runWrite(fixture(texts), twoChapters(), client);

    expect(drafts.register.map((draft) => draft.qid).sort()).toEqual([
      "Q1",
      "Q2",
      "Q3",
      "Q4",
      "Q5",
      "Q6",
    ]);
    expect(client.peak).toBe(4);
    for (const draft of drafts.register) {
      expect(draft.attempts).toBe(1);
      expect(draft.residual).toEqual([]);
    }
  });
});

describe("writeDrafts In view", () => {
  test("writes In view from the opening packets last, and retries it when gated", async () => {
    const handlers = cleanHandlers();
    handlers.inview = (attempt, label) =>
      attempt === 1 ? inView(label, "Hannibal held the fleet.") : inView(label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.inView).toHaveLength(3);
    expect(drafts.inView[0]?.text).toBe("Roxelana held the fleet as winter passed.");
    const inViewCalls = client.calls.filter((call) => call.user.includes("In view"));
    expect(inViewCalls).toHaveLength(2);
    expect(inViewCalls[0]?.user).toContain("do not retell");
    expect(inViewCalls[1]?.user).toContain("Hannibal");
    expect(client.calls[client.calls.length - 1]?.user).toContain("In view");
  });
});

describe("writeDrafts In view paragraphs", () => {
  test("an In view shorter than three paragraphs is retried with the reason", async () => {
    const handlers = cleanHandlers();
    handlers.inview = (attempt, label) =>
      attempt === 1 ? inView(label, IN_VIEW_TEXTS[0], 2) : inView(label);
    const client = new ScriptedClient(keyed(handlers, note));
    const drafts = await runWrite(fixture(), twoChapters(), client);

    expect(drafts.inView).toHaveLength(3);
    const inViewCalls = client.calls.filter((call) => call.user.includes("In view"));
    expect(inViewCalls).toHaveLength(2);
    expect(inViewCalls[1]?.user).toContain("at least 3 paragraphs");
  });
});

describe.skipIf(!process.env.LIVE)("writeDrafts live", () => {
  test("a two-chapter 1543 plan drafted by Space Bunny", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-write-live-"));
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      const client = createChatClient({
        model: "openrouter/stealth/space-bunny-alpha",
        env: process.env,
        fetch: globalThis.fetch,
      });
      const plan: ScoutPlan = {
        opening: ["Q957263", "Q815184"],
        chapters: [
          {
            dimension: "war",
            threads: [
              {
                ids: ["Q957263", "Q815184"],
                note: "Two 1543 battles: Wayna Daga in the Horn of Africa and the siege of Nice in the Mediterranean.",
              },
            ],
            featured: [],
          },
          {
            dimension: "science",
            threads: [
              {
                ids: ["Q845981", "Q170267"],
                note: "Two 1543 works of science and medicine.",
              },
            ],
            featured: [],
          },
        ],
        curiosities: [],
        flowedIn: [],
        register: ["Q957263", "Q815184", "Q845981", "Q170267"],
        normalized: [],
      };
      const drafts = await writeDrafts(
        { vault, http, today: TODAY, client },
        { kind: "year", year: 1543 },
        plan,
        ["en"],
      );
      for (const chapter of drafts.chapters) {
        const words = chapter.paragraphs.reduce(
          (total, p) => total + p.text.split(/\s+/).length,
          0,
        );
        console.log(
          JSON.stringify({
            title: chapter.title,
            words,
            attempts: chapter.attempts,
            residual: chapter.residual,
          }),
        );
      }
      expect(drafts.chapters).toHaveLength(2);
    } finally {
      vault.close();
      await rm(root, { recursive: true, force: true });
    }
  }, 900_000);
});
