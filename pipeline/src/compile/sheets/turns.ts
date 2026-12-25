import type { CausalStep, Year } from "@palimpsest/schema";
import { TURNS_BY_HAND } from "./turns-by-hand.ts";

const MONTHS =
  "January|February|March|April|May|June|July|August|September|October|November|December";
/** What may stand before a number that is a year, and what may follow it. */
const BEFORE = new RegExp(
  `(?:\\b(?:in|by|from|since|until|around|about|of|between|on|late|early|mid|circa|c\\.|${MONTHS}|spring|summer|autumn|winter)\\s|\\()$`,
  "i",
);
const AFTER =
  /^(?:\s?(?:BCE|CE)\b|[,.;:)’'–-]|\s(?:and|to|the|a|an|by|when|as|with|from|after|before|while|but|or|at|for|under|that|which|then|through|until|in|on|had|was|were|did|gave|made|left|brought|opened|ended|began|created|turned|it|its|he|his|she|her|they|their|this|these|both)\b|\s[A-Z]|$)/;
const MONTH = new RegExp(`(?:${MONTHS})\\s$`);
/** "After Mehmed died in 1421, …": a year that only sets the scene. */
const ASIDE = /(?:^|[.;]\s+)(?:After|Before|Following|Since|Until|Although|Though)\b[^,.;]*,/g;

interface Dated {
  at: number;
  year: Year;
  aside: boolean;
}

function yearsIn(text: string): Dated[] {
  const asides = [...text.matchAll(ASIDE)].map((m) => [m.index, m.index + m[0].length] as const);
  return [...text.matchAll(/(?<![\d.,])\d{3,4}(?![\d%]|[.,]\d)/g)].flatMap((m) => {
    const before = text.slice(Math.max(0, m.index - 14), m.index);
    const after = text.slice(m.index + m[0].length);
    if (!BEFORE.test(before) || !(AFTER.test(after) || MONTH.test(before))) return [];
    const bce = /^\s?BCE/.test(after) || /^(?:\s(?:to|and)\s|[–-])\d{2,4}\s?BCE/.test(after);
    return [
      {
        at: m.index,
        year: bce ? -Number(m[0]) : Number(m[0]),
        aside: asides.some(([a, b]) => m.index >= a && m.index < b),
      },
    ];
  });
}

const sentenceAt = (text: string, at: number) => {
  const end = text.indexOf(". ", at);
  return text.slice(text.lastIndexOf(". ", at) + 1, end < 0 ? undefined : end);
};

/**
 * The year each step turns on, taken only from its own text, or null. Years run forward and stay
 * near the story; a lone date is not worth a column. Nothing is ever guessed: a wrong pick found by
 * reading is put right in `TURNS_BY_HAND`.
 */
export function turnsOf(
  slug: string,
  steps: readonly Pick<CausalStep, "title" | "detail">[],
  [from, to]: readonly [Year, Year],
): (Year | null)[] {
  let last = Number.NEGATIVE_INFINITY;
  const turns = steps.map(({ title, detail }) => {
    const open = yearsIn(detail).filter(
      ({ year }) => year >= from - 120 && year <= to + 40 && year >= last,
    );
    const names = title.match(/\p{Lu}[\p{L}'’]{3,}/gu) ?? [];
    const main = open.filter((d) => !d.aside);
    // A sentence that names what the title names dates the step better than the first year does.
    const named = main.find((d) => names.some((n) => sentenceAt(detail, d.at).includes(n)));
    const year = (named ?? main[0] ?? open[0])?.year ?? null;
    if (year !== null) last = year;
    return year;
  });
  const byHand = TURNS_BY_HAND[slug] ?? {};
  const read = turns.map((year, i) => (i in byHand ? (byHand[i] ?? null) : year));
  return read.filter((y) => y !== null).length < 2 ? steps.map(() => null) : read;
}
