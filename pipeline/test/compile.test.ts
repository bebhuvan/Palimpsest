import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Block, DossierSchema, type HistoricalDate } from "@palimpsest/contracts";
import { compileDossier, modelName, writerDisclosure } from "../src/compile";
import type { Mention, RulerRow, TaggedCandidate } from "../src/graph";
import { Vault } from "../src/vault";

type CompileInput = Parameters<typeof compileDossier>[1];
type CompileResult = Awaited<ReturnType<typeof compileDossier>>;

/** Neutral filler so a paragraph reaches the prose floor without naming any candidate. */
const FILLER = [
  "alpha",
  "bravo",
  "charlie",
  "delta",
  "echo",
  "foxtrot",
  "golf",
  "hotel",
  "india",
  "juliett",
];

function filler(words: number, offset = 0): string {
  return Array.from(
    { length: words },
    (_, index) => FILLER[(offset + index) % FILLER.length] ?? "word",
  ).join(" ");
}

function p(text: string, evidence: string[] = ["e1"]): { text: string; evidence: string[] } {
  return { text, evidence };
}

function mention(text: string, lang = "en"): Mention {
  return { lang, section: null, text, start: 0, end: text.length, context: [] };
}

function dated(via: "born" | "died" | "happened", year: number) {
  return {
    via,
    date: {
      ok: true as const,
      date: {
        year,
        precision: "year" as const,
        calendar: "gregorian" as const,
      } satisfies HistoricalDate,
    },
  };
}

function candidate(qid: string, overrides: Partial<TaggedCandidate> = {}): TaggedCandidate {
  return {
    qid,
    sitelinks: 1,
    p31: [],
    via: [],
    mentions: [],
    dates: [],
    region: undefined,
    era: "late-medieval",
    ...overrides,
  };
}

function baseInput(
  unit: CompileInput["unit"] = { kind: "place-era", place: "constantinople", band: "1451-1500" },
  overrides: Partial<CompileInput> = {},
): CompileInput {
  const year = unit.kind === "year";
  const inViewWords = year ? 700 : 300;
  const chapterWords = year ? 300 : 400;
  return {
    unit,
    plan: {
      opening: [],
      chapters: [{ dimension: "war", featured: [] }],
      curiosities: [],
      register: [],
    },
    drafts: {
      chapters: [
        {
          dimension: "war",
          title: "A chapter",
          paragraphs: [p(filler(chapterWords)), p(filler(chapterWords, 1))],
        },
      ],
      inView: [p(filler(inViewWords)), p(filler(inViewWords, 2)), p(filler(inViewWords, 4))],
      register: [],
    },
    candidates: [],
    blocks: new Map(),
    images: new Map(),
    rulers: [],
    evidence: { e1: { key: "en:1543", source: "wikipedia" } },
    disclosure: {
      writer: "writer-model",
      audit: { auditor: "auditor-model", sentencesAudited: 30, fusedPer100: 0 },
      translatedFrom: [],
      generated: "2026-09-28",
      build: "b-20260928T000000Z-00000000",
    },
    ...overrides,
  };
}

const roots: string[] = [];
const vaults: Vault[] = [];

afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

async function tempVault(): Promise<Vault> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-compile-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  return vault;
}

async function compile(input: CompileInput): Promise<{ result: CompileResult; vault: Vault }> {
  const vault = await tempVault();
  for (const [label, entry] of Object.entries(input.evidence)) {
    await vault.put(
      {
        source: entry.source,
        key: entry.key,
        revision: `rev-${label}`,
        retrieved: "2026-09-28",
        licence: entry.source === "wikipedia" ? "CC-BY-SA-4.0" : "CC0-1.0",
      },
      new TextEncoder().encode(`${label}:${entry.key}`),
    );
  }
  for (const image of input.images.values()) {
    await vault.put(
      {
        source: "commons",
        key: image.file,
        revision: "rev-commons",
        retrieved: "2026-10-11",
        licence: "CC-BY-SA-4.0",
      },
      new TextEncoder().encode(image.file),
    );
  }
  return { result: await compileDossier({ vault }, input), vault };
}

describe("compileDossier", () => {
  test("a valid small dossier parses and titles a year unit by its numeral", async () => {
    const { result } = await compile(baseInput({ kind: "year", year: 1543 }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.title).toBe("1543");
    expect(DossierSchema.safeParse(result.dossier).success).toBe(true);
  });

  test("a place-era is titled by the place's name, else its record id, and its band", async () => {
    const unit = { kind: "place-era", place: "constantinople", band: "1451-1500" } as const;
    const named = await compile(baseInput(unit, { name: "Constantinople" }));
    const bare = await compile(baseInput(unit));
    expect(named.result.ok && named.result.dossier.title).toBe("Constantinople, 1451–1500");
    expect(bare.result.ok && bare.result.dossier.title).toBe("constantinople, 1451–1500");
  });

  test("a dossier under the prose floor fails with the I2 reason", async () => {
    const base = baseInput();
    const { result } = await compile({
      ...base,
      drafts: {
        ...base.drafts,
        inView: [
          p("one two three", ["e1"]),
          p("four five six", ["e1"]),
          p("seven eight nine", ["e1"]),
        ],
        chapters: [{ dimension: "war", title: "Thin", paragraphs: [p("ten eleven", ["e1"])] }],
      },
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reasons.some((reason) => reason.includes("I2"))).toBe(true);
  });

  test("record ids ASCII-fold labels and disambiguate a collision with -q<number>", async () => {
    const base = baseInput();
    const { result } = await compile({
      ...base,
      candidates: [candidate("Q100", { label: "Café" }), candidate("Q200", { label: "Cafe" })],
      plan: {
        opening: [],
        chapters: [{ dimension: "war", featured: [] }],
        curiosities: [],
        register: ["Q100", "Q200"],
      },
      drafts: {
        ...base.drafts,
        register: [
          { qid: "Q100", paragraphs: [p("Notable café keeper.", ["e1"])] },
          { qid: "Q200", paragraphs: [p("Also notable.", ["e1"])] },
        ],
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.register.map((entry) => entry.record)).toEqual(["cafe", "cafe-q200"]);
  });

  test("doors attach at the first free occurrence, longest label first, never overlapping", async () => {
    const base = baseInput();
    const onlyLong = `The Battle of Hastings raged on. ${filler(400)}`;
    const split = `Hastings fell first. The Battle of Hastings raged on. ${filler(400)}`;
    const unregistered = `Ravenna burned. ${filler(400)}`;
    const repeated = `The Battle of Hastings began. The Battle of Hastings ended. ${filler(400)}`;
    const { result } = await compile({
      ...base,
      candidates: [
        candidate("Q1", { label: "Hastings" }),
        candidate("Q2", { label: "Battle of Hastings" }),
      ],
      drafts: {
        ...base.drafts,
        inView: [p(onlyLong), p(split), p(unregistered), p(repeated)],
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [first, second, third, fourth] = result.dossier.inView;
    expect(first?.doors.map((door) => door.record)).toEqual(["battle-of-hastings"]);
    expect(second?.doors.map((door) => door.record)).toEqual(["hastings", "battle-of-hastings"]);
    const doors = second?.doors ?? [];
    expect(doors[0]?.start).toBeLessThan(doors[1]?.start ?? 0);
    expect(second?.text.slice(doors[0]?.start, doors[0]?.end)).toBe("Hastings");
    expect(third?.doors).toEqual([]);
    // The second "Battle of Hastings" is claimed by the longer label, not opened as "Hastings".
    expect(fourth?.doors.map((door) => door.record)).toEqual(["battle-of-hastings"]);
  });

  test("a chapter with no gated draft is omitted and noted", async () => {
    const base = baseInput();
    const { result } = await compile({
      ...base,
      plan: {
        opening: [],
        chapters: [
          { dimension: "war", featured: [] },
          { dimension: "faith", featured: [] },
        ],
        curiosities: [],
        register: [],
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.chapters.map((chapter) => chapter.dimension)).toEqual(["war"]);
    expect(result.notes.some((note) => note.includes("faith"))).toBe(true);
  });

  test("featured entries without a block or register entry are dropped and noted", async () => {
    const base = baseInput();
    const block: Block = { kind: "work", title: "A Specimen" };
    const { result } = await compile({
      ...base,
      candidates: [
        candidate("Q1", { label: "Blocked" }),
        candidate("Q2", { label: "Unblocked" }),
        candidate("Q3", { label: "Unlisted" }),
      ],
      blocks: new Map([
        ["Q1", block],
        ["Q3", block],
      ]),
      plan: {
        opening: [],
        chapters: [{ dimension: "war", featured: ["Q1", "Q2", "Q3"] }],
        curiosities: [],
        register: ["Q1", "Q2"],
      },
      drafts: {
        ...base.drafts,
        register: [
          { qid: "Q1", paragraphs: [p("Blocked note.", ["e1"])] },
          { qid: "Q2", paragraphs: [p("Unblocked note.", ["e1"])] },
        ],
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.chapters[0]?.featured).toEqual(["blocked"]);
    expect(result.notes.some((note) => note.includes("unblocked"))).toBe(true);
    expect(result.notes.some((note) => note.includes("unlisted"))).toBe(true);
  });

  test("a block no chapter features goes to the chapter its kind belongs in, at most three", async () => {
    const base = baseInput();
    const side = (name: string) => ({
      parties: [{ name }],
      commanders: [],
      strength: [],
      losses: [],
    });
    const battle: Block = { kind: "battle", sides: [side("North"), side("South")] };
    const work: Block = { kind: "work", title: "A Specimen" };
    const register = ["Q1", "Q2", "Q3", "Q4", "Q5"];
    const { result } = await compile({
      ...base,
      candidates: register.map((qid) => candidate(qid, { label: `Item ${qid}` })),
      // Q1–Q4 are battles; Q5 a work with no literature chapter to go to.
      blocks: new Map<string, Block>([
        ["Q1", battle],
        ["Q2", battle],
        ["Q3", battle],
        ["Q4", battle],
        ["Q5", work],
      ]),
      // War is not the first chapter, so only the block's kind can file the battles there.
      plan: {
        opening: [],
        chapters: [
          { dimension: "science", featured: [] },
          { dimension: "war", featured: [] },
        ],
        curiosities: [],
        register,
      },
      drafts: {
        ...base.drafts,
        chapters: [
          {
            dimension: "science",
            title: "First chapter",
            paragraphs: [p(filler(400, 3)), p(filler(400, 5))],
          },
          ...base.drafts.chapters,
        ],
        register: register.map((qid) => ({ qid, paragraphs: [p(`Note for ${qid}.`, ["e1"])] })),
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const war = result.dossier.chapters.find((chapter) => chapter.dimension === "war");
    expect(war?.featured).toEqual(["item-q1", "item-q2", "item-q3"]);
    const dimension = (heading: string) =>
      result.dossier.register.find((entry) => entry.heading === heading)?.dimension;
    expect(dimension("Item Q4")).toBe("war");
  });

  test("a register entry takes the featuring chapter's dimension, else the chapter that tells it", async () => {
    const base = baseInput();
    const register = ["Q1", "Q2", "Q3"];
    const scienceDraft = {
      dimension: "science" as const,
      title: "Another chapter",
      paragraphs: [p(filler(400, 3)), p(filler(400, 5))],
    };
    const { result } = await compile({
      ...base,
      candidates: register.map((qid) => candidate(qid, { label: `Item ${qid}` })),
      plan: {
        opening: [],
        chapters: [
          { dimension: "war", featured: [], told: ["Q3"] },
          { dimension: "science", featured: ["Q1"], told: ["Q1", "Q2"] },
        ],
        curiosities: [],
        register,
      },
      drafts: {
        ...base.drafts,
        chapters: [...base.drafts.chapters, scienceDraft],
        register: register.map((qid) => ({ qid, paragraphs: [p(`Note for ${qid}.`, ["e1"])] })),
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const dimension = (qid: string) =>
      result.dossier.register.find((entry) => entry.heading === `Item ${qid}`)?.dimension;
    expect([dimension("Q1"), dimension("Q2"), dimension("Q3")]).toEqual([
      "science",
      "science",
      "war",
    ]);
  });

  test("register kind comes from the P31 class table, else dated or located", async () => {
    const base = baseInput();
    const register = ["Q1", "Q2", "Q3", "Q4", "Q5"];
    const { result } = await compile({
      ...base,
      candidates: [
        candidate("Q1", {
          label: "A Person",
          p31: ["Q5"],
          via: ["born"],
          dates: [dated("born", 1540)],
        }),
        candidate("Q2", {
          label: "A Battle",
          p31: ["Q178561"],
          via: ["happened"],
          dates: [dated("happened", 1543)],
        }),
        candidate("Q3", {
          label: "A Work",
          p31: ["Q7725634"],
          via: ["published"],
          dates: [dated("happened", 1543)],
        }),
        candidate("Q4", { label: "A Place", coordinates: { latitude: 41, longitude: 29 } }),
        candidate("Q5", { label: "An Event", via: ["happened"], dates: [dated("happened", 1543)] }),
      ],
      plan: {
        opening: [],
        chapters: [{ dimension: "war", featured: [] }],
        curiosities: [],
        register,
      },
      drafts: {
        ...base.drafts,
        register: register.map((qid) => ({ qid, paragraphs: [p(`Note for ${qid}.`, ["e1"])] })),
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.register.map((entry) => entry.kind)).toEqual([
      "person",
      "event",
      "work",
      "place",
      "event",
    ]);
  });

  test("a register date carries the role it was read as; a date outside the unit carries none", async () => {
    const base = baseInput({ kind: "year", year: 1543 } as CompileInput["unit"]);
    const register = ["Q1", "Q2"];
    const { result } = await compile({
      ...base,
      candidates: [
        candidate("Q1", {
          label: "Died Here",
          p31: ["Q5"],
          dates: [dated("born", 1490), dated("died", 1543)],
        }),
        candidate("Q2", { label: "Born Before", p31: ["Q5"], dates: [dated("born", 1500)] }),
      ],
      plan: {
        opening: [],
        chapters: [{ dimension: "war", featured: [] }],
        curiosities: [],
        register,
      },
      drafts: {
        ...base.drafts,
        register: register.map((qid) => ({ qid, paragraphs: [p(`Note for ${qid}.`, ["e1"])] })),
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.register.map((entry) => [entry.dateRole, entry.date?.year])).toEqual([
      ["died", 1543],
      [undefined, undefined],
    ]);
  });

  test("born and died captions are assembled from the English year-article mention", async () => {
    const base = baseInput();
    const { result } = await compile({
      ...base,
      candidates: [
        candidate("Q10", {
          label: "Born One",
          via: ["born"],
          dates: [dated("born", 1543)],
          mentions: [mention("Born One arrived in the city.")],
        }),
        candidate("Q20", {
          label: "Died One",
          via: ["died"],
          dates: [dated("died", 1543)],
          mentions: [mention("Died One left the world.")],
        }),
      ],
      plan: {
        opening: [],
        chapters: [{ dimension: "war", featured: [] }],
        curiosities: [],
        register: ["Q10", "Q20"],
      },
      drafts: {
        ...base.drafts,
        register: [
          { qid: "Q10", paragraphs: [p("A gated birth note.", ["e1"])] },
          { qid: "Q20", paragraphs: [p("A gated death note.", ["e1"])] },
        ],
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dossier.born[0]?.caption).toMatchObject({
      origin: "assembled",
      evidence: ["e1"],
      text: "Born One arrived in the city.",
    });
    expect(result.dossier.died[0]?.caption).toMatchObject({
      origin: "assembled",
      evidence: ["e1"],
      text: "Died One left the world.",
    });
  });

  test("images go to people, works and classed events only, and fill chapter and born strips", async () => {
    const base = baseInput();
    const facts = (file: string) => ({
      file: `File:${file}`,
      thumbUrl: `https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/${file}/330px-${file}`,
      width: 320,
      height: 400,
      author: "Unknown author",
      licenceName: "Public domain",
    });
    const register = ["Q1", "Q3", "Q4", "Q5"];
    const { result } = await compile({
      ...base,
      candidates: [
        candidate("Q1", {
          label: "A Person",
          p31: ["Q5"],
          via: ["born"],
          dates: [dated("born", 1543)],
          mentions: [mention("A Person was born.")],
        }),
        candidate("Q3", { label: "A Work", p31: ["Q7725634"], via: ["published"] }),
        // A place's Commons image is a photograph of today, not of the unit's time.
        candidate("Q4", { label: "A Place", coordinates: { latitude: 41, longitude: 29 } }),
        // An unclassed dated item (a gesture, a concept) is an "event" only by fallback; its
        // image is as likely a modern photograph as a period one.
        candidate("Q5", {
          label: "A Concept",
          via: ["happened"],
          dates: [dated("happened", 1543)],
        }),
      ],
      images: new Map([
        ["Q1", facts("person.jpg")],
        ["Q4", facts("place.jpg")],
        ["Q5", facts("concept.jpg")],
      ]),
      plan: {
        opening: [],
        chapters: [{ dimension: "war", featured: ["Q1", "Q3", "Q4", "Q5"] }],
        curiosities: [],
        register,
      },
      drafts: {
        ...base.drafts,
        register: register.map((qid) => ({ qid, paragraphs: [p(`Note for ${qid}.`, ["e1"])] })),
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const entry = (heading: string) => result.dossier.register.find((e) => e.heading === heading);
    expect(entry("A Person")?.image).toMatchObject({
      file: "File:person.jpg",
      alt: "Picture of A Person",
    });
    expect(entry("A Work")?.image).toBeUndefined();
    expect(entry("A Place")?.image).toBeUndefined();
    expect(entry("A Concept")?.image).toBeUndefined();
    // The shown image's Commons page is a source, read back from the vault (I6).
    expect(result.dossier.sources.map((pin) => `${pin.source}:${pin.key}`)).toContain(
      "commons:File:person.jpg",
    );
    expect(result.dossier.sources.map((pin) => pin.key)).not.toContain("File:place.jpg");
    const record = entry("A Person")?.record ?? "";
    expect(result.dossier.chapters[0]?.figures).toEqual([
      {
        record,
        image: { ...facts("person.jpg"), alt: "Picture of A Person" },
        caption: {
          text: "A Person",
          doors: [{ start: 0, end: 8, record }],
          origin: "assembled",
          evidence: [],
        },
      },
    ]);
    expect(result.dossier.born[0]?.image?.file).toBe("File:person.jpg");
  });

  test("rulers map to entries, with record ids only for registered parties", async () => {
    const base = baseInput();
    const row: RulerRow = {
      polity: { qid: "Q1", name: "Ottoman Empire" },
      region: "west-asia-north-africa",
      ruler: { qid: "Q2", name: "Suleiman" },
      title: "Sultan",
      reign: { start: { year: 1520, precision: "year", calendar: "julian" } },
      changedHands: false,
      alsoHeld: [],
      route: 1,
      evidence: ["Q1", "Q10", "Q2"],
    };
    const { result } = await compile({
      ...base,
      candidates: [candidate("Q1", { label: "Ottoman Empire" })],
      rulers: [row],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const entry = result.dossier.rulers[0];
    expect(entry?.polity).toEqual({ name: "Ottoman Empire", record: "ottoman-empire" });
    expect(entry?.ruler).toEqual({ name: "Suleiman" });
    expect(entry?.region).toBe("west-asia-north-africa");
    expect(entry?.title).toBe("Sultan");
    expect(entry?.changedHands).toBe(false);
    expect(entry?.evidence).toEqual(["Q1", "Q10", "Q2"]);
  });

  test("source pins are read from the vault and de-duplicated", async () => {
    const base = baseInput();
    const { result, vault } = await compile({
      ...base,
      evidence: {
        e1: { key: "en:1543", source: "wikipedia" },
        e2: { key: "Q5", source: "wikidata" },
      },
      drafts: {
        ...base.drafts,
        inView: [p(filler(300), ["e1"]), p(filler(300), ["e1", "e2"]), p(filler(300), ["e2"])],
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const expected = vault.pins().map((pin) => ({
      source: pin.source,
      key: pin.key,
      revision: pin.revision,
      retrieved: pin.retrieved,
      sha256: pin.sha256,
      licence: pin.licence,
    }));
    expect(result.dossier.sources).toHaveLength(2);
    expect(result.dossier.sources).toEqual(expected);
  });
});

describe("disclosure model names", () => {
  test("a resumed run names the model that drafted and the one that repaired", () => {
    expect(
      writerDisclosure("openrouter/stealth/space-bunny-alpha", "opencode-go/space-bunny"),
    ).toBe("Space Bunny (via OpenRouter), with repairs by Space Bunny (via OpenCode Go)");
  });

  test("one model, or no audit, names the drafter alone", () => {
    expect(writerDisclosure("opencode-go/space-bunny", "opencode-go/space-bunny")).toBe(
      "Space Bunny (via OpenCode Go)",
    );
    expect(writerDisclosure("opencode-go/space-bunny", null)).toBe("Space Bunny (via OpenCode Go)");
  });

  test("a model with no disclosure name stops the compile instead of printing its route id", () => {
    expect(() => modelName("opencode-go/step-5-preview-free")).toThrow("no disclosure name");
  });
});
