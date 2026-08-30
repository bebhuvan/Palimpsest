// Place compiler (BUILD_PLAN §5.1, P1 ⑬): deterministic assembly of the
// place-briefing family's sidebar surface. Inputs are strictly separated by
// who authors them: the editorial pack carries approved PROSE and selection
// (which people, which arcs, the domain order — a narrative choice); the
// compiler owns STRUCTURE — domain grouping, delta-strip order, the strip's
// provenance note, ids, validation, the artifact itself. Nothing model-written
// or hand-carried may decide structure. Output is schema-parsed before return
// (fail-closed, I6).
//
// Gates (each one executable, refusing the briefing to build): the I2 prose
// floor above the first item list; the I1 note/blurb floors; moment honesty —
// every span, reign, war and delta entry must hold AT the selected moment,
// and an arc that ends here must say so; internal door resolution (I3).
import type { DoorRef, PlaceMomentSidebar } from "@palimpsest/contracts";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import { wordCount } from "@palimpsest/llm";

/** I2: prose words required above the first item list (lede carries it here). */
export const PLACE_LEDE_FLOOR_WORDS = 150;

/** The mock strip's provenance line — compiler-owned, never editorial prose. */
export const DELTA_MOCK_NOTE =
  "mock — real delta strips compile from dated records in P2 (§5.1 Q2)";

export interface PlaceProsePack {
  place: DoorRef;
  moment: { year: number; label: string };
  lede: { text: string; subjects: DoorRef[] };
  polityArc: PlaceMomentSidebar["polityArc"];
  rulers: PlaceMomentSidebar["rulers"];
  wars: PlaceMomentSidebar["wars"];
  /** The mock strip's entries, editorially selected; order and note are compiled. */
  delta: { since: number; entries: PlaceMomentSidebar["delta"]["entries"] };
  /** Domains in their editorial (narrative) order — carried, like starring. */
  constellation: {
    domains: string[];
    people: PlaceMomentSidebar["constellation"]["people"];
    links: PlaceMomentSidebar["constellation"]["links"];
  };
}

// ---- The compiler -----------------------------------------------------------

export function compilePlaceSidebar(pack: PlaceProsePack): PlaceMomentSidebar {
  const year = pack.moment.year;
  if (year === 0) throw new Error("moment: year 0 does not exist (no year zero, as recorded)");
  gateLede(pack);
  gatePolityArcs(pack.polityArc, year);
  gateRulers(pack.rulers, year);
  gateWars(pack.wars, year);
  gateDelta(pack.delta, year);
  gateConstellation(pack);

  // People grouped contiguously by the declared domain order, editorial
  // sequence preserved within each domain; pack order never leaks.
  const domainRank = new Map(pack.constellation.domains.map((d, i) => [d, i]));
  const people = [...pack.constellation.people].sort(
    (a, b) => domainRank.get(a.domain)! - domainRank.get(b.domain)!,
  );
  // The strip reads as time: year-ascending, editorial sequence kept within a year.
  const entries = [...pack.delta.entries].sort((a, b) => a.year - b.year);

  return PlaceMomentSidebarSchema.parse({
    place: pack.place,
    moment: pack.moment,
    lede: pack.lede,
    polityArc: pack.polityArc,
    rulers: pack.rulers,
    wars: pack.wars,
    delta: { since: pack.delta.since, note: DELTA_MOCK_NOTE, entries },
    constellation: { domains: pack.constellation.domains, people, links: pack.constellation.links },
  });
}

// ---- Gates ------------------------------------------------------------------

function gateLede(pack: PlaceProsePack): void {
  const words = wordCount(pack.lede.text);
  if (words < PLACE_LEDE_FLOOR_WORDS) {
    throw new Error(
      `I2: lede carries ${words} words, below the ${PLACE_LEDE_FLOOR_WORDS}-word prose floor above the first item list`,
    );
  }
  if (/assembl/i.test(pack.lede.text) || /\d+ records/.test(pack.lede.text)) {
    throw new Error("lede: must name subjects, never 'assembles N records'");
  }
  if (pack.lede.subjects.length < 1) throw new Error("lede: must name its subjects");
}

function gatePolityArcs(arcs: PlaceProsePack["polityArc"], year: number): void {
  for (const arc of arcs) {
    const [from, to] = arc.span;
    if (from >= year) {
      throw new Error(`polity arc ${arc.door}: span ${arc.span.join("–")} does not reach ${year}`);
    }
    if (to !== null && to < year) {
      throw new Error(
        `polity arc ${arc.door}: span ${arc.span.join("–")} ends before the moment ${year}`,
      );
    }
    if (to === year && !new RegExp(`end|fall|${year}`).test(`${arc.note} ${arc.name}`)) {
      throw new Error(
        `polity arc ${arc.door}: span ends at this moment (${year}) — the note must own the ending, not dress it up`,
      );
    }
    if (arc.note.length <= 10) throw new Error(`polity arc ${arc.door}: note required (I1)`);
  }
}

function gateRulers(rulers: PlaceProsePack["rulers"], year: number): void {
  for (const ruler of rulers) {
    const [from, to] = ruler.reign;
    if (from >= to) {
      throw new Error(`ruler ${ruler.door}: reign ${ruler.reign.join("–")} is not a range`);
    }
    if (year < from || year > to) {
      throw new Error(
        `ruler ${ruler.door}: reign ${ruler.reign.join("–")} does not cross the moment ${year}`,
      );
    }
    if (ruler.note.length <= 10) throw new Error(`ruler ${ruler.door}: note required (I1)`);
  }
}

function gateWars(wars: PlaceProsePack["wars"], year: number): void {
  for (const war of wars) {
    if (war.begun > year) {
      throw new Error(`war ${war.door}: begun ${war.begun}, after the moment ${year}`);
    }
    if (war.status.length < 4) throw new Error(`war ${war.door}: status required (I1)`);
  }
}

function gateDelta(delta: PlaceProsePack["delta"], year: number): void {
  if (delta.since >= year) {
    throw new Error(`delta: since ${delta.since} must be before the moment ${year}`);
  }
  if (delta.entries.length < 1) throw new Error("delta: an offered strip must carry entries");
  for (const entry of delta.entries) {
    if (entry.year <= delta.since || entry.year > year) {
      throw new Error(
        `delta entry ${entry.door ?? "(no door)"}: year ${entry.year} outside the since-window (${delta.since}, ${year}]`,
      );
    }
    if (entry.text.length <= 40)
      throw new Error(`delta entry ${entry.door ?? "(no door)"}: text below the prose floor (I1)`);
  }
}

function gateConstellation(pack: PlaceProsePack): void {
  const { domains, people, links } = pack.constellation;
  if (new Set(domains).size !== domains.length) {
    throw new Error("constellation: duplicate domains in the declared list");
  }
  const declared = new Set(domains);
  const doors = new Set<string>();
  for (const person of people) {
    if (!declared.has(person.domain)) {
      throw new Error(
        `constellation ${person.door}: domain "${person.domain}" is not in the declared domain list — refusing to let the person vanish from the grouping`,
      );
    }
    if (doors.has(person.door)) {
      throw new Error(`constellation: duplicate person door ${person.door}`);
    }
    if (person.door === pack.place.door) {
      throw new Error(
        `constellation ${person.door}: a person door may not double as the place door`,
      );
    }
    doors.add(person.door);
    if (person.blurb.length <= 30) {
      throw new Error(`constellation ${person.door}: blurb below the floor (I1)`);
    }
  }
  for (const domain of domains) {
    if (!people.some((person) => person.domain === domain)) {
      throw new Error(
        `constellation: declared domain "${domain}" has no people — an empty header is a bare label (I1)`,
      );
    }
  }
  const arcDoors = new Set(pack.polityArc.map((arc) => arc.door));
  for (const person of people) {
    if (arcDoors.has(person.door)) {
      throw new Error(
        `constellation ${person.door}: a polity arc's door may not double as a person door`,
      );
    }
  }
  for (const link of links) {
    const [a, b] = link.between;
    if (a === b) {
      throw new Error(`constellation link [${a}, ${b}]: endpoints must be distinct people`);
    }
    for (const endpoint of [a, b]) {
      if (!doors.has(endpoint)) {
        throw new Error(
          `constellation link endpoint ${endpoint} resolves to no one on this page (I3)`,
        );
      }
    }
    if (link.note.length <= 15)
      throw new Error(`constellation link [${a}, ${b}]: note required (I1)`);
  }
}
