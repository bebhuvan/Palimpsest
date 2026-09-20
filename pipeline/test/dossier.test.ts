// SP4 dossier gates (I7, I11): the sentence-scope gate the narrative lane
// runs on every sentence of a chapter cell, the deterministic door attacher
// (models never write URLs), and the compiler's published-bound refusals.
// The frozen V1 chapter cells calibrate the sentence bounds, and every gate
// has a delete-one direction: removing the throw must fail a test here.
import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DOSSIER_CHAPTER_QUESTIONS,
  DOSSIER_CHAPTERS,
  type DossierChapterId,
} from "@palimpsest/contracts";
import { PlaceDossierSchema, PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import {
  claimLocalHedgeReasons,
  DOSSIER_SENTENCE_BOUNDS,
  gateDossierSentence,
  hedgeReasons,
  mechanismReasons,
  placeChapterShapeReasons,
  splitSentences,
  styleReasons,
} from "@palimpsest/llm";
import {
  attachProseLinks,
  compilePlaceDossier,
  type DossierChapterInput,
} from "../src/compose/dossier";

const EVIDENCE = [
  "Justinian I (482-565) rebuilt Hagia Sophia and codified Roman law at Constantinople.",
  "The city fell to Mehmed II on 29 May 1453 after a siege of fifty-three days.",
  "Belisarius is said to have defended the city in 559, as the chronicles record.",
].join("\n");

const LINKS = [
  { name: "Justinian I", door: "justinian-i" },
  { name: "Mehmed II", door: "mehmed-ii" },
  { name: "Hagia Sophia", door: "hagia-sophia" },
];

function chapter(id: DossierChapterId, overrides: Partial<DossierChapterInput> = {}) {
  return {
    id,
    overview: "Justinian I rebuilt Hagia Sophia at Constantinople.",
    shortAnswer: "The city's law and its great church were shaped by Justinian I.",
    paragraphs: [
      "Justinian I (482-565) rebuilt Hagia Sophia and codified Roman law at Constantinople, and the city's great church belongs to his reign. The codification carries his name and the building carries his ambition, so the two are remembered together at the place.",
      "The city fell to Mehmed II on 29 May 1453 after a siege of fifty-three days. The siege is dated by the pinned evidence, and Mehmed II is named as the taker of the city, while the earlier wall of Theodosius had stood for a thousand years.",
    ],
    revision: "1453",
    evidenceChecksum: "a".repeat(64),
    ...overrides,
  };
}

describe("dossier chapter set", () => {
  test("the closed set is V1's seven prose chapters, each with its fixed question", () => {
    expect([...DOSSIER_CHAPTERS]).toEqual([
      "people",
      "power-conflict",
      "belief",
      "knowledge",
      "exchange",
      "society",
      "crisis",
    ]);
    for (const id of DOSSIER_CHAPTERS) {
      expect(DOSSIER_CHAPTER_QUESTIONS[id].length).toBeGreaterThan(4);
    }
  });
});

describe("attachProseLinks (I7: verified offsets, never model-written URLs)", () => {
  test("attaches a door at the exact offsets of the name in the prose", () => {
    const prose = attachProseLinks("Mehmed II took the city in 1453.", LINKS);
    expect(prose.links).toEqual([{ text: "Mehmed II", offset: 0, door: "mehmed-ii" }]);
    const link = prose.links[0]!;
    expect(prose.text.slice(link.offset, link.offset + link.text.length)).toBe(link.text);
  });

  test("longest name wins the span it shares with a shorter one", () => {
    const prose = attachProseLinks("Justinian I rebuilt the dome.", [
      { name: "Justin", door: "wrong" },
      { name: "Justinian I", door: "justinian-i" },
    ]);
    expect(prose.links.map((l) => l.door)).toEqual(["justinian-i"]);
  });

  test("a name inside a longer word is not a link", () => {
    expect(
      attachProseLinks("Orbanes guarded the walls.", [{ name: "Orban", door: "orban" }]),
    ).toEqual({ text: "Orbanes guarded the walls.", links: [] });
  });

  test("each named thing links once per field, at its first free occurrence", () => {
    const prose = attachProseLinks(
      "Mehmed II advanced. Justinian I had built; Justinian I had codified; Mehmed II returned.",
      LINKS,
    );
    expect(prose.links.map((l) => l.offset)).toEqual([0, "Mehmed II advanced. ".length]);
    expect(prose.links.map((l) => l.text)).toEqual(["Mehmed II", "Justinian I"]);
  });

  test("two-letter names are too ambiguous to link", () => {
    expect(attachProseLinks("Wu ruled here.", [{ name: "Wu", door: "wu" }]).links).toEqual([]);
  });

  test("the linked text is the input's exact bytes", () => {
    const text = "The walls fell to Mehmed II.";
    expect(attachProseLinks(text, LINKS).text).toBe(text);
  });
});

describe("compilePlaceDossier (published bounds, canonical order, schema-parsed)", () => {
  const provenance = {
    generatedAt: "2026-09-20T00:00:00.000Z",
    promptVersion: "place-dossier-v1",
    model: "test-model",
    fusedPer100: 2.3,
  };

  test("compiles a schema-valid dossier in the closed set's canonical order", () => {
    const dossier = compilePlaceDossier({
      chapters: [chapter("crisis"), chapter("people")],
      linkables: LINKS,
      provenance,
    });
    expect(dossier.chapters.map((c) => c.id)).toEqual(["people", "crisis"]);
    expect(PlaceDossierSchema.safeParse(dossier).success).toBe(true);
    // the doors were attached by the compiler, not text in the model's answer
    const people = dossier.chapters[0]!;
    expect(people.cell.overview.links.map((l) => l.door)).toEqual(["justinian-i", "hagia-sophia"]);
  });

  test("an empty dossier is refused, never published as a blank page", () => {
    expect(() => compilePlaceDossier({ chapters: [], linkables: LINKS, provenance })).toThrow(
      /no chapters/,
    );
  });

  test("a duplicate chapter refuses", () => {
    expect(() =>
      compilePlaceDossier({
        chapters: [chapter("people"), chapter("people")],
        linkables: LINKS,
        provenance,
      }),
    ).toThrow(/twice/);
  });

  test("V1's published bounds are enforced: a long overview refuses", () => {
    expect(() =>
      compilePlaceDossier({
        chapters: [chapter("people", { overview: "word ".repeat(81).trim() })],
        linkables: LINKS,
        provenance,
      }),
    ).toThrow(/overview length/);
  });

  test("V1's published bounds are enforced: a short paragraph refuses", () => {
    expect(() =>
      compilePlaceDossier({
        chapters: [
          chapter("people", {
            paragraphs: [
              "Too short.",
              "The city fell to Mehmed II on 29 May 1453 after a long siege.",
            ],
          }),
        ],
        linkables: LINKS,
        provenance,
      }),
    ).toThrow(/paragraph length/);
  });

  test("a dossier rides inside a sidebar artifact only when it survives parse", async () => {
    const dossier = compilePlaceDossier({
      chapters: [chapter("people")],
      linkables: LINKS,
      provenance,
    });
    const base = JSON.parse(
      await Bun.file(
        join(
          fileURLToPath(new URL("../../", import.meta.url)),
          "fixtures/places/sidebar-constantinople-1453.json",
        ),
      ).text(),
    ) as Record<string, unknown>;
    expect(PlaceMomentSidebarSchema.safeParse({ ...base, dossier }).success).toBe(true);
    // forged offsets cannot ride: the schema re-derives every link's span
    const forged = structuredClone(dossier);
    forged.chapters[0]!.cell.overview.links[0]!.offset = 4;
    expect(PlaceMomentSidebarSchema.safeParse({ ...base, dossier: forged }).success).toBe(false);
  });
});

describe("gateDossierSentence (I7 at sentence scope)", () => {
  test("a sentence drawn from its evidence passes", () => {
    expect(
      gateDossierSentence("Justinian I rebuilt Hagia Sophia at Constantinople.", EVIDENCE, 1453).ok,
    ).toBe(true);
  });

  test("a name the evidence does not carry is refused", () => {
    const result = gateDossierSentence("Alexios defended the city.", EVIDENCE, 1453);
    expect(result.reasons.some((r) => r.startsWith("unsupported names"))).toBe(true);
  });

  test("a dropped hedge is refused", () => {
    const result = gateDossierSentence("Belisarius defended the city in 559.", EVIDENCE, 1453);
    expect(result.reasons.some((r) => r.startsWith("hedge:"))).toBe(true);
  });

  test("two sentences in one cell are refused at sentence scope", () => {
    const result = gateDossierSentence(
      "Mehmed II took the city. The siege lasted fifty-three days.",
      EVIDENCE,
      1453,
    );
    expect(result.reasons.some((r) => r.startsWith("sentence scope"))).toBe(true);
  });

  test("a fragment without terminal punctuation is refused", () => {
    const result = gateDossierSentence("Mehmed II took the city in 1453", EVIDENCE, 1453);
    expect(result.reasons.some((r) => r.includes("terminal punctuation"))).toBe(true);
  });

  test("mechanism language is refused", () => {
    const result = gateDossierSentence(
      "The evidence here records that Mehmed II took the city.",
      EVIDENCE,
      1453,
    );
    expect(result.reasons.some((r) => r.startsWith("mechanism:"))).toBe(true);
  });

  test("moment-year anchoring of a standing fact is refused", () => {
    const result = gateDossierSentence(
      "In 1453, Constantinople is the capital of the Roman empire.",
      EVIDENCE,
      1453,
    );
    expect(result.reasons.some((r) => r.startsWith("moment-year anchoring"))).toBe(true);
  });
});

describe("sentence bounds calibration (I11: the frozen V1 cells pin the band)", () => {
  test("the frozen corpus sits inside the bounds except three named outliers", async () => {
    const dir = fileURLToPath(new URL("../../fixtures/golden/prose-cells/", import.meta.url));
    const files = [...new Bun.Glob("*.json").scanSync({ cwd: dir })];
    expect(files.length).toBe(8);
    const outliers: string[] = [];
    let sentences = 0;
    for (const file of files) {
      const parsed = JSON.parse(await Bun.file(join(dir, file)).text());
      for (const cell of parsed.cells) {
        for (const text of [cell.overview, cell.short_answer, ...cell.paragraphs]) {
          for (const sentence of splitSentences(text)) {
            sentences += 1;
            const words = sentence.trim().split(/\s+/).length;
            if (
              words < DOSSIER_SENTENCE_BOUNDS.minWords ||
              words > DOSSIER_SENTENCE_BOUNDS.maxWords
            ) {
              outliers.push(`${words}w: ${sentence.trim().slice(0, 40)}`);
            }
          }
        }
      }
    }
    expect(sentences).toBe(321);
    // Exactly three frozen sentences fall outside the band: one 5-word
    // fragment and V1's two 61/64-word list sentences (both visibly
    // mechanism-flavoured — "The lead does record…", "Other linked sites…" —
    // the class the dossier prompt bans, and both refused by the word bound
    // itself). Naming them keeps the calibration honest: the band is not
    // universal, it is the shipped corpus minus three fragments.
    expect(outliers.length).toBe(3);
    expect(
      outliers.filter((o) => Number.parseInt(o, 10) > DOSSIER_SENTENCE_BOUNDS.maxWords).length,
    ).toBe(2);
    // And the style half of the gate itself refuses an over-long sentence.
    expect(styleReasons("word ".repeat(61).trim(), DOSSIER_SENTENCE_BOUNDS).length).toBeGreaterThan(
      0,
    );
  });
});

describe("placeChapterShapeReasons is the one definition of V1's bounds", () => {
  test("names each failing bound", () => {
    expect(
      placeChapterShapeReasons({
        overview: "",
        shortAnswer: "short",
        paragraphs: ["one"],
      }),
    ).toEqual(["overview length", "short answer too short", "paragraph count", "paragraph length"]);
  });
});

describe("claimLocalHedgeReasons (SP4: the subject-only over-block fix)", () => {
  const HEDGED =
    "When Mehmed II on the second day entered Constantinople through the Gate of Charisius, it is said that the first thing he did was ride his horse to Hagia Sophia.";
  test("naming a hedged claim's cast without restating its claim passes", () => {
    expect(claimLocalHedgeReasons("Mehmed II took Constantinople in 1453.", HEDGED)).toEqual([]);
  });
  test("restating the hedged claim's own words flatly is refused", () => {
    expect(
      claimLocalHedgeReasons(
        "Mehmed II entered Constantinople through the Gate of Charisius.",
        HEDGED,
      ).length,
    ).toBeGreaterThan(0);
  });
  test("the shared strict gate still blocks the subject-only case unchanged", () => {
    expect(hedgeReasons("Mehmed II took Constantinople in 1453.", HEDGED).length).toBeGreaterThan(
      0,
    );
  });
});
