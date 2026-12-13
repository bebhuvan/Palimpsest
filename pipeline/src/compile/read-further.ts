import type { ReadFurtherLink } from "@palimpsest/schema";
import type { parseWikidataEntity } from "../sources/index.ts";

/**
 * Reference works with their own entry on a subject, found through the identifiers Wikidata
 * records (CC0). Palimpsest links to them and copies nothing: SEP, Iranica and Britannica are
 * copyrighted, and Dharmamitra's terms forbid filling another site's pages from its API
 * (BUILD_PLAN §14.2). URL patterns are each property's Wikidata formatter URL (P1630).
 */
const WORKS: ReadonlyArray<{ prop: string; work: string; url: string }> = [
  {
    prop: "P3123",
    work: "Stanford Encyclopedia of Philosophy",
    url: "https://plato.stanford.edu/entries/$1/",
  },
  { prop: "P5088", work: "Internet Encyclopedia of Philosophy", url: "https://iep.utm.edu/$1/" },
  {
    prop: "P1563",
    work: "MacTutor History of Mathematics",
    url: "https://mathshistory.st-andrews.ac.uk/Biographies/$1/",
  },
  { prop: "P3021", work: "Encyclopædia Iranica", url: "https://www.iranicaonline.org/articles/$1" },
  { prop: "P1417", work: "Encyclopædia Britannica", url: "https://www.britannica.com/$1" },
  {
    prop: "P3241",
    work: "Catholic Encyclopedia (1913)",
    url: "https://www.newadvent.org/cathen/$1.htm",
  },
  {
    prop: "P1938",
    work: "Their books at Project Gutenberg",
    url: "https://www.gutenberg.org/ebooks/author/$1",
  },
  {
    prop: "P1899",
    work: "Their books read aloud at LibriVox",
    url: "https://librivox.org/author/$1",
  },
];

/** Identifiers are free text on Wikidata; anything beyond a path-safe slug is left out, not escaped. */
const SAFE_ID = /^[\w\-./]{1,120}$/;

export function readFurtherLinks(
  entity: ReturnType<typeof parseWikidataEntity>,
): ReadFurtherLink[] {
  const out: ReadFurtherLink[] = [];
  for (const { prop, work, url } of WORKS) {
    const value = (entity.claims[prop] ?? []).find((st) => st.value.kind === "string")?.value;
    if (value?.kind !== "string" || !SAFE_ID.test(value.value) || value.value.includes(".."))
      continue;
    out.push({ work, url: url.replace("$1", value.value) });
  }
  return out;
}
