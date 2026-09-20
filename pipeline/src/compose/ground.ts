// Who walked this ground (P4 ㉘, §5.4): the committed briefing joins re-projected
// per seat — the people the evidence ties to each seated place and the events
// pinned to it, each with its dated line (I1) and its record door when one is
// published (I3). Compiled inside the release from the release's own inputs, so
// a row can never open a page this build does not ship.
import type { GroundIndex, GroundRow, GroundRowKind, GroundSeat } from "@palimpsest/contracts";
import { GROUND_ROW_KINDS } from "@palimpsest/contracts";
import { GroundIndexSchema } from "@palimpsest/contracts/schemas";
import { formatRepoYear, presenceLine } from "./entity";

/** I1: a ground row is a dated join, never a bare label. */
export const GROUND_LINE_FLOOR = 30;

/** The briefing-input shape the compiler reads (structural, duck-typed). */
export interface GroundInput {
  places: Array<{
    slug: string;
    label: string;
    lon?: number;
    lat?: number;
    moment: number;
    era: string;
    people: Array<{
      qid: string;
      name: string;
      born?: number;
      died?: number;
      relations: string[];
    }>;
    events: Array<{
      qid: string;
      name: string;
      kind: string;
      start?: number;
      end?: number;
    }>;
  }>;
}

export interface GroundPublished {
  /** qid → record door; a row without one is dropped, never guessed (I3). */
  doorOf: (qid: string) => string | undefined;
  /** Shipped briefings, slug → moment: the seat's href prefers its own briefing. */
  briefings: ReadonlyMap<string, number>;
  /** The published records: a seat whose own page does not exist refuses. */
  recordIds: ReadonlySet<string>;
}

/** Year 0 does not exist; a join that carries it carries no date. */
const dated = (year: number | undefined): number | undefined =>
  year === undefined || year === 0 ? undefined : year;

function rowOrder(a: GroundRow, b: GroundRow): number {
  const ay = a.year ?? Number.POSITIVE_INFINITY;
  const by = b.year ?? Number.POSITIVE_INFINITY;
  return ay - by || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

export function compileGroundIndex(input: GroundInput, published: GroundPublished): GroundIndex {
  const seats: GroundSeat[] = [...input.places]
    .sort((a, b) => (a.slug < b.slug ? -1 : 1))
    .map((place) => {
      if (place.lon === undefined || place.lat === undefined) {
        throw new Error(
          `ground ${place.slug}: seated without pinned coordinates — the ground cannot be found`,
        );
      }
      if (place.moment === 0) {
        throw new Error(`ground ${place.slug}: year 0 does not exist (no year zero, as recorded)`);
      }
      if (!published.recordIds.has(place.slug)) {
        throw new Error(`ground ${place.slug}: no published record — the seat's page cannot open`);
      }
      const evidence: GroundRow[] = [];
      for (const person of place.people) {
        const door = published.doorOf(person.qid);
        if (!door) continue; // no published record, no row — a guessed door is worse than none
        // Year 0 is not a date; clean it before the shared line formatter so a
        // corrupt join can never print "born 0" (the calendar has no year zero).
        const dates = {
          born: dated(person.born),
          died: dated(person.died),
          relations: person.relations,
        };
        const year = dates.born ?? dates.died;
        const line = `${presenceLine(dates)}.`;
        if (line.length <= GROUND_LINE_FLOOR) {
          throw new Error(`ground ${place.slug}: ${person.name} carries a line below the I1 floor`);
        }
        evidence.push({
          kind: "person",
          name: person.name,
          line,
          ...(year !== undefined ? { year } : {}),
          door,
        });
      }
      for (const event of place.events) {
        if (!(GROUND_ROW_KINDS as readonly string[]).includes(event.kind)) {
          throw new Error(
            `ground ${place.slug}: event kind "${event.kind}" matches no row kind — extend the mapping, never misfile`,
          );
        }
        const start = dated(event.start);
        const end = dated(event.end);
        const year = start ?? end;
        const kind = event.kind as GroundRowKind;
        if (year === undefined) {
          evidence.push({
            kind,
            name: event.name,
            line: `${event.name} is pinned to this ground; the joins carry no date.`,
          });
          continue;
        }
        const span =
          start !== undefined && end !== undefined && end !== start
            ? `${formatRepoYear(start)}–${formatRepoYear(end)}`
            : formatRepoYear(year);
        const line = `${event.name} is pinned to this ground, dated ${span} per the pinned joins.`;
        const door = published.doorOf(event.qid);
        evidence.push({ kind, name: event.name, line, year, ...(door ? { door } : {}) });
      }
      const briefing = published.briefings.get(place.slug);
      const href =
        briefing === place.moment
          ? `/place/${place.slug}/${place.moment}`
          : `/record/${place.slug}`;
      return {
        slug: place.slug,
        name: place.label,
        lon: place.lon,
        lat: place.lat,
        moment: place.moment,
        era: place.era,
        door: place.slug,
        href,
        evidence: evidence.sort(rowOrder),
      };
    });
  return GroundIndexSchema.parse({ format: "palimpsest-ground-v1", seats });
}
