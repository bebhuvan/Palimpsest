import type { SourceCitation } from "@palimpsest/schema";
import {
  fetchWikipediaTitlesIntoVault,
  type ParsedWikipediaArticle,
  parseWikipediaBundle,
} from "../../sources/index.ts";
import type { Vault } from "../../vault/index.ts";
import { splitSentences } from "./metrics.ts";
import type { GlossaryInput } from "./passages.ts";

/**
 * The glossary slot (BUILD_PLAN §10.2 part 3): for the hard terms a dossier's articles link to,
 * the first sentence of each term's own Wikipedia article, chosen by code. The charter asks the
 * writer to explain every hard term; without this slot it can only explain a term from memory,
 * which invariant I1 forbids, so it either leaves the term unexplained or drops it.
 *
 * A term is a link whose visible text is all lower case ("jiedushi", "platform mound"): that is
 * how Wikipedia marks a concept rather than a person or place.
 */

const MAX_TERMS = 10;
const DEFINITION_MAX_CHARS = 350;
const CONCEPT_ANCHOR_RE = /^\p{Ll}[\p{Ll}\s'’-]{3,40}$/u;
const SKIP_TARGET_RE = /^(?:Romanization|List of|Help:|Wikipedia:|File:|Category:|\d)/;
const COMMON_EVERYDAY_WORDS = new Set([
  "wheat",
  "barley",
  "rice",
  "lentil",
  "lentils",
  "cattle",
  "sheep",
  "horse",
  "horses",
  "camel",
  "camels",
  "iron",
  "gold",
  "silver",
  "copper",
  "bronze",
  "wood",
  "stone",
  "sand",
  "water",
  "river",
  "desert",
  "cotton",
  "linen",
  "wool",
  "silk",
  "salt",
  "catapult",
  "catapults",
  "plague",
  "famine",
  "pottery",
  "ivory",
  "giraffe",
]);

/** Key for a picked section: article title plus heading ("Overview" for the lead). */
export function sectionKey(topic: string, heading: string): string {
  return `${topic.toLowerCase()}\u0000${heading.toLowerCase()}`;
}

function isGlossaryCandidate(
  anchorText: string,
  target: string,
  topics: ReadonlySet<string>,
): boolean {
  const cleanAnchor = anchorText.trim();
  if (!CONCEPT_ANCHOR_RE.test(cleanAnchor) || SKIP_TARGET_RE.test(target)) return false;
  if (topics.has(target.toLowerCase())) return false;
  return (
    !COMMON_EVERYDAY_WORDS.has(cleanAnchor.toLowerCase()) &&
    !COMMON_EVERYDAY_WORDS.has(target.toLowerCase())
  );
}

/** @internal exported for tests */
export function glossaryTerms(
  articles: readonly ParsedWikipediaArticle[],
  topics: ReadonlySet<string>,
  /** Sections the writer will see (`sectionKey`): links elsewhere in an article are noise. */
  picked: ReadonlySet<string>,
  max = MAX_TERMS,
): string[] {
  const count = new Map<string, number>();
  for (const [i, wp] of articles.entries()) {
    // The main article's links count double: side articles (Egypt for Makuria) link widely.
    const weight = i === 0 ? 2 : 1;
    const links = [
      ...(picked.has(sectionKey(wp.title, "Overview"))
        ? wp.leadParagraphs.flatMap((p) => p.links)
        : []),
      ...wp.sections
        .filter((s) => picked.has(sectionKey(wp.title, s.heading.trim())))
        .flatMap((s) => (s.paragraphLinks ?? []).flat()),
    ];
    for (const l of links) {
      const target = l.targetTitle.trim();
      if (!isGlossaryCandidate(l.text, target, topics)) continue;
      count.set(target, (count.get(target) ?? 0) + weight);
    }
  }
  return [...count]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([t]) => t);
}

function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function firstSentence(wp: ParsedWikipediaArticle): string {
  const lead = wp.leadParagraphs[0]?.text ?? "";
  const first = splitSentences(lead)[0] ?? lead;
  return first.length > DEFINITION_MAX_CHARS ? `${first.slice(0, DEFINITION_MAX_CHARS)}…` : first;
}

/**
 * Fetches each term's article into `store` (a bench-only vault, so the shared vault is never
 * written) and returns one definition and one citable source per term that resolved.
 */
export async function buildGlossary(
  store: Vault,
  terms: readonly string[],
): Promise<{ entries: GlossaryInput[]; sources: SourceCitation[] }> {
  const fetched = await fetchWikipediaTitlesIntoVault(store, terms, "en");
  if (fetched.failed.length > 0) console.warn(`  glossary: ${fetched.failed.join("; ")}`);
  const entries: GlossaryInput[] = [];
  const sources: SourceCitation[] = [];
  for (const term of terms) {
    const hit = await store.get("wikipedia", `en:${term}`);
    if (hit.status !== "hit") continue;
    const wp = parseWikipediaBundle(hit.bytes, "en");
    const text = firstSentence(wp);
    if (text.length < 40) continue;
    const cite = `wp-en-${slugify(wp.title)}-${wp.revision}`;
    entries.push({ term: wp.title, text, cite });
    sources.push({
      id: cite,
      source: "wikipedia",
      title: `Wikipedia — ${wp.title} (rev ${wp.revision})`,
      url: wp.url,
      license: "CC-BY-SA-4.0",
      pdBasis: "cc-by-sa",
    });
  }
  return { entries, sources };
}
