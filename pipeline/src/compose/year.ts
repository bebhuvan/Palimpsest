// Year compiler (BUILD_PLAN §5.2, P0b ⑦): deterministic assembly of the
// year-dossier artifact. Inputs are strictly separated by who authors them:
// the golden chronicle supplies RECORDS (births, deaths, events — the threads'
// dates and names are compiled from these), the prose pack supplies approved
// PROSE and editorial composition (selection, sequence, starring, hedges).
// Structure — lens grouping, cross-lens order, ids, validation, the artifact
// itself — is this module's alone; nothing model-written or hand-carried may
// decide it. Output is schema-parsed before return (fail-closed, I6).
//
// The pack for 1543 is projected from the frozen dream dossier (owner-approved
// at ⑤); whatever the compiler can re-derive from records is NOT carried in
// the pack, which is what makes the diffJson differential against the frozen
// bytes a real test rather than a self-copy.
import type { DoorRef, LensId, YearDossier } from "@palimpsest/contracts";
import { LENSES } from "@palimpsest/contracts";
import { YearDossierSchema } from "@palimpsest/contracts/schemas";
import type { GoldenChronicle, GoldenEntry } from "../fixtures";

// ---- The editorial prose pack (approved prose + composition, no structure) --

export interface RegisterCellSpec {
  /** Line id on the page; defaults to the door. */
  id?: string;
  door: string;
  title: string;
  text: string;
  whyHere: string;
  where?: string;
  lens: LensId;
  starred?: boolean;
}

export interface ThreadPersonSpec {
  door: string;
  /** Display name; derived from the matched record when omitted. */
  name?: string;
  /** Editorial date or hedge ("autumn"); derived from records when omitted. */
  when?: string;
  where?: string;
  note?: string;
  /** True when no chronicle record joined for this door, so the fields above are
   * carried editorially (identity resolution is P1 ⑭). A join miss must never
   * masquerade as a deliberate override — this flag makes the carry loud. */
  editorialOnly?: boolean;
}

export interface ThreadPlaceSpec {
  door: string;
  name: string;
  note: string;
}

export interface YearProsePack {
  year: number;
  lede: { text: string; subjects: DoorRef[] };
  throughlines: Array<{ id: string; lens: LensId; title: string; text: string; cites: DoorRef[] }>;
  register: RegisterCellSpec[];
  state: YearDossier["state"];
  /** Born/died threads: editorial selection and sequence; dates compile from records. */
  born: ThreadPersonSpec[];
  died: ThreadPersonSpec[];
  places: ThreadPlaceSpec[];
}

// ---- Pack projection from an approved dossier -------------------------------

function isLens(value: string): value is LensId {
  return (LENSES as readonly string[]).includes(value);
}

function assertLens(value: string, where: string): LensId {
  if (!isLens(value)) throw new Error(`${where}: "${value}" is not a lens in the closed set`);
  return value;
}

/** Best dated record for a thread person: exact > month > year, then document order. */
function bestRecord(
  chronicle: GoldenChronicle,
  kind: "birth" | "death",
  door: string,
): GoldenEntry | undefined {
  const rank = { exact: 0, month: 1, year: 2 } as Record<string, number>;
  return chronicle.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entry.kind === kind && slugify(entry.subjectTitle ?? "") === door)
    .sort(
      (a, b) =>
        (rank[a.entry.datePrecision] ?? 99) - (rank[b.entry.datePrecision] ?? 99) ||
        a.index - b.index,
    )[0]?.entry;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "24 May" for exact dates, "May" for month precision, null when undated or corrupt. */
function formatDate(entry: GoldenEntry): string | null {
  if (entry.month == null || entry.month < 1 || entry.month > 12) return null;
  if (entry.day != null && (entry.day < 1 || entry.day > 31)) return null;
  const month = MONTHS[entry.month - 1];
  if (month == null) return null;
  if (entry.datePrecision === "exact" && entry.day != null) return `${entry.day} ${month}`;
  if (entry.datePrecision === "month") return month;
  return null;
}

export function loadYearProsePack(
  baseline: YearDossier,
  chronicle: GoldenChronicle,
): YearProsePack {
  if (baseline.year !== chronicle.year) {
    throw new Error(`pack year ${baseline.year} != chronicle year ${chronicle.year}`);
  }
  const carryPerson = (
    kind: "birth" | "death",
    p: NonNullable<YearDossier["threads"]["born"]>[number],
  ): ThreadPersonSpec => {
    const spec: ThreadPersonSpec = { door: p.door };
    const best = bestRecord(chronicle, kind, p.door);
    const derivedName = best?.subjectTitle ?? undefined;
    const derivedWhen = best ? formatDate(best) : null;
    if (!best && (p.name !== undefined || p.when !== undefined)) spec.editorialOnly = true;
    if (p.name !== derivedName) spec.name = p.name;
    if (p.when !== derivedWhen) spec.when = p.when;
    if (p.where !== undefined) spec.where = p.where;
    if (p.note !== undefined) spec.note = p.note;
    return spec;
  };
  return {
    year: baseline.year,
    lede: baseline.lede,
    throughlines: baseline.throughlines.map((t) => ({
      id: t.id,
      lens: assertLens(t.lens, `throughline ${t.id}`),
      title: t.title,
      text: t.text,
      cites: t.cites,
    })),
    register: baseline.register.map((cell) => ({
      id: cell.id,
      door: cell.door,
      title: cell.title,
      text: cell.text,
      whyHere: cell.whyHere,
      where: cell.where,
      lens: assertLens(cell.lens, `register ${cell.id}`),
      starred: cell.starred === true ? true : undefined,
    })),
    state: baseline.state,
    born: (baseline.threads.born ?? []).map((p) => carryPerson("birth", p)),
    died: (baseline.threads.died ?? []).map((p) => carryPerson("death", p)),
    places: baseline.threads.places.map((p) => ({
      door: p.door,
      name: p.name,
      note: p.note ?? "",
    })),
  };
}

// ---- The compiler -----------------------------------------------------------

export function compileYearDossier(pack: YearProsePack, chronicle: GoldenChronicle): YearDossier {
  if (pack.year !== chronicle.year) {
    throw new Error(`pack year ${pack.year} != chronicle year ${chronicle.year}`);
  }
  gateLede(pack);
  gateThroughlines(pack);

  // Register: cross-lens order is the contract's lens order (never pack order);
  // the editorial sequence within a lens is preserved.
  const register = LENSES.flatMap((lens) =>
    pack.register
      .filter((cell) => cell.lens === lens)
      .map((cell) => {
        if (cell.text.length < 60) throw new Error(`register ${cell.door}: text below prose floor`);
        if (cell.whyHere.length < 10)
          throw new Error(`register ${cell.door}: whyHere required (I1)`);
        return compact({
          id: cell.id ?? cell.door,
          lens,
          title: cell.title,
          text: cell.text,
          whyHere: cell.whyHere,
          where: cell.where,
          starred: cell.starred,
          door: cell.door,
        });
      }),
  );
  const ids = register.map((cell) => cell.id);
  if (new Set(ids).size !== ids.length) throw new Error("register: duplicate line ids");
  if (register.length >= 5 && !register.some((cell) => cell.starred)) {
    throw new Error("register: a register of five or more lines must star its highlights");
  }

  const ruler = pack.state.rulers.find((r) => pack.year < r.reign[0] || pack.year > r.reign[1]);
  if (ruler)
    throw new Error(
      `state: ${ruler.name}'s reign ${ruler.reign.join("–")} does not cross ${pack.year}`,
    );

  // A lens outside the closed set would match no group and vanish from the page
  // — refuse it instead of rendering a silently shorter register.
  const knownLenses: ReadonlySet<string> = new Set(LENSES);
  const stray = pack.register.find((cell) => !knownLenses.has(cell.lens));
  if (stray) {
    throw new Error(
      `register ${stray.door}: lens "${stray.lens}" is not in the closed set — refusing to drop the line silently`,
    );
  }

  const threadDoors = new Set([
    ...register.flatMap((cell) => [cell.id, cell.door]),
    ...pack.lede.subjects.map((s) => s.door),
    ...pack.state.rulers.flatMap((r) => [r.name, r.door]),
    ...pack.state.wars.map((w) => w.door),
    ...(pack.state.plagues ?? []).map((p) => p.door),
    ...pack.born.concat(pack.died).map((p) => p.door),
    ...pack.places.map((p) => p.door),
  ]);
  for (const t of pack.throughlines) {
    for (const cite of t.cites) {
      if (!threadDoors.has(cite.door)) {
        throw new Error(
          `throughline ${t.id}: cite ${cite.door} resolves to nothing on the page (I3)`,
        );
      }
    }
  }

  const born = pack.born.map((p) => compilePerson(p, "birth", chronicle));
  const died = pack.died.map((p) => compilePerson(p, "death", chronicle));
  const places = pack.places.map((p) => {
    if (p.note.trim().length < 6) throw new Error(`threads place ${p.door}: note required (I1)`);
    return { name: p.name, door: p.door, note: p.note };
  });

  return YearDossierSchema.parse({
    year: pack.year,
    lede: pack.lede,
    throughlines: pack.throughlines,
    state: pack.state,
    register,
    threads: {
      ...(born.length > 0 ? { born } : {}),
      ...(died.length > 0 ? { died } : {}),
      places,
    },
  });
}

/** Omit undefined fields — an absent key and an absent fact must look the same. */
function compact<T extends Record<string, unknown>>(object: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(object)) {
    if (value !== undefined) out[key] = value;
  }
  return out as T;
}

function gateLede(pack: YearProsePack): void {
  if (pack.lede.text.length < 200) throw new Error("lede: below the prose floor");
  if (/assembl/i.test(pack.lede.text))
    throw new Error("lede: must name subjects, never 'assembles N records'");
  if (/\d+ records/.test(pack.lede.text))
    throw new Error("lede: must name subjects, never 'assembles N records'");
  if (pack.lede.subjects.length < 1) throw new Error("lede: must name its subjects");
}

function gateThroughlines(pack: YearProsePack): void {
  if (pack.throughlines.length < 2 || pack.throughlines.length > 4) {
    throw new Error("throughlines: 2–4 contrast themes");
  }
  for (const t of pack.throughlines) {
    if (t.text.length < 150) throw new Error(`throughline ${t.id}: below the prose floor`);
  }
}

function compilePerson(
  spec: ThreadPersonSpec,
  kind: "birth" | "death",
  chronicle: GoldenChronicle,
): YearDossier["threads"]["places"][number] & { when: string } {
  const best = bestRecord(chronicle, kind, spec.door);
  const derived = best ? formatDate(best) : null;
  const when = spec.when ?? derived;
  if (when == null) {
    throw new Error(
      `threads ${spec.door}: no dated ${kind} record in the chronicle and no declared date — fail closed`,
    );
  }
  const name = spec.name ?? best?.subjectTitle;
  if (!name) throw new Error(`threads ${spec.door}: no name from record or editorial override`);
  return compact({ name, door: spec.door, when, where: spec.where, note: spec.note });
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
