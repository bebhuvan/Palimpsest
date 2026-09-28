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
    expect(reasonsFor("Roxelana met Roxelana and Roxelana left the court.")).toContain(
      "overuse: roxelana",
    );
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
    const reasons = reasonsFor("Milo crossed the Nile at dawn.", "Milo crossed the Nile by dusk.");
    expect(reasons).toContain("phrase: milo crossed the nile");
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
  "3b86b5b18405e8dc:0:people": [
    "phrase: the mongol led yuan",
    "phrase: mongol led yuan dynasty",
    "phrase: the huang ming zuxun",
  ],
  "3b86b5b18405e8dc:1:power-conflict": [
    "overuse: ming",
    "phrase: the mongol led yuan",
    "list: Its founder, the Hongwu Emperor (r. 1368–1398), sought to cr",
  ],
  "3b86b5b18405e8dc:2:power-conflict": ["overuse: ming", "overuse: dynasty", "overuse: capital"],
  "41acf8cdafa0c38d:0:people": [
    "overuse: inca",
    "phrase: emperors pachacutec tupac inca",
    "phrase: pachacutec tupac inca yupanqui",
    "phrase: tupac inca yupanqui huayna",
    "phrase: inca yupanqui huayna capac",
    "phrase: yupanqui huayna capac and",
    "phrase: huayna capac and huascar",
  ],
  "41acf8cdafa0c38d:1:power-conflict": ["overuse: cusco", "monotony: the the the the the the the"],
  "4d261a436a72dd5e:0:power-conflict": [
    "overuse: empire",
    "list: The linked records for this era, such as Yerevan, Jerusalem,",
  ],
  "4d261a436a72dd5e:1:people": [],
  "4d261a436a72dd5e:2:power-conflict": [
    "phrase: southeastern europe west asia",
    "list: Between 1500 and 1799 the Ottoman Empire, centred on Constan",
    "list: Cities within or linked to the imperial sphere in this era i",
  ],
  "4d261a436a72dd5e:3:people": [
    "overuse: empire",
    "phrase: a spanish jewish astronomer",
    "phrase: spanish jewish astronomer and",
    "phrase: jewish astronomer and rabbi",
    "list: The key figures named for this period are Osman I, founder o",
  ],
  "4d261a436a72dd5e:4:power-conflict": [
    "overuse: empire",
    "list: The state emerged from a beylik, or principality, founded in",
  ],
  "4d261a436a72dd5e:5:people": [
    "overuse: empire",
    "phrase: an egyptian islamic jurist",
    "phrase: egyptian islamic jurist religious",
    "monotony: the the the the the",
  ],
  "4d261a436a72dd5e:6:power-conflict": [
    "list: Several places linked to the empire outlasted it as cities i",
  ],
  "6c5f2af5a1642177:0:people": ["phrase: abdul rahim khan i", "phrase: rahim khan i khana"],
  "6c5f2af5a1642177:1:power-conflict": [
    "phrase: uzbekistan defeated ibrahim lodi",
    "phrase: safavid and ottoman empires",
    "phrase: under babur's grandson akbar",
    "list: The Mughal Empire in South Asia is conventionally dated to 1",
  ],
  "6c5f2af5a1642177:2:power-conflict": ["overuse: empire", "monotony: the the the"],
  "6fdea11e81486f72:0:power-conflict": [
    "repeat: zadar",
    "overuse: republic",
    "list: Its territory grew from the Dogado, comparable to today's Me",
    "list: In the period from 1800 onward, places once tied to Venetian",
  ],
  "850f039f53bd2810:0:power-conflict": ["overuse: caliphate", "monotony: the the the the"],
  "850f039f53bd2810:1:knowledge": [
    "list: Baghdad, founded as capital by al-Mansur in 762, became a ce",
  ],
  "850f039f53bd2810:2:people": [
    "monotony: the the the",
    "list: Under the dynasty's rule from Baghdad, the city became known",
  ],
  "850f039f53bd2810:3:power-conflict": [
    "repeat: dynasty",
    "overuse: abbasid",
    "overuse: caliphate",
    "phrase: from muhammad's uncle abbas",
    "phrase: muhammad's uncle abbas ibn",
    "monotony: the the the the the",
  ],
  "850f039f53bd2810:4:knowledge": ["monotony: the the the the the"],
  "850f039f53bd2810:5:power-conflict": ["overuse: caliphate", "monotony: the the the"],
  "d29d456a08afa394:0:power-conflict": [
    "repeat: musa",
    "overuse: empire",
    "overuse: sosso",
    "overuse: mansa",
  ],
  "ec79e4890bd8ed74:0:crisis": ["overuse: empire"],
  "ec79e4890bd8ed74:1:power-conflict": [
    "overuse: empire",
    "overuse: roman",
    "phrase: greek gradually replaced latin",
  ],
  "ec79e4890bd8ed74:2:society": ["repeat: era", "overuse: empire"],
  "ec79e4890bd8ed74:3:power-conflict": [
    "overuse: packet",
    "phrase: constantinople to the ottoman",
    "list: For the era 1500-1799, therefore, the empire had already cea",
    "list: Other places in the packet — Rome, Athens, Jerusalem, Rhodes",
  ],
  "ec79e4890bd8ed74:4:crisis": [
    "overuse: empire",
    "overuse: constantinople",
    "overuse: earthquake",
  ],
  "ec79e4890bd8ed74:5:society": ["overuse: empire", "phrase: greek gradually replaced latin"],
  "ec79e4890bd8ed74:6:power-conflict": [
    "overuse: byzantine",
    "overuse: empire",
    "overuse: capital",
    "overuse: largest",
    "overuse: city",
    "overuse: ancient",
    "list: Constantinople (330–1922), described as capital of the Easte",
    "list: Other linked sites carry their own dates rather than any Byz",
  ],
};

const DREAM_EXPECTED: Record<string, string[]> = {
  "dream:lede": [
    "repeat: point",
    "list: In London, Henry VIII married Catherine Parr, his sixth and ",
  ],
  "dream:throughline:0": [],
  "dream:throughline:1": [],
  "dream:throughline:2": ["list: The register tips toward deaths this year — Copernicus in Fr"],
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
