import { describe, expect, it } from "vitest";
import { META_RE, repeatedSentences } from "../src/compile/scriptorium/check-loop.ts";
import { applyPassageCitations } from "../src/compile/scriptorium/dossier-recipe.ts";
import { glossaryTerms, sectionKey } from "../src/compile/scriptorium/glossary.ts";
import { collectProse, groundingCheck, scoreProse } from "../src/compile/scriptorium/metrics.ts";
import { isOffEra, type Passage } from "../src/compile/scriptorium/passages.ts";
import { normalizeDraftShape } from "../src/compile/scriptorium/shape.ts";
import { linkIsContact, yearsBetween } from "../src/compile/scriptorium/slots.ts";
import { parseWikipediaBundle } from "../src/sources/wikipedia.ts";

describe("Scriptorium boundaries", () => {
  it("drops Wikipedia sections from another era, reading BCE dates and centuries", () => {
    const span = [740, 760] as const;
    expect(isOffEra("Ancient Egypt (3150 BCE–305 BCE)", span)).toBe(true);
    expect(isOffEra("Freedom of the press", span)).toBe(true);
    expect(isOffEra("Ptolemaic and Roman Egypt (305 BCE–641 CE)", span)).toBe(false);
    expect(isOffEra("Early period (5th–8th century)", span)).toBe(false);
    expect(isOffEra("Terminal period (1366–late 15th century)", span)).toBe(true);
    expect(isOffEra("Economy", [1880, 1910])).toBe(false);
  });

  it("flags numbers and names the evidence never mentions, including comma-grouped figures", () => {
    const prose = collectProse({
      historianIntro: {
        paragraphs: ["The Baqt of 652 required 360 captives a year, and Potosí sent 10,000 more."],
      },
    });
    const m = scoreProse(prose, "Makuria agreed the Baqt in 652; it demanded 360 slaves yearly.");
    expect(m.ungroundedNumbers).toEqual(["10,000"]);
    expect(m.ungroundedNames).toEqual(["Potosí"]);
  });

  it("derives citations from cited passages and never from ids outside allowedSources", () => {
    const passages: Passage[] = [
      { id: "P01", group: "source", label: "a", text: "x", cite: "wp-main" },
      { id: "P02", group: "source", label: "b", text: "y", cite: "not-allowed" },
    ];
    const draft = { deepInsights: [{ passages: ["P01", "P02"], citations: ["typo"] }] };
    applyPassageCitations(draft, passages, new Set(["wp-main"]));
    expect(draft.deepInsights[0]?.citations).toEqual(["wp-main"]);
  });
});

describe("Scriptorium check loop", () => {
  it("finds every narrative item with the passages it cites, so each sentence is checked against its own evidence", async () => {
    const { collectProseItems } = await import("../src/compile/scriptorium/check-loop.ts");
    const draft = {
      historianIntro: {
        paragraphs: ["First para.", "Second para."],
        paragraphPassages: [["P01"], ["P02", "P03"]],
      },
      deepInsights: [{ insight: "An insight.", passages: ["P04"] }],
      archivalSilences: "Nothing survives.",
    };
    const items = collectProseItems(draft);
    expect(items.map((i) => [i.key, i.passages()])).toEqual([
      ["historianIntro.paragraphs.0", ["P01"]],
      ["historianIntro.paragraphs.1", ["P02", "P03"]],
      ["deepInsights.0.insight", ["P04"]],
      ["archivalSilences", []],
    ]);
    items[1]?.set("Rewritten.");
    expect(draft.historianIntro.paragraphs[1]).toBe("Rewritten.");
  });
});

describe("Scriptorium shape fixes", () => {
  it("repairs bookkeeping errors without touching a sentence", async () => {
    const draft = {
      mythVsEvidence: [{ myth: "a" }, { myth: "b" }, { myth: "c" }],
      causalChain: [{ step: 4, discipline: "trade", detail: "kept" }],
      deepInsights: [
        { discipline: "matter-tech", insight: "first" },
        { discipline: "craft", insight: "duplicate after mapping" },
      ],
    };
    normalizeDraftShape(draft);
    expect(draft.mythVsEvidence).toHaveLength(2);
    expect(draft.causalChain[0]).toEqual({ step: 1, discipline: "economy-law", detail: "kept" });
    expect(draft.deepInsights.map((d) => d.insight)).toEqual(["first"]);
  });
});

describe("Scriptorium sentence splitting", () => {
  it("never splits at circa, initials or decimals, since the loop deletes whole sentences", async () => {
    const { splitSentences } = await import("../src/compile/scriptorium/metrics.ts");
    expect(
      splitSentences(
        "Dholavira grew c. 2600 BCE under rulers we cannot name. Its stones scored 7.5 on the scale. E. D. Morel campaigned for reform.",
      ),
    ).toEqual([
      "Dholavira grew c. 2600 BCE under rulers we cannot name.",
      "Its stones scored 7.5 on the scale.",
      "E. D. Morel campaigned for reform.",
    ]);
  });

  it("keeps list items and every paragraph in full mode, and leaves the default unchanged", () => {
    const para = (n: number) =>
      `<p>Paragraph ${n} of the section, long enough to be kept as text.</p>`;
    const html = `<section data-mw-section-id="0"><p>Lead paragraph about the treaty and its long history.</p></section><section data-mw-section-id="1"><h2>Provisions</h2>${para(1)}<ul><li>360 slaves a year were to be sent to Egypt</li><li id="cite_note-1">A reference</li></ul>${para(2)}${para(3)}${para(4)}</section>`;
    const bytes = new TextEncoder().encode(
      JSON.stringify({ title: "Baqt", latest: { id: 7 }, html }),
    );
    const plain = parseWikipediaBundle(bytes, "en").sections[0]?.paragraphs ?? [];
    const full = parseWikipediaBundle(bytes, "en", { full: true }).sections[0]?.paragraphs ?? [];
    expect(plain).toHaveLength(3);
    expect(plain.join(" ")).not.toContain("360 slaves");
    expect(full).toHaveLength(5);
    expect(full[1]).toBe("360 slaves a year were to be sent to Egypt");
  });

  it("reads a figure written in Persian or Arabic digits as the same number", () => {
    const g = groundingCheck(
      "A census counted 52,919,309 people in 755.",
      "سرشماری ۵۲٬۹۱۹٬۳۰۹ نفر در ٧٥٥",
      "",
    );
    expect(g.ungroundedNumbers).toEqual([]);
  });

  it("catches prose about its own evidence but not the word passage in history", () => {
    for (const s of [
      "No passage states contact between them.",
      "The curated link traces rubber.",
      "That is not stated in the record.",
    ]) {
      expect(META_RE.test(s), s).toBe(true);
    }
    for (const s of [
      "Traders had safe passage.",
      "Drains ran through covered passages.",
      "A passage now lost proposed a continent.",
      "The passage Starr cites is lost.",
    ]) {
      expect(META_RE.test(s), s).toBe(false);
    }
  });

  it("treats a curated link as contact only when one passage names both ends", () => {
    const link = {
      id: "a",
      kind: "trade" as const,
      from: "Lothal Dockyard",
      to: "Dilmun (Bahrain)",
      label: "",
      summary: "",
      citations: [] as string[],
    };
    expect(linkIsContact(link, ["Seals from Dilmun were found at Lothal."])).toBe(true);
    expect(linkIsContact(link, ["Lothal had a dockyard.", "Dilmun traded with Ur."])).toBe(false);
  });

  it("counts years across 1 BCE to 1 CE without a year zero", () => {
    expect(yearsBetween(-2600, -1900)).toBe(700);
    expect(yearsBetween(-10, 10)).toBe(19);
    expect(yearsBetween(640, 660)).toBe(20);
  });

  it("picks concept links for the glossary, not names or the dossier's own topics", () => {
    const link = (text: string, targetTitle: string) => ({ text, targetTitle, start: 0, end: 0 });
    const wp = {
      lang: "en",
      title: "T",
      revision: 1,
      url: "",
      leadSummary: "",
      sections: [],
      leadParagraphs: [
        {
          text: "",
          links: [
            link("jiedushi", "Jiedushi"),
            link("jiedushi", "Jiedushi"),
            link("Du Fu", "Du Fu"),
            link("ancient Egypt", "Ancient Egypt"),
            link("tang", "Tang dynasty"),
            link("romanized", "Romanization of Arabic"),
          ],
        },
      ],
    };
    const lead = new Set([sectionKey("T", "Overview")]);
    expect(glossaryTerms([wp], new Set(["tang dynasty"]), lead)).toEqual(["Jiedushi"]);
    expect(glossaryTerms([wp], new Set(), new Set())).toEqual([]);
  });

  it("flags a sentence that restates an earlier section, not one that is new", () => {
    const flagged = repeatedSentences([
      {
        key: "intro",
        text: "Annual deliveries of enslaved people travelled north from Makuria to Egypt.",
      },
      {
        key: "facet",
        text: "Annual deliveries of enslaved people travelled north from Makuria into Egypt. Wheat and textiles came south.",
      },
    ]);
    expect([...flagged].map((f) => f.split("\u0000")[0])).toEqual(["facet"]);
  });

  it("removes an emptied intro paragraph and joins a fifth into the fourth", () => {
    const para = (n: number) => `Paragraph ${n} carries enough words to count as real prose here.`;
    const draft = {
      historianIntro: {
        paragraphs: [para(1), "Too short.", para(2), para(3), para(4), para(5)],
        paragraphPassages: [["P1"], ["P2"], ["P3"], ["P4"], ["P5"], ["P6"]],
      },
    };
    normalizeDraftShape(draft);
    expect(draft.historianIntro.paragraphs).toHaveLength(4);
    expect(draft.historianIntro.paragraphs[3]).toBe(`${para(4)} ${para(5)}`);
    expect(draft.historianIntro.paragraphPassages).toEqual([["P1"], ["P3"], ["P4"], ["P5", "P6"]]);
  });

  it("removes stubs left by sentence drops without rewording anything", () => {
    const step = (detail: string) => ({ discipline: "archaeology", title: "A step", detail });
    const long = "A detail long enough to keep as it is.";
    const draft: Record<string, unknown> = {
      historiographicalNote: "Too short.",
      causalChain: [step(long), step("Stub."), step(long), step(long)],
      entityBlurbs: [{ shortBlurb: "A short blurb here.", longBlurb: "Cut." }],
    };
    normalizeDraftShape(draft);
    expect(draft.historiographicalNote).toBeUndefined();
    expect((draft.causalChain as unknown[]).length).toBe(3);
    expect(draft.entityBlurbs).toEqual([]);
  });
});
