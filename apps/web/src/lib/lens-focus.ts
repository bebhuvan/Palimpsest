import {
  type Dossier,
  type DossierFacet,
  type DossierSummary,
  FACET_LABELS,
  type InsightDiscipline,
  type MapLens,
  type PolityDeepLensItem,
  type StoryBeacon,
  type Year,
} from "@palimpsest/schema";
import { DISCIPLINE_LABEL } from "./glaze.ts";

type DeepDomain = PolityDeepLensItem["domain"];

const LENS_FACETS: Record<MapLens, readonly DossierFacet[]> = {
  peoples: ["rulers"],
  routes: ["exchange", "daily-life"],
  beliefs: ["beliefs"],
  shocks: ["conflict", "earth"],
  craft: ["craft"],
  voices: ["voices"],
};

const LENS_DISCIPLINES: Record<MapLens, readonly InsightDiscipline[]> = {
  peoples: ["voices-below", "economy-law"],
  routes: ["economy-law", "ecology-body"],
  beliefs: ["mind-cognition", "language-script"],
  shocks: ["ecology-body", "archaeology"],
  craft: ["matter-tech", "sky-time"],
  voices: ["voices-below", "language-script"],
};

const POLITY_DOMAIN_ORDER: Record<MapLens, readonly DeepDomain[]> = {
  peoples: ["society", "material", "exchange", "mind"],
  routes: ["exchange", "material", "society", "mind"],
  beliefs: ["mind", "society", "material", "exchange"],
  shocks: ["society", "exchange", "material", "mind"],
  craft: ["material", "mind", "exchange", "society"],
  voices: ["mind", "society", "exchange", "material"],
};

export interface LensHighlight {
  kicker: string;
  headline: string;
  body: string;
}

/** Pick one concise facet briefing or deep insight matching the user's active globe lens. */
export function pickLensHighlight(dossier: Dossier, lens: MapLens): LensHighlight | null {
  for (const facet of LENS_FACETS[lens]) {
    const briefing = dossier.facetBriefings?.[facet];
    if (briefing) {
      return {
        kicker: FACET_LABELS[facet],
        headline: briefing.headline,
        body: briefing.summary,
      };
    }
  }
  const insights = dossier.deepInsights ?? [];
  for (const discipline of LENS_DISCIPLINES[lens]) {
    const hit = insights.find((item) => item.discipline === discipline);
    if (hit) {
      return {
        kicker: DISCIPLINE_LABEL[hit.discipline],
        headline: hit.headline,
        body: hit.insight,
      };
    }
  }
  return null;
}

/** Reorder a polity's deep lenses so the domain matching the active globe lens leads. */
export function orderDeepLenses(
  items: readonly PolityDeepLensItem[] | undefined,
  lens: MapLens,
): PolityDeepLensItem[] {
  if (!items || items.length === 0) return [];
  const order = POLITY_DOMAIN_ORDER[lens];
  return [...items].sort((a, b) => order.indexOf(a.domain) - order.indexOf(b.domain));
}

/** Score a dossier summary for the sidebar "world in <year>" list under the active lens. */
export function scoreDossierForYearAndLens(
  dossier: DossierSummary,
  year: Year,
  lens: MapLens,
): number {
  const gap = Math.abs(dossier.focalYear - year);
  return (dossier.lenses.includes(lens) ? 0 : 1200) + gap;
}

/** Pick a surprise beacon aligned with the active lens/mood while avoiding immediate repeats. */
export function pickSurpriseBeacon(
  beacons: readonly StoryBeacon[],
  lens: MapLens,
  activeSlug: string | undefined,
  recentSlugs: readonly string[],
): StoryBeacon | undefined {
  const recent = new Set(recentSlugs);
  const notCurrent = beacons.filter((b) => b.dossierSlug !== activeSlug);
  const lensPool = notCurrent.filter((b) => b.lenses.includes(lens));
  const freshLens = lensPool.filter((b) => !recent.has(b.dossierSlug));
  const freshAny = notCurrent.filter((b) => !recent.has(b.dossierSlug));
  const pool =
    freshLens.length > 0
      ? freshLens
      : lensPool.length > 0
        ? lensPool
        : freshAny.length > 0
          ? freshAny
          : notCurrent;
  const candidates = pool.length > 0 ? pool : beacons;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
