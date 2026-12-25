const SITE_SUFFIX = " — Palimpsest";
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

/** Search results cut a title near 60 characters and print the site's name themselves, so a long
 * title gives its room to its own words. */
export function searchTitle(title: string): string {
  return title.length > TITLE_MAX && title.endsWith(SITE_SUFFIX)
    ? title.slice(0, -SITE_SUFFIX.length)
    : title;
}

/** Keep a description to what a search result shows: whole sentences if they fill most of it,
 * else whole words and an ellipsis. */
export function searchDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= DESCRIPTION_MAX) return clean;
  const head = clean.slice(0, DESCRIPTION_MAX);
  const sentences = /^.*[.?!](?=\s)/.exec(head)?.[0];
  if (sentences && sentences.length >= DESCRIPTION_MAX * 0.55) return sentences;
  const words = head.slice(0, head.lastIndexOf(" ")).replace(/[\s,;:–—-]+$/, "");
  return `${words}…`;
}
