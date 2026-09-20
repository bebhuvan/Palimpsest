// Dossier lane tests (SP4): the evidence packets are chapter-scoped and
// deterministic, and the per-sentence repair loop is the pilot's experiment —
// one refused sentence is rewritten on its own with the gate's reasons, and a
// sentence that stays refused refuses the whole chapter. All network here is
// fake; the cache is a temp dir, so the tests are hermetic.
import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { SnapshotCache } from "../src/cache";
import {
  buildDossierEvidence,
  type DossierSpec,
  dossierCellReasons,
  generateDossierChapter,
  generateDossierRun,
  parseArticleSections,
} from "../src/prose/dossier";
import type { FetchLike } from "../src/sources/wikipedia";

const TMP = join(import.meta.dir, "../../data/raw-test-dossier-lane");

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

const REVID = "1366306458";
const PAGEID = "5646";

const HISTORY = `== History ==
=== 1261–1453: Palaiologan Era and the Fall of Constantinople ===
The city fell to Mehmed II on 29 May 1453 after a siege of fifty-three days.
Justinian I (482-565) died at the city, and the city was the capital of the Roman empire for centuries.
The market of the city traded grain and silk through the Bosporus.
=== 1453–1930: Ottoman era ===
After the conquest the city became an Ottoman capital.
`;

const WIKITEXT = `Constantinople was the capital of the Roman empire.

${HISTORY}
== Culture ==
=== Markets ===
The market of the city traded grain and silk through the Bosporus.

== Religion ==
=== Churches ===
Hagia Sophia served as the great church of the city.

== Education ==
The university of Constantinople taught law and philosophy.
`;

const BARE_WIKITEXT = `Testtown was a small settlement.

== Names ==
Testtown was a small settlement on a river plain. Its name is recorded once in the tax list of 1204. The name means "west field" in the old tongue, and the town kept it through the centuries. The river carried grain to the market, and the town grew around the crossing.
`;

const SPEC: DossierSpec = {
  slug: "constantinople",
  qid: "Q16869",
  name: "Constantinople",
  moment: 1453,
  momentLabel: "the morning of 29 May 1453",
  wikipediaTitle: "Constantinople",
  pinned: ["Justinian I (482–565) — died here (pinned join)"],
};

function wikiFetch(wikitext: string, pageid = PAGEID): FetchLike {
  return async (input) => {
    if (input.includes("action=query")) {
      return new Response(
        JSON.stringify({
          query: {
            pages: [
              { pageid: Number(pageid), title: "Test", revisions: [{ revid: Number(REVID) }] },
            ],
          },
        }),
        { status: 200 },
      );
    }
    return new Response(wikitext, { status: 200 });
  };
}

async function cacheWithArticle(): Promise<SnapshotCache> {
  mkdirSync(TMP, { recursive: true });
  const cache = new SnapshotCache(TMP);
  for (const [recordId, title, wikitext] of [
    [PAGEID, "Wikipedia: Constantinople", WIKITEXT],
    ["9999", "Wikipedia: Testtown", BARE_WIKITEXT],
  ] as const) {
    await cache.put(
      {
        sourceId: "wikipedia",
        recordId,
        title,
        url: "https://en.wikipedia.org/wiki/Test",
        version: REVID,
      },
      new TextEncoder().encode(wikitext),
    );
  }
  return cache;
}

function fakeDispatcher(payloads: unknown[]) {
  const requests: string[] = [];
  let call = 0;
  return {
    requests,
    calls: () => call,
    dispatcher: (request: { body: { messages: Array<{ content: string }> } }) => {
      const user = request.body.messages.at(-1)?.content ?? "";
      requests.push(user);
      const payload = payloads[Math.min(call, payloads.length - 1)];
      call++;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: `resp-${call}`,
            model: "test-model",
            choices: [
              { index: 0, message: { role: "assistant", content: JSON.stringify(payload) } },
            ],
            usage: { prompt_tokens: 100, completion_tokens: 200, total_tokens: 300 },
          }),
          { status: 200 },
        ),
      );
    },
  };
}

/** A cell whose every sentence is inside the people chapter's packet (lead +
 * History + the pinned Justinian join) and inside V1's published bounds. */
const CLEAN_CELL = {
  overview: "Mehmed II took the city on 29 May 1453. Justinian I (482-565) died at the city.",
  shortAnswer:
    "The city fell to Mehmed II after a siege of fifty-three days. After the conquest it became an Ottoman capital.",
  paragraphs: [
    "The city fell to Mehmed II on 29 May 1453 after a siege of fifty-three days. The market of the city traded grain and silk through the Bosporus. Justinian I (482-565) died at the city, and the city was the capital of the Roman empire for centuries.",
    "Grain and silk moved through the Bosporus to the market of the city. The city was the capital of the Roman empire for centuries. After the conquest the city became an Ottoman capital. The siege of the city lasted fifty-three days.",
  ],
};

const REPAIR = { text: "The Roman empire kept its capital at Constantinople." };

/** A cell whose every sentence is inside the bare article's Names packet. */
const BARE_CELL = {
  overview:
    "Testtown was a small settlement on a river plain. Its name is recorded once in the tax list of 1204.",
  shortAnswer:
    "The name means west field in the old tongue, and the town kept it through the centuries.",
  paragraphs: [
    "The river carried grain to the market. The town grew around the crossing, and the name is recorded once in the tax list of 1204. The town kept the name through the centuries. The plain lay beside the river.",
    "The name means west field in the old tongue. The town grew around the crossing on the river. The river carried grain to the market, and the town kept the name through the centuries. The tax list of 1204 records it.",
  ],
};

function laneOpts(dispatcher: unknown) {
  return {
    config: { baseUrl: "https://x", model: "test-model", apiKey: "k" },
    dispatcher: dispatcher as never,
  };
}

describe("parseArticleSections", () => {
  test("keeps each heading with its body and ancestor headings", async () => {
    const { evidenceFromWikitext } = await import("../src/prose/wikitext");
    const sections = parseArticleSections(evidenceFromWikitext(WIKITEXT));
    const churches = sections.find((s) => s.heading === "Churches");
    expect(churches?.ancestors).toEqual(["Religion"]);
    expect(churches?.body).toContain("Hagia Sophia");
    const markets = sections.find((s) => s.heading === "Markets");
    expect(markets?.ancestors).toEqual(["Culture"]);
  });
});

describe("buildDossierEvidence", () => {
  test("builds one chapter-scoped packet per chapter that has a matching section", async () => {
    const cache = await cacheWithArticle();
    const evidence = await buildDossierEvidence(SPEC, cache, wikiFetch(WIKITEXT));
    expect(evidence.revision).toBe(REVID);
    expect(evidence.skipped).toEqual([]);
    expect(evidence.chapters.map((c) => c.id).sort()).toEqual([
      "belief",
      "crisis",
      "exchange",
      "knowledge",
      "people",
      "power-conflict",
      "society",
    ]);
    const belief = evidence.chapters.find((c) => c.id === "belief")!;
    expect(belief.text).toContain("Hagia Sophia served as the great church");
    expect(belief.text).not.toContain("traded grain and silk");
    expect(belief.text).toContain("moment 1453 (the morning of 29 May 1453)");
    expect(belief.checksum).toBe(new Bun.CryptoHasher("sha256").update(belief.text).digest("hex"));
  });

  test("drops sections that begin after the moment (the packet is the pre-moment world)", async () => {
    const cache = await cacheWithArticle();
    const evidence = await buildDossierEvidence(
      { ...SPEC, moment: 1200 },
      cache,
      wikiFetch(WIKITEXT),
    );
    expect(evidence.skipped.map((s) => s.id)).toContain("power-conflict");
    expect(evidence.skipped.find((s) => s.id === "power-conflict")?.reason).toContain(
      "no pinned section",
    );
    // the year-less Culture/Religion/Education sections survive the moment cut
    expect(evidence.chapters.map((c) => c.id)).toContain("belief");
  });

  test("a chapter with no matching section is honestly absent, never invented", async () => {
    const cache = await cacheWithArticle();
    const spec = {
      ...SPEC,
      slug: "testtown",
      name: "Testtown",
      qid: "Q1",
      wikipediaTitle: "Testtown",
    };
    const evidence = await buildDossierEvidence(spec, cache, wikiFetch(BARE_WIKITEXT, "9999"));
    expect(evidence.chapters.map((c) => c.id)).toEqual(["people"]);
    expect(evidence.skipped.map((s) => s.id)).toEqual([
      "power-conflict",
      "belief",
      "knowledge",
      "exchange",
      "society",
      "crisis",
    ]);
  });
});

describe("generateDossierChapter (per-sentence retry)", () => {
  test("repairs a refused sentence on its own and keeps the rest of the cell", async () => {
    const cache = await cacheWithArticle();
    const evidence = await buildDossierEvidence(SPEC, cache, wikiFetch(WIKITEXT));
    const people = evidence.chapters.find((c) => c.id === "people")!;
    expect(dossierCellReasons(CLEAN_CELL, people.text, SPEC.moment)).toEqual([]);
    const badCell = structuredClone(CLEAN_CELL);
    badCell.paragraphs[0] += " Belisarius defended the city in 559.";
    const fake = fakeDispatcher([badCell, REPAIR]);
    const result = await generateDossierChapter(SPEC, people, laneOpts(fake.dispatcher));
    expect(result.sentencesRepaired).toBe(1);
    expect(result.cell.paragraphs[0]).not.toContain("Belisarius");
    expect(result.cell.paragraphs[0]).toContain(REPAIR.text);
    expect(result.attemptsUsed).toBe(2);
    expect(dossierCellReasons(result.cell, people.text, SPEC.moment)).toEqual([]);
    // the repair call was told exactly why the sentence was refused
    expect(fake.requests[1]).toContain("WHY IT WAS REFUSED");
    expect(fake.requests[1]).toContain("unsupported names: Belisarius");
  });

  test("a sentence that stays refused refuses the chapter (no padding, no hand-fix)", async () => {
    const cache = await cacheWithArticle();
    const evidence = await buildDossierEvidence(SPEC, cache, wikiFetch(WIKITEXT));
    const people = evidence.chapters.find((c) => c.id === "people")!;
    const badCell = structuredClone(CLEAN_CELL);
    badCell.paragraphs[0] += " Belisarius defended the city in 559.";
    const fake = fakeDispatcher([badCell, { text: "Belisarius defended the city in 559." }]);
    await expect(generateDossierChapter(SPEC, people, laneOpts(fake.dispatcher))).rejects.toThrow(
      /sentence refused after repair/,
    );
    expect(fake.calls()).toBe(3); // one cell call + two repair attempts
  });

  test("an out-of-shape cell is retried whole before any sentence repair", async () => {
    const cache = await cacheWithArticle();
    const evidence = await buildDossierEvidence(SPEC, cache, wikiFetch(WIKITEXT));
    const people = evidence.chapters.find((c) => c.id === "people")!;
    const shortCell = {
      overview: "Short.",
      shortAnswer: "Also short.",
      paragraphs: ["Too short.", "Also too short."],
    };
    const fake = fakeDispatcher([shortCell, CLEAN_CELL]);
    const result = await generateDossierChapter(SPEC, people, laneOpts(fake.dispatcher));
    expect(result.attemptsUsed).toBe(2);
    expect(fake.requests[1]).toContain("Your previous answer was refused");
  });

  test("a chapter whose evidence cannot be fetched is recorded, never guessed", async () => {
    const cache = await cacheWithArticle();
    const failing: FetchLike = async () => new Response("boom", { status: 500 });
    const run = await generateDossierRun([SPEC], TMP, {
      config: { baseUrl: "https://x", model: "test-model", apiKey: "k" },
      dispatcher: fakeDispatcher([CLEAN_CELL]).dispatcher as never,
      cache,
      fetchImpl: failing,
    });
    expect(run.cells).toEqual([]);
    expect(run.skipped.length).toBe(7);
    expect(run.skipped.every((s) => s.slug === "constantinople")).toBe(true);
    expect(run.skipped[0]?.reason).toContain("evidence:");
  });
});

describe("generateDossierRun", () => {
  test("records a chapter that has no section as skipped and ships the rest", async () => {
    const cache = await cacheWithArticle();
    const spec = {
      ...SPEC,
      slug: "testtown",
      name: "Testtown",
      qid: "Q1",
      wikipediaTitle: "Testtown",
      pinned: [],
    };
    const run = await generateDossierRun([spec], TMP, {
      config: { baseUrl: "https://x", model: "test-model", apiKey: "k" },
      dispatcher: fakeDispatcher([BARE_CELL]).dispatcher as never,
      cache,
      fetchImpl: wikiFetch(BARE_WIKITEXT, "9999"),
    });
    expect(run.format).toBe("palimpsest-place-dossier-run-v1");
    expect(run.cells.map((c) => c.chapterId)).toEqual(["people"]);
    expect(run.skipped.map((s) => s.chapterId)).toEqual([
      "power-conflict",
      "belief",
      "knowledge",
      "exchange",
      "society",
      "crisis",
    ]);
    expect(run.usage.promptTokens).toBeGreaterThan(0);
  });
});

describe("repeated-sentence repair (ordinal anchoring)", () => {
  test("a sentence repeated within one field is repaired at its own occurrence", async () => {
    const cache = await cacheWithArticle();
    const evidence = await buildDossierEvidence(SPEC, cache, wikiFetch(WIKITEXT));
    const people = evidence.chapters.find((c) => c.id === "people")!;
    const repeated = structuredClone(CLEAN_CELL);
    // the SAME sentence twice in one paragraph: text matching alone would
    // replace both copies and recreate the duplicate
    repeated.paragraphs[0] = repeated.paragraphs[0]!.replace(
      "The market of the city traded grain and silk through the Bosporus.",
      "The market of the city traded grain and silk through the Bosporus. The market of the city traded grain and silk through the Bosporus.",
    );
    const fake = fakeDispatcher([repeated, REPAIR]);
    const result = await generateDossierChapter(SPEC, people, laneOpts(fake.dispatcher));
    expect(result.sentencesRepaired).toBe(1);
    const paragraph = result.cell.paragraphs[0]!;
    expect(
      paragraph.split("The market of the city traded grain and silk through the Bosporus.").length -
        1,
    ).toBe(1);
    expect(paragraph).toContain(REPAIR.text);
    expect(dossierCellReasons(result.cell, people.text, SPEC.moment)).toEqual([]);
  });
});

describe("moment cut and packet caps", () => {
  const BCE_WIKITEXT = `Testtown was a settlement.

== History ==
=== 500 BC: The first walls ===
The first walls were raised in 500 BC.
=== 300 BC: The later town ===
A later town grew outside the walls.
`;

  test("BCE heading years are compared as negative years against the moment", async () => {
    const cache = await cacheWithArticle();
    const spec = {
      ...SPEC,
      slug: "testtown",
      name: "Testtown",
      qid: "Q1",
      moment: -400,
      wikipediaTitle: "Testtown",
    };
    await cache.put(
      {
        sourceId: "wikipedia",
        recordId: "7777",
        title: "Wikipedia: Testtown",
        url: "https://en.wikipedia.org/wiki/Testtown",
        version: REVID,
      },
      new TextEncoder().encode(BCE_WIKITEXT),
    );
    const evidence = await buildDossierEvidence(spec, cache, wikiFetch(BCE_WIKITEXT, "7777"));
    const people = evidence.chapters.find((c) => c.id === "people")!;
    expect(people.text).toContain("first walls");
    expect(people.text).not.toContain("later town");
  });

  test("an over-budget section is trimmed toward the moment, not the opening", async () => {
    const filler = Array.from(
      { length: 220 },
      (_, i) => `Filler line ${i} of the long section.`,
    ).join("\n");
    const long = `Testtown was a settlement.

== History ==
=== 1300: The long century ===
HEADMARKER the opening of the section.
${filler}
TAILMARKER the section's close.
`;
    mkdirSync(TMP, { recursive: true });
    const cache = new SnapshotCache(TMP);
    await cache.put(
      {
        sourceId: "wikipedia",
        recordId: "8888",
        title: "Wikipedia: Testtown",
        url: "https://en.wikipedia.org/wiki/Testtown",
        version: REVID,
      },
      new TextEncoder().encode(long),
    );
    const spec = {
      ...SPEC,
      slug: "testtown",
      name: "Testtown",
      qid: "Q1",
      wikipediaTitle: "Testtown",
    };
    const evidence = await buildDossierEvidence(spec, cache, wikiFetch(long, "8888"));
    const people = evidence.chapters.find((c) => c.id === "people")!;
    expect(people.text).not.toContain("HEADMARKER");
    expect(people.text).toContain("TAILMARKER");
  });
});

describe("media residue filtering (the SP4 evidence-hygiene fix)", () => {
  test("caption-first embeds and prefix residue are dropped; prose is not", async () => {
    const { evidenceFromWikitext } = await import("../src/prose/wikitext");
    const residue = [
      "thumb|upright=1.3|Aerial view of the city",
      "The caption comes first|thumb",
      "220px|A framed view",
      "File:Coin.jpg|alt=Coin",
    ].join("\n");
    const prose = [
      "The city traded grain and silk through the Bosporus.",
      "A sentence that mentions a thumb, in passing.",
    ].join("\n");
    const text = evidenceFromWikitext(`${residue}\n${prose}`);
    expect(text).not.toContain("Aerial view");
    expect(text).not.toContain("caption comes first");
    expect(text).not.toContain("framed view");
    expect(text).not.toContain("Coin.jpg");
    expect(text).toContain("traded grain and silk");
    expect(text).toContain("mentions a thumb, in passing");
  });
});
