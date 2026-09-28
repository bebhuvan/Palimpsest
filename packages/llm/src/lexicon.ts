// The gate word lists live in lexicon.txt as data, so a reviewer can read and
// edit them without touching code. This module is the only door to that data;
// it loads the file fail-closed so a broken list stops the build, never ships a
// silently empty gate.
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Parse the sectioned lexicon data: duplicate headers, entries before any
 * section, and missing/empty/duplicated sections all throw. Entries are
 * verbatim — leading and trailing spaces are significant. */
export function parseLexicon(text: string): Map<string, string[]> {
  const sections = new Map<string, string[]>();
  let current = "";
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    if (line.startsWith("[") && line.endsWith("]")) {
      const name = line.slice(1, -1);
      if (sections.has(name)) throw new Error(`lexicon.txt: duplicate [${name}] section`);
      current = name;
      sections.set(current, []);
      continue;
    }
    if (!current) throw new Error("lexicon.txt: an entry appeared before any [section]");
    const entries = sections.get(current);
    if (entries === undefined) throw new Error(`lexicon.txt: entries for absent [${current}]`);
    entries.push(line);
  }
  return sections;
}

const sections = parseLexicon(readFileSync(join(import.meta.dir, "lexicon.txt"), "utf8"));

const section = (name: string): string[] => {
  const entries = sections.get(name);
  if (!entries || entries.length === 0) throw new Error(`lexicon.txt: missing or empty [${name}]`);
  if (new Set(entries).size !== entries.length) {
    throw new Error(`lexicon.txt: duplicate entries in [${name}]`);
  }
  return entries;
};

export const lexiconSection = section;

export const FUNCTION_WORDS: ReadonlySet<string> = new Set(section("function-words"));
export const DENIED_PHRASES: readonly string[] = section("denied-phrases");
export const MECHANISM_PHRASES: readonly string[] = section("mechanism-phrases");
