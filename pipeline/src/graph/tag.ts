import { type EraId, eraOf, type Region, type Year } from "@palimpsest/contracts";
import { countGrid, type Grid } from "./fairness";
import type { Candidate } from "./harvest";
import type { RegionLocator } from "./regions";

/** A candidate with the fairness-grid position the planner needs (BUILD_PLAN §7). */
export interface TaggedCandidate extends Candidate {
  /** The region its point falls in; undefined when the point has none or there is no point. */
  region: Region | undefined;
  era: EraId;
}

/**
 * Place every candidate on the region × era grid: the region comes from the located point through
 * the locator, the era from the harvest year. Pure and order-preserving; a candidate with no point
 * stays regionless so fairness reports it as unplaced rather than guessing a home.
 */
export function tagCandidates(
  candidates: Candidate[],
  locator: RegionLocator,
  year: Year,
): TaggedCandidate[] {
  const era = eraOf(year);
  return candidates.map((candidate) => {
    const point = candidate.coordinates;
    const region =
      point === undefined ? undefined : locator.regionOf(point.latitude, point.longitude);
    return { ...candidate, region, era };
  });
}

/** The availability grid for a tagged batch, reusing the one fairness counter. */
export function yearGrid(tagged: readonly TaggedCandidate[]): Grid {
  return countGrid(tagged);
}
