// The quality gate (I7b). Each rule fires on a minimal example and stays silent
// on its nearest non-example; the golden calibration records exactly what the
// gate says about the frozen reference cells and the dream dossier, so any
// threshold change shows up as a test diff.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { qualityReasons, restatementReasons, splitSentences } from "../src/index";

function reasonsFor(...sentences: string[]): string[] {
  return qualityReasons(sentences);
}

describe("rule 1: immediate repetition", () => {
  test("fires on a word twice in a row with only punctuation between", () => {
    expect(reasonsFor("Constantinople achieved prosperity, prosperity and little else.")).toContain(
      "repeat: prosperity",
    );
  });

  test("ignores the function words and sentence break between the two words", () => {
    expect(qualityReasons(["the fleet.", "The fleet sailed"])).toContain("repeat: fleet");
  });

  test("stays silent on ordinary prose", () => {
    expect(
      reasonsFor("The fleet sailed and the town supplied it through the winter."),
    ).not.toContain("repeat: fleet");
  });
});

describe("rule 2: word overuse", () => {
  test("fires three mentions inside a forty-word window", () => {
    expect(
      reasonsFor("The harvest failed, a second harvest rotted, and the harvest tax rose."),
    ).toContain("overuse: harvest");
  });

  test("lets a name recur: a chapter about Roxelana may keep naming her", () => {
    expect(
      reasonsFor("Then Roxelana met Suleiman, Roxelana wrote, and Roxelana left."),
    ).not.toContain("overuse: roxelana");
  });

  test("stays silent on two mentions forty-five words apart", () => {
    const filler = "and the of in to with by from for".split(" ");
    const words = ["Suleiman"];
    while (words.length < 45) words.push(...filler);
    words.push("Suleiman");
    const reasons = qualityReasons([words.join(" ")]);
    expect(reasons.some((reason) => reason.startsWith("overuse: suleiman"))).toBe(false);
  });
});

describe("rule 3: repeated phrase", () => {
  test("fires on a four-word content span seen twice", () => {
    const reasons = reasonsFor(
      "Greek gradually replaced Latin in the courts.",
      "In the markets, Greek gradually replaced Latin too.",
    );
    expect(reasons).toContain("phrase: greek gradually replaced latin");
  });

  test("stays silent when the span carries fewer than two content words", () => {
    const reasons = reasonsFor(
      "He stood in the presence of the emperor.",
      "She waited in the presence of the court.",
    );
    expect(reasons.some((reason) => reason.startsWith("phrase:"))).toBe(false);
  });
});

describe("rule 4: monotony", () => {
  test("fires on three sentences opening with the same word", () => {
    const reasons = reasonsFor(
      "Dawn broke over the walls.",
      "Dawn brought the fleet closer.",
      "Dawn found the defenders ready.",
    );
    expect(reasons).toContain("monotony: dawn dawn dawn");
  });

  test("fires on three short stative sentences", () => {
    const reasons = reasonsFor("Morning was quiet.", "Traders were calm.", "Soldiers are ready.");
    expect(reasons.some((reason) => reason.startsWith("monotony:"))).toBe(true);
  });

  test("stays silent on a run of two", () => {
    expect(reasonsFor("Dawn broke.", "Dawn passed.")).not.toContain("monotony: dawn dawn");
  });
});

describe("rule 5: list narration", () => {
  test("fires on a sentence with five top-level separators", () => {
    const reasons = reasonsFor("We bought bread, cheese, olives, wine, figs, and salt.");
    expect(reasons.some((reason) => reason.startsWith("list: We bought bread"))).toBe(true);
  });

  test("stays silent below five, and inside brackets", () => {
    expect(reasonsFor("We bought bread, cheese and wine.")).not.toContain(
      "list: We bought bread, cheese and wine.",
    );
    const bracketed = reasonsFor(
      "The sack (grain, olives, wine, figs, salt) was heavy and the cart moved on.",
    );
    expect(bracketed.some((reason) => reason.startsWith("list:"))).toBe(false);
  });
});

describe("rule 6: restatement across chapters", () => {
  test("fires when two chapters tell the same named fact", () => {
    const reasons = restatementReasons([
      ["Suleiman captured Esztergom, Székesfehérvár and Siklós in 1543."],
      ["In 1543 Suleiman took Esztergom, Székesfehérvár and Siklós."],
    ]);
    expect(reasons).toEqual([
      'restated: "Suleiman captured Esztergom, Székesfehérvár and Siklós in 1543." / "In 1543 Suleiman took Esztergom, Székesfehérvár and Siklós."',
    ]);
  });

  test("stays silent within one chapter and below the overlap threshold", () => {
    expect(
      restatementReasons([
        ["Suleiman captured Esztergom in 1543.", "In 1543 Suleiman took Esztergom."],
      ]),
    ).toEqual([]);
    expect(
      restatementReasons([
        ["Roxelana Suleiman Barbarossa sailed."],
        ["Roxelana Genoa Venice sailed."],
      ]),
    ).toEqual([]);
  });
});

describe("golden negative: the prosperity sentence", () => {
  test("yields both a repeat and an overuse reason", async () => {
    const sidebar = JSON.parse(
      await Bun.file("fixtures/places/sidebar-constantinople-1453.json").text(),
    ) as { dossier: { chapters: Array<{ cell: { overview: { text: string } } }> } };
    const overview = sidebar.dossier.chapters
      .map((chapter) => chapter.cell.overview.text)
      .find((text) => text.includes("prosperity"));
    expect(overview).toBeDefined();
    const reasons = qualityReasons(splitSentences(overview ?? ""));
    expect(reasons).toContain("repeat: prosperity");
    expect(reasons).toContain("overuse: prosperity");
  });
});

const GOLDEN_EXPECTED: Record<string, string[]> = {
  "3b86b5b18405e8dc:0:people": ["phrase: one million troops and", "phrase: million troops and the"],
  "3b86b5b18405e8dc:1:power-conflict": [],
  "3b86b5b18405e8dc:2:power-conflict": ["overuse: dynasty", "overuse: capital"],
  "41acf8cdafa0c38d:0:people": [
    "phrase: in the early 13th",
    "phrase: the early 13th century",
    "phrase: a large portion of",
  ],
  "41acf8cdafa0c38d:1:power-conflict": [
    "phrase: the last inca state",
    "phrase: as a historic city",
    "phrase: a historic city of",
    "phrase: historic city of peru",
    "monotony: the the the the the the the",
  ],
  "4d261a436a72dd5e:0:power-conflict": [
    "phrase: rule or conflict at",
    "phrase: founded in northwestern anatolia",
    "list: The linked records for this era, such as Yerevan, Jerusalem,",
  ],
  "4d261a436a72dd5e:1:people": [
    "phrase: conquests led the sultans",
    "phrase: the sultans to adopt",
    "phrase: sultans to adopt the",
    "phrase: to adopt the title",
    "phrase: adopt the title of",
    "phrase: the title of caliph",
  ],
  "4d261a436a72dd5e:2:power-conflict": [
    "phrase: the sultans to adopt",
    "phrase: sultans to adopt the",
    "phrase: to adopt the title",
    "phrase: adopt the title of",
    "phrase: the title of caliph",
    "list: Cities within or linked to the imperial sphere in this era i",
  ],
  "4d261a436a72dd5e:3:people": [
    "phrase: jewish astronomer and rabbi",
    "phrase: to adopt the title",
    "phrase: adopt the title of",
    "phrase: the title of caliph",
  ],
  "4d261a436a72dd5e:4:power-conflict": [
    "phrase: founded in northwestern anatolia",
    "phrase: i his successors conquered",
    "phrase: his successors conquered much",
    "phrase: successors conquered much of",
    "phrase: the mid 14th century",
  ],
  "4d261a436a72dd5e:5:people": [
    "phrase: egyptian islamic jurist religious",
    "phrase: islamic jurist religious scholar",
    "phrase: jurist religious scholar and",
    "phrase: religious scholar and liberal",
    "phrase: scholar and liberal reformer",
    "phrase: and liberal reformer the",
    "phrase: the early 20th century",
    "phrase: the packet records no",
    "phrase: packet records no other",
    "monotony: the the the the the",
  ],
  "4d261a436a72dd5e:6:power-conflict": [
    "phrase: centred in modern day",
    "phrase: the early 20th century",
    "phrase: varying levels of autonomy",
    "phrase: in the early 20th",
    "list: Several places linked to the empire outlasted it as cities i",
  ],
  "6c5f2af5a1642177:0:people": [
    "phrase: military commander and statesman",
    "phrase: court poet and minister",
  ],
  "6c5f2af5a1642177:1:power-conflict": [
    "phrase: swept down the plains",
    "phrase: down the plains of",
  ],
  "6c5f2af5a1642177:2:power-conflict": [
    "phrase: formally dissolved by the",
    "monotony: the the the",
  ],
  "6fdea11e81486f72:0:power-conflict": [
    "repeat: zadar",
    "list: In the period from 1800 onward, places once tied to Venetian",
  ],
  "850f039f53bd2810:0:power-conflict": ["monotony: the the the the"],
  "850f039f53bd2810:1:knowledge": [],
  "850f039f53bd2810:2:people": ["monotony: the the the"],
  "850f039f53bd2810:3:power-conflict": [
    "repeat: dynasty",
    "phrase: dynasty descended from muhammad's",
    "phrase: descended from muhammad's uncle",
    "monotony: the the the the the",
  ],
  "850f039f53bd2810:4:knowledge": [
    "phrase: famous as a centre",
    "phrase: a centre of learning",
    "phrase: centre of learning across",
    "phrase: of learning across the",
    "phrase: learning across the world",
    "phrase: multi ethnic multi religious",
    "phrase: ethnic multi religious population",
    "monotony: the the the the the",
  ],
  "850f039f53bd2810:5:power-conflict": ["monotony: the the the"],
  "d29d456a08afa394:0:power-conflict": ["repeat: musa", "phrase: as a major power"],
  "ec79e4890bd8ed74:0:crisis": [],
  "ec79e4890bd8ed74:1:power-conflict": [
    "phrase: legalised christianity and moved",
    "phrase: and moved the capital",
    "phrase: moved the capital there",
    "phrase: christianity the state religion",
    "phrase: the state religion and",
    "phrase: state religion and greek",
    "phrase: religion and greek gradually",
    "phrase: and greek gradually replaced",
    "phrase: greek gradually replaced latin",
  ],
  "ec79e4890bd8ed74:2:society": [
    "repeat: era",
    "phrase: called themselves romans and",
    "phrase: christianity the state religion",
  ],
  "ec79e4890bd8ed74:3:power-conflict": [
    "overuse: packet",
    "list: Other places in the packet — Rome, Athens, Jerusalem, Rhodes",
  ],
  "ec79e4890bd8ed74:4:crisis": [
    "overuse: earthquake",
    "phrase: recurring cycles of decline",
    "phrase: cycles of decline and",
    "phrase: of decline and recovery",
  ],
  "ec79e4890bd8ed74:5:society": [
    "phrase: used the term roman",
    "phrase: greek gradually replaced latin",
  ],
  "ec79e4890bd8ed74:6:power-conflict": [
    "overuse: capital",
    "overuse: largest",
    "overuse: city",
    "overuse: ancient",
    "phrase: called themselves romans the",
    "phrase: the capital and largest",
    "phrase: capital and largest city",
    "phrase: and largest city of",
  ],
};

const DREAM_EXPECTED: Record<string, string[]> = {
  "dream:lede": ["repeat: point"],
  "dream:throughline:0": [],
  "dream:throughline:1": [],
  "dream:throughline:2": [],
  "dream:register:0:text": [],
  "dream:register:0:whyHere": [],
  "dream:register:1:text": [],
  "dream:register:1:whyHere": [],
  "dream:register:2:text": [],
  "dream:register:2:whyHere": [],
  "dream:register:3:text": [],
  "dream:register:3:whyHere": [],
  "dream:register:4:text": [],
  "dream:register:4:whyHere": [],
  "dream:register:5:text": [],
  "dream:register:5:whyHere": [],
  "dream:register:6:text": [],
  "dream:register:6:whyHere": [],
  "dream:register:7:text": [],
  "dream:register:7:whyHere": [],
  "dream:register:8:text": [],
  "dream:register:8:whyHere": [],
  "dream:register:9:text": [],
  "dream:register:9:whyHere": [],
  "dream:register:10:text": [],
  "dream:register:10:whyHere": [],
  "dream:register:11:text": [],
  "dream:register:11:whyHere": [],
  "dream:register:12:text": [],
  "dream:register:12:whyHere": [],
  "dream:register:13:text": [],
  "dream:register:13:whyHere": [],
  "dream:register:14:text": [],
  "dream:register:14:whyHere": [],
};

describe("golden calibration (I11)", () => {
  test("every frozen reference cell produces exactly the recorded reasons", () => {
    const dir = fileURLToPath(new URL("../../../fixtures/golden/prose-cells/", import.meta.url));
    const files = [...new Bun.Glob("*.json").scanSync({ cwd: dir })].sort();
    expect(files.length).toBe(8);
    const observed: Record<string, string[]> = {};
    for (const file of files) {
      const parsed = JSON.parse(readFileSync(join(dir, file), "utf8")) as {
        cells: Array<{
          chapter_id: string;
          overview: string;
          short_answer: string;
          paragraphs: string[];
        }>;
      };
      parsed.cells.forEach((cell, index) => {
        const sentences = splitSentences(
          [cell.overview, ...cell.paragraphs, cell.short_answer].join(" "),
        );
        observed[`${file.replace(/\.json$/, "")}:${index}:${cell.chapter_id}`] =
          qualityReasons(sentences);
      });
    }
    expect(observed).toEqual(GOLDEN_EXPECTED);
  });

  test("the dream dossier produces exactly the recorded reasons", async () => {
    const dream = JSON.parse(await Bun.file("fixtures/dream/year-1543.json").text()) as {
      lede: { text: string };
      throughlines: Array<{ text: string }>;
      register: Array<{ text: string; whyHere: string }>;
    };
    const observed: Record<string, string[]> = {
      "dream:lede": qualityReasons(splitSentences(dream.lede.text)),
    };
    dream.throughlines.forEach((throughline, index) => {
      observed[`dream:throughline:${index}`] = qualityReasons(splitSentences(throughline.text));
    });
    dream.register.forEach((entry, index) => {
      observed[`dream:register:${index}:text`] = qualityReasons(splitSentences(entry.text));
      observed[`dream:register:${index}:whyHere`] = qualityReasons(splitSentences(entry.whyHere));
    });
    expect(observed).toEqual(DREAM_EXPECTED);
  });
});
