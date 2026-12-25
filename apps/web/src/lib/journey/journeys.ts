import { KRAKATOA_JOURNEY } from "./krakatoa.ts";
import type { Journey } from "./types.ts";

export const JOURNEYS: readonly Journey[] = [KRAKATOA_JOURNEY];

/** Fail the build on a claim that points at no source, or a district count that does not add up. */
export function checkJourney(journey: Journey): Journey {
  const known = new Set(journey.sources.map((s) => s.id));
  const cited = [...journey.before, ...journey.after, journey.toll].flatMap((part) => part.cites);
  const dangling = cited.filter((id) => !known.has(id));
  if (dangling.length > 0) throw new Error(`${journey.slug}: no source for ${dangling.join(", ")}`);
  const uncited = [...journey.before, ...journey.after].filter(
    (s) => s.cites.length === 0 && (s.text.length > 0 || s.quote),
  );
  if (uncited.length > 0) {
    throw new Error(`${journey.slug}: uncited scene ${uncited.map((s) => s.id).join(", ")}`);
  }
  const counted = journey.toll.districts.reduce((sum, d) => sum + d.dead, 0);
  if (counted !== journey.toll.total)
    throw new Error(`${journey.slug}: districts add to ${counted}`);
  return journey;
}
