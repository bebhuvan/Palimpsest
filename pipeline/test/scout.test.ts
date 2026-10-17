import { describe, expect, test } from "bun:test";
import type { Dimension, DossierUnit, HistoricalDate, Qid, Region } from "@palimpsest/contracts";
import {
  BudgetExhausted,
  type ChatArgs,
  type ChatClient,
  type ChatOutcome,
  createChatClient,
} from "@palimpsest/llm";
import type { Candidate, TaggedCandidate } from "../src/graph";
import {
  runScout,
  SCOUT_PROMPT,
  type ScoutIndex,
  type ScoutPlan,
  ScoutRejected,
  scoutIndex,
} from "../src/prose";

const YEAR: DossierUnit = { kind: "year", year: 1543 };
const DIMENSIONS: readonly Dimension[] = ["war", "science", "art", "faith"];

/** A candidate with only the fields a scout test cares about, placed on purpose. */
function tagged(
  qid: string,
  region: Region | undefined,
  options: {
    label?: string;
    via?: Candidate["via"];
    p31?: Qid[];
    dates?: Candidate["dates"];
    mentions?: Candidate["mentions"];
  } = {},
): TaggedCandidate {
  const candidate: TaggedCandidate = {
    qid,
    sitelinks: 1,
    p31: options.p31 ?? [],
    via: options.via ?? [],
    mentions: options.mentions ?? [],
    dates: options.dates ?? [],
    region,
    era: "early-modern",
  };
  if (options.label !== undefined) candidate.label = options.label;
  return candidate;
}

function mention(lang: string, text: string): Candidate["mentions"][number] {
  return { lang, section: null, text, start: 0, end: text.length, context: [] };
}

function date(
  via: Candidate["dates"][number]["via"],
  value: HistoricalDate,
): Candidate["dates"][number] {
  return { via, date: { ok: true, date: value } };
}

interface Thread {
  ids: string[];
  note: string;
}

interface Chapter {
  dimension: string;
  threads: Thread[];
  featured: string[];
}

interface Selection {
  opening: string[];
  chapters: Chapter[];
  curiosities: string[];
  flowedIn: string[];
  register: string[];
}

function jsonReply(selection: Selection): string {
  return JSON.stringify(selection);
}

/** A scripted reply standing for a model that spent its whole budget reasoning. */
const BUDGET_SPENT = "__budget_spent__";

class ScriptedClient implements ChatClient {
  readonly calls: { system: string; user: string; maxTokens: number }[] = [];

  constructor(private readonly replies: readonly string[]) {}

  async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
    this.calls.push({ system: args.system, user: args.user, maxTokens: args.maxTokens });
    const reply = this.replies[this.calls.length - 1];
    if (reply === undefined) throw new Error("scripted client ran out of replies");
    if (reply === BUDGET_SPENT) throw new BudgetExhausted("scripted");
    return {
      value: args.schema.parse(JSON.parse(reply)),
      usage: { promptTokens: 1, completionTokens: 1, costUsd: null, latencyMs: 1 },
      responseId: `scripted-${this.calls.length}`,
      model: "scripted",
    };
  }
}

describe("scoutIndex", () => {
  test("numbers candidates c1.. in harvest order and maps each id to its QID", () => {
    const index = scoutIndex([tagged("Q1", "europe"), tagged("Q2", "east-asia")]);

    expect(index.lines).toHaveLength(2);
    expect(index.byId.get("c1")).toBe("Q1");
    expect(index.byId.get("c2")).toBe("Q2");
    expect(index.lines[0]).toStartWith("c1 | ");
  });

  test("names a person by P31 Q5 and everything else an item, plus the via kinds", () => {
    const index = scoutIndex([
      tagged("Q1", "europe", { label: "Vesalius", p31: ["Q5"], via: ["born"] }),
      tagged("Q2", "europe", { label: "Fabrica", via: ["published"] }),
    ]);

    expect(index.lines[0]).toContain("born, person");
    expect(index.lines[1]).toContain("published, item");
  });

  test("prints the date at the precision the evidence carries", () => {
    const index = scoutIndex([
      tagged("Q1", "europe", {
        dates: [date("born", { year: 1350, precision: "decade", calendar: "gregorian" })],
      }),
    ]);

    expect(index.lines[0]).toContain("1350s");
  });

  test("names the region label, or unknown when the candidate has no point", () => {
    const index = scoutIndex([tagged("Q1", "europe"), tagged("Q2", undefined)]);

    expect(index.lines[0]).toContain("Europe");
    expect(index.lines[1]).toContain("unknown");
  });

  test("truncates the first mention to 200 characters and names its language", () => {
    const index = scoutIndex([
      tagged("Q1", "europe", { mentions: [mention("zh", "甲".repeat(260))] }),
    ]);

    const line = index.lines[0] ?? "";
    expect(line).toContain("zh: ");
    expect(line).toContain("甲".repeat(200));
    expect(line).not.toContain("甲".repeat(201));
  });
});

const STANDARD = [
  tagged("Q1", "europe"),
  tagged("Q2", "europe"),
  tagged("Q3", "europe"),
  tagged("Q4", "europe"),
];

function validSelection(): Selection {
  return {
    opening: ["c1", "c2"],
    chapters: [
      {
        dimension: "war",
        threads: [{ ids: ["c1", "c2"], note: "Two battles of one campaign." }],
        featured: ["c1"],
      },
      { dimension: "science", threads: [{ ids: ["c3"], note: "One discovery." }], featured: [] },
    ],
    curiosities: ["c4"],
    flowedIn: ["c4"],
    register: ["c1", "c2", "c3"],
  };
}

async function rejected(
  replies: string[],
  candidates: TaggedCandidate[] = STANDARD,
): Promise<{ client: ScriptedClient; error: ScoutRejected }> {
  // Every attempt the scout makes gets the last scripted reply again, so a test names the bad
  // reply once or twice and still sees the scout give up after its last attempt.
  const padded = [...replies, ...Array(3).fill(replies.at(-1) ?? "")].slice(0, 3);
  const client = new ScriptedClient(padded);
  const index: ScoutIndex = scoutIndex(candidates);
  const error = await runScout(client, YEAR, index, DIMENSIONS).catch((cause: unknown) => cause);
  if (!(error instanceof ScoutRejected)) throw new Error("expected a ScoutRejected");
  return { client, error };
}

describe("runScout", () => {
  test("maps a valid selection's short ids back to QIDs in one call", async () => {
    const client = new ScriptedClient([jsonReply(validSelection())]);

    const plan: ScoutPlan = await runScout(client, YEAR, scoutIndex(STANDARD), DIMENSIONS);

    expect(plan.opening).toEqual(["Q1", "Q2"]);
    expect(plan.chapters[0]?.dimension).toBe("war");
    expect(plan.chapters[0]?.threads[0]?.ids).toEqual(["Q1", "Q2"]);
    expect(plan.chapters[0]?.featured).toEqual(["Q1"]);
    expect(plan.chapters[1]?.dimension).toBe("science");
    expect(plan.curiosities).toEqual(["Q4"]);
    expect(plan.flowedIn).toEqual(["Q4"]);
    expect(plan.register).toEqual(["Q1", "Q2", "Q3"]);
    expect(client.calls).toHaveLength(1);
  });

  test("a reply that spent its budget reasoning is retried, not fatal", async () => {
    const client = new ScriptedClient([BUDGET_SPENT, jsonReply(validSelection())]);

    const plan = await runScout(client, YEAR, scoutIndex(STANDARD), DIMENSIONS);

    expect(plan.opening).toEqual(["Q1", "Q2"]);
    expect(client.calls[1]?.user).toContain("ran out of room");
  });

  test("a plan that omits featured, curiosities and flowedIn features nothing, in one call", async () => {
    const { curiosities: _c, flowedIn: _f, ...rest } = validSelection();
    const bare = {
      ...rest,
      chapters: rest.chapters.map(({ featured: _x, ...chapter }) => chapter),
    };
    const client = new ScriptedClient([JSON.stringify(bare)]);

    const plan = await runScout(client, YEAR, scoutIndex(STANDARD), DIMENSIONS);

    expect(plan.chapters.map((chapter) => chapter.featured)).toEqual([[], []]);
    expect(plan.curiosities).toEqual([]);
    expect(plan.flowedIn).toEqual([]);
    expect(client.calls).toHaveLength(1);
  });

  test("rejects an unknown candidate id, retries with the reason, then throws", async () => {
    const bad: Selection = {
      opening: ["c9"],
      chapters: [{ dimension: "war", threads: [{ ids: ["c9"], note: "x" }], featured: [] }],
      curiosities: [],
      flowedIn: [],
      register: ["c9"],
    };

    const { client, error } = await rejected([jsonReply(bad), jsonReply(bad)]);

    expect(client.calls).toHaveLength(3);
    expect(client.calls[0]?.user).not.toContain("rejected");
    expect(client.calls[1]?.user).toContain('unknown candidate "c9"');
    expect(error.reasons.some((reason) => reason.includes('unknown candidate "c9"'))).toBe(true);
  });

  test("rejects an unknown dimension", async () => {
    const bad = validSelection();
    bad.chapters[0]!.dimension = "mythology";

    const { error } = await rejected([jsonReply(bad), jsonReply(bad)]);

    expect(error.reasons.some((reason) => reason.includes("mythology"))).toBe(true);
  });

  test("rejects a dimension that appears in two chapters", async () => {
    const bad: Selection = {
      opening: ["c1"],
      chapters: [
        { dimension: "war", threads: [{ ids: ["c1"], note: "a" }], featured: [] },
        { dimension: "war", threads: [{ ids: ["c2"], note: "b" }], featured: [] },
      ],
      curiosities: [],
      flowedIn: [],
      register: ["c1", "c2"],
    };

    const { error } = await rejected([jsonReply(bad), jsonReply(bad)]);

    expect(
      error.reasons.some(
        (reason) => reason.includes('dimension "war"') && reason.includes("chapters"),
      ),
    ).toBe(true);
  });

  test("rejects a thread that has become a list", async () => {
    const many = Array.from({ length: 16 }, (_, index) => tagged(`Q${index + 1}`, "europe"));
    const dump: Selection = {
      opening: ["c1"],
      chapters: [
        {
          dimension: "war",
          threads: [{ ids: many.map((_, index) => `c${index + 1}`), note: "everything" }],
          featured: [],
        },
      ],
      curiosities: [],
      flowedIn: [],
      register: [],
    };
    const { error } = await rejected([jsonReply(dump), jsonReply(dump)], many);
    expect(error.reasons.some((reason) => reason.includes("16 items"))).toBe(true);
  });

  test("removes a chapter the no-repeat rule emptied, and says so", async () => {
    const emptied: Selection = {
      opening: ["c1"],
      chapters: [
        { dimension: "war", threads: [{ ids: ["c1"], note: "a" }], featured: [] },
        { dimension: "science", threads: [{ ids: ["c1"], note: "b" }], featured: [] },
      ],
      curiosities: [],
      flowedIn: [],
      register: ["c1"],
    };
    const plan = await runScout(
      new ScriptedClient([jsonReply(emptied)]),
      YEAR,
      scoutIndex(STANDARD),
      DIMENSIONS,
    );
    expect(plan.chapters.map((chapter) => chapter.dimension)).toEqual(["war"]);
    expect(plan.normalized).toContain('chapter "science" had nothing left and was removed');
  });

  test("keeps a candidate in its first chapter only, and says so", async () => {
    const twice: Selection = {
      opening: ["c1"],
      chapters: [
        { dimension: "war", threads: [{ ids: ["c1", "c2"], note: "a" }], featured: [] },
        { dimension: "science", threads: [{ ids: ["c2", "c3"], note: "b" }], featured: [] },
      ],
      curiosities: [],
      flowedIn: [],
      register: ["c1", "c2", "c3"],
    };
    const plan = await runScout(
      new ScriptedClient([jsonReply(twice)]),
      YEAR,
      scoutIndex(STANDARD),
      DIMENSIONS,
    );
    expect(plan.chapters[1]?.threads[0]?.ids).toEqual(["Q3"]);
    expect(plan.normalized.some((note) => note.includes("c2") && note.includes("science"))).toBe(
      true,
    );
  });

  test("adds a featured item to its chapter's first thread", async () => {
    const featuredOutside: Selection = {
      opening: ["c1"],
      chapters: [{ dimension: "war", threads: [{ ids: ["c1"], note: "a" }], featured: ["c2"] }],
      curiosities: [],
      flowedIn: [],
      register: ["c1", "c2"],
    };
    const plan = await runScout(
      new ScriptedClient([jsonReply(featuredOutside)]),
      YEAR,
      scoutIndex(STANDARD),
      DIMENSIONS,
    );
    expect(plan.chapters[0]?.threads[0]?.ids).toEqual(["Q1", "Q2"]);
    expect(plan.chapters[0]?.featured).toEqual(["Q2"]);
  });

  test("trims a thread note longer than 200 characters instead of rejecting the plan", async () => {
    const long: Selection = {
      opening: ["c1"],
      chapters: [
        {
          dimension: "war",
          threads: [{ ids: ["c1"], note: "word ".repeat(50).trim() }],
          featured: [],
        },
      ],
      curiosities: [],
      flowedIn: [],
      register: ["c1"],
    };
    const plan = await runScout(
      new ScriptedClient([jsonReply(long)]),
      YEAR,
      scoutIndex(STANDARD),
      DIMENSIONS,
    );
    const note = plan.chapters[0]?.threads[0]?.note ?? "";
    expect(note.length).toBeLessThanOrEqual(200);
    expect(note.endsWith("word")).toBe(true);
    expect(plan.normalized.some((entry) => entry.includes("trimmed"))).toBe(true);
  });

  test("adds every thread item to the register", async () => {
    const thin: Selection = {
      opening: ["c1"],
      chapters: [{ dimension: "war", threads: [{ ids: ["c1", "c2"], note: "a" }], featured: [] }],
      curiosities: [],
      flowedIn: [],
      register: ["c1"],
    };
    const plan = await runScout(
      new ScriptedClient([jsonReply(thin)]),
      YEAR,
      scoutIndex(STANDARD),
      DIMENSIONS,
    );
    expect(plan.register).toEqual(["Q1", "Q2"]);
    expect(plan.normalized).toContain("c2 added to the register (it is in a thread)");
  });

  test("rejects an opening drawn from one region when the index spans three", async () => {
    const candidates = [
      tagged("Q1", "europe"),
      tagged("Q2", "east-asia"),
      tagged("Q3", "americas"),
    ];
    const bad: Selection = {
      opening: ["c1"],
      chapters: [
        { dimension: "war", threads: [{ ids: ["c1", "c2", "c3"], note: "a" }], featured: [] },
      ],
      curiosities: [],
      flowedIn: [],
      register: ["c1", "c2", "c3"],
    };

    const { error } = await rejected([jsonReply(bad), jsonReply(bad)], candidates);

    expect(error.reasons.some((reason) => reason.includes("region"))).toBe(true);
  });

  test("requires the opening to cover every region when the index spans fewer than three", async () => {
    const candidates = [tagged("Q1", "europe"), tagged("Q2", "east-asia")];
    const bad: Selection = {
      opening: ["c1"],
      chapters: [{ dimension: "war", threads: [{ ids: ["c1", "c2"], note: "a" }], featured: [] }],
      curiosities: [],
      flowedIn: [],
      register: ["c1", "c2"],
    };

    const { error } = await rejected([jsonReply(bad), jsonReply(bad)], candidates);

    expect(error.reasons.some((reason) => reason.includes("east-asia"))).toBe(true);
  });

  test("recovers when the retry returns a valid plan", async () => {
    const bad = validSelection();
    bad.opening = ["c9"];
    const client = new ScriptedClient([jsonReply(bad), jsonReply(validSelection())]);

    const plan = await runScout(client, YEAR, scoutIndex(STANDARD), DIMENSIONS);

    expect(client.calls).toHaveLength(2);
    expect(client.calls[1]?.user).toContain('unknown candidate "c9"');
    expect(plan.opening).toEqual(["Q1", "Q2"]);
  });

  test("the system prompt states every structural rule", () => {
    expect(SCOUT_PROMPT).toContain("only use candidate ids");
    expect(SCOUT_PROMPT).toContain("Never put a candidate in two chapters");
    expect(SCOUT_PROMPT).toContain("several regions");
    expect(SCOUT_PROMPT).toContain("battles, works, treaties and disasters");
  });
});

describe.skipIf(!process.env.LIVE)("runScout live", () => {
  test("20 candidates across 5 regions yield a validated plan", async () => {
    const regions: Region[] = [
      "europe",
      "east-asia",
      "south-asia",
      "americas",
      "sub-saharan-africa",
    ];
    const candidates = Array.from({ length: 20 }, (_, i) =>
      tagged(`Q${100 + i}`, regions[i % regions.length], {
        label: `Candidate ${i + 1}`,
        via: ["happened"],
        dates: [date("happened", { year: 1543, precision: "year", calendar: "gregorian" })],
        mentions: [mention("en", `A true item of 1543, number ${i + 1}.`)],
      }),
    );
    const index = scoutIndex(candidates);
    const client = createChatClient({
      model: "openrouter/stealth/space-bunny-alpha",
      env: process.env,
      fetch: globalThis.fetch,
    });

    const plan = await runScout(client, YEAR, index, DIMENSIONS);
    console.log(JSON.stringify(plan));

    expect(plan.chapters.length).toBeGreaterThanOrEqual(1);
  }, 600_000);
});
