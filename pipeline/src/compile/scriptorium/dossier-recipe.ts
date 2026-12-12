import { CHARTER, CHARTER_VERSION, INSIGHT_DISCIPLINES } from "@palimpsest/schema";
import type { EvidencePack } from "../synthesis.ts";
import { formatPassages, type Passage } from "./passages.ts";

/**
 * The dossier recipe and its writer prompt (BUILD_PLAN §10.2 parts 1–2), prompt `v8`.
 * Differences from the live `v7` prompt, each from the §9 trial or the rev. 1 review:
 * evidence arrives as numbered passages instead of a JSON dump; the writer cites passages per
 * item so sentences can be traced; historiography, myths and archival silences are written
 * only when a passage supports them; the voice comes from the charter as positive guidance
 * rather than a wall of bans; and the style example is marked style-only, on a topic far from
 * any bench dossier, so its facts are not borrowed.
 */

export const DOSSIER_PROMPT_VERSION = `v8.5+${CHARTER_VERSION}`;

const STYLE_EXAMPLE = [
  "Every Monday in Potosí, men who had walked for weeks from villages around Lake Titicaca gathered below the Cerro Rico, the 'rich hill' whose silver paid for much of Spain's empire. They came under the mita, a labour draft the Spanish adapted from an older Inca system of turn-taking service: each year a share of the adult men from the assigned highland villages had to work the mines.",
  "Inside, they climbed notched poles in the dark with ore on their backs. How many died there is still argued over. Officials and priests at the time complained of the deaths and of whole families fleeing mita villages, but no reliable count survives.",
].join("\n\n");

/** Hollow AI writing tells `checkProse` and the dossier hygiene gates reject. */
const AVOID_PHRASES = [
  "not merely X, it was Y / not just X, but Y rhetorical pivots",
  "rich tapestry / tapestry of",
  "testament to",
  "beacon of",
  "vibrant hub",
  "pivotal role",
  "indelible mark",
  "complex interplay",
  "delve into",
  "stands as a",
  "it is worth noting",
  "openers like Stand at / Walk down / Imagine",
];

const OUTPUT_SHAPE = [
  "{",
  '  "historianIntro": { "headline": string, "paragraphs": string[] (3-4 rich paragraphs, 350-950 chars each), "paragraphPassages": string[][] (passage ids for each paragraph, same order), "watchFor": string[] (3-5 concrete things to notice, >=16 chars each), "citations": string[] },',
  '  "multilingualContrasts": [ { "lang": string, "englishContrast": string (40-320 chars), "passages": string[] } ] (exactly one per other-language passage lang),',
  '  "facetBriefings": [ { "facet": string (from populatedFacets; 2-4 unique), "headline": string, "summary": string (180-560 chars, adds ground-level texture beyond the intro, never repeats it), "passages": string[], "citations": string[] } ],',
  `  "causalChain": [ { "step": 1..5, "discipline": one of ${INSIGHT_DISCIPLINES.join("|")}, "title": string (4-115 chars), "detail": string (160-660 chars), "passages": string[], "citations": string[] } ] (3-5 steps),`,
  '  "deepInsights": [ { "discipline": (unique, same list), "headline": string (8-145 chars), "mechanism": string (12-280 chars), "insight": string (380-1150 chars), "passages": string[], "citations": string[] } ] (3-4 items),',
  '  "connectionInsights": [ { "arcId": string (the id of a Curated link passage), "summary": string (80-320 chars, the contact a passage states), "passages": string[], "citations": string[] } ] (one per Curated link passage; empty if there are none),',
  '  "entityBlurbs": [ { "entityId": string (an Entity id), "shortBlurb": string (>=16 chars), "longBlurb": string (140-460 chars), "passages": string[], "citations": string[] } ],',
  "  OPTIONAL — include each only when a passage supports it, otherwise leave the key out:",
  '  "historiographicalNote": string (120-680 chars; whenever passages show competing perspectives, rival interpretations, different traditions, or genuine doubt, present them plainly as they stand without flattening uncertainty),',
  '  "historiographicalPassages": string[] (passage ids cited in historiographicalNote),',
  '  "historiographicalCitations": string[] (cite ids for historiographicalNote),',
  '  "mythVsEvidence": [ { "myth": string (12-250 chars), "evidence": string (200-680 chars), "passages": string[], "citations": string[] } ] (only for a misconception or contested claim a passage names),',
  '  "archivalSilences": string (240-760 chars; only if passages say which records survive or whose voices are missing)',
  "}",
].join("\n");

export function buildDossierSystemPrompt(): string {
  return [
    `You write for Palimpsest. ${CHARTER.purpose}`,
    `Your reader: ${CHARTER.audience}`,
    "",
    "HOW TO WRITE",
    ...CHARTER.voice.map((v) => `- ${v.rule}`),
    "- Each section adds something new. Never restate a fact, scene or phrase already used in another section.",
    "- Headlines in sentence case, plain and clear.",
    `- Never use: ${AVOID_PHRASES.join("; ")}. Never refer to "the dossier", "the passages", "a passage", "the evidence", "the sources" or "the curated link" in the prose; to say no contact is known, write "no surviving record shows contact".`,
    "",
    "WHAT MUST BE TRUE",
    ...CHARTER.invariants.slice(0, 5).map((i) => `- ${i.rule}`),
    "- Every fact you write comes from the numbered passages. If you know something that is not in them, leave it out, however sure you are.",
    '- Explain a term using what the passages say about it; "What X means" passages give the plain meaning of hard terms. If no passage explains a term, describe only what the passages show, or leave it out.',
    '- For durations (how long a reign lasted, how many years a period spans) use the "Worked out from the dates" passage; never do your own date arithmetic.',
    "- People 'living at the same time elsewhere' and curated links are context. Write contact, influence or trade between places only where a passage states it.",
    "- Quote people of the time only from Voice passages, with who wrote it and when.",
    "- Keep who did what to whom exactly as the passage says: who paid, who received, who attacked, which historians said what, and whether they were earlier or later.",
    "- A number in a passage is a year only if the passage uses it as a year. Counts, sizes and dates must not be swapped. Always write 'BCE' explicitly after every BCE year (e.g. '500 BCE', never bare '500').",
    "",
    "HOW TO CITE",
    "- For each item, list the passage ids you used in its passages field (for intro paragraphs, in paragraphPassages).",
    "- For each item's citations, use the cite ids shown on those passages. Use only ids that appear as cite: values.",
    "",
    "STYLE EXAMPLE. Copy the manner, never the facts: this is about a different place and none of it is evidence.",
    STYLE_EXAMPLE,
    "",
    "Return one raw JSON object, no commentary, in this shape:",
    OUTPUT_SHAPE,
  ].join("\n");
}

/** Only names the passages mention: a door name with no passage invites a same-time aside. */
function doorNamesInPassages(pack: EvidencePack, passages: readonly Passage[]): string[] {
  const text = passages.map((p) => `${p.label} ${p.text}`.toLowerCase()).join("\n");
  return pack.peekDoorNames.filter((n) => text.includes(n.toLowerCase()));
}

export function buildDossierUserPrompt(pack: EvidencePack, passages: readonly Passage[]): string {
  const langs = pack.multilingual.map((m) => m.lang);
  return [
    `Write the dossier "${pack.title}" (${pack.eraLabel}; ${pack.subtitle}).`,
    `populatedFacets: ${pack.populatedFacets.join(", ")}.`,
    langs.length > 0
      ? `Write one multilingualContrasts item for each of these langs: ${langs.join(", ")}. Say how that language tradition frames the subject differently (e.g. "Arabic accounts emphasize…", never write the phrase "Wikipedia article"), not how it spells names.`
      : "There are no other-language passages; leave multilingualContrasts empty.",
    doorNamesInPassages(pack, passages).length > 0
      ? `Where they fit naturally, name some of these in the intro: ${doorNamesInPassages(pack, passages).join(", ")}.`
      : "",
    "",
    "PASSAGES",
    formatPassages(passages),
    "",
    "REMINDERS: every fact from the passages above; explain hard terms in the same sentence; hard history plainly; contact only where a passage states it; optional sections only when supported; JSON only.",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

/**
 * Replaces each item's citations with the cite ids of the passages it lists, when those exist
 * and are allowed. The writer's own citation list is the fallback, so a draft that cites
 * passages correctly can never fail on a mistyped citation id.
 */
function resolveCitedIds(
  ids: unknown,
  citeById: ReadonlyMap<string, string | undefined>,
  allowedIds: ReadonlySet<string>,
  fallback: unknown,
): string[] | undefined {
  if (!Array.isArray(ids)) return undefined;
  const cites = [
    ...new Set(
      ids
        .map((id) => citeById.get(String(id)))
        .filter((c): c is string => c !== undefined && allowedIds.has(c)),
    ),
  ];
  if (cites.length > 0) return cites;
  if (!Array.isArray(fallback)) return undefined;
  const kept = fallback.map(String).filter((c) => allowedIds.has(c));
  return kept.length > 0 ? kept : undefined;
}

function fixListCitations(
  d: Record<string, unknown>,
  citeById: ReadonlyMap<string, string | undefined>,
  allowedIds: ReadonlySet<string>,
): void {
  for (const key of [
    "facetBriefings",
    "causalChain",
    "deepInsights",
    "connectionInsights",
    "entityBlurbs",
    "mythVsEvidence",
  ]) {
    const list = d[key];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const resolved = resolveCitedIds(rec.passages, citeById, allowedIds, rec.citations);
        if (resolved) rec.citations = resolved;
      }
    }
  }
}

export function applyPassageCitations(
  draft: unknown,
  passages: readonly Passage[],
  allowedIds: ReadonlySet<string>,
): void {
  if (!draft || typeof draft !== "object") return;
  const d = draft as Record<string, unknown>;
  const citeById = new Map(passages.map((p) => [p.id, p.cite]));
  const intro = d.historianIntro as Record<string, unknown> | undefined;
  if (intro && Array.isArray(intro.paragraphPassages)) {
    const resolved = resolveCitedIds(
      intro.paragraphPassages.flat(),
      citeById,
      allowedIds,
      intro.citations,
    );
    if (resolved) intro.citations = resolved;
  }
  if (typeof d.historiographicalNote === "string" && Array.isArray(d.historiographicalPassages)) {
    const resolved = resolveCitedIds(
      d.historiographicalPassages,
      citeById,
      allowedIds,
      d.historiographicalCitations,
    );
    if (resolved) d.historiographicalCitations = resolved;
  }
  if (typeof d.historiographicalNote === "string") {
    d.historiographicalNote = d.historiographicalNote.replace(
      /\bother language articles\b/gi,
      "other linguistic traditions",
    );
  }
  fixListCitations(d, citeById, allowedIds);
}
