// Entity-record compiler (P1 ⑭): the door universe of the reader-visible
// pages walked into per-door drafts (collectEntityDrafts), then per-door
// drafts + the committed editorial decisions file compiled into EntityRecord
// artifacts (compileEntityRecords). Structure is deterministic; every prose
// cell is a carried dated join — the compiler writes nothing. Output is
// schema-parsed here, so a malformed record dies at build, never at render.

import type {
  EntityKind,
  EntityRecord,
  LensMapSnapshot,
  PlaceMomentSidebar,
  YearDossier,
} from "@palimpsest/contracts";
import { EntityRecordSchema } from "@palimpsest/contracts/schemas";
import type { GoldenChronicle } from "../fixtures";
import { formatDate, slugify } from "./year";

/** One door's row in the committed editorial decisions file
 * (fixtures/identity/entity-decisions.json): owner-approved corrections plus
 * resolved identity. Every field is optional — absence is honest. */
export interface EntityDecision {
  /** Display-name fix when no page mention carries a name. */
  name?: string;
  /** Kind when no record context classifies the door. */
  kind?: EntityKind;
  /** Date-line fix when the pages assert none. */
  when?: string;
  /** Owner-authored dated join for doors the pages only name. */
  note?: string;
  /** Jewel tier (§6, P2 ⑰): the owner's curated standing line. When present
   * it IS the record's summary — curated prose outranks the assembled join. */
  summary?: string;
  /** Lane provenance for a model-written summary (SP3): the run file and
   * prompt version it was adopted from. Absent marker + summary = owner prose
   * (never overwritten by an adopt; lane prose may be re-adopted). */
  summaryLane?: string;
  /** Resolved Wikidata identity (from the propose queue or the owner). */
  qid?: string;
  pleiadesId?: string;
  resolvedVia?: "p1584" | "label" | "owner" | "briefing";
  /** Wikipedia sitelink title for the demoted outbound row. */
  wikipediaTitle?: string;
}

/** One audited blurb cell as the adopter sees it (SP3): the run's text and the
 * grader's verdict for that door. */
export interface AdoptedBlurbCell {
  door: string;
  text: string;
  grade: string;
}

/** The committed record of one prose lane's audit (SP3): a fresh clone can
 * report the shipped model prose's audited rate without the run file. */
export interface LaneAuditRecord {
  runFile: string;
  promptVersion: string;
  sampled: number;
  fusedPer100: number;
}

export interface EntityDecisionFile {
  format: string;
  frozenAt: string;
  overrides: Record<string, EntityDecision>;
  /** Per-lane audit provenance of adopted model prose (I8, I13). */
  laneAudits?: Record<string, LaneAuditRecord>;
}

/** Merge audited blurb cells into the decisions file (SP3). Owner summaries
 * (no summaryLane marker) are never touched; a lane-adopted summary may be
 * replaced by a later passing run; a cell the audit did not grade supported is
 * refused (a prior lane summary stays — deleting audited prose is worse). */
export function adoptBlurbSummaries(
  decisions: EntityDecisionFile,
  cells: readonly AdoptedBlurbCell[],
  lane: LaneAuditRecord,
  frozenAt: string,
): { file: EntityDecisionFile; adopted: string[]; keptOwner: string[]; flagged: string[] } {
  const overrides = { ...decisions.overrides };
  const adopted: string[] = [];
  const keptOwner: string[] = [];
  const flagged: string[] = [];
  for (const cell of cells) {
    const existing = overrides[cell.door];
    if (existing?.summary && !existing.summaryLane) {
      keptOwner.push(cell.door);
      continue;
    }
    if (cell.grade !== "supported") {
      flagged.push(cell.door);
      continue;
    }
    overrides[cell.door] = {
      ...existing,
      summary: cell.text,
      summaryLane: `${lane.runFile}@${lane.promptVersion}`,
    };
    adopted.push(cell.door);
  }
  return {
    file: {
      ...decisions,
      overrides,
      laneAudits: { ...decisions.laneAudits, blurbs: lane },
      frozenAt,
    },
    adopted,
    keptOwner,
    flagged,
  };
}

const QID = /^Q\d+$/;
export const DECISIONS_FORMAT = "palimpsest-entity-decisions-v1";

/** Astronomical years never ship raw: "-429" is reader prose for "429 BC". */
export function formatRepoYear(year: number): string {
  return `${Math.abs(year)}${year < 0 ? " BC" : ""}`;
}

function wikipediaUrl(title: string): string {
  // Wikipedia titles: spaces become underscores; commas and other title-safe
  // punctuation stay literal (encodeURIComponent would mangle them).
  return `https://en.wikipedia.org/wiki/${encodeURI(title.replace(/ /g, "_"))}`;
}

export function compileEntityRecords(
  drafts: EntityDraft[],
  decisions: EntityDecisionFile,
): EntityRecord[] {
  if (decisions.format !== DECISIONS_FORMAT) {
    throw new Error(
      `entity decisions: expected format ${DECISIONS_FORMAT}, got ${decisions.format}`,
    );
  }
  const known = new Set(drafts.map((d) => d.door));
  const orphans = Object.keys(decisions.overrides).filter((slug) => !known.has(slug));
  if (orphans.length > 0) {
    throw new Error(
      `entity decisions carry entries for doors no page names (typos?): ${orphans.join(", ")}`,
    );
  }
  return drafts.map((draft) => {
    const decision = decisions.overrides[draft.door];
    const name = draft.name ?? decision?.name;
    const kind = draft.kind ?? decision?.kind;
    if (!name) throw new Error(`record ${draft.door}: no display name (I1 refuses a bare door)`);
    if (!kind)
      throw new Error(`record ${draft.door}: kind is unresolvable (I1 refuses a bare door)`);
    if (decision?.qid && !QID.test(decision.qid)) {
      throw new Error(`record ${draft.door}: editorial qid "${decision.qid}" is not a QID`);
    }
    const record: EntityRecord = {
      id: draft.door,
      name,
      kind,
      summary: decision?.summary ?? draft.summaryNote,
      joins: draft.joins,
    };
    if (draft.when ?? decision?.when) {
      record.when = (draft.when ?? decision?.when) as string;
    }
    if (decision?.qid) {
      record.identity = {
        qid: decision.qid,
        resolvedVia: decision.resolvedVia ?? "owner",
      };
      if (decision.pleiadesId) record.identity.pleiadesId = decision.pleiadesId;
      if (decision.wikipediaTitle) {
        record.outbound = { label: "Wikipedia", url: wikipediaUrl(decision.wikipediaTitle) };
      }
    }
    // Fail-closed: a record that cannot parse never reaches the release.
    return EntityRecordSchema.parse(record);
  });
}

/** The qid → record-door join the /place and ground paths resolve evidence on
 * (first door wins — the ⑭ determinism). */
export function doorsOf(records: readonly EntityRecord[]): Map<string, string> {
  const doorByQid = new Map<string, string>();
  for (const record of records) {
    if (record.identity && !doorByQid.has(record.identity.qid))
      doorByQid.set(record.identity.qid, record.id);
  }
  return doorByQid;
}

// ---- Entity mentions (P1 ⑭) -------------------------------------------------
//
// The door universe of the reader-visible pages, walked into per-door drafts:
// display names, kind hints, when hints, and the dated joins each naming page
// carries. Deterministic input for the entity compiler (compose/entity.ts);
// the I3 completeness story starts here.

/** Lower is more specific: a wrong fine kind is a false claim, so the most
 * specific context wins and "event" is the honest remainder. */
const KIND_SPECIFICITY: Record<EntityKind, number> = {
  epidemic: 1,
  work: 2,
  structure: 3,
  conflict: 4,
  person: 5,
  polity: 6,
  place: 7,
  event: 8,
};

const DELTA_KIND_TO_ENTITY: Record<string, EntityKind> = {
  "polity-risen": "polity",
  "polity-fallen": "polity",
  "war-begun": "conflict",
  "war-ended": "conflict",
  succession: "person",
  "work-completed": "work",
  disaster: "event",
};

interface DraftAcc {
  names: string[];
  kinds: Map<EntityKind, number>;
  whens: Array<{ priority: number; when: string }>;
  notes: Array<{ page: string; note: string; priority: number }>;
  /** Every page that names this door, note or not. */
  pages: string[];
}

export interface EntityDraft {
  door: string;
  name: string;
  /** Most specific kind hint; null when only the owner's override can classify. */
  kind: EntityKind | null;
  when: string | null;
  /** The dated join each naming page carries — the best note per page. */
  joins: Array<{ page: string; note: string }>;
  /** The highest-priority single note; the record's standing-line candidate. */
  summaryNote: string;
}

/**
 * Walk the three reader-visible artifacts and collect one draft per door.
 * Prose is carried, never written: every note is assembled from fields the
 * approved pages already publish. Nameless/doorless mentions (delta entries,
 * link tuples) still contribute joins — the door, not the label, is the key.
 */
export function collectEntityDrafts(
  year: YearDossier,
  yearPage: string,
  place: PlaceMomentSidebar,
  placePage: string,
  lens: LensMapSnapshot,
  lensPage: string,
  chronicle?: GoldenChronicle,
  /** Owner-approved editorial decisions for doors the record contexts cannot
   * fully describe (display name, kind, when, dated join). */
  overrides?: Record<string, { name?: string; kind?: EntityKind; when?: string; note?: string }>,
): EntityDraft[] {
  const acc = new Map<string, DraftAcc>();
  const slot = (door: string): DraftAcc => {
    let d = acc.get(door);
    if (!d) {
      d = { names: [], kinds: new Map(), whens: [], notes: [], pages: [] };
      acc.set(door, d);
    }
    return d;
  };
  const add = (
    door: string,
    input: { name?: string | null; kind?: EntityKind; when?: string | null; note?: string | null },
    page: string,
    notePriority: number,
    whenPriority: number,
  ): void => {
    const d = slot(door);
    if (!d.pages.includes(page)) d.pages.push(page);
    if (input.name && !d.names.includes(input.name)) d.names.push(input.name);
    if (input.kind) d.kinds.set(input.kind, KIND_SPECIFICITY[input.kind]);
    const note = input.note?.trim();
    if (note && !d.notes.some((n) => n.page === page && n.note === note)) {
      d.notes.push({ page, note, priority: notePriority });
    }
    const when = input.when?.trim();
    if (when && !d.whens.some((w) => w.when === when)) {
      d.whens.push({ priority: whenPriority, when });
    }
  };
  const bestOf = (
    d: DraftAcc,
    pick: (a: DraftAcc["notes"][number]) => boolean,
    best: (a: DraftAcc["notes"][number]) => number,
  ): string | null => {
    const pool = d.notes.filter(pick);
    if (pool.length === 0) return null;
    const min = Math.min(...pool.map(best));
    return pool.find((n) => best(n) === min)?.note ?? null;
  };

  // ---- year page ----
  for (const s of year.lede.subjects)
    add(s.door, { name: s.name }, yearPage, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  for (const t of year.throughlines) {
    for (const c of t.cites)
      add(c.door, { name: c.name }, yearPage, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  }
  for (const r of year.state.rulers) {
    add(
      r.door,
      {
        name: r.name,
        kind: "person",
        when: `r. ${r.reign[0]}–${r.reign[1]}`,
        note: `${r.title}, r. ${r.reign[0]}–${r.reign[1]}`,
      },
      yearPage,
      6,
      3,
    );
  }
  for (const w of year.state.wars) {
    add(
      w.door,
      { name: w.name, kind: "conflict", note: `${w.status}; ${w.parties}` },
      yearPage,
      6,
      Number.POSITIVE_INFINITY,
    );
  }
  for (const p of year.state.plagues ?? []) {
    add(
      p.door,
      { name: p.name, kind: "epidemic", note: p.note },
      yearPage,
      5,
      Number.POSITIVE_INFINITY,
    );
  }
  const datedJoin = (
    verb: string,
    p: { when?: string; where?: string; note?: string },
    yearNumber: number,
  ): string => {
    const parts = [p.when ? `${p.when} ${yearNumber}` : `${yearNumber}`, p.where].filter(Boolean);
    return `${verb} ${parts.join(", ")}${p.note ? ` — ${p.note}` : ""}`;
  };
  for (const p of year.threads.born ?? []) {
    add(
      p.door,
      {
        name: p.name,
        kind: "person",
        when: p.when ? `${p.when} ${year.year}` : null,
        note: datedJoin("born", p, year.year),
      },
      yearPage,
      7,
      6,
    );
  }
  for (const p of year.threads.died ?? []) {
    add(
      p.door,
      {
        name: p.name,
        kind: "person",
        when: p.when ? `${p.when} ${year.year}` : null,
        note: datedJoin("died", p, year.year),
      },
      yearPage,
      7,
      5,
    );
  }
  for (const p of year.threads.places) {
    add(
      p.door,
      { name: p.name, kind: "place", note: p.note },
      yearPage,
      7,
      Number.POSITIVE_INFINITY,
    );
  }
  for (const cell of year.register) {
    add(cell.door, { name: cell.title, note: cell.text }, yearPage, 2, Number.POSITIVE_INFINITY);
  }

  // ---- place page ----
  // The place itself: its dated join is the page's own moment line.
  add(
    place.place.door,
    {
      name: place.place.name,
      kind: "place",
      when: `${place.moment.year}`,
      note: place.moment.label,
    },
    placePage,
    4,
    6,
  );
  for (const s of place.lede.subjects)
    add(s.door, { name: s.name }, placePage, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  for (const a of place.polityArc) {
    const end = a.span[1] ?? "open";
    add(
      a.door,
      { name: a.name, kind: "polity", when: `${a.span[0]}–${end}`, note: a.note },
      placePage,
      5,
      1,
    );
  }
  for (const r of place.rulers) {
    add(
      r.door,
      {
        name: r.name,
        kind: "person",
        when: `r. ${r.reign[0]}–${r.reign[1]}`,
        note: r.note,
      },
      placePage,
      5,
      2,
    );
  }
  for (const w of place.wars) {
    add(
      w.door,
      {
        name: w.name,
        kind: "conflict",
        when: `${w.begun}`,
        note: `${w.status}; ${w.parties}`,
      },
      placePage,
      6,
      5,
    );
  }
  for (const e of place.delta.entries) {
    if (!e.door) continue;
    add(
      e.door,
      { kind: DELTA_KIND_TO_ENTITY[e.kind], when: `${e.year}`, note: e.text },
      placePage,
      4,
      7,
    );
  }
  for (const p of place.constellation.people) {
    add(
      p.door,
      { name: p.name, kind: "person", note: p.blurb },
      placePage,
      1,
      Number.POSITIVE_INFINITY,
    );
  }

  // ---- lens page ----
  for (const s of lens.lede.subjects)
    add(s.door, { name: s.name }, lensPage, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  for (const e of lens.events) {
    if (!e.door) continue;
    add(
      e.door,
      {
        name: e.name,
        kind: e.kind === "epidemic" ? "epidemic" : "event",
        when: e.when,
        note: e.text,
      },
      lensPage,
      3,
      4,
    );
  }

  // ---- chronicle backfill (the records behind the pages) ----
  // A door the pages only name (lede subjects, throughline cites) still owns a
  // dated record: the chronicle entry whose subject it is. Its text is the
  // dated join — assembled from the pinned record, never written.
  if (chronicle) {
    const precisionRank = { exact: 0, month: 1, year: 2 } as Record<string, number>;
    for (const [door, d] of acc) {
      if (d.notes.length > 0) continue;
      const best = chronicle.entries
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => slugify(entry.subjectTitle ?? "") === door)
        .sort(
          (a, b) =>
            (precisionRank[a.entry.datePrecision] ?? 99) -
              (precisionRank[b.entry.datePrecision] ?? 99) || a.index - b.index,
        )[0]?.entry;
      if (best) {
        const when = formatDate(best);
        add(
          door,
          {
            kind: best.kind === "birth" || best.kind === "death" ? "person" : "event",
            note: best.text,
            when: when ? `${when} ${chronicle.year}` : `${chronicle.year}`,
          },
          yearPage,
          2,
          6,
        );
      }
    }
  }

  // ---- finalize ----
  const chronicleKindFor = (door: string): EntityKind | null => {
    if (!chronicle) return null;
    const entry = chronicle.entries.find((e) => slugify(e.subjectTitle ?? "") === door);
    if (!entry) return null;
    return entry.kind === "birth" || entry.kind === "death" ? "person" : "event";
  };
  const drafts: EntityDraft[] = [];
  for (const [door, d] of [...acc.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const override = overrides?.[door];
    // Owner corrections outrank what the mentions carry (a frozen page may
    // leak a where as a name); the override is the committed editorial truth.
    const name = override?.name ?? d.names[0];
    if (!name) throw new Error(`entity draft ${door} has no display name`);
    // A door the pages only name still needs one dated join (I1): the owner's
    // authored line, recorded in the committed editorial file. Lowest priority —
    // real page notes always win.
    if (d.notes.length === 0 && override?.note) {
      const page = d.pages[0];
      if (page) d.notes.push({ page, note: override.note, priority: 99 });
    }
    if (d.notes.length === 0) throw new Error(`entity draft ${door} has no dated join (I1)`);
    const kindHint = [...d.kinds.entries()].sort((x, y) => x[1] - y[1])[0]?.[0];
    const kind = kindHint ?? chronicleKindFor(door) ?? override?.kind ?? null;
    if (kind === null) {
      throw new Error(
        `entity draft ${door}: no record context or owner override classifies it — add a kind to the identity file`,
      );
    }
    const joins: EntityDraft["joins"] = [];
    for (const page of [...new Set(d.notes.map((n) => n.page))]) {
      const note = bestOf(
        d,
        (n) => n.page === page,
        (n) => n.priority,
      );
      if (note) joins.push({ page, note });
    }
    const summaryNote = bestOf(
      d,
      () => true,
      (n) => n.priority,
    );
    if (!summaryNote) throw new Error(`entity draft ${door} lost its standing note`);
    drafts.push({
      door,
      name,
      kind,
      when: d.whens.sort((x, y) => x.priority - y.priority)[0]?.when ?? override?.when ?? null,
      joins,
      summaryNote,
    });
  }
  return drafts;
}

// ---- Place-evidence people (ship pass part 2) ------------------------------
// The briefings name people the 54-door universe lacks; their QIDs come from
// the ⑱ acquisition's own rows (resolvedVia "briefing"), not a search.

/** The briefing-input shape the drafts read (structural, duck-typed). */
export interface PlacePeopleInput {
  places: Array<{
    slug: string;
    label: string;
    moment: number;
    people: Array<{
      qid: string;
      name: string;
      enwikiTitle?: string;
      born?: number;
      died?: number;
      relations: Array<"born" | "died" | "worked">;
      domains: string[];
    }>;
  }>;
}

/** Door per unique evidence person: slugified name; QID suffix on collision. */
export function placePeopleDoors(people: PlacePeopleInput): Map<string, string> {
  const unique = new Map<string, { name: string; born?: number; died?: number }>();
  for (const place of people.places) {
    for (const p of place.people) {
      if (!unique.has(p.qid)) unique.set(p.qid, { name: p.name, born: p.born, died: p.died });
    }
  }
  const bySlug = new Map<string, string[]>();
  for (const [qid, p] of [...unique].sort(
    (a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)),
  )) {
    const slug = slugify(p.name);
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), qid]);
  }
  const doors = new Map<string, string>();
  for (const [slug, qids] of bySlug) {
    qids.forEach((qid) => {
      doors.set(qid, qids.length > 1 ? `${slug}-${qid.slice(1).toLowerCase()}` : slug);
    });
  }
  return doors;
}

/** The presence line shared by record drafts and constellation blurbs: dates
 * (BC-formatted, every branch) plus the row's own relation to the place. */
export const presenceLine = (p: {
  born?: number;
  died?: number;
  relations: Array<string>;
}): string => {
  const dates =
    p.born !== undefined && p.died !== undefined
      ? `${formatRepoYear(p.born)}–${formatRepoYear(p.died)}`
      : p.born !== undefined
        ? `born ${formatRepoYear(p.born)}`
        : p.died !== undefined
          ? `died ${formatRepoYear(p.died)}`
          : "dates unrecorded";
  const where = p.relations.includes("died")
    ? "died here"
    : p.relations.includes("born")
      ? "born here"
      : p.relations.includes("worked")
        ? "worked here"
        : "recorded here";
  return `${dates}, ${where} per the pinned joins`;
};

/** One draft per unique evidence person, joined by every naming briefing —
 * the records behind a briefing's I3-resolvable subjects. */
export function collectPlacePeopleDrafts(
  people: PlacePeopleInput,
  doors: Map<string, string>,
): EntityDraft[] {
  const acc = new Map<
    string,
    {
      door: string;
      name: string;
      born?: number;
      died?: number;
      relations: Set<string>;
      joins: Array<{ page: string; note: string }>;
    }
  >();
  for (const place of people.places) {
    const page = `place/${place.slug}/${place.moment}`;
    for (const p of place.people) {
      const door = doors.get(p.qid);
      if (!door) continue;
      const entry = acc.get(p.qid) ?? {
        door,
        name: p.name,
        born: p.born,
        died: p.died,
        relations: new Set<string>(),
        joins: [],
      };
      entry.relations = new Set([...entry.relations, ...p.relations]);
      const note = `${p.name}: ${presenceLine(p)}`;
      if (!entry.joins.some((j) => j.page === page)) {
        entry.joins.push({ page, note });
      }
      acc.set(p.qid, entry);
    }
  }
  const drafts: EntityDraft[] = [...acc.values()].map((entry) => ({
    door: entry.door,
    name: entry.name,
    kind: "person" as const,
    when:
      entry.born !== undefined || entry.died !== undefined
        ? `${entry.born !== undefined ? formatRepoYear(entry.born) : "?"}–${entry.died !== undefined ? formatRepoYear(entry.died) : "?"}`
        : null,
    joins: entry.joins,
    summaryNote: `${entry.name}: ${presenceLine({ ...entry, relations: [...entry.relations] })}`,
  }));
  // The places themselves: a briefing's own door needs its record too (I3 —
  // its /place page, point and lede subjects all resolve through it).
  for (const place of [...people.places].sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    drafts.push({
      door: place.slug,
      name: place.label,
      kind: "place",
      when: null,
      joins: [
        {
          page: `place/${place.slug}/${place.moment}`,
          note: `${place.label}: seated at ${place.moment} per the pinned joins`,
        },
      ],
      summaryNote: `${place.label}: seated at ${formatRepoYear(place.moment)} per the pinned joins`,
    });
  }
  return drafts.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/**
 * The door merge (ship pass part 2): dream drafts win collisions — Francis I
 * is both a 1543-page constellation door and a Toulon evidence person, and
 * one door carries one record — and a door the briefings claim for qid X may
 * not resolve to a record whose identity says qid Y: that mismatch would
 * misattribute a life, so it refuses instead of picking a winner.
 */
export function mergePlacePeopleDrafts(opts: {
  dream: EntityDraft[];
  briefing: EntityDraft[];
  /** The briefing's qid → door claims (placePeopleDoors). */
  doors: Map<string, string>;
  decisions: EntityDecisionFile;
}): EntityDraft[] {
  const byDoor = new Map<string, EntityDraft>();
  for (const draft of opts.dream) byDoor.set(draft.door, draft);
  for (const draft of opts.briefing) {
    if (byDoor.has(draft.door)) continue;
    byDoor.set(draft.door, draft);
  }
  for (const [qid, door] of opts.doors) {
    const decisionQid = opts.decisions.overrides[door]?.qid;
    if (byDoor.has(door) && decisionQid && decisionQid !== qid) {
      throw new Error(
        `door ${door}: the briefing claims ${qid} but its record resolves ${decisionQid} — resolve before compiling`,
      );
    }
  }
  return [...byDoor.values()];
}
