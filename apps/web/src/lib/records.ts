import { type Dossier, formatHistoricalDate } from "@palimpsest/contracts";

export type RegisterEntry = Dossier["register"][number];
type Kind = RegisterEntry["kind"];

/** The four shapes the design draws (● person, ■ place, ◆ event, ▲ work); every kind maps to one. */
export type Mark = "person" | "place" | "event" | "work";

const MARK_OF: Record<Kind, Mark> = {
  person: "person",
  group: "person",
  place: "place",
  polity: "place",
  structure: "place",
  society: "place",
  event: "event",
  conflict: "event",
  hazard: "event",
  work: "work",
  language: "work",
};

export function markOf(kind: Kind): Mark {
  return MARK_OF[kind];
}

export const MARK_LABELS: Record<Mark, string> = {
  person: "Person",
  place: "Place",
  event: "Event",
  work: "Work",
};

/** The word a date's role earns before it; a plain happening needs none ("21 February 1543"). */
const ROLE_WORDS: Record<NonNullable<RegisterEntry["dateRole"]>, string> = {
  born: "Born",
  died: "Died",
  happened: "",
  began: "Began",
  ended: "Ended",
  founded: "Founded",
  published: "Published",
};

/** An entry's date as a reader-facing line, said with its role: "Died 24 May 1543 (Julian)". */
export function datedLine(entry: RegisterEntry): string {
  if (entry.date === undefined) return "";
  const date = formatHistoricalDate(entry.date);
  const role = entry.dateRole === undefined ? "" : ROLE_WORDS[entry.dateRole];
  return role === "" ? date : `${role} ${date}`;
}

/** The note's first sentence, for a card: cut at a word when longer than `limit`. */
export function firstSentence(text: string, limit = 150): string {
  const sentence = /^(.+?[.;])(\s|$)/.exec(text)?.[1] ?? text;
  if (sentence.length <= limit) return sentence;
  const cut = sentence.slice(0, limit - 1);
  // A cut that lands on a word's end keeps that word; otherwise the partial word goes.
  const whole = sentence[limit - 1] === " " ? cut : cut.slice(0, cut.lastIndexOf(" "));
  return `${whole}…`;
}
