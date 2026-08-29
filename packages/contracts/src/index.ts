// One definition per artifact family lives here (I4).
// Five families, ever: release, tiles, entities, place briefing, year dossier.
//
// Year dossier: the shape below is DRAFTED by the dream page (P0a ②) and freezes
// at P0a ⑤, where it becomes the Zod validator and CONTRACTS.md entry.

export type LensId =
  | "power-conflict"
  | "belief-meaning"
  | "knowledge-ideas"
  | "society-culture"
  | "exchange-movement"
  | "crisis-catastrophe";

export const LENSES: LensId[] = [
  "power-conflict",
  "belief-meaning",
  "knowledge-ideas",
  "society-culture",
  "exchange-movement",
  "crisis-catastrophe",
];

/** A named thing with its internal door target (record id; resolves to /record/<door>). */
export interface DoorRef {
  name: string;
  door: string;
}

export interface DatedDoorRef extends DoorRef {
  /** Human-readable date or date range as it should appear ("21 February", "autumn"). */
  when?: string;
  where?: string;
  note?: string;
}

/** The year dossier artifact: the /year/<year> page, assembled at build time. */
export interface YearDossier {
  year: number;
  /** Assembled from the year's top named subjects — never "assembles N records". */
  lede: { text: string; subjects: DoorRef[] };
  /** 2–4 contrast themes; juxtaposition earns the place. Each cites its records. */
  throughlines: {
    id: string;
    lens: LensId;
    title: string;
    text: string;
    cites: DoorRef[];
  }[];
  /** Rulers, wars in progress, plagues by extent, polities. */
  state: {
    rulers: { name: string; title: string; realm: string; reign: [number, number]; door: string }[];
    wars: { name: string; parties: string; status: string; door: string }[];
    plagues?: { name: string; note: string; door: string }[];
  };
  /** The register: verbatim lines grouped by lens, starred, every line with why-here. */
  register: {
    id: string;
    /** The named thing as it should be displayed ("Székesfehérvár falls") — never derived from the slug. */
    title: string;
    lens: LensId;
    text: string;
    whyHere: string;
    where?: string;
    starred?: boolean;
    door: string;
  }[];
  /** Threads out: born/died doors, mapped places, record doors. */
  threads: {
    born?: DatedDoorRef[];
    died?: DatedDoorRef[];
    places: DatedDoorRef[];
  };
}
