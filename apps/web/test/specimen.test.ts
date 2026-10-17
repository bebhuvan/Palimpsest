import { describe, expect, test } from "bun:test";
import type { Block, Paragraph } from "@palimpsest/contracts";
import type { RegisterEntry } from "../src/lib/records";
import {
  type BarGroup,
  type BarRect,
  barRows,
  bestParagraph,
  evidenceLabel,
  formatQuantity,
  matchRows,
  type Quantity,
} from "../src/lib/specimen";

// The two 1543 battles' counted strengths and losses, copied by value from the compiled year
// dossier so the pairing and scaling rules are pinned against real evidence.
const EVIDENCE = "wikipedia:en:Battle of Wayna Daga";

function quantity(value: number, unit: string, extra: Partial<Quantity> = {}): Quantity {
  return { value, unit, evidence: EVIDENCE, ...extra };
}

const waynaLeft: Quantity[] = [
  quantity(8000, "infantry"),
  quantity(500, "cavalry"),
  quantity(70, "Portuguese arquebusiers"),
  quantity(60, "Portuguese cavalry"),
];
const waynaRight: Quantity[] = [
  quantity(14000, "infantry"),
  quantity(1200, "cavalry"),
  quantity(200, "Ottoman arquebusiers"),
];
const waynaLossesLeft: Quantity[] = [quantity(4, "Portuguese killed")];
const waynaLossesRight: Quantity[] = [quantity(160, "Ottoman killed")];
const murosLeft: Quantity[] = [quantity(25, "warships")];
const murosRight: Quantity[] = [quantity(16, "warships")];

function rects(drawables: ReturnType<typeof barRows>["drawables"]): BarRect[] {
  return drawables.filter((drawable): drawable is BarRect => drawable.kind === "rect");
}

const sides = (): Extract<Block, { kind: "battle" }>["sides"] => [
  {
    parties: [{ name: "Ethiopian Empire" }],
    commanders: [{ name: "Gelawdewos" }],
    strength: [],
    losses: [],
  },
  {
    parties: [{ name: "Adal Sultanate" }],
    commanders: [{ name: "Ahmad ibn Ibrahim" }],
    strength: [],
    losses: [],
  },
];

function paragraph(text: string, doors: Paragraph["doors"] = []): Paragraph {
  return { text, doors, origin: "assembled", evidence: [] };
}

function waynaEntry(precision: "day" | "year" = "day"): RegisterEntry {
  const date =
    precision === "day"
      ? ({ year: 1543, precision: "day", month: 2, day: 21, calendar: "gregorian" } as const)
      : ({ year: 1543, precision: "year", calendar: "gregorian" } as const);
  return {
    record: "battle-of-wayna-daga",
    heading: "Battle of Wayna Daga",
    kind: "conflict",
    dimension: "war",
    date,
    dateRole: "happened",
    block: { kind: "battle", sides: sides() },
    notes: [paragraph("A note.")],
  };
}

describe("matchRows", () => {
  test("pairs Wayna Daga's counts by head noun and keeps the unmatched one on its side", () => {
    const rows = matchRows(waynaLeft, waynaRight);
    expect(rows.map(([a, b]) => [a?.unit, b?.unit])).toEqual([
      ["infantry", "infantry"],
      ["cavalry", "cavalry"],
      ["Portuguese arquebusiers", "Ottoman arquebusiers"],
      ["Portuguese cavalry", undefined],
    ]);
  });

  test("pairs Muros Bay's warship counts", () => {
    const rows = matchRows(murosLeft, murosRight);
    expect(rows.map(([a, b]) => [a?.value, b?.value])).toEqual([[25, 16]]);
  });

  test("an unpaired quantity stays on the side that gave it", () => {
    const rows = matchRows([quantity(60, "Portuguese cavalry")], [quantity(25, "warships")]);
    expect(rows.map(([a, b]) => [a?.unit, b?.unit])).toEqual([
      ["Portuguese cavalry", undefined],
      [undefined, "warships"],
    ]);
  });

  test("a vessel count never pairs with a person count of the same head", () => {
    const rows = matchRows([quantity(23, "ships captured")], [quantity(100, "prisoners captured")]);
    expect(rows.map(([a, b]) => [a?.unit, b?.unit])).toEqual([
      ["ships captured", undefined],
      [undefined, "prisoners captured"],
    ]);
  });
});

describe("formatQuantity", () => {
  test("groups thousands and keeps the evidence's own bound", () => {
    expect(formatQuantity(quantity(8000, "infantry"))).toBe("8,000");
    expect(formatQuantity(quantity(3000, "casualties", { bound: "over" }))).toBe("over 3,000");
    expect(formatQuantity(quantity(12000, "soldiers", { bound: "at-least" }))).toBe(
      "at least 12,000",
    );
    expect(formatQuantity(quantity(25, "warships", { bound: "at-most" }))).toBe("at most 25");
    expect(formatQuantity(quantity(500, "cavalry", { bound: "about" }))).toBe("about 500");
    expect(formatQuantity(quantity(3.5, "ships"))).toBe("3.5");
  });
});

describe("barRows", () => {
  test("lengths share one scale per family and never draw below two", () => {
    const groups: BarGroup[] = [{ name: "Strength", rows: matchRows(waynaLeft, waynaRight) }];
    const { drawables } = barRows(groups, 0, 932, 78, 118);
    const bars = rects(drawables);
    // maxLength = 932/2 - 78 - 118 = 270; the people family is scaled to its own maximum (14,000).
    expect(bars[0]?.width).toBe(154.3);
    expect(bars[0]?.x).toBe(233.7);
    expect(bars[1]?.width).toBe(270);
    // 270 * 70 / 14000 = 1.35, below the two-pixel floor.
    expect(bars[4]?.width).toBe(2);
  });

  test("vessel counts scale among themselves", () => {
    const groups: BarGroup[] = [{ name: "Strength", rows: matchRows(murosLeft, murosRight) }];
    const { drawables } = barRows(groups, undefined, 932, 78, 118);
    const bars = rects(drawables);
    expect(bars[0]?.width).toBe(270);
    expect(bars[1]?.width).toBe(172.8);
    expect(bars[0]?.cls).toBe("bar-even");
  });

  test("the winner's bar is marked and the other side's is not", () => {
    const groups: BarGroup[] = [{ name: "Strength", rows: matchRows(waynaLeft, waynaRight) }];
    const { drawables } = barRows(groups, 0, 932, 78, 118);
    const bars = rects(drawables);
    expect(bars[0]?.cls).toBe("bar-won");
    expect(bars[1]?.cls).toBe("bar-other");
  });

  test("two groups stack and set the height and spines", () => {
    const groups: BarGroup[] = [
      { name: "Strength", rows: matchRows(waynaLeft, waynaRight) },
      { name: "Losses", rows: matchRows(waynaLossesLeft, waynaLossesRight) },
    ];
    const chart = barRows(groups, 0, 932, 78, 118);
    expect(chart.height).toBe(173);
    expect(chart.spines).toEqual([
      { x: 388, y1: 16, y2: 161 },
      { x: 544, y1: 16, y2: 161 },
    ]);
    const bars = rects(chart.drawables);
    expect(bars.at(-2)?.width).toBe(6.8);
    expect(bars.at(-1)?.width).toBe(270);
  });
});

describe("evidenceLabel", () => {
  test("names Wikipedia in any language", () => {
    expect(evidenceLabel("wikipedia:en:Battle of Wayna Daga")).toBe(
      "Wikipedia, Battle of Wayna Daga",
    );
    expect(evidenceLabel("wikipedia:fr:Siège de Nice")).toBe("Wikipedia, Siège de Nice");
    expect(evidenceLabel("wikidata:Q123456")).toBe("wikidata:Q123456");
  });
});

describe("bestParagraph", () => {
  test("prefers the paragraph that doors the record", () => {
    const entry = waynaEntry();
    const paragraphs = [
      paragraph("Nothing here."),
      paragraph("Also nothing."),
      paragraph("The battle happened.", [{ start: 4, end: 10, record: entry.record }]),
    ];
    expect(bestParagraph(entry, paragraphs)).toBe(2);
  });

  test("without a door, a paragraph naming the day is preferred", () => {
    const entry = waynaEntry();
    const paragraphs = [
      paragraph("Other prose."),
      paragraph("On 21 February the armies met."),
      paragraph("Later prose."),
    ];
    expect(bestParagraph(entry, paragraphs)).toBe(1);
  });

  test("otherwise the paragraph naming the most of its parties and heading wins", () => {
    const entry = waynaEntry("year");
    const paragraphs = [
      paragraph("A quiet paragraph about nothing in particular."),
      paragraph("Gelawdewos led the Ethiopian Empire at Wayna Daga."),
      paragraph("Ahmad ibn Ibrahim commanded the Adal Sultanate."),
    ];
    expect(bestParagraph(entry, paragraphs)).toBe(1);
  });

  test("a tie in the scored fallback keeps the earlier paragraph", () => {
    const entry = waynaEntry("year");
    const paragraphs = [
      paragraph("Gelawdewos at Wayna Daga."),
      paragraph("Gelawdewos at Daga and Wayna."),
    ];
    expect(bestParagraph(entry, paragraphs)).toBe(0);
  });
});
