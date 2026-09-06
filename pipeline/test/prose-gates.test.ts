// Gates tests (I7, I11): the closed-world core is a faithful port of V1's proven
// machinery, so the tests pin both directions — every frozen V1 prose cell passes
// its own gate, and every class of drift (invented name/number, dropped hedge,
// machine tell, markup residue, checksum drift) is rejected and named.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  bindEvidence,
  closedWorldReport,
  fusionReasons,
  gatePlaceChapterCell,
  gatePlaceSentence,
  gateRegisterText,
  gateThroughline,
  gateWhyHere,
  gateYearLede,
  hedgeCensus,
  mechanismReasons,
  momentAnchoringReasons,
  parseLexicon,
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
      "The fleet lay in the roads through the cold months. Nice, farther west, had withstood a bombardment. " +
      "It fell on 22 August. The Roman empire had coined its last solidus under a Thracian emperor. " +
      "The legend of the northern lake returned with the freeze.";
    expect(gateThroughline(text, EV)).toMatchObject({ ok: true, reasons: [] });
  });

  test("a register line and its whyHere drawn from the evidence pass", () => {
    expect(
      gateRegisterText(
        "The fleet of Suleiman wintered at Toulon. The town supplied provisions through the cold months.",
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

  test("evidence hedges must survive: flat restatement of hedged evidence is refused", () => {
    const flat = gateRegisterText("Hjortensjön freezes each winter.", EV);
    expect(flat.ok).toBe(false);
    expect(flat.reasons.some((r) => r.startsWith("hedge"))).toBe(true);
    const kept = gateRegisterText(
      "Lake Hjortensjön freezes each winter, as the legend of the lake claims.",
      EV,
    );
    expect(kept.ok).toBe(true);
    expect(kept.reasons.some((r) => r.startsWith("hedge"))).toBe(false);
    // unhedged evidence makes no hedge demand
    const plain = gateRegisterText(
      "Nice held out through the summer and fell on 22 August after a bombardment.",
      EV,
    );
    expect(plain.ok).toBe(true);
    expect(plain.reasons.some((r) => r.startsWith("hedge"))).toBe(false);
  });

  test("grammar capitals are not hedge subjects (the live-run 'in's claim' bug)", () => {
    const hedgedEv =
      "In 1543 Copernicus received the first copy, according to the account of the diary.";
    // "In" is grammar, not a hedged subject — a cell starting "In …" is not flat restatement
    const cell = gateRegisterText(
      "In spring the fleet wintered at Toulon through the cold months.",
      hedgedEv,
    );
    expect(cell.reasons.some((r) => r.startsWith("hedge"))).toBe(false);
    // the genuinely hedged subject is still enforced
    const flatSubject = gateRegisterText(
      "Copernicus received the first copy in the spring of the year.",
      hedgedEv,
    );
    expect(flatSubject.reasons.some((r) => r.startsWith("hedge"))).toBe(true);
  });

  test("a hedged claim is a sentence, not an index blob (the live-run list residue)", () => {
    // What wikitext normalization leaves behind: a publications index with a
    // hedge term buried inside — dozens of names, no single claim.
    const blob = [
      "==Publications==",
      "* Guillaume Rouille publishes work in Lyon. * Nicolaus Copernicus - De revolutionibus, apparently in Nuremberg",
      "* Hans Holbein portrait * John Calvin psalms * Guillaume du Bellay * Mikael Agricola * Francesco Granacci",
      "* Antonio Veneziano * Pierre Ronsard * Jacques Peletier * Theodore Beze * Edward Dyer * Luis de Vega",
    ].join(" ");
    // the blob creates no hedge subjects: the archive's hedged claims come from
    // sentences, and an index that mentions Copernicus hedges nothing
    const cell = gateRegisterText(
      "Copernicus published De revolutionibus at Nuremberg in 1543, moving the Earth in print.",
      blob,
    );
    expect(cell.reasons.some((r) => r.startsWith("hedge"))).toBe(false);
  });

  test("months and numerals are grammar, not hedged subjects", () => {
    const hedgedEv =
      "Copernicus, who had a stroke in December, is presented a copy of the book on his deathbed, according to legend.";
    // a flat sentence naming the hedged claim's MONTH is not flat restatement of the legend
    const cell = gateRegisterText(
      "The stroke came in December and the year turned toward winter. The town supplied it.",
      hedgedEv,
    );
    expect(cell.reasons.some((r) => r.startsWith("hedge"))).toBe(false);
    // the subject himself is still protected
    const flatSubject = gateRegisterText(
      "Copernicus received a copy of the book at the very end of his life.",
      hedgedEv,
    );
    expect(flatSubject.reasons.some((r) => r.startsWith("hedge"))).toBe(true);
  });

  test("a hedged sentence glued to heading residue still binds its subject", () => {
    // Real packet shape: the legend sentence ends at a line break, and the
    // sentence splitter cannot cross the "===" heading — so the hedge rule
    // must split the evidence on lines before hunting hedged claims.
    const ev = [
      "According to legend, Copernicus, who had a stroke in December, is presented a copy of the book on his deathbed shortly before dying on May 24 in Frombork at the age of 70.",
      "=== April–June ===",
      "* April 23 – Suleiman the Magnificent invades Hungary a second time.",
    ].join("\n");
    const flat = gateRegisterText("Copernicus dies on May 24 in Frombork at the age of 70.", ev);
    expect(flat.reasons.some((r) => r.startsWith("hedge"))).toBe(true);
  });

  test("fail-closed retirement: a cell bound to drifting evidence dies", () => {
    const checksum = bindEvidence(EV);
    const good = gateRegisterText(
      "The fleet of Suleiman wintered at Toulon. The town supplied provisions through the cold months.",
      EV,
      checksum,
    );
    expect(good.ok).toBe(true);
    const drifted = gateRegisterText(
      "The fleet of Suleiman wintered at Toulon. The town supplied provisions through the cold months.",
      `${EV} drifted`,
      checksum,
    );
    expect(drifted.ok).toBe(false);
    expect(drifted.reasons.join(" ")).toContain("checksum");
  });
});

describe("fusion join gate (I8's mechanical half, scheduled before ⑬)", () => {
  test("the audit's mechanically-caught fused classes are all rejected", () => {
    const fused = [
      // simultaneity join ("as the ... arrive") (lede)
      "Tokugawa Ieyasu is born in Japan as the first Europeans arrive there.",
      // forward narration (register)
      "He will later become shōgun, dying in 1616.",
      // causal join
      "The fleet wintered at Toulon because the king wanted the port watched.",
    ];
    for (const sentence of fused) {
      expect(fusionReasons(sentence).length).toBeGreaterThan(0);
    }
  });

  test("one record's sentence naming two participants without a join survives", () => {
    expect(fusionReasons("Henry VIII allies with Charles V against France.")).toEqual([]);
  });

  test("one event with a conjoined object list survives ('captures A and B')", () => {
    expect(
      fusionReasons("Suleiman the Magnificent captures Esztergom and Székesfehérvár."),
    ).toEqual([]);
    expect(
      fusionReasons("The campaign captured Esztergom, Székesfehérvár, Siklós and Szeged."),
    ).toEqual([]);
  });

  test("conjoin fusion is a known residual: it is the audit's job, not the gate's", () => {
    // Verb-shape heuristics were tried and recalibrated on the v4 cells (21/57
    // flags, plural-noun noise): coordination cannot be separated mechanically
    // from compound predicates at this granularity. The gate keeps the
    // high-precision classes; this class is covered by the prompt's example
    // and graded by the fusion audit (I8 tripwire).
    expect(
      fusionReasons(
        "Martin Luther publishes On the Jews and Their Lies, and Mikael Agricola publishes Abckiria.",
      ),
    ).toEqual([]);
  });

  test("a bare 'and' inside one record's phrase survives", () => {
    expect(
      fusionReasons("The Act for the Advancement of True Religion touched land and sea."),
    ).toEqual([]);
  });

  test("forward narration is named even when no second record is named", () => {
    const reasons = fusionReasons("He will later become shōgun, dying in 1616.");
    expect(reasons.join(" ")).toContain("forward");
  });

  test("sentence-initial join markers are caught too (the B1 evasion)", () => {
    const initial = [
      "While the fleet wintered at Toulon, the town supplied provisions.",
      "As the first Europeans arrived, Tokugawa Ieyasu was born.",
      "Because the king wanted the port watched, the fleet wintered there.",
    ];
    for (const sentence of initial) {
      expect(fusionReasons(sentence).length).toBeGreaterThan(0);
    }
  });

  test("a hedge-preserving sentence is exempt from the join scan (S1: the gates divide labour)", () => {
    // The hedge vocabulary makes this the hedge rule's territory; the gate
    // must not reject the canonical hedge phrasing as a join.
    expect(
      fusionReasons("Lake Hjortensjön freezes each winter, as the legend of the lake claims."),
    ).toEqual([]);
  });

  test("appellation role language is not a join (S3: 'known as the father of')", () => {
    expect(fusionReasons("Herodotus is known as the father of history.")).toEqual([]);
    expect(fusionReasons("He served as a diplomat in Venice.")).toEqual([]);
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

describe("lexicon.txt loader (the gate word lists are data, loaded fail-closed)", () => {
  const lexiconPath = join(
    fileURLToPath(new URL("../../packages/llm/src", import.meta.url)),
    "lexicon.txt",
  );

  test("parses the committed data verbatim — padded markers survive, counts hold", () => {
    const sections = parseLexicon(readFileSync(lexiconPath, "utf8"));
    expect(sections.get("fusion-join-markers")).toContain(" as the ");
    expect(sections.get("function-words")).toHaveLength(113);
    expect(sections.get("denied-phrases")).toHaveLength(68);
    expect(sections.get("mechanism-phrases")).toHaveLength(36);
    expect(sections.get("non-subject-tokens")).toHaveLength(16);
    expect(sections.get("appellation-verbs")).toHaveLength(16);
    expect(sections.get("hedge-terms")).toHaveLength(29);
  });

  test("duplicate sections, section-less entries, and empty sections all throw", () => {
    expect(() => parseLexicon("[a]\nx\n[a]\ny\n")).toThrow(/duplicate/);
    expect(() => parseLexicon("x\n[a]\n")).toThrow(/before any/);
    expect(() => parseLexicon("# only a comment\n")).not.toThrow();
  });
});

describe("gatePlaceSentence (ship pass v5 — the per-sentence lede lane)", () => {
  const FILL = "and the town and the harbour and the winter and the lake".split(/\s+/);
  const sentence = (words: number, stem: string): string => {
    const parts = stem.split(/\s+/);
    while (parts.length < words)
      parts.push(...FILL.slice(0, Math.min(FILL.length, words - parts.length)));
    return parts.slice(0, words).join(" ");
  };

  test("a gated sentence inside the closed world passes", () => {
    const gate = gatePlaceSentence(
      "Suleiman led his fleet to Toulon for the winter of 1543.",
      EVIDENCE,
    );
    expect(gate.ok).toBe(true);
  });

  test("boundary: the 8-word floor holds, 7 words refuse", () => {
    const at = gatePlaceSentence("Suleiman led his whole fleet to Toulon southward.", EVIDENCE);
    expect(at.ok).toBe(true);
    const under = gatePlaceSentence("Suleiman led his whole fleet to Toulon.", EVIDENCE);
    expect(under.ok).toBe(false);
    expect(under.reasons.join("; ")).toMatch(/outside 8-45/);
  });

  test("boundary: 45 words pass, 46 refuse", () => {
    const stem = "Suleiman led his fleet to Toulon.";
    const at = gatePlaceSentence(sentence(45, stem), EVIDENCE);
    expect(at.reasons.filter((r) => r.startsWith("words:"))).toEqual([]);
    const over = gatePlaceSentence(sentence(46, stem), EVIDENCE);
    expect(over.reasons.some((r) => r.startsWith("words:"))).toBe(true);
  });

  test("the closed world still binds at sentence scope: an invented name refuses", () => {
    const gate = gatePlaceSentence(
      "Roxelana accompanied the fleet to Toulon for the winter.",
      EVIDENCE,
    );
    expect(gate.ok).toBe(false);
    expect(gate.reasons.join("; ")).toMatch(/Roxelana/);
  });

  test("checksum drift retires the cell", () => {
    const gate = gatePlaceSentence(
      "Suleiman led his fleet to Toulon for the winter.",
      EVIDENCE,
      "not-the-checksum",
    );
    expect(gate.ok).toBe(false);
    expect(gate.reasons.join("; ")).toMatch(/checksum/);
  });
});

describe("momentAnchoringReasons (the v4 fused class, mechanical pre-gate)", () => {
  test("a standing fact stated under the moment year is named", () => {
    const reasons = momentAnchoringReasons(
      "In 1543, the city is the capital of the kingdom.",
      1543,
    );
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toMatch(/moment-year anchoring/);
  });

  test("the comma-less form is caught too (widened from v4)", () => {
    const reasons = momentAnchoringReasons(
      "By 1543 the harbour remains the fleet's winter base.",
      1543,
    );
    expect(reasons).toHaveLength(1);
  });

  test("a dated event at the moment year passes", () => {
    expect(momentAnchoringReasons("In 1543 the Ottoman fleet wintered at Toulon.", 1543)).toEqual(
      [],
    );
  });

  test("a standing fact with no moment year passes", () => {
    expect(momentAnchoringReasons("The city is the capital of the kingdom.", 1543)).toEqual([]);
  });

  test("other years are untouched", () => {
    expect(
      momentAnchoringReasons("In 1536 the town of Nice withstood a bombardment.", 1543),
    ).toEqual([]);
  });
});
