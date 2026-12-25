import {
  type OriginTrail,
  OriginTrailSchema,
  type OriginTrailSummary,
  seaOf,
  TrailPageSchema,
  TrailsIndexSchema,
} from "@palimpsest/schema";
import type { PageLoad } from "./$types";

/**
 * How well one trail leads on from another: the same theme first, then stops within about 300 km of
 * each other, then centuries in common. The reader is told which of these it was.
 */
function kinship(from: OriginTrail, to: OriginTrailSummary): { score: number; why: string } {
  const place = from.stops.find((s) =>
    to.stopCoords?.some(
      ([lon, lat]) => Math.abs(lon - s.coords[0]) < 3 && Math.abs(lat - s.coords[1]) < 3,
    ),
  );
  const shared =
    Math.min(from.yearSpan[1], to.yearSpan[1]) - Math.max(from.yearSpan[0], to.yearSpan[0]);
  const longest = Math.max(1, from.yearSpan[1] - from.yearSpan[0], to.yearSpan[1] - to.yearSpan[0]);
  const score =
    (to.theme === from.theme ? 3 : 0) + (place ? 2 : 0) + (2 * Math.max(0, shared)) / longest;
  return { score, why: place ? `Also passes ${place.placeName.replace(/\s*\(.*$/, "")}` : "" };
}

export const load: PageLoad = async ({ params, fetch }) => {
  // The slim index, not full trails.json: SvelteKit inlines every fetched body into the page,
  // and the "other trails" list only needs each trail's title, item and years.
  const [res, indexRes] = await Promise.all([
    fetch(`/api/v1/trails/${params.slug}.json`),
    fetch("/api/v1/trails-index.json"),
  ]);
  if (!res.ok) throw new Error(`Unknown trail "${params.slug}" (${res.status})`);
  if (!indexRes.ok) throw new Error(`Failed to load trails-index.json (${indexRes.status})`);
  const body: unknown = await res.json();
  const trail = OriginTrailSchema.parse(body);
  const next = TrailsIndexSchema.parse(await indexRes.json())
    .trails.filter((t) => t.slug !== params.slug)
    .map((t) => ({ trail: t, ...kinship(trail, t) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  return {
    trail,
    next,
    sheets: TrailPageSchema.parse(body).page,
    water: seaOf(trail.stops.at(-1)?.year ?? trail.yearSpan[1]),
  };
};
