// Gates tests (I7, I11): the closed-world core is a faithful port of V1's proven
// machinery, so the tests pin both directions — every frozen V1 prose cell passes
// its own gate, and every class of drift (invented name/number, dropped hedge,
// machine tell, markup residue, checksum drift) is rejected and named.
import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  bindEvidence,
  closedWorldReport,
  gatePlaceChapterCell,
  gateRegisterText,
  gateThroughline,
  gateWhyHere,
  gateYearLede,
  hedgeCensus,
  mechanismReasons,
  styleReasons,
} from "@palimpsest/llm";

// A synthetic evidence packet whose contents the tests control exactly.
const EVIDENCE = [
  "In 1543 Suleiman the Magnificent led his fleet to Toulon for the winter.",
  "The town of Nice withstood a bombardment before falling on 22 August.",
  "Hjortensjön freezes each winter, as the legend of the lake claims.",
  "The Roman empire coined its last solidus under a Thracian emperor.",
].join("\n");

describe("closedWorldReport (V1 port)", () => {
  test("prose drawn from its evidence stays inside the closed world", () => {
    const out = "Suleiman wintered his fleet at Toulon in 1543; Nice fell on 22 August.";
    const report = closedWorldReport(out, EVIDENCE);
    expect(report.unsupportedNumbers).toEqual([]);
    expect(report.unsupportedNames).toEqual([]);
    expect(report.longerThanSource).toBe(false);
  });

  test("a number the evidence does not contain is named as unsupported", () => {
    const report = closedWorldReport("Suleiman brought 8,500 sailors to Toulon.", EVIDENCE);
    expect(report.unsupportedNumbers.length).toBeGreaterThan(0);
  });

  test("a capitalized name absent from the evidence is unsupported", () => {
    const report = closedWorldReport("Roxelana accompanied the fleet to Toulon.", EVIDENCE);
    expect(report.unsupportedNames).toContain("Roxelana");
  });

  test("a sentence-initial common word is grammar, not a name", () => {
    const report = closedWorldReport(
      "The fleet wintered at Toulon in 1543. But the town held out.",
      EVIDENCE,
    );
    expect(report.unsupportedNames).toEqual([]);
  });

  test("sentence-initial words from the corpus lexicon are exempt, not just function words", () => {
    // "despite"/"shows" sit in common-words.txt (the corpus lexicon V1 uses for
    // the sentence-start exemption) but not in the small function-word set.
    const report = closedWorldReport(
      "Despite the winter, the fleet stayed. Shows how the town supplied it.",
      EVIDENCE,
    );
    expect(report.unsupportedNames).toEqual([]);
  });

  test("diacritic-folded spellings of evidence names stay inside", () => {
    const report = closedWorldReport("Lake Hjortensjon freezes each winter.", EVIDENCE);
    expect(report.unsupportedNames).toEqual([]);
  });

  test("possessives and plurals of evidence words stay inside", () => {
    const report = closedWorldReport(
      "Suleiman's fleet and the fleets of Nice wintered apart.",
      EVIDENCE,
    );
    expect(report.unsupportedNames).toEqual([]);
  });

  test("a demonym built on an evidence stem stays inside", () => {
    const report = closedWorldReport("A Thracian emperor coined the last solidus.", EVIDENCE);
    expect(report.unsupportedNames).toEqual([]);
  });

  test("the reverse rename is rejected: Rome from Roman", () => {
    const report = closedWorldReport("Rome coined its last solidus.", EVIDENCE);
    expect(report.unsupportedNames).toContain("Rome");
  });

  test("output longer than its evidence is flagged", () => {
    const report = closedWorldReport(`${EVIDENCE} ${EVIDENCE}`, EVIDENCE);
    expect(report.longerThanSource).toBe(true);
  });
});

describe("hedge census", () => {
  test("counts hedge vocabulary in evidence and prose", () => {
    expect(
      hedgeCensus("as the legend of the lake claims, probably falsely"),
    ).toBeGreaterThanOrEqual(2);
    expect(hedgeCensus("The fleet wintered at Toulon.")).toBe(0);
  });
});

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

describe("year cell gates (bounds calibrated on the dream dossier)", () => {
  // Year-sized: a real packet is a whole year's sources, far longer than any cell.
  const EV = [
    EVIDENCE,
    "The register of the year must name its evidence, never invent.",
    "Charles opened a fourth round of his dynastic war and England joined the Emperor's side.",
    "Copernicus saw the great work printed at Nuremberg in the spring, and Vesalius laboured over plates at Venice.",
    "Gragn was shot at the lake and his followers scattered; the field of the campaign passed to others.",
    "Holbein painted the court until the plague took him, probably in the autumn, according to the diary.",
  ].join("\n");

  test("a throughline drawn from the evidence passes whole", () => {
    const text =
      "Suleiman led his fleet to Toulon for the winter of 1543, an arrangement the town accepted under pressure. " +
      "The fleet anchored in the roads while the crews quartered across the town; Nice, farther west, had withstood " +
      "a bombardment before falling on 22 August. The Roman empire had coined its last solidus under a Thracian " +
      "emperor, and the legend of the northern lake returned with the freeze.";
    expect(gateThroughline(text, EV)).toMatchObject({ ok: true, reasons: [] });
  });

  test("a register line and its whyHere drawn from the evidence pass", () => {
    expect(
      gateRegisterText(
        "The fleet of Suleiman wintered at Toulon while the town supplied provisions through the cold months.",
        EV,
      ),
    ).toMatchObject({ ok: true, reasons: [] });
    expect(gateWhyHere("The siege anchors the crisis lens for the year.", EV)).toMatchObject({
      ok: true,
      reasons: [],
    });
  });

  test("a register line below the prose floor is refused", () => {
    expect(gateRegisterText("Nice fell.", EV).ok).toBe(false);
  });

  test("a lede that assembles records instead of naming subjects is refused", () => {
    const text =
      "The year 1543 assembles 15 records drawn from the chronicle, each one placed on the page by the compiler " +
      "for the reader below. The register lines keep their lenses and the threads keep their dates. Nothing here " +
      "invents; the year is told by what the sources contain.";
    expect(gateYearLede(text, EV).ok).toBe(false);
  });

  test("an invented name fails the gate and names itself in the reasons", () => {
    const result = gateRegisterText(
      "Roxelana is said to have accompanied the fleet to Toulon for the winter of the campaign.",
      EV,
    );
    expect(result.ok).toBe(false);
    expect(result.reasons.join(" ")).toContain("Roxelana");
  });

  test("evidence hedges must survive: flat restatement of hedged evidence warns", () => {
    const flat = gateRegisterText("Hjortensjön freezes each winter.", EV);
    expect(flat.warnings.some((w) => w.startsWith("hedge"))).toBe(true);
    const kept = gateRegisterText("Hjortensjön freezes each winter, as the legend claims.", EV);
    expect(kept.warnings.some((w) => w.startsWith("hedge"))).toBe(false);
  });

  test("fail-closed retirement: a cell bound to drifting evidence dies", () => {
    const checksum = bindEvidence(EV);
    const good = gateRegisterText(
      "The fleet of Suleiman wintered at Toulon while the town supplied provisions through the cold months.",
      EV,
      checksum,
    );
    expect(good.ok).toBe(true);
    const drifted = gateRegisterText(
      "The fleet of Suleiman wintered at Toulon while the town supplied provisions through the cold months.",
      `${EV} drifted`,
      checksum,
    );
    expect(drifted.ok).toBe(false);
    expect(drifted.reasons.join(" ")).toContain("checksum");
  });
});

describe("golden calibration (I11): the frozen V1 cells pass their own gate", () => {
  test("all eight reference cells clear bounds, tells and markup", async () => {
    const dir = fileURLToPath(new URL("../../fixtures/golden/prose-cells/", import.meta.url));
    const files = [...new Bun.Glob("*.json").scanSync({ cwd: dir })];
    expect(files.length).toBe(8);
    for (const file of files) {
      const parsed = JSON.parse(await Bun.file(join(dir, file)).text());
      for (const cell of parsed.cells) {
        const result = gatePlaceChapterCell(
          {
            overview: cell.overview,
            shortAnswer: cell.short_answer,
            paragraphs: cell.paragraphs,
          },
          // The original evidence bytes live in V1's vault, not here — this runs
          // the self-contained half of the gate (bounds, tells, markup). The
          // closed-world half is proven by the synthetic matrix above and by the
          // live 1543 run against real packets.
          "",
          { styleOnly: true },
        );
        expect(result.reasons).toEqual([]);
      }
    }
  });
});

describe("mechanism tier (see lexicon.ts)", () => {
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

describe("year bounds calibration (the frozen dream pins the bands)", () => {
  test("every cell of the approved 1543 page clears its gate's word bounds", async () => {
    const dream = JSON.parse(await Bun.file("fixtures/dream/year-1543.json").text()) as {
      lede: { text: string };
      throughlines: Array<{ text: string }>;
      register: Array<{ text: string; whyHere: string }>;
    };
    // The word bounds are the unit under test; each text doubles as its own
    // evidence so the closed-world half passes trivially. Tell lists are NOT
    // asserted here: the dream is editorial prose, which may judge importance
    // ("the campaign's hinge") — the tells gate model cells only.
    const boundsOnly = (result: { reasons: string[] }) =>
      result.reasons.filter((reason) => reason.startsWith("words:"));
    expect(boundsOnly(gateYearLede(dream.lede.text, dream.lede.text))).toEqual([]);
    for (const t of dream.throughlines) {
      expect(boundsOnly(gateThroughline(t.text, t.text))).toEqual([]);
    }
    for (const r of dream.register) {
      expect(boundsOnly(gateRegisterText(r.text, r.text))).toEqual([]);
      expect(boundsOnly(gateWhyHere(r.whyHere, r.whyHere))).toEqual([]);
    }
  });
});
