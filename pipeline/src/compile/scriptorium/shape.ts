import { INSIGHT_DISCIPLINES } from "@palimpsest/schema";

/**
 * Deterministic shape fixes applied before validation (BUILD_PLAN §10.5 finding 3). These are
 * bookkeeping errors, not prose: a third myth where two are allowed, a facet name used as a
 * discipline, a discipline used twice. Code fixes them without a model call and without
 * touching a single sentence; anything that would need new words is left for the repair.
 */

const DISCIPLINES = new Set<string>(INSIGHT_DISCIPLINES);

const DISCIPLINE_ALIASES: ReadonlyArray<readonly [RegExp, string]> = [
  [/earth|ecolog|medic|health|disease|climate|crop|food|body/i, "ecology-body"],
  [/trade|econom|law|exchange|finance|money|tax/i, "economy-law"],
  [/craft|tech|material|matter|engineer|metal/i, "matter-tech"],
  [/belief|relig|faith|philos|mind|science|learning|cognit/i, "mind-cognition"],
  [/voice|daily|labou?r|people|social|women|slave/i, "voices-below"],
  [/language|script|writing|literat/i, "language-script"],
  [/sky|astro|calendar|time|navigat/i, "sky-time"],
  [/archae|site|excavat|ruler|war|conflict|politic/i, "archaeology"],
];

function toDiscipline(raw: unknown): string | undefined {
  const s = String(raw ?? "");
  if (DISCIPLINES.has(s)) return s;
  return DISCIPLINE_ALIASES.find(([re]) => re.test(s))?.[1];
}

function records(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v)
    ? v.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object")
    : [];
}

const INTRO_MIN_CHARS = 40;
const INTRO_MAX_PARAGRAPHS = 4;

/**
 * Sentence drops can leave an intro paragraph as a stub, and a repair can split one in two.
 * A stub is removed and a fifth paragraph is joined to the fourth; no sentence is reworded,
 * and each paragraph keeps its own passage ids.
 */
function fitIntroParagraphs(intro: unknown): void {
  if (!intro || typeof intro !== "object") return;
  const rec = intro as Record<string, unknown>;
  if (!Array.isArray(rec.paragraphs)) return;
  const ids = Array.isArray(rec.paragraphPassages) ? rec.paragraphPassages : [];
  const kept = rec.paragraphs
    .map((text, i) => ({ text: String(text ?? "").trim(), ids: ids[i] ?? [] }))
    .filter((p) => p.text.length >= INTRO_MIN_CHARS);
  while (kept.length > INTRO_MAX_PARAGRAPHS) {
    const last = kept.pop();
    const prev = kept[kept.length - 1];
    if (!last || !prev) break;
    prev.text = `${prev.text} ${last.text}`;
    prev.ids = [...new Set([...(prev.ids as unknown[]), ...(last.ids as unknown[])])];
  }
  rec.paragraphs = kept.map((p) => p.text);
  if (Array.isArray(rec.paragraphPassages)) rec.paragraphPassages = kept.map((p) => p.ids);
}

/** Optional fields and the schema minimum each must meet to be kept. */
const OPTIONAL_TEXT_MIN: ReadonlyArray<readonly [string, number]> = [
  ["historiographicalNote", 20],
  ["archivalSilences", 24],
];

function textLength(v: unknown): number {
  return typeof v === "string" ? v.trim().length : 0;
}

/**
 * Sentence drops can leave a field shorter than the schema allows. An optional field is then
 * removed, and an item in a list is removed while the list keeps its minimum (three causal
 * steps); an entity keeps its curated blurb. Nothing is reworded.
 */
function pruneStubs(d: Record<string, unknown>): void {
  for (const [key, min] of OPTIONAL_TEXT_MIN) {
    if (key in d && textLength(d[key]) < min) delete d[key];
  }
  const chain = records(d.causalChain);
  const fullSteps = chain.filter((s) => textLength(s.detail) >= 16);
  if (fullSteps.length >= 3 && fullSteps.length < chain.length) {
    fullSteps.forEach((step, i) => {
      step.step = i + 1;
    });
    d.causalChain = fullSteps;
  }
  if (Array.isArray(d.entityBlurbs)) {
    d.entityBlurbs = records(d.entityBlurbs).filter(
      (b) => textLength(b.shortBlurb) >= 16 && textLength(b.longBlurb) >= 32,
    );
  }
}

export function normalizeDraftShape(draft: unknown): void {
  if (!draft || typeof draft !== "object") return;
  const d = draft as Record<string, unknown>;

  if (
    d.mythVsEvidence &&
    typeof d.mythVsEvidence === "object" &&
    !Array.isArray(d.mythVsEvidence)
  ) {
    d.mythVsEvidence = [d.mythVsEvidence];
  }
  if (Array.isArray(d.mythVsEvidence)) d.mythVsEvidence = d.mythVsEvidence.slice(0, 2);
  fitIntroParagraphs(d.historianIntro);
  pruneStubs(d);

  const chain = records(d.causalChain);
  for (const step of chain) step.discipline = toDiscipline(step.discipline) ?? "archaeology";
  chain.forEach((step, i) => {
    step.step = i + 1;
  });
  if (chain.length > 0) d.causalChain = chain.slice(0, 5);

  const seen = new Set<string>();
  const insights = records(d.deepInsights).filter((item) => {
    const disc = toDiscipline(item.discipline);
    if (!disc || seen.has(disc)) return false;
    seen.add(disc);
    item.discipline = disc;
    return true;
  });
  if (Array.isArray(d.deepInsights)) d.deepInsights = insights.slice(0, 4);

  const facets = new Set<string>();
  if (Array.isArray(d.facetBriefings)) {
    d.facetBriefings = records(d.facetBriefings)
      .filter((b) => !facets.has(String(b.facet)) && facets.add(String(b.facet)))
      .slice(0, 4);
  }

  const langs = new Set<string>();
  if (Array.isArray(d.multilingualContrasts)) {
    d.multilingualContrasts = records(d.multilingualContrasts).filter(
      (m) => !langs.has(String(m.lang)) && langs.add(String(m.lang)),
    );
  }
}
