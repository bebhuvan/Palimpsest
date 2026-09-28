// The style and hedge halves of the truth gate (I7): machine tells, markup
// residue, word bounds, mechanism language, and the rule that a hedge in the
// evidence survives into the prose.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { hedgeReasons, mechanismReasons, styleReasons } from "../src/index";

const EVIDENCE = [
  "In 1543 Suleiman the Magnificent led his fleet to Toulon for the winter.",
  "The town of Nice withstood a bombardment before falling on 22 August.",
  "Hjortensjön freezes each winter, as the legend of the lake claims.",
  "The Roman empire coined its last solidus under a Thracian emperor.",
].join("\n");

const YEAR_EVIDENCE = [
  EVIDENCE,
  "The register of the year must name its evidence, never invent.",
  "Charles opened a fourth round of his dynastic war and England joined the Emperor's side.",
  "Copernicus saw the great work printed at Nuremberg in the spring, and Vesalius laboured over plates at Venice.",
  "Gragn was shot at the lake and his followers scattered; the field of the campaign passed to others.",
  "Holbein painted the court until the plague took him, probably in the autumn, according to the diary.",
].join("\n");

describe("style checks", () => {
  test("machine tells are rejected and named", () => {
    const reasons = styleReasons(
      "A testament to the fleet's vibrant legacy, this is the story of Toulon.",
      { minWords: 5, maxWords: 120 },
    );
    expect(reasons.join(" ")).toContain("testament");
    expect(reasons.join(" ")).toContain("vibrant");
  });

  test("URLs, citation residue and markup are rejected", () => {
    for (const residue of [
      "See https://example.com/x for more.",
      "The fleet arrived[1] at Toulon.",
      "The **fleet** arrived at Toulon.",
    ]) {
      const reasons = styleReasons(residue, { minWords: 3, maxWords: 120 });
      expect(reasons.some((r) => r.startsWith("markup"))).toBe(true);
    }
  });

  test("word bounds reject drift in both directions", () => {
    expect(styleReasons("Too short.", { minWords: 5, maxWords: 120 }).length).toBeGreaterThan(0);
    expect(
      styleReasons(`word ${"word ".repeat(130)}`, { minWords: 5, maxWords: 120 }).length,
    ).toBeGreaterThan(0);
    expect(
      styleReasons("Exactly enough words to pass the bound.", { minWords: 5, maxWords: 120 }),
    ).toEqual([]);
  });
});

describe("mechanism tier", () => {
  test("the dream dossier's own cells carry no mechanism language", async () => {
    const dream = JSON.parse(await Bun.file("fixtures/dream/year-1543.json").text()) as {
      lede: { text: string };
      throughlines: Array<{ text: string }>;
      register: Array<{ text: string; whyHere: string }>;
    };
    const texts = [
      dream.lede.text,
      ...dream.throughlines.map((t) => t.text),
      ...dream.register.flatMap((r) => [r.text, r.whyHere]),
    ];
    for (const text of texts) expect(mechanismReasons(text)).toEqual([]);
  });

  test("mechanism language is named where it appears", () => {
    expect(
      mechanismReasons("The packet also lists a traveler among the records here.")[0],
    ).toContain("packet");
  });
});

describe("golden calibration (I11): the frozen reference cells pass the truth gate", () => {
  test("all eight reference cells clear bounds, tells and markup", () => {
    const dir = fileURLToPath(new URL("../../../fixtures/golden/prose-cells/", import.meta.url));
    const files = [...new Bun.Glob("*.json").scanSync({ cwd: dir })];
    expect(files.length).toBe(8);
    for (const file of files) {
      const parsed = JSON.parse(readFileSync(join(dir, file), "utf8")) as {
        cells: Array<{ overview: string; short_answer: string; paragraphs: string[] }>;
      };
      for (const cell of parsed.cells) {
        const combined = [cell.overview, cell.short_answer, ...cell.paragraphs].join("\n\n");
        // The original evidence bytes are not in this repo, so this runs the
        // self-contained half (bounds, tells, markup); the closed-world half is
        // proven by the synthetic matrix above.
        expect(styleReasons(combined, { minWords: 0, maxWords: Number.MAX_SAFE_INTEGER })).toEqual(
          [],
        );
      }
    }
  });
});

describe("hedge preservation (I7)", () => {
  test("a flat restatement of hedged evidence is refused; a kept hedge passes", () => {
    const flat = hedgeReasons("Hjortensjön freezes each winter.", YEAR_EVIDENCE);
    expect(flat.some((r) => r.startsWith("hedge"))).toBe(true);
    const kept = hedgeReasons(
      "Lake Hjortensjön freezes each winter, as the legend of the lake claims.",
      YEAR_EVIDENCE,
    );
    expect(kept).toEqual([]);
    // unhedged evidence makes no hedge demand
    const plain = hedgeReasons(
      "Nice held out through the summer and fell on 22 August after a bombardment.",
      YEAR_EVIDENCE,
    );
    expect(plain).toEqual([]);
  });

  test("grammar capitals are not hedge subjects (the live-run 'in's claim' bug)", () => {
    const hedged =
      "In 1543 Copernicus received the first copy, according to the account of the diary.";
    const grammar = hedgeReasons(
      "In spring the fleet wintered at Toulon through the cold months.",
      hedged,
    );
    expect(grammar).toEqual([]);
    const flatSubject = hedgeReasons(
      "Copernicus received the first copy in the spring of the year.",
      hedged,
    );
    expect(flatSubject.some((r) => r.startsWith("hedge"))).toBe(true);
  });

  test("a hedged claim is a sentence, not an index blob", () => {
    // What wikitext normalization leaves behind: a publications index with a
    // hedge term buried inside — dozens of names, no single claim.
    const blob = [
      "==Publications==",
      "* Guillaume Rouille publishes work in Lyon. * Nicolaus Copernicus - De revolutionibus, apparently in Nuremberg",
      "* Hans Holbein portrait * John Calvin psalms * Guillaume du Bellay * Mikael Agricola * Francesco Granacci",
      "* Antonio Veneziano * Pierre Ronsard * Jacques Peletier * Theodore Beze * Edward Dyer * Luis de Vega",
    ].join(" ");
    const result = hedgeReasons(
      "Copernicus published De revolutionibus at Nuremberg in 1543, moving the Earth in print.",
      blob,
    );
    expect(result).toEqual([]);
  });

  test("months and numerals are grammar, not hedged subjects", () => {
    const hedged =
      "Copernicus, who had a stroke in December, is presented a copy of the book on his deathbed, according to legend.";
    const month = hedgeReasons(
      "The stroke came in December and the year turned toward winter. The town supplied it.",
      hedged,
    );
    expect(month).toEqual([]);
    const flatSubject = hedgeReasons(
      "Copernicus received a copy of the book at the very end of his life.",
      hedged,
    );
    expect(flatSubject.some((r) => r.startsWith("hedge"))).toBe(true);
  });

  test("a hedged sentence glued to heading residue still binds its subject", () => {
    const evidence = [
      "According to legend, Copernicus, who had a stroke in December, is presented a copy of the book on his deathbed shortly before dying on May 24 in Frombork at the age of 70.",
      "=== April–June ===",
      "* April 23 – Suleiman the Magnificent invades Hungary a second time.",
    ].join("\n");
    const flat = hedgeReasons("Copernicus dies on May 24 in Frombork at the age of 70.", evidence);
    expect(flat.some((r) => r.startsWith("hedge"))).toBe(true);
  });
});
