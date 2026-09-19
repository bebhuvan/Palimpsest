// Curated walks (P4 ㉗, §5.4): human-pinned sequences of published doors, one
// editorial hand-off line per step. The fixture (fixtures/walks/walks.json) is
// the content; this compiler is the gate: it derives every step's display name
// from the published artifact the door resolves to, so labels cannot drift,
// and refuses any door the release does not publish (I3). Called inside
// buildRelease, the index is a release-family derived artifact (I4).
import type { EntityRecord, PlaceMomentSidebar, WalkIndex } from "@palimpsest/contracts";
import { WalkIndexSchema } from "@palimpsest/contracts/schemas";
import { placeTitle } from "./search";

export const WALK_FIXTURE_FORMAT = "palimpsest-walks-fixture-v1";

/** One step as the fixture writes it: the door, and the line carried into it. */
export interface WalkFixtureStep {
  href: string;
  line: string;
}

export interface WalkFixtureWalk {
  id: string;
  title: string;
  standfirst: string;
  steps: WalkFixtureStep[];
}

/** The committed editorial input (fixtures/walks/walks.json). */
export interface WalkFixture {
  format: string;
  frozenAt: string;
  walks: WalkFixtureWalk[];
}

/** The published universe a walk may name — exactly what the release ships. */
export interface WalkPublished {
  records: readonly EntityRecord[];
  sidebars: readonly PlaceMomentSidebar[];
  /** The one year dossier this release publishes. */
  year: number;
}

const STEP_RE =
  /^\/(record\/[a-z0-9-]+|year\/-?(0|[1-9]\d{0,5})|place\/[a-z0-9-]+\/-?(0|[1-9]\d{0,5}))$/;

/** A trail is a sequence, not a trio: the shortest walks in the plan's
 * "cascade" idiom still cross four doors. */
const MIN_STEPS = 4;
/** I1: a step line is a hand-off, not a label — short lines are labels. */
const MIN_LINE_WORDS = 4;
/** The walk's promise must say something; five words is the floor. */
const MIN_STANDFIRST_WORDS = 5;

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** A year as a reader reads it ("1543", "429 BC") — never a raw negative. */
function yearName(year: number): string {
  return year < 0 ? `${Math.abs(year)} BC` : String(year);
}

function stepName(
  href: string,
  byRecord: Map<string, EntityRecord>,
  byPlace: Map<string, PlaceMomentSidebar>,
  year: number,
): string {
  if (href.startsWith("/record/")) {
    const id = href.slice("/record/".length);
    const record = byRecord.get(id);
    if (!record) throw new Error(`walk step names ${id}, which this release does not publish`);
    return record.name;
  }
  if (href.startsWith("/year/")) {
    const named = Number(href.slice("/year/".length));
    if (named !== year)
      throw new Error(`walk step names year ${named}, which this release does not publish`);
    return yearName(year);
  }
  const key = href.slice("/place/".length);
  const sidebar = byPlace.get(key);
  if (!sidebar) {
    throw new Error(`walk step names place ${key}, whose briefing this release does not publish`);
  }
  return placeTitle(sidebar);
}

/** Compile the walk index from the fixture against the published universe. */
export function compileWalkIndex(fixture: WalkFixture, published: WalkPublished): WalkIndex {
  if (fixture.format !== WALK_FIXTURE_FORMAT) {
    throw new Error(
      `walk fixture format ${JSON.stringify(fixture.format)} is not ${WALK_FIXTURE_FORMAT}`,
    );
  }
  const byRecord = new Map(published.records.map((record) => [record.id, record]));
  const byPlace = new Map(
    published.sidebars.map((sidebar) => [`${sidebar.place.door}/${sidebar.moment.year}`, sidebar]),
  );
  if (!Array.isArray(fixture.walks)) throw new Error("walk fixture carries no walks array");
  const ids = new Set<string>();
  const walks = fixture.walks.map((walk) => {
    if (typeof walk.id !== "string" || !Array.isArray(walk.steps)) {
      throw new Error("walk fixture carries a malformed walk entry");
    }
    if (ids.has(walk.id)) throw new Error(`duplicate walk id: ${walk.id}`);
    ids.add(walk.id);
    if (words(walk.standfirst) < MIN_STANDFIRST_WORDS) {
      throw new Error(
        `walk ${walk.id}: standfirst must carry at least ${MIN_STANDFIRST_WORDS} words`,
      );
    }
    if (walk.steps.length < MIN_STEPS) {
      throw new Error(
        `walk ${walk.id}: a trail needs at least four steps, found ${walk.steps.length}`,
      );
    }
    const seen = new Set<string>();
    const steps = walk.steps.map((step, i) => {
      if (!STEP_RE.test(step.href)) {
        throw new Error(
          `walk ${walk.id}: malformed step ${i + 1} href ${JSON.stringify(step.href)}`,
        );
      }
      if (seen.has(step.href)) {
        throw new Error(`walk ${walk.id}: step ${i + 1} revisits ${step.href}`);
      }
      seen.add(step.href);
      const name = stepName(step.href, byRecord, byPlace, published.year);
      if (words(step.line) < MIN_LINE_WORDS) {
        throw new Error(`walk ${walk.id}: step ${i + 1} line must carry at least four words (I1)`);
      }
      if (step.line.trim() === name) {
        throw new Error(`walk ${walk.id}: step ${i + 1} line repeats the name — a bare label (I1)`);
      }
      return { href: step.href, name, line: step.line };
    });
    return { id: walk.id, title: walk.title, standfirst: walk.standfirst, steps };
  });
  return WalkIndexSchema.parse({ format: "palimpsest-walks-v1", walks });
}
