// Entity point layers (P3 ㉓, §5.3): the seated places as per-lens point sets,
// derived in-build from the committed briefing inputs (release family, like
// the search index). A place joins a lens when its pinned evidence answers
// that lens's question; lenses with no matching class ship dark. Points carry
// no doors — they are provenance-weighted evidence, not promised pages (I3).
import type { EntityPoint, PointLayers } from "@palimpsest/contracts";
import { LENSES } from "@palimpsest/contracts";

type LensId = (typeof LENSES)[number];

/** Evidence class → lens (§5.3's question sets). */
const LENS_FOR_DOMAIN: Record<string, LensId> = {
  rulers: "power-conflict",
  clergy: "belief-meaning",
  thinkers: "knowledge-ideas",
  artists: "society-culture",
};

export interface PointLayerInput {
  places: Array<{
    slug: string;
    label: string;
    lon?: number;
    lat?: number;
    people: Array<{ domains: string[] }>;
    events: Array<{ kind: string }>;
  }>;
}

export function buildPointLayers(input: PointLayerInput): PointLayers {
  const byLens = new Map<string, EntityPoint[]>(LENSES.map((lens) => [lens, []]));
  for (const place of [...input.places].sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    if (place.lon === undefined || place.lat === undefined) continue;
    const lenses = new Set<LensId>();
    let conflicts = 0;
    let works = 0;
    for (const person of place.people) {
      for (const domain of person.domains) {
        const lens = LENS_FOR_DOMAIN[domain];
        if (lens) lenses.add(lens);
      }
    }
    for (const event of place.events) {
      if (event.kind === "conflict") {
        conflicts += 1;
        lenses.add("power-conflict");
      } else if (event.kind === "work" || event.kind === "structure") {
        // A structure is dated like a work for layer purposes (both answer
        // knowledge-ideas); the record's own kind stays more specific.
        works += 1;
        lenses.add("knowledge-ideas");
      } else {
        throw new Error(
          `point layers ${place.slug}: event kind "${event.kind}" matches no lens — extend the mapping, never misfile`,
        );
      }
    }
    const point: EntityPoint = {
      name: place.label,
      slug: place.slug,
      lon: place.lon,
      lat: place.lat,
      lenses: LENSES.filter((lens) => lenses.has(lens)),
      people: place.people.length,
      conflicts,
      works,
    };
    for (const lens of lenses) byLens.get(lens)?.push(point);
  }
  return {
    format: "palimpsest-point-layers-v1",
    layers: LENSES.map((lens) => ({ lens, points: byLens.get(lens)! })),
  };
}
