import { checkJourney, JOURNEYS } from "#lib/journey/journeys.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

export const entries: EntryGenerator = () => JOURNEYS.map(({ slug }) => ({ slug }));

export const load: PageServerLoad = ({ params }) => {
  const journey = JOURNEYS.find((j) => j.slug === params.slug);
  if (!journey) throw new Error(`Unknown journey "${params.slug}"`);
  return { journey: checkJourney(journey) };
};
