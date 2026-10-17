import type { Block, Dossier, Paragraph } from "@palimpsest/contracts";

type RegisterEntry = Dossier["register"][number];
type BattleBlock = Extract<Block, { kind: "battle" }>;
type BattleSide = BattleBlock["sides"][number];

/** One sourced number on a battle side, with the unit the evidence counts it in (contract `Quantity`). */
export type Quantity = BattleSide["strength"][number];

/**
 * Units whose count is a vessel. A vessel arm and a person arm can share a head noun
 * ("ships captured", "prisoners captured"), so the family guards a pairing the head noun misses.
 */
const VESSEL = new Set(["galleys", "carracks", "warships", "ships", "ship", "vessels"]);

const BOUND_WORDS: Partial<Record<NonNullable<Quantity["bound"]>, string>> = {
  about: "about ",
  "at-least": "at least ",
  over: "over ",
  "at-most": "at most ",
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Words a battle heading shares with half the register; they name no particular event. */
const GENERIC_HEADING_WORDS = new Set(["Siege", "Battle", "Treaty", "of", "the"]);

interface Head {
  readonly noun: string;
  readonly qualifier: string;
}

/** Split a unit into its head noun and the qualifier in front of it ("Portuguese cavalry"). */
function head(unit: string): Head {
  const core = unit
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const noun = core.at(-1);
  if (noun === undefined) return { noun: unit.toLowerCase(), qualifier: "" };
  return { noun: noun.toLowerCase(), qualifier: core.slice(0, -1).join(" ") };
}

function family(unit: string): "people" | "vessels" {
  const words = unit.split(/\s+/).map((word) => word.replace(/^\(+|\)+$/g, "").toLowerCase());
  return words.some((word) => VESSEL.has(word)) ? "vessels" : "people";
}

/**
 * Pair two sides' quantities by head noun and family, in the left side's order, then append any
 * right quantity nothing paired with. When the left side counts one arm twice, the qualified
 * duplicate keeps its own row rather than matching a bare right quantity.
 */
export function matchRows(
  left: readonly Quantity[],
  right: readonly Quantity[],
): [Quantity | undefined, Quantity | undefined][] {
  const rows: [Quantity | undefined, Quantity | undefined][] = [];
  const used = new Set<number>();
  for (const quantity of left) {
    const index = matchIndex(left, right, quantity, used);
    if (index === -1) rows.push([quantity, undefined]);
    else {
      used.add(index);
      rows.push([quantity, right[index]]);
    }
  }
  for (let index = 0; index < right.length; index++) {
    if (!used.has(index)) rows.push([undefined, right[index]]);
  }
  return rows;
}

function matchIndex(
  left: readonly Quantity[],
  right: readonly Quantity[],
  quantity: Quantity,
  used: ReadonlySet<number>,
): number {
  const wanted = head(quantity.unit).noun;
  const wantedFamily = family(quantity.unit);
  const duplicated = left.filter((candidate) => head(candidate.unit).noun === wanted).length > 1;
  const qualified = quantity.unit.toLowerCase() !== wanted;
  return right.findIndex(
    (candidate, index) =>
      !used.has(index) &&
      head(candidate.unit).noun === wanted &&
      family(candidate.unit) === wantedFamily &&
      !(duplicated && qualified && candidate.unit.toLowerCase() === wanted),
  );
}

function groupThousands(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** A quantity as the reader sees it: the evidence's own bound, then the number grouped. */
export function formatQuantity(quantity: Quantity): string {
  const bound = quantity.bound === undefined ? "" : (BOUND_WORDS[quantity.bound] ?? "");
  const value = Number.isInteger(quantity.value)
    ? groupThousands(quantity.value)
    : String(quantity.value);
  return bound + value;
}

/** An evidence label as the source line names it: `wikipedia:<lang>:<Title>` is Wikipedia's article. */
export function evidenceLabel(evidence: string): string {
  const match = /^wikipedia:[a-z-]+:(.+)$/.exec(evidence);
  const title = match?.[1];
  return title === undefined ? evidence : `Wikipedia, ${title}`;
}

export interface BarGroup {
  readonly name: string;
  readonly rows: readonly (readonly [Quantity | undefined, Quantity | undefined])[];
}

interface BarSpine {
  readonly x: number;
  readonly y1: number;
  readonly y2: number;
}

export interface BarRect {
  readonly kind: "rect";
  readonly cls: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface BarText {
  readonly kind: "text";
  readonly cls: string;
  readonly x: number;
  readonly y: number;
  readonly anchor: "start" | "middle" | "end";
  readonly text: string;
}

export interface BarRows {
  readonly width: number;
  readonly height: number;
  readonly spines: readonly [BarSpine, BarSpine];
  readonly drawables: readonly (BarRect | BarText)[];
}

interface BarGeometry {
  readonly cx: number;
  readonly y: number;
  readonly gutter: number;
  readonly maxLength: number;
  readonly winner: number | undefined;
  readonly maxima: { people: number; vessels: number };
}

/**
 * A butterfly chart's geometry: each family of count scaled to its own maximum across the group,
 * bars drawn out from the two spines. Returns the lines and the ordered rects and texts so the
 * component only prints them.
 */
export function barRows(
  groups: readonly BarGroup[],
  winner: number | undefined,
  width: number,
  gutter: number,
  vroom: number,
): BarRows {
  const cx = width / 2;
  const maxLength = cx - gutter - vroom;
  const drawables: (BarRect | BarText)[] = [];
  let y = 0;
  for (const group of groups) {
    drawables.push({
      kind: "text",
      cls: "grp",
      x: round0(cx),
      y: y + 12,
      anchor: "middle",
      text: group.name,
    });
    y += 22;
    const maxima = familyMaxima(group.rows);
    for (const [left, right] of group.rows) {
      const paired = left !== undefined && right !== undefined;
      const unit = left?.unit ?? right?.unit ?? "";
      drawables.push({
        kind: "text",
        cls: "row-label",
        x: round0(cx),
        y: y + 13,
        anchor: "middle",
        text: paired ? head(unit).noun : unit,
      });
      const geometry: BarGeometry = { cx, y, gutter, maxLength, winner, maxima };
      drawables.push(...sideMarks(0, left, right, geometry));
      drawables.push(...sideMarks(1, left, right, geometry));
      y += 21;
    }
    y += 12;
  }
  const height = y;
  return { width, height, spines: spinePair(cx, gutter, height), drawables };
}

function familyMaxima(rows: readonly (readonly [Quantity | undefined, Quantity | undefined])[]): {
  people: number;
  vessels: number;
} {
  const maxima = { people: 0, vessels: 0 };
  for (const [left, right] of rows) {
    for (const quantity of [left, right]) {
      if (quantity === undefined) continue;
      const key = family(quantity.unit);
      maxima[key] = Math.max(maxima[key], quantity.value);
    }
  }
  return maxima;
}

/** One side of one row: a bar and its value, or a "not given" note when the side counts nothing. */
function sideMarks(
  side: 0 | 1,
  left: Quantity | undefined,
  right: Quantity | undefined,
  geometry: BarGeometry,
): (BarRect | BarText)[] {
  const { cx, y, gutter, maxLength, winner, maxima } = geometry;
  const quantity = side === 0 ? left : right;
  const cls = winner === undefined ? "bar-even" : winner === side ? "bar-won" : "bar-other";
  if (quantity === undefined) {
    const x = side === 0 ? cx - gutter - 6 : cx + gutter + 6;
    return [
      {
        kind: "text",
        cls: "val none",
        x: round0(x),
        y: y + 13,
        anchor: side === 0 ? "end" : "start",
        text: "not given",
      },
    ];
  }
  const scale = Math.max(maxima[family(quantity.unit)], 1);
  const length = Math.max(2, (maxLength * quantity.value) / scale);
  const x = side === 0 ? cx - gutter - length : cx + gutter;
  const rect: BarRect = {
    kind: "rect",
    cls,
    x: round1(x),
    y: y + 7,
    width: round1(length),
    height: 5,
  };
  const paired = left !== undefined && right !== undefined;
  const qualifier = paired ? head(quantity.unit).qualifier : "";
  const value =
    qualifier === "" ? formatQuantity(quantity) : `${formatQuantity(quantity)} ${qualifier}`;
  const valueX = side === 0 ? x - 7 : x + length + 7;
  return [
    rect,
    {
      kind: "text",
      cls: "val",
      x: round1(valueX),
      y: y + 14,
      anchor: side === 0 ? "end" : "start",
      text: value,
    },
  ];
}

function spinePair(cx: number, gutter: number, height: number): [BarSpine, BarSpine] {
  const y2 = height - 12;
  return [
    { x: round1(cx - gutter), y1: 16, y2 },
    { x: round1(cx + gutter), y1: 16, y2 },
  ];
}

/** Python's `:.0f` geometry for centred and "not given" labels: whole pixels. */
function round0(value: number): number {
  return Math.round(value);
}

/** Python's `:.1f` geometry for bar and value positions: one decimal. */
function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Which paragraph a featured specimen sits after: the paragraph that doors its record, else the
 * one naming its day, else the one naming most of its parties and heading. Ties keep the earliest.
 */
export function bestParagraph(entry: RegisterEntry, paragraphs: readonly Paragraph[]): number {
  const record = entry.record;
  const dooring = paragraphs.findIndex((paragraph) =>
    paragraph.doors.some((door) => door.record === record),
  );
  if (dooring !== -1) return dooring;
  const date = entry.date;
  if (date?.precision === "day" && date.month !== undefined && date.day !== undefined) {
    const day = `${date.day} ${MONTHS[date.month - 1] ?? ""}`;
    const dated = paragraphs.findIndex((paragraph) => paragraph.text.includes(day));
    if (dated !== -1) return dated;
  }
  const names = entryNames(entry);
  const terms = headingTerms(entry.heading);
  let best = 0;
  let bestScore = -1;
  paragraphs.forEach((paragraph, index) => {
    const score =
      names.filter((name) => name !== "" && paragraph.text.includes(name)).length +
      3 * terms.filter((term) => paragraph.text.includes(term)).length;
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

function entryNames(entry: RegisterEntry): string[] {
  const names: string[] = [];
  const block = entry.block;
  if (block?.kind === "battle") {
    for (const side of block.sides) {
      for (const party of [...side.parties, ...side.commanders]) names.push(party.name);
    }
  }
  if (block?.kind === "work") names.push(block.title);
  names.push(entry.heading);
  return names;
}

function headingTerms(heading: string): string[] {
  return heading
    .replace(/[()]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && /^\p{Lu}/u.test(word) && !GENERIC_HEADING_WORDS.has(word));
}
