// Entity point layers (P3 ㉓, BUILD_PLAN §5.3): the seated places rendered as
// per-lens point sets, derived inside the release from the committed briefing
// inputs — the same provenance chain as the search index (release family, not
// a sixth artifact family). A place appears in a lens's layer when its pinned
// evidence matches the lens's question; lenses with no matching evidence class
// ship dark (exchange-movement has no trade joins, crisis-catastrophe has no
// disaster rows) — honest darks, never interpolated. Points carry no doors:
// a point is provenance-weighted evidence, not a promised page (I3 governs
// doors, and most seated places have no record yet).
import type { EntityPoint, PointLayers } from "@palimpsest/contracts";
import { LENSES } from "@palimpsest/contracts";

type LensId = (typeof LENSES)[number];

/** Which lens each evidence class answers (§5.3's question sets). */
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
    moment: number;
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
      } else {
        works += 1;
        lenses.add("knowledge-ideas");
      }
    }
    const point: EntityPoint = {
      name: place.label,
      slug: place.slug,
      lon: place.lon,
      lat: place.lat,
      lenses: [...lenses],
      people: place.people.length,
      conflicts,
      works,
    };
    for (const lens of lenses) byLens.get(lens)!.push(point);
  }
  return {
    format: "palimpsest-point-layers-v1",
    layers: LENSES.map((lens) => ({ lens, points: byLens.get(lens)! })),
  };
}
