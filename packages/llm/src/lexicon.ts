// Ported verbatim from V1 (History Joice history_pipeline/{restatement,place_prose,
// expanded_year_promote}.py) — the proven machine-tell deny lists and function
// words. Do not re-derive. The word/phrase data lives in lexicon.txt (data, not
// code — I5); this module loads it fail-closed and is the only door to it.
//
// Two tiers, because V1's own history splits them: MECHANISM_PHRASES (packet/
// records/evidence/module language leaking into reader prose — the place-prose
// entries were added AFTER the eight frozen reference cells shipped) never
// appeared in the frozen cells V1 published; DENIED_PHRASES did. V2 gates:
// mechanism phrases are warnings on the frozen reference cells and blocking on
// V2-authored year cells, whose dream baseline is clean of them.
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Parse the sectioned lexicon data fail-closed: duplicate headers, entries
 * before any section, and missing/empty/duplicated sections all throw. Entries
 * are verbatim — leading/trailing spaces are significant. */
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
    sections.get(current)!.push(line);
  }
  return sections;
}

const sections = parseLexicon(readFileSync(join(import.meta.dir, "lexicon.txt"), "utf8"));
const section = (name: string): string[] => {
  const entries = sections.get(name);
  if (!entries || entries.length === 0) throw new Error(`lexicon.txt: missing or empty [${name}]`);
  if (new Set(entries).size !== entries.length)
    throw new Error(`lexicon.txt: duplicate entries in [${name}]`);
  return entries;
};

export const lexiconSection = section;

export const FUNCTION_WORDS: ReadonlySet<string> = new Set(section("function-words"));
export const DENIED_PHRASES: readonly string[] = section("denied-phrases");
export const MECHANISM_PHRASES: readonly string[] = section("mechanism-phrases");

// Fusion-join machinery (I8, the mechanical half — landed at ⑬): the
// closed-world gate cannot see two true records joined into one false sentence,
// so the clearest join classes are refused at the sentence level: forward
// narration, and simultaneity/cause markers ("born ... as the first Europeans
// arrive"). Calibrated on the real 1543 lane run the audit graded 13.3
// fused/100 — these classes showed no false positives across its 57 sentences
// (the final gate flags 4/57, all audit-fused or hedge_dropped). Coordination
// joins ("marries X and passes Y") are deliberately NOT gated: the strict
// identity+conjoin gate misfired on the same cells (24/57 flagged) and a
// verb-shape refinement still 21/57 with plural-noun noise, so that class is
// covered by the prompt's worked example and graded by the fusion audit (I8
// tripwire) — a recorded residual, not an oversight.
export const FUSION_FORWARD_TELLS: readonly string[] = section("fusion-forward-tells");
export const FUSION_JOIN_MARKERS: readonly string[] = section("fusion-join-markers");
