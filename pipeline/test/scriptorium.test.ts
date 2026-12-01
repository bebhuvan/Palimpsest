import { describe, expect, it } from "vitest";
import { META_RE } from "../src/compile/scriptorium/check-loop.ts";
import { applyPassageCitations } from "../src/compile/scriptorium/dossier-recipe.ts";
import { collectProse, groundingCheck, scoreProse } from "../src/compile/scriptorium/metrics.ts";
import { isOffEra, type Passage } from "../src/compile/scriptorium/passages.ts";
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
    const { normalizeDraftShape } = await import("../src/compile/scriptorium/shape.ts");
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
});
