import { describe, expect, it } from "vitest";
import { applyPassageCitations } from "../src/compile/scriptorium/dossier-recipe.ts";
import { collectProse, scoreProse } from "../src/compile/scriptorium/metrics.ts";
import { isOffEra, type Passage } from "../src/compile/scriptorium/passages.ts";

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
