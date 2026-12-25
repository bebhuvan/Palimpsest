import type { Dossier, Year } from "@palimpsest/schema";
import { formatYearSpan } from "@palimpsest/schema";

/** Rulers and lives on one scale of years, with the story's year drawn once through all of them. */
export interface Life {
  name: string;
  slug: string | null;
  dates: string;
  role: string;
  /** The bar, in percent across the chart. */
  left: number;
  width: number;
  /** Where the name sits over its bar: from which edge, and how far in. */
  from: "left" | "right";
  inset: number;
  /** Too long for a phone beside its role, so the role shows only where there is room. */
  roomy: boolean;
  /** Too long for one line at any width, so it wraps. */
  wraps: boolean;
}

export interface SideBySide {
  now: number;
  ticks: { year: Year; at: number }[];
  held: Life[];
  alive: Life[];
  /** Rulers too far from the story's year to fit a readable scale. */
  beyond: { name: string; dates: string; slug: string | null }[];
}

interface Span {
  name: string;
  slug: string | null;
  from: Year;
  to: Year;
  role: string;
}

/** The most years drawn either side of the story, so that a single life still shows as a bar. */
const REACH = 110;
const STEPS = [5, 10, 20, 25, 50, 100];

const bare = (name: string) => name.replace(/\s*\(.*\)$/, "");
const spanning = (s: Span) => s.to >= s.from;

type Stand = Pick<Life, "from" | "inset" | "roomy" | "wraps">;

/** Where words of a given width can stand over a bar, wholly to one side of the year's line. */
function standOver(
  width: number,
  left: number,
  right: number,
  now: number,
): Omit<Stand, "roomy" | "wraps"> | null {
  const besideLine = { after: now + 2, before: 102 - now };
  if (left >= now) {
    const start = Math.max(left, besideLine.after);
    if (width <= 100 - start) return { from: "left", inset: start };
    if (width > 98 - now) return null;
    return start > (now + 100) / 2
      ? { from: "right", inset: 0 }
      : { from: "left", inset: besideLine.after };
  }
  if (width <= now - 2 - left) return { from: "left", inset: left };
  if (width <= now - 2) return { from: "right", inset: besideLine.before };
  return right > now && width <= 98 - now ? { from: "left", inset: besideLine.after } : null;
}

/** Widths are a phone's, the tightest case. There the role goes first, and then a long name wraps. */
function placeName(
  name: string,
  dates: string,
  role: string,
  left: number,
  right: number,
  now: number,
): Stand {
  const wide = (sub: string) => (Math.max(name.length * 9.2, sub.length * 6.9) / 350) * 100;
  const full = standOver(wide(role ? `${dates}, ${role}` : dates), left, right, now);
  if (full) return { ...full, roomy: false, wraps: false };
  const short = standOver(wide(dates), left, right, now);
  if (short) return { ...short, roomy: true, wraps: false };
  return left >= now || (right > now && now < 50)
    ? { from: "left", inset: now + 2, roomy: true, wraps: true }
    : { from: "right", inset: 102 - now, roomy: true, wraps: true };
}

export function sideBySide(
  dossier: Pick<Dossier, "focalYear" | "contemporaries" | "dynastyTree">,
): SideBySide | null {
  const year = dossier.focalYear;
  const lives = dossier.contemporaries
    .map(
      (c): Span => ({
        name: bare(c.name),
        slug: c.entitySlug ?? null,
        from: c.birthYear,
        to: c.deathYear,
        role: c.role,
      }),
    )
    .filter(spanning);
  // The data's rulers sometimes hold writers and doctors who are also listed as contemporaries. They held no throne.
  const twice = (r: Span) =>
    lives.some((l) => l.name === r.name || (r.slug !== null && l.slug === r.slug));
  const reigns = dossier.dynastyTree
    .map(
      (r): Span => ({
        name: bare(r.name),
        slug: r.entitySlug ?? null,
        from: r.startYear,
        to: r.endYear,
        role: r.role,
      }),
    )
    .filter((r) => spanning(r) && !twice(r));
  const all = [...reigns, ...lives];
  if (all.length < 3) return null;

  let low = Math.max(year - REACH, Math.min(year - 15, ...all.map((s) => s.from)) - 3);
  let high = Math.min(year + REACH, Math.max(year + 15, ...all.map((s) => s.to)) + 3);
  // The year's line keeps off the edges, so a name always has room on either side of it.
  low = Math.min(low, year - (high - year) * 0.43);
  high = Math.max(high, year + (year - low) * 0.43);
  const at = (y: Year) => Math.max(0, Math.min(100, ((y - low) / (high - low)) * 100));
  const now = at(year);

  const gap = STEPS.find((g) => (high - low) / g <= 4.2) ?? 100;
  const ticks: SideBySide["ticks"] = [];
  for (let y = Math.ceil(low / gap) * gap; y <= high; y += gap)
    if (y !== 0) ticks.push({ year: y, at: at(y) });

  const within = (s: Span) => s.to >= low && s.from <= high;
  const drawn = (spans: readonly Span[]) =>
    spans
      .filter(within)
      .sort((a, b) => a.from - b.from)
      .map((s): Life => {
        const first = (s.role.split(/,|;| & | \/ /)[0] ?? "").trim();
        const role = first.length <= 24 ? first : "";
        const dates = formatYearSpan(s.from, s.to).replace(/ CE$/, "");
        const [left, right] = [at(s.from), at(s.to)];
        return {
          name: s.name,
          slug: s.slug,
          dates,
          role,
          left,
          width: Math.max(0.9, right - left),
          ...placeName(s.name, dates, role, left, right, now),
        };
      });
  return {
    now,
    ticks,
    held: drawn(reigns),
    alive: drawn(lives),
    beyond: reigns
      .filter((s) => !within(s))
      .map((s) => ({
        name: s.name,
        slug: s.slug,
        dates: formatYearSpan(s.from, s.to).replace(/ CE$/, ""),
      })),
  };
}
