/** The date sits beside each title, so a trailing "(1665)" or "(1708 CE)" in the title is not repeated. */
export const shortTitle = (title: string) =>
  title.replace(/\s*\((?:c\.\s*)?\d{1,4}(?:\s*(?:BCE|CE))?\)$/, "");

/* A leading date that only repeats the year shown beside the title: "1543 CE: ", "The Year 1526: "
   or a span "1545–1576 ". A bare number with no colon, era or span ("1001 Nights") is part of the name. */
const LEADING_DATE =
  /^(?:(?:The Year\s+)?\d{1,4}(?:\s*(?:BCE|CE))?:\s*|\d{1,4}\s*[–-]\s*\d{1,4}(?:\s*(?:BCE|CE))?:?\s+)/;

/** A title as it reads beside its own date: no leading "1543 CE:" and no trailing "(1545)". */
export const bareTitle = (title: string) =>
  shortTitle(title)
    // A number in front that the date behind repeats is a date too: "755 An Lushan Rebellion (755)".
    .replace(/^(\d+) /, (whole, year) => (title.endsWith(`(${year})`) ? "" : whole))
    .replace(LEADING_DATE, "")
    .replace(" → ", " to ");

/** "Place: theme" titles read as a name and a second line; a leading "1526:" repeats the date and goes. */
export function titleParts(title: string): { place: string; theme: string | null } {
  const t = bareTitle(title);
  const cut = /: | — /.exec(t);
  return cut && cut.index > 0
    ? { place: t.slice(0, cut.index), theme: t.slice(cut.index + cut[0].length) }
    : { place: t, theme: null };
}
